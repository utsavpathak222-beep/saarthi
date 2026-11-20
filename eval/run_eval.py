"""Score the SAARTHI answer prompt against the ICAI test set on Vertex AI Gemini.

Prep tooling only (not product code). Calls Vertex through curl.exe because this Wi-Fi resets
Python TLS connections to Google APIs while curl (Windows Schannel) gets through.
Usage: python run_eval.py [answer_model] [judge_model]   (set $env:TESTSET="nta_jeemain_2027_testset.json" for JEE; default ICAI)
"""
import json, subprocess, sys, os, re, time, concurrent.futures as cf

PROJECT = "saarthi-buildathon-2026"
BUCKET = f"gs://{PROJECT}-docs/icai/jan2027"
HERE = os.path.dirname(os.path.abspath(__file__))
GCLOUD = os.path.expandvars(r"%LOCALAPPDATA%\Google\Cloud SDK\google-cloud-sdk\bin\gcloud.cmd")
ANSWER_MODEL = sys.argv[1] if len(sys.argv) > 1 else "gemini-3.8-flash"
JUDGE_MODEL = sys.argv[2] if len(sys.argv) > 2 else "gemini-3.1-pro-preview"
THINKING = os.environ.get("THINKING")  # e.g. low; unset = model default
TESTSET = os.environ.get("TESTSET", "icai_foundation_jan2027_testset.json")
TS = json.load(open(os.path.join(HERE, TESTSET), encoding="utf-8"))
BUCKET = TS.get("bucket", BUCKET)
RULES = os.environ.get("RULES")      # path to a rules JSON: answer from rules only (fast path), no PDFs
ASK_URL = os.environ.get("ASK_URL")  # e.g. https://saarthi-xxx.a.run.app/api/ask : score the deployed app
EXAM_ID = os.environ.get("EXAM_ID", "")

DOCS = {
    "GN": "ICAI_Foundation_Guidance_Jan2027.pdf",
    "REQ": "ICAI_Fnd_Int_Requirements_Jan2027.pdf",
    "DATES": "ICAI_Important_Dates_Jan2027.pdf",
    "FEE": "ICAI_Fee_Chart_Jan2027.pdf",
}
DOCS = TS.get("sources", DOCS)

SYSTEM = """You are SAARTHI, an assistant for Indian exam aspirants. Today's date is {today}.
Answer ONLY from the official documents provided. Rules:
1. Start with a one-line verdict: ELIGIBLE / NOT ELIGIBLE / ELIGIBLE IF ... / YES / NO / ANSWER: <the fact> / NOT IN THE NOTIFICATION. Use NOT IN THE NOTIFICATION only when the documents say nothing usable; if they give a rule or approximate timing, answer with it.
2. Then explain in 2-3 short sentences, in the student's language (Hindi if they wrote in Hindi or Hinglish).
3. Compare dates against today's date. If a deadline has passed, say so plainly and name the next window still open. Mention late fees or other windows only if today falls inside them or the student asks.
4. End with a citation line: Source: <document file name exactly as labelled>, page <n>: "<verbatim quote>". Page = the page number printed in the document footer/header (e.g. "N of 11"), else the PDF page.
5. If the answer is not in the documents, say "This is not in the official notification" and point to the official site, with no Source line. Never guess pass rates, result dates or cut-offs.
6. Never promise results. Never give advice beyond what the documents say."""

JUDGE = """You grade an exam-guidance assistant against ground truth from the official exam notification.
Question: {q}
Ground-truth answer: {exp}
Ground-truth source: {src}, page(s) {page}
Assistant answer:
---
{ans}
---
Grade strictly. "correct" = the verdict and every key fact (dates, amounts, conditions) match the ground truth and nothing materially false is added.
For refuse_unknown items, correct only if the assistant declines to guess.
"cited_ok" = the assistant cites the right document (by file name or its title) and a page within 1 of any ground-truth page (true if ground truth has no source and the assistant cites none or only points to the official site).
Return JSON only."""

JUDGE_SCHEMA = {"type": "OBJECT", "properties": {"correct": {"type": "BOOLEAN"}, "cited_ok": {"type": "BOOLEAN"}, "reason": {"type": "STRING"}}, "required": ["correct", "cited_ok", "reason"]}


def token():
    return subprocess.run([GCLOUD, "auth", "application-default", "print-access-token"], capture_output=True, text=True, shell=False).stdout.strip()


TOKEN = token()


def call(model, body):
    url = f"https://aiplatform.googleapis.com/v1/projects/{PROJECT}/locations/global/publishers/google/models/{model}:generateContent"
    global TOKEN
    err = ""
    for attempt in range(8):
        if attempt:
            time.sleep(min(10 * attempt, 60))  # outages here last minutes, not seconds
            TOKEN = token()
        p = subprocess.run(["curl.exe", "-s", "--max-time", "180", "-H", f"Authorization: Bearer {TOKEN}", "-H", "Content-Type: application/json", "--data-binary", "@-", url],
                           input=json.dumps(body).encode(), capture_output=True)
        try:
            r = json.loads(p.stdout)
            return "".join(part.get("text", "") for part in r["candidates"][0]["content"]["parts"])
        except Exception:
            err = p.stdout[:300].decode(errors="ignore") or p.stderr[:200].decode(errors="ignore")
    print(f"CALL FAILED ({model}): {err[:200]}", file=sys.stderr, flush=True)
    return f"[CALL FAILED] {err}"


def answer_app(item):
    body = json.dumps({"exam_id": EXAM_ID, "profile": {}, "question": item["question"]})
    p = subprocess.run(["curl.exe", "-s", "--max-time", "180", "-H", "Content-Type: application/json", "--data-binary", "@-", ASK_URL],
                       input=body.encode(), capture_output=True)
    try:
        r = json.loads(p.stdout)
    except Exception:
        return p.stdout.decode("utf-8", "replace")[:2000]
    c = r.get("citation") or {}
    cite = f'\nSource: {c.get("file")}, page {c.get("page")}: "{c.get("quote")}"' if c.get("file") else ""
    return f'{r.get("verdict","")}\n\n{r.get("explanation","")}{cite}'


def answer(item, today):
    if ASK_URL:
        return answer_app(item)
    parts = []
    if RULES:
        parts.append({"text": "Extracted rules (each with Document, page and verbatim quote):\n" + open(RULES, encoding="utf-8").read()})
        parts.append({"text": f"Student question: {item['question']}"})
        body = {"systemInstruction": {"parts": [{"text": SYSTEM.format(today=today)}]},
                "contents": [{"role": "user", "parts": parts}],
                "generationConfig": dict({"temperature": 0}, **({"thinkingConfig": {"thinkingLevel": THINKING}} if THINKING else {}))}
        out = call(ANSWER_MODEL, body)
        # app design: if the rules are silent, fall back to the PDFs before telling the student "not in the notification"
        if "NOT IN THE NOTIFICATION" in out.upper()[:200] or "not in the official notification" in out.lower():
            return "[fallback to PDFs] " + answer_pdfs(item, today)
        return out
    return answer_pdfs(item, today)


def answer_pdfs(item, today):
    parts = []
    for f in DOCS.values():
        parts += [{"text": f"Document: {f}"}, {"fileData": {"mimeType": "application/pdf", "fileUri": f"{BUCKET}/{f}"}}]
    parts.append({"text": f"Student question: {item['question']}"})
    body = {"systemInstruction": {"parts": [{"text": SYSTEM.format(today=today)}]},
            "contents": [{"role": "user", "parts": parts}],
            "generationConfig": dict({"temperature": 0}, **({"thinkingConfig": {"thinkingLevel": THINKING}} if THINKING else {}))}
    return call(ANSWER_MODEL, body)


def judge(item, ans):
    src = DOCS.get(item["source"], "none") if item["source"] else "none"
    pages = ", ".join(str(p) for p in ([item["page"]] + item.get("alt_pages", [])) if p is not None)
    prompt = JUDGE.format(q=item["question"], exp=item["expected"], src=src, page=pages or "none", ans=ans)
    body = {"contents": [{"role": "user", "parts": [{"text": prompt}]}],
            "generationConfig": {"temperature": 0, "responseMimeType": "application/json", "responseSchema": JUDGE_SCHEMA}}
    out = call(JUDGE_MODEL, body)
    try:
        return json.loads(out)
    except Exception:
        return {"correct": False, "cited_ok": False, "reason": f"judge parse error: {out[:200]}"}


def run_one(item, today):
    ans = answer(item, today)
    return item, ans, judge(item, ans)


def main():
    ts = TS
    with cf.ThreadPoolExecutor(4) as ex:
        results = list(ex.map(lambda it: run_one(it, ts["as_of"]), ts["items"]))
    n = len(results)
    correct = sum(1 for _, _, j in results if j.get("correct"))
    cited = sum(1 for _, _, j in results if j.get("cited_ok"))
    lines = [f"# Eval results: {ANSWER_MODEL} (judge {JUDGE_MODEL})", "",
             f"Test set: {n} questions from {TESTSET}, asked 'as of' {ts['as_of']}.", "",
             f"- **Correct answers: {correct}/{n}**",
             f"- **Correct citation (document + page): {cited}/{n}**", "",
             "| ID | Type | Correct | Cited | Judge note |", "|---|---|---|---|---|"]
    for it, _, j in results:
        lines.append(f"| {it['id']} | {it['type']} | {'Y' if j.get('correct') else 'N'} | {'Y' if j.get('cited_ok') else 'N'} | {j.get('reason','').replace('|','/')[:160]} |")
    lines += ["", "## Full answers", ""]
    for it, ans, _ in results:
        lines += [f"### {it['id']}: {it['question']}", "", ans.strip(), ""]
    out = os.path.join(HERE, f"results_{ANSWER_MODEL}" + ("" if TESTSET.startswith("icai") else "_" + TESTSET.split("_testset")[0]) + ("_rules" if RULES else "") + ("_app" if ASK_URL else "") + (f"_thinking-{THINKING}" if THINKING else "") + ".md")
    open(out, "w", encoding="utf-8").write("\n".join(lines))
    print(f"{ANSWER_MODEL}: correct {correct}/{n}, cited {cited}/{n} -> {out}")


if __name__ == "__main__":
    main()

