"""Prep tooling only (not product code): test the v2 ingest prompt (prompts.md section 1) on real PDFs.

Calls Vertex through curl.exe (home Wi-Fi resets Python TLS to Google). Saves rules JSON, then checks
every quote against the page text (same check the app must do) and prints timing and token counts.
Usage: python ingest_test.py <body> <session> <gcs_folder> <txt1,txt2,... with PAGE markers, same order as PDFs> <pdf names...>
"""
import json, os, re, subprocess, sys, time

PROJECT = "saarthi-buildathon-2026"
GCLOUD = os.path.expandvars(r"%LOCALAPPDATA%\Google\Cloud SDK\google-cloud-sdk\bin\gcloud.cmd")
MODEL = os.environ.get("INGEST_MODEL", "gemini-3.1-pro-preview")
HERE = os.path.dirname(os.path.abspath(__file__))

SYSTEM = """You convert an official Indian notification (exam, admission, recruitment) into structured rules for SAARTHI.
Read ONLY the attached PDF(s). Never use outside knowledge.
Every rule must carry the PDF page number (the page of the PDF file, starting at 1) and a verbatim quote under 40 words
copied exactly from that page. If something is not in the PDF, use null or an empty list. Never guess.
Dates as YYYY-MM-DD; keep the time (e.g. "23:50") when the PDF gives one.
List every field the PDF says can or cannot be corrected later.
Set "source" on every rule to the exact file name of the PDF the quote comes from.
If a PDF is an FAQ, add EVERY question and answer to "faqs". Put any other rule that changes what a student must do
(duplicate forms, helplines, ID or name rules, exam-day rules, reservations) in "other_rules". Completeness matters more than brevity."""

S, I, N, A, O = "STRING", "INTEGER", "NUMBER", "ARRAY", "OBJECT"
def obj(props, req=None):
    return {"type": O, "properties": props, "required": req or list(props)}
def arr(item):
    return {"type": A, "items": item}
nstr = {"type": S, "nullable": True}
nnum = {"type": N, "nullable": True}
def make_schema(pdfs):
  D = {"source": {"type": S, "enum": pdfs}}
  return obj({
    "body": {"type": S}, "exam": {"type": S}, "session": {"type": S}, "official_site": nstr,
    "key_dates": arr(obj({**D, "event": {"type": S}, "start": nstr, "end": nstr, "time": nstr, "kind": {"type": S, "enum": ["apply", "fee", "late_fee", "correction", "admit_card", "exam", "result", "other"]}, "page": {"type": I}, "quote": {"type": S}})),
    "eligibility": arr(obj({**D, "rule": {"type": S}, "kind": {"type": S, "enum": ["age", "qualification", "year_of_passing", "registration_cutoff", "attempts", "nationality", "category_relaxation", "other"]}, "page": {"type": I}, "quote": {"type": S}})),
    "fees": arr(obj({**D, "category": {"type": S}, "item": {"type": S}, "amount_inr": nnum, "note": nstr, "page": {"type": I}, "quote": {"type": S}})),
    "documents": arr(obj({**D, "doc": {"type": S, "enum": ["photo", "live_photo", "signature", "marksheet", "certificate", "id_proof", "other"]}, "format": nstr, "min_kb": nnum, "max_kb": nnum, "visual_rules": arr({"type": S}), "page": {"type": I}, "quote": {"type": S}})),
    "form_rules": arr(obj({**D, "rule": {"type": S}, "kind": {"type": S, "enum": ["name_as_on", "multiple_forms", "correctable_field", "non_correctable_field", "other"]}, "page": {"type": I}, "quote": {"type": S}})),
    "exam_schedule": arr(obj({"paper": {"type": S}, "date": nstr, "time": nstr, "page": {"type": I}})),
    "faqs": arr(obj({**D, "question": {"type": S}, "answer": {"type": S}, "page": {"type": I}, "quote": {"type": S}})),
    "other_rules": arr(obj({**D, "rule": {"type": S}, "topic": {"type": S}, "page": {"type": I}, "quote": {"type": S}})),
  })


def norm(s):
    return re.sub(r"[^a-z0-9₹]+", " ", s.lower()).strip()


def main():
    body, session, folder, txts, *pdfs = sys.argv[1:]
    tok = subprocess.run([GCLOUD, "auth", "print-access-token"], capture_output=True, text=True, shell=True).stdout.strip()
    parts = []
    for f in pdfs:
        parts += [{"text": f"Document: {f}"}, {"fileData": {"mimeType": "application/pdf", "fileUri": f"{folder}/{f}"}}]
    parts.append({"text": f"Document(s) for {body} {session}. Extract all rules."})
    req = {"systemInstruction": {"parts": [{"text": SYSTEM}]}, "contents": [{"role": "user", "parts": parts}],
           "generationConfig": {"temperature": 0, "responseMimeType": "application/json", "responseSchema": make_schema(pdfs)}}
    url = f"https://aiplatform.googleapis.com/v1/projects/{PROJECT}/locations/global/publishers/google/models/{MODEL}:generateContent"
    t0 = time.time()
    p = subprocess.run(["curl.exe", "-s", "--max-time", "600", "-H", f"Authorization: Bearer {tok}", "-H", "Content-Type: application/json", "--data-binary", "@-", url],
                       input=json.dumps(req).encode(), capture_output=True)
    secs = time.time() - t0
    r = json.loads(p.stdout)
    if "candidates" not in r:
        print(json.dumps(r)[:800]); sys.exit(1)
    rules = json.loads("".join(x.get("text", "") for x in r["candidates"][0]["content"]["parts"]))
    # quote check against page text (pages marked [[PAGE n]] in the txt extract)
    pages_by_doc = {}
    for pdf, txt in zip(pdfs, txts.split(",")):
        sp = re.split(r"\[\[PAGE (\d+)\]\]", open(txt, encoding="utf-8").read())
        pages_by_doc[pdf] = {int(sp[i]): norm(sp[i + 1]) for i in range(1, len(sp), 2)}
    total = ok = 0
    bad = []
    for sec in ("key_dates", "eligibility", "fees", "documents", "form_rules", "faqs", "other_rules"):
        for rule in rules.get(sec, []):
            total += 1
            q, pg = norm(rule.get("quote", "")), rule.get("page")
            pages = pages_by_doc.get(rule.get("source"), {})
            hit = any(q and q in pages.get(x, "") for x in (pg, (pg or 0) - 1, (pg or 0) + 1))
            rule["verified"] = hit
            ok += hit
            if not hit:
                bad.append(f"{sec} {rule.get("source","?")[:12]} p{pg}: {rule.get('quote','')[:90]}")
    out = os.path.join(HERE, f"rules_{body}_{session}.json".replace(" ", "_"))
    json.dump(rules, open(out, "w", encoding="utf-8"), ensure_ascii=False, indent=1)
    u = r.get("usageMetadata", {})
    print(f"{MODEL}: {secs:.0f}s, prompt {u.get('promptTokenCount')} tok, output {u.get('candidatesTokenCount')} tok, thoughts {u.get('thoughtsTokenCount')}")
    print(f"rules: {total}, quotes verified on page (+/-1): {ok}/{total} -> {out}")
    print(f"rules JSON size: {len(json.dumps(rules, ensure_ascii=False))} chars")
    for b in bad[:15]:
        print("  UNVERIFIED", b)


if __name__ == "__main__":
    main()
