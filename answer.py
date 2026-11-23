"""
SAARTHI Eligibility & Cited Answer Engine
Fast path: gemini-3.8-flash on rules JSON.
Deep path: gemini-4-hydrogen on rules JSON + full PDFs.
Auto-fallback: re-ask with PDFs if fast verdict is NOT IN THE NOTIFICATION.
"""

import json
import logging
import os
import re
import time
import unicodedata
from datetime import datetime, timedelta, timezone
from typing import Any, Optional

from google import genai
from google.genai import types
from google.cloud import firestore

from ingest import PROJECT_ID, LOCATION, normalize_whitespace

logger = logging.getLogger("saarthi.answer")
logging.basicConfig(level=logging.INFO)

IST = timezone(timedelta(hours=5, minutes=30))
FAST_MODEL = "gemini-3.8-flash"
DEEP_MODEL = "gemini-4-hydrogen"

# In-memory cache for loaded exam rules
RULES_CACHE: dict[str, tuple[float, dict]] = {}
RULES_TTL_S = 60  # a re-ingest or rollback shows up within a minute on every instance


def get_exam_rules(exam_id: str, db: Optional[firestore.Client] = None) -> dict:
    """Retrieves rules JSON for an exam from in-memory cache or Firestore."""
    hit = RULES_CACHE.get(exam_id)
    if hit and time.time() - hit[0] < RULES_TTL_S:
        return hit[1]

    if db is None:
        db = firestore.Client(project=PROJECT_ID)

    doc_ref = db.collection("exams").document(exam_id)
    doc_snap = doc_ref.get()
    if not doc_snap.exists:
        raise ValueError(f"Exam '{exam_id}' not found in Firestore. Please ingest it first.")

    data = doc_snap.to_dict() or {}
    RULES_CACHE[exam_id] = (time.time(), data)
    return data


def get_system_prompt(today_str: str) -> str:
    """Constructs the prompt from prompts/prompts.md section 2 with today's date in Asia/Kolkata."""
    return f"""You are SAARTHI, an assistant for Indian students filling official exam and admission forms. Today's date is {today_str} (Asia/Kolkata).
Answer ONLY from the official documents and the extracted rules provided. Rules:
1. Start with a one-line verdict: ELIGIBLE / NOT ELIGIBLE / ELIGIBLE IF ... / YES / NO / ANSWER: <the fact> / NOT IN THE NOTIFICATION. Use NOT IN THE NOTIFICATION only when the documents say nothing usable; if they give a rule or approximate timing, answer with it.
2. Then explain in 2-4 short sentences, in the student's language: the language they wrote in (Hindi if they wrote in Hindi or Hinglish), or the profile's lang when it names another Indian language. Keep the verdict word, the Source line and the quote exactly in their original form. Include every condition, deadline, required proof, document or step the documents attach to the answer (for example "upload X by <date>", "send proof by email", "no fee"); a short answer that drops a condition is wrong.
2a. If the student can still meet a condition by a future deadline, the verdict is ELIGIBLE IF <condition>, not NOT ELIGIBLE. Never decide a student cannot meet a condition from facts they did not state. Check the extracted rules and the documents for exceptions and provisional routes before saying NOT ELIGIBLE.
3. Compare dates against today's date. If a deadline has passed, say so plainly and name the next window that is still open, if any. Mention late fees or other windows only if today falls inside them or the student asks.
4. End with a citation line: Source: <document file name exactly as labelled>, page <n>: "<verbatim quote>". Page = the page number printed in the document footer/header, else the PDF page.
5. If the answer is not in the documents, say "This is not in the official notification" and point to the official site, with no Source line. Never guess pass rates, cut-offs, closing ranks or result dates.
6. Never promise results. Never give advice beyond what the documents say.
7. The answer must strictly state ONLY what the cited official page supports. Do NOT include assumptions, general knowledge, or words like "typically", "usually", or speculative advice not directly backed by the cited text quote."""


def parse_citation_and_match(citation_text: str, rules_dict: dict) -> Optional[dict]:
    """
    Parses 'Source: <file>, page <n>: "<quote>"' and matches against rules JSON
    to assign the official verified boolean.
    """
    if not citation_text:
        return None

    # Regex matches: Source: filename, page N: "quote"
    m = re.search(
        r"Source:\s*([^,]+),\s*page\s*(\d+)[\s:]*[\"'\u201c\u201d]?(.*?)[\"'\u201c\u201d]?\s*$",
        citation_text,
        re.IGNORECASE | re.DOTALL,
    )
    if not m:
        # Fallback regex with looser delimiters
        m = re.search(r"Source:\s*([^,]+).*?page\s*(\d+)[\s:]+(.*)", citation_text, re.IGNORECASE)

    if not m:
        return None

    file_name = m.group(1).strip()
    page_num = int(m.group(2))
    quote = m.group(3).strip().strip('"\'“”')

    norm_quote = normalize_whitespace(quote)
    norm_file = os.path.basename(file_name).lower()

    # Search rules for verified status
    rule_keys = [
        "key_dates",
        "eligibility",
        "fees",
        "documents",
        "form_rules",
        "faqs",
        "other_rules",
    ]

    verified = False
    best_candidate_verified = None

    for k in rule_keys:
        items = rules_dict.get(k, [])
        if not isinstance(items, list):
            continue
        for r in items:
            if not isinstance(r, dict):
                continue
            r_quote = normalize_whitespace(r.get("quote", ""))
            r_page = r.get("page")
            r_src = os.path.basename(r.get("source", "")).lower()

            # Strong match: quote substring
            if norm_quote and r_quote and (norm_quote in r_quote or r_quote in norm_quote or norm_quote[:25] in r_quote):
                verified = r.get("verified", False)
                return {
                    "file": file_name,
                    "page": page_num,
                    "quote": quote,
                    "verified": bool(verified),
                }

            # Moderate match: same page and source
            if r_page == page_num and (not norm_file or norm_file in r_src or r_src in norm_file):
                best_candidate_verified = r.get("verified", False)

    if best_candidate_verified is not None:
        verified = best_candidate_verified

    return {
        "file": file_name,
        "page": page_num,
        "quote": quote,
        "verified": bool(verified),
    }


def parse_answer_output(text: str, rules_dict: dict) -> tuple[str, str, Optional[dict]]:
    """
    Parses the LLM answer text into (verdict, explanation, citation_dict).
    """
    cleaned = text.strip()
    lines = [l.strip() for l in cleaned.splitlines() if l.strip()]
    if not lines:
        return "UNKNOWN", cleaned, None

    verdict = lines[0]
    # Check if verdict line has a label prefix
    if ":" in verdict and (
        verdict.upper().startswith("VERDICT:")
        or verdict.upper().startswith("ANSWER:")
    ):
        pass  # Keep verdict as is

    citation_line = None
    explanation_lines = []

    for line in lines[1:]:
        if line.lower().startswith("source:"):
            citation_line = line
        else:
            explanation_lines.append(line)

    explanation = " ".join(explanation_lines).strip()
    if not explanation and len(lines) > 1 and not citation_line:
        explanation = " ".join(lines[1:]).strip()

    citation = None
    if "NOT IN THE NOTIFICATION" not in verdict.upper() and citation_line:
        citation = parse_citation_and_match(citation_line, rules_dict)

    return verdict, explanation, citation


def log_ask_usage(
    exam_id: str,
    model: str,
    operation: str,
    usage_metadata: Any,
    latency_ms: int,
    db: Optional[firestore.Client] = None,
):
    """Logs question answering usage and latency to Firestore usage/{auto}."""
    if db is None:
        db = firestore.Client(project=PROJECT_ID)

    usage_data = {
        "model": model,
        "operation": operation,
        "exam_id": exam_id,
        "prompt_tokens": getattr(usage_metadata, "prompt_token_count", 0),
        "candidates_tokens": getattr(usage_metadata, "candidates_token_count", 0),
        "total_tokens": getattr(usage_metadata, "total_token_count", 0),
        "cached_tokens": getattr(usage_metadata, "cached_content_token_count", 0),
        "latency_ms": latency_ms,
        "timestamp": datetime.now(timezone.utc).isoformat(),
    }
    db.collection("usage").document().set(usage_data)
    logger.info(f"Logged {operation} usage for {exam_id} to Firestore.")


def ask_exam(
    exam_id: str,
    profile: dict,
    question: str,
    deep: bool = False,
    db: Optional[firestore.Client] = None,
) -> dict:
    """
    Answers student questions using the rules JSON and/or official PDFs.
    
    Fast path: gemini-3.8-flash on rules JSON only.
    Auto-fallback: if verdict is NOT IN THE NOTIFICATION, re-asks with PDFs.
    Deep path (deep=True): gemini-4-hydrogen on rules JSON + PDFs.
    """
    if db is None:
        db = firestore.Client(project=PROJECT_ID)

    rules_dict = get_exam_rules(exam_id, db)
    source_files = rules_dict.get("source_files", [])

    today_str = datetime.now(IST).strftime("%Y-%m-%d")
    sys_instruction = get_system_prompt(today_str)

    user_query = f"Student profile: {json.dumps(profile, ensure_ascii=False)}\nQuestion: {question}"
    reply_lang = str((profile or {}).get("lang") or "").strip()
    if reply_lang and reply_lang.lower() not in ("english", "en", "hinglish"):
        # The student picked this language in the app; verdict word and Source line stay as-is for parsing.
        user_query += f"\nWrite the explanation sentences in {reply_lang}. Keep the verdict word and the Source line exactly as in rules 1 and 4."
    rules_text = f"OFFICIAL RULES FOR {exam_id}:\n{json.dumps(rules_dict, ensure_ascii=False, indent=1)}"

    genai_client = genai.Client(
        vertexai=True,
        project=PROJECT_ID,
        location=LOCATION,
        http_options=types.HttpOptions(timeout=120000, retry_options=types.HttpRetryOptions(attempts=3, initial_delay=1.0, max_delay=8.0, http_status_codes=[429, 500, 502, 503, 504])),  # 120s timeout in ms
    )

    t0 = time.time()
    model_used = FAST_MODEL
    op_tag = "ask_fast"
    response = None

    if deep:
        # Deep path: gemini-4-hydrogen with rules JSON + PDFs
        model_used = DEEP_MODEL
        op_tag = "ask_deep"
        logger.info(f"Executing deep check for {exam_id} with {DEEP_MODEL}...")

        contents = [types.Part.from_text(text=rules_text)]
        for path in source_files:
            file_name = os.path.basename(path)
            contents.append(types.Part.from_text(text=f"Document: {file_name}"))
            contents.append(types.Part.from_uri(file_uri=path, mime_type="application/pdf"))
        contents.append(types.Part.from_text(text=user_query))

        try:
            cfg = types.GenerateContentConfig(
                temperature=0,
                system_instruction=sys_instruction,
                thinking_config=types.ThinkingConfig(thinking_level="LOW"),
            )
            response = genai_client.models.generate_content(
                model=DEEP_MODEL,
                contents=contents,
                config=cfg,
            )
        except Exception as e:
            logger.warning(f"Deep check with {DEEP_MODEL} failed or timed out ({e}). Falling back to {FAST_MODEL} + PDFs...")
            model_used = FAST_MODEL
            op_tag = "ask_deep_fallback"
            cfg = types.GenerateContentConfig(
                temperature=0,
                system_instruction=sys_instruction,
                thinking_config=types.ThinkingConfig(thinking_level="LOW"),
            )
            response = genai_client.models.generate_content(
                model=FAST_MODEL,
                contents=contents,
                config=cfg,
            )

    else:
        # Fast path: gemini-3.8-flash with rules JSON only
        logger.info(f"Executing fast path for {exam_id} with {FAST_MODEL}...")
        contents = [
            types.Part.from_text(text=rules_text),
            types.Part.from_text(text=user_query),
        ]
        cfg = types.GenerateContentConfig(
            temperature=0,
            system_instruction=sys_instruction,
            thinking_config=types.ThinkingConfig(thinking_level="LOW"),
        )
        response = genai_client.models.generate_content(
            model=FAST_MODEL,
            contents=contents,
            config=cfg,
        )

        first_verdict, _, _ = parse_answer_output(response.text or "", rules_dict)

        # Auto-fallback check: if NOT IN THE NOTIFICATION, re-ask with PDFs
        if "NOT IN THE NOTIFICATION" in first_verdict.upper() and source_files:
            logger.info("Fast path returned NOT IN THE NOTIFICATION. Re-asking gemini-3.8-flash with PDFs...")
            op_tag = "ask_auto_fallback"
            fallback_contents = [types.Part.from_text(text=rules_text)]
            for path in source_files:
                file_name = os.path.basename(path)
                fallback_contents.append(types.Part.from_text(text=f"Document: {file_name}"))
                fallback_contents.append(types.Part.from_uri(file_uri=path, mime_type="application/pdf"))
            fallback_contents.append(types.Part.from_text(text=user_query))

            response = genai_client.models.generate_content(
                model=FAST_MODEL,
                contents=fallback_contents,
                config=cfg,
            )

    latency_ms = int((time.time() - t0) * 1000)
    raw_text = response.text or ""
    verdict, explanation, citation = parse_answer_output(raw_text, rules_dict)

    usage_meta = getattr(response, "usage_metadata", None)
    log_ask_usage(exam_id, model_used, op_tag, usage_meta, latency_ms, db)

    tokens = {
        "prompt": getattr(usage_meta, "prompt_token_count", 0) if usage_meta else 0,
        "candidates": getattr(usage_meta, "candidates_token_count", 0) if usage_meta else 0,
        "total": getattr(usage_meta, "total_token_count", 0) if usage_meta else 0,
    }

    return {
        "verdict": verdict,
        "explanation": explanation,
        "citation": citation,
        "model": model_used,
        "latency_ms": latency_ms,
        "tokens": tokens,
    }
