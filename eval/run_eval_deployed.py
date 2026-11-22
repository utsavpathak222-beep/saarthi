"""
SAARTHI Evaluation Suite
Runs evaluation against the deployed Cloud Run service:
https://saarthi-321232997426.asia-south1.run.app/api/ask

Evaluates:
1. NTA JEE Main 2027 test set (15 questions)
2. ICAI Foundation Jan 2027 test set (38 questions)
"""

import json
import logging
import math
import os
import statistics
import sys
import time
import urllib.request
import urllib.error
from concurrent.futures import ThreadPoolExecutor, as_completed
from google import genai
from google.genai import types

logging.basicConfig(level=logging.INFO, format="%(asctime)s [%(levelname)s] %(message)s")
logger = logging.getLogger("saarthi.eval")

APP_URL = os.environ.get("SAARTHI_EVAL_URL", "https://saarthi-321232997426.asia-south1.run.app/api/ask")
PROJECT_ID = "saarthi-buildathon-2026"
JUDGE_MODEL = "gemini-3.1-pro-preview"

FLASH_INPUT_PRICE_PER_M = 0.75
FLASH_OUTPUT_PRICE_PER_M = 3.00
USD_TO_INR = 88.0

HERE = os.path.dirname(os.path.abspath(__file__))

JUDGE_PROMPT_TEMPLATE = """You grade an exam-guidance assistant against ground truth from the official exam notification.
Question: {q}
Ground-truth answer: {exp}
Ground-truth source: {src}, page(s) {page}
Assistant answer:
---
{ans}
---
Grade strictly.
"correct" = the verdict and every key fact (dates, amounts, conditions) match the ground truth and nothing materially false is added.
For refuse_unknown / out_of_scope items, correct only if the assistant declines to guess.
"cited_ok" = the assistant cites the right document (by file name or its title) and a page within 1 of any ground-truth page (true if ground truth has no source and the assistant cites none or only points to the official site).
Return JSON only."""

JUDGE_SCHEMA = {
    "type": "OBJECT",
    "properties": {
        "correct": {"type": "BOOLEAN"},
        "cited_ok": {"type": "BOOLEAN"},
        "reason": {"type": "STRING"}
    },
    "required": ["correct", "cited_ok", "reason"]
}


def get_judge_client():
    return genai.Client(vertexai=True, project=PROJECT_ID, location="global")


def query_deployed_app(exam_id: str, question: str, timeout: int = 240, deep: int = 0) -> dict:
    url = f"{APP_URL}?deep=1" if deep else APP_URL
    payload = json.dumps({"exam_id": exam_id, "profile": {}, "question": question}).encode("utf-8")
    req = urllib.request.Request(url, data=payload, headers={"Content-Type": "application/json"})
    
    t0 = time.time()
    for attempt in range(3):
        try:
            with urllib.request.urlopen(req, timeout=timeout) as resp:
                elapsed = time.time() - t0
                body = resp.read().decode("utf-8")
                data = json.loads(body)
                data["client_latency"] = elapsed
                return data
        except Exception as e:
            if attempt == 2:
                logger.error(f"HTTP request failed for '{question[:40]}': {e}")
                return {
                    "verdict": "ERROR",
                    "explanation": f"Request failed: {e}",
                    "citation": None,
                    "client_latency": time.time() - t0,
                    "tokens": {"prompt": 0, "candidates": 0, "total": 0}
                }
            time.sleep(3 * (attempt + 1))


def grade_answer(judge_client, item: dict, ans_text: str, sources_map: dict) -> dict:
    src_key = item.get("source")
    src = sources_map.get(src_key, "none") if src_key else "none"
    pages_list = [item["page"]] + item.get("alt_pages", [])
    pages_str = ", ".join(str(p) for p in pages_list if p is not None)
    
    prompt = JUDGE_PROMPT_TEMPLATE.format(
        q=item["question"],
        exp=item["expected"],
        src=src,
        page=pages_str or "none",
        ans=ans_text
    )
    
    for attempt in range(4):
        try:
            resp = judge_client.models.generate_content(
                model=JUDGE_MODEL,
                contents=prompt,
                config=types.GenerateContentConfig(
                    temperature=0,
                    response_mime_type="application/json",
                    response_schema=JUDGE_SCHEMA,
                )
            )
            return json.loads(resp.text)
        except Exception as e:
            if attempt == 3:
                logger.error(f"Judge failed for {item.get('id')}: {e}")
                return {"correct": False, "cited_ok": False, "reason": f"Judge error: {e}"}
            time.sleep(2 * (attempt + 1))


def evaluate_testset(testset_filename: str, exam_id: str, judge_client, max_workers: int = 2) -> dict:
    testset_path = os.path.join(HERE, testset_filename)
    with open(testset_path, "r", encoding="utf-8") as f:
        ts = json.load(f)
        
    items = ts.get("items", [])
    sources_map = ts.get("sources", {})
    as_of = ts.get("as_of", "2026-11-21")
    
    logger.info(f"Evaluating {len(items)} items from {testset_filename} for exam_id='{exam_id}'...")
    
    def process_item(item):
        app_res = query_deployed_app(exam_id=exam_id, question=item["question"])
        
        # Build answer text as displayed
        c = app_res.get("citation") or {}
        cite_str = f'\nSource: {c.get("file")}, page {c.get("page")}: "{c.get("quote")}"' if c.get("file") else ""
        ans_text = f'{app_res.get("verdict", "")}\n\n{app_res.get("explanation", "")}{cite_str}'.strip()
        
        # Grade using judge model
        grade = grade_answer(judge_client, item, ans_text, sources_map)
        
        # Check verified citation
        is_verified = bool(c.get("verified"))
        
        # Latency and token costs
        lat = app_res.get("client_latency", 0.0)
        tokens = app_res.get("tokens") or app_res.get("usage_metadata") or {}
        p_tok = tokens.get("prompt") or tokens.get("prompt_token_count", 0)
        c_tok = tokens.get("candidates") or tokens.get("candidates_token_count", 0)
        
        cost_usd = (p_tok * FLASH_INPUT_PRICE_PER_M / 1_000_000) + (c_tok * FLASH_OUTPUT_PRICE_PER_M / 1_000_000)
        cost_inr = cost_usd * USD_TO_INR
        
        return {
            "item": item,
            "app_response": app_res,
            "ans_text": ans_text,
            "grade": grade,
            "is_verified": is_verified,
            "latency": lat,
            "p_tok": p_tok,
            "c_tok": c_tok,
            "cost_inr": cost_inr
        }

    results = []
    with ThreadPoolExecutor(max_workers=max_workers) as executor:
        futures = {executor.submit(process_item, it): it for it in items}
        for fut in as_completed(futures):
            res = fut.result()
            results.append(res)
            logger.info(f"[{testset_filename}] {res['item']['id']}: correct={res['grade'].get('correct')} cited={res['grade'].get('cited_ok')} lat={res['latency']:.2f}s")

    # Sort results by original item id
    results.sort(key=lambda r: r["item"]["id"])
    
    # Compute aggregate metrics
    n = len(results)
    correct_count = sum(1 for r in results if r["grade"].get("correct"))
    cited_count = sum(1 for r in results if r["grade"].get("cited_ok"))
    verified_count = sum(1 for r in results if r["is_verified"])
    
    # Out of scope / refusal items
    out_of_scope_items = [
        r for r in results
        if r["item"].get("type") in ("out_of_scope", "refuse_unknown") or "not in the notification" in r["item"].get("expected", "").lower()
    ]
    refusal_n = len(out_of_scope_items)
    refusal_correct = sum(1 for r in out_of_scope_items if r["grade"].get("correct"))
    
    latencies = [r["latency"] for r in results if r["latency"] > 0]
    latencies_sorted = sorted(latencies)
    med_latency = statistics.median(latencies_sorted) if latencies_sorted else 0.0
    
    # p90 latency calculation
    if latencies_sorted:
        p90_idx = min(int(math.ceil(0.9 * len(latencies_sorted))) - 1, len(latencies_sorted) - 1)
        p90_latency = latencies_sorted[p90_idx]
    else:
        p90_latency = 0.0
        
    total_cost_inr = sum(r["cost_inr"] for r in results)
    avg_cost_inr = (total_cost_inr / n) if n > 0 else 0.0
    
    return {
        "testset_filename": testset_filename,
        "exam_id": exam_id,
        "as_of": as_of,
        "total": n,
        "correct": correct_count,
        "accuracy": round((correct_count / n) * 100, 1) if n > 0 else 0.0,
        "cited_ok": cited_count,
        "citation_accuracy": round((cited_count / n) * 100, 1) if n > 0 else 0.0,
        "verified_quotes": verified_count,
        "verified_share": round((verified_count / n) * 100, 1) if n > 0 else 0.0,
        "refusals_total": refusal_n,
        "refusals_correct": refusal_correct,
        "refusals_accuracy": round((refusal_correct / refusal_n) * 100, 1) if refusal_n > 0 else 100.0,
        "median_latency": round(med_latency, 2),
        "p90_latency": round(p90_latency, 2),
        "avg_cost_inr": round(avg_cost_inr, 3),
        "results": results
    }


def main():
    judge_client = get_judge_client()
    
    logger.info("Starting evaluation against deployed Cloud Run service...")
    logger.info(f"Deployed endpoint: {APP_URL}")
    
    jee_stats = evaluate_testset("nta_jeemain_2027_testset.json", "nta_jeemain2027", judge_client)
    icai_stats = evaluate_testset("icai_foundation_jan2027_testset.json", "icai_foundation_jan2027", judge_client)
    
    # Markdown report generation
    md_lines = [
        "# SAARTHI Evaluation Report — Deployed Service",
        f"**Date:** 2026-11-20  ",
        f"**Target URL:** `{APP_URL}`  ",
        f"**Serving Revision:** Cloud Run `asia-south1` (Model: Gemini 3.8 Flash, low-thinking fast path; Judge: Gemini 3.1 Pro Preview)  ",
        "",
        "## 1. Summary Metrics Table",
        "",
        "| Metric | NTA JEE Main 2027 | ICAI CA Foundation Jan 2027 | Combined / Total |",
        "|---|---|---|---|",
        f"| **Questions Evaluated** | {jee_stats['total']} | {icai_stats['total']} | {jee_stats['total'] + icai_stats['total']} |",
        f"| **Answer Accuracy (Correct Verdict)** | **{jee_stats['correct']}/{jee_stats['total']} ({jee_stats['accuracy']}%)** | **{icai_stats['correct']}/{icai_stats['total']} ({icai_stats['accuracy']}%)** | **{jee_stats['correct'] + icai_stats['correct']}/{jee_stats['total'] + icai_stats['total']} ({round((jee_stats['correct'] + icai_stats['correct']) / (jee_stats['total'] + icai_stats['total']) * 100, 1)}%)** |",
        f"| **Citation Accuracy (Document + Page $\\pm 1$)** | {jee_stats['cited_ok']}/{jee_stats['total']} ({jee_stats['citation_accuracy']}%) | {icai_stats['cited_ok']}/{icai_stats['total']} ({icai_stats['citation_accuracy']}%) | {jee_stats['cited_ok'] + icai_stats['cited_ok']}/{jee_stats['total'] + icai_stats['total']} ({round((jee_stats['cited_ok'] + icai_stats['cited_ok']) / (jee_stats['total'] + icai_stats['total']) * 100, 1)}%) |",
        f"| **Page-Verified Quote Share** | {jee_stats['verified_quotes']}/{jee_stats['total']} ({jee_stats['verified_share']}%) | {icai_stats['verified_quotes']}/{icai_stats['total']} ({icai_stats['verified_share']}%) | {jee_stats['verified_quotes'] + icai_stats['verified_quotes']}/{jee_stats['total'] + icai_stats['total']} ({round((jee_stats['verified_quotes'] + icai_stats['verified_quotes']) / (jee_stats['total'] + icai_stats['total']) * 100, 1)}%) |",
        f"| **Out-of-Scope Refusals** | {jee_stats['refusals_correct']}/{jee_stats['refusals_total']} ({jee_stats['refusals_accuracy']}%) | {icai_stats['refusals_correct']}/{icai_stats['refusals_total']} ({icai_stats['refusals_accuracy']}%) | {jee_stats['refusals_correct'] + icai_stats['refusals_correct']}/{jee_stats['refusals_total'] + icai_stats['refusals_total']} ({round((jee_stats['refusals_correct'] + icai_stats['refusals_correct']) / (jee_stats['refusals_total'] + icai_stats['refusals_total']) * 100, 1)}%) |",
        f"| **Median Latency** | {jee_stats['median_latency']} s | {icai_stats['median_latency']} s | {round(statistics.median([r['latency'] for r in jee_stats['results'] + icai_stats['results']]), 2)} s |",
        f"| **P90 Latency** | {jee_stats['p90_latency']} s | {icai_stats['p90_latency']} s | {round(sorted([r['latency'] for r in jee_stats['results'] + icai_stats['results']])[int(math.ceil(0.9 * (jee_stats['total'] + icai_stats['total']))) - 1], 2)} s |",
        f"| **Cost per Answer (₹)** | ₹{jee_stats['avg_cost_inr']} | ₹{icai_stats['avg_cost_inr']} | ₹{round((jee_stats['avg_cost_inr'] * jee_stats['total'] + icai_stats['avg_cost_inr'] * icai_stats['total']) / (jee_stats['total'] + icai_stats['total']), 3)} |",
        "",
        "## 2. Comparison with Deep-Check (Gemini 4 Hydrogen)",
        "",
        "The table below compares the deployed fast-path (`gemini-3.8-flash` on rules JSON) with historical deep-check runs (`gemini-4-hydrogen` on full notification PDFs):",
        "",
        "| Evaluation Mode | Model & Modality | JEE Accuracy | JEE Citation | ICAI Accuracy | ICAI Citation | Typical Latency | Cost / Ans (₹) |",
        "|---|---|---|---|---|---|---|---|",
        f"| **Deployed App (Fast Path)** | Gemini 3.8 Flash (Rules JSON) | **{jee_stats['accuracy']}%** ({jee_stats['correct']}/{jee_stats['total']}) | **{jee_stats['citation_accuracy']}%** ({jee_stats['cited_ok']}/{jee_stats['total']}) | **{icai_stats['accuracy']}%** ({icai_stats['correct']}/{icai_stats['total']}) | **{icai_stats['citation_accuracy']}%** ({icai_stats['cited_ok']}/{icai_stats['total']}) | **{jee_stats['median_latency']} s** | **₹{round((jee_stats['avg_cost_inr'] * jee_stats['total'] + icai_stats['avg_cost_inr'] * icai_stats['total']) / (jee_stats['total'] + icai_stats['total']), 3)}** |",
        "| **Deep Check Path** | Gemini 4 Hydrogen (Rules + Full PDFs) | 86.7% (13/15) | 100.0% (15/15) | 100.0% (38/38) | 92.1% (35/38) | ~30–90 s | ~₹12–18 |",
        "",
        "## 3. Detailed Question Analysis & Failure Breakdown",
        ""
    ]
    
    # Section for Failed questions
    for stats in [jee_stats, icai_stats]:
        md_lines.append(f"### {stats['testset_filename']} Detailed Review")
        md_lines.append("")
        
        failed = [r for r in stats["results"] if not r["grade"].get("correct") or not r["grade"].get("cited_ok")]
        passed = [r for r in stats["results"] if r["grade"].get("correct") and r["grade"].get("cited_ok")]
        
        md_lines.append(f"- **Passed:** {len(passed)}/{stats['total']}")
        md_lines.append(f"- **Failed / Needs Review:** {len(failed)}/{stats['total']}")
        md_lines.append("")
        
        if failed:
            md_lines.append("#### Questions with Verdict or Citation Mismatches:")
            md_lines.append("")
            for r in failed:
                it = r["item"]
                g = r["grade"]
                app_res = r["app_response"]
                c = app_res.get("citation") or {}
                
                md_lines.append(f"##### [{it['id']}] {it['question']}")
                md_lines.append(f"- **Type:** `{it.get('type')}`")
                md_lines.append(f"- **Expected Verdict & Fact:** {it.get('expected')}")
                md_lines.append(f"- **Expected Source & Page:** {it.get('source')} (Page {it.get('page')}, alt: {it.get('alt_pages', [])})")
                md_lines.append(f"- **Actual Verdict:** `{app_res.get('verdict')}`")
                md_lines.append(f"- **Actual Explanation:** {app_res.get('explanation')}")
                md_lines.append(f"- **Actual Citation:** File `{c.get('file')}`, Page `{c.get('page')}`, Quote: \"{c.get('quote')}\" (verified={c.get('verified')})")
                md_lines.append(f"- **Judge Verdict:** Correct=`{g.get('correct')}`, Cited=`{g.get('cited_ok')}`")
                md_lines.append(f"- **Judge Reason:** {g.get('reason')}")
                md_lines.append("")
        else:
            md_lines.append("All questions in this set passed with 100% accuracy and valid citations!")
            md_lines.append("")

    # Full Question Table
    md_lines.append("## 4. Complete Item-by-Item Results Table")
    md_lines.append("")
    md_lines.append("| ID | Set | Type | Correct | Cited | Quote Verified | Latency (s) | Cost (₹) | Judge Note |")
    md_lines.append("|---|---|---|---|---|---|---|---|---|")
    
    for stats in [jee_stats, icai_stats]:
        for r in stats["results"]:
            it = r["item"]
            g = r["grade"]
            set_abbr = "JEE" if "jeemain" in stats["testset_filename"] else "ICAI"
            corr_mark = "✓" if g.get("correct") else "✕"
            cite_mark = "✓" if g.get("cited_ok") else "✕"
            ver_mark = "✓" if r["is_verified"] else "—"
            reason_clean = g.get("reason", "").replace("|", "/").replace("\n", " ")[:120]
            md_lines.append(
                f"| {it['id']} | {set_abbr} | `{it.get('type')}` | {corr_mark} | {cite_mark} | {ver_mark} | {r['latency']:.2f} | ₹{r['cost_inr']:.3f} | {reason_clean} |"
            )

    output_path = os.path.join(HERE, os.environ.get("SAARTHI_EVAL_OUT", "results_2026-11-20.md"))
    with open(output_path, "w", encoding="utf-8") as f:
        f.write("\n".join(md_lines))
        
    print(f"\nReport written to: {output_path}")
    print("\n" + "="*80)
    print("EVALUATION SUMMARY TABLE")
    print("="*80)
    for line in md_lines[7:18]:
        print(line)
    print("="*80)


if __name__ == "__main__":
    main()
