"""
SAARTHI Ingestion Engine
Ingests official notification PDFs into page-cited, verified rules JSON using Vertex AI Gemini 3.1 Pro.
"""

import io
import json
import logging
import os
import re
import time
import unicodedata
from datetime import datetime, timezone
from typing import Callable, Optional

from google import genai
from google.genai import types
from google.cloud import firestore, storage
import pypdf

logger = logging.getLogger("saarthi.ingest")
logging.basicConfig(level=logging.INFO)

PROJECT_ID = "saarthi-buildathon-2026"
LOCATION = "global"
MODEL_NAME = "gemini-3.1-pro-preview"

# Exact JSON schema dict matching prompts/prompts.md section 1
RESPONSE_SCHEMA = {
    "type": "OBJECT",
    "properties": {
        "body": {"type": "STRING"},
        "exam": {"type": "STRING"},
        "session": {"type": "STRING"},
        "official_site": {"type": "STRING", "nullable": True},
        "key_dates": {
            "type": "ARRAY",
            "items": {
                "type": "OBJECT",
                "properties": {
                    "source": {"type": "STRING"},
                    "event": {"type": "STRING"},
                    "start": {"type": "STRING", "nullable": True},
                    "end": {"type": "STRING", "nullable": True},
                    "time": {"type": "STRING", "nullable": True},
                    "kind": {
                        "type": "STRING",
                        "enum": [
                            "apply",
                            "fee",
                            "late_fee",
                            "correction",
                            "admit_card",
                            "exam",
                            "result",
                            "other",
                        ],
                    },
                    "page": {"type": "INTEGER"},
                    "quote": {"type": "STRING"},
                },
                "required": ["event", "page", "quote"],
            },
        },
        "eligibility": {
            "type": "ARRAY",
            "items": {
                "type": "OBJECT",
                "properties": {
                    "source": {"type": "STRING"},
                    "rule": {"type": "STRING"},
                    "kind": {
                        "type": "STRING",
                        "enum": [
                            "age",
                            "qualification",
                            "year_of_passing",
                            "registration_cutoff",
                            "attempts",
                            "nationality",
                            "category_relaxation",
                            "other",
                        ],
                    },
                    "page": {"type": "INTEGER"},
                    "quote": {"type": "STRING"},
                },
                "required": ["rule", "page", "quote"],
            },
        },
        "fees": {
            "type": "ARRAY",
            "items": {
                "type": "OBJECT",
                "properties": {
                    "source": {"type": "STRING"},
                    "category": {"type": "STRING"},
                    "item": {"type": "STRING"},
                    "amount_inr": {"type": "NUMBER", "nullable": True},
                    "note": {"type": "STRING", "nullable": True},
                    "page": {"type": "INTEGER"},
                    "quote": {"type": "STRING"},
                },
                "required": ["category", "item", "page", "quote"],
            },
        },
        "documents": {
            "type": "ARRAY",
            "items": {
                "type": "OBJECT",
                "properties": {
                    "source": {"type": "STRING"},
                    "doc": {
                        "type": "STRING",
                        "enum": [
                            "photo",
                            "live_photo",
                            "signature",
                            "marksheet",
                            "certificate",
                            "id_proof",
                            "other",
                        ],
                    },
                    "format": {"type": "STRING", "nullable": True},
                    "min_kb": {"type": "NUMBER", "nullable": True},
                    "max_kb": {"type": "NUMBER", "nullable": True},
                    "visual_rules": {
                        "type": "ARRAY",
                        "items": {"type": "STRING"},
                    },
                    "page": {"type": "INTEGER"},
                    "quote": {"type": "STRING"},
                },
                "required": ["doc", "page", "quote"],
            },
        },
        "form_rules": {
            "type": "ARRAY",
            "items": {
                "type": "OBJECT",
                "properties": {
                    "source": {"type": "STRING"},
                    "rule": {"type": "STRING"},
                    "kind": {
                        "type": "STRING",
                        "enum": [
                            "name_as_on",
                            "multiple_forms",
                            "correctable_field",
                            "non_correctable_field",
                            "other",
                        ],
                    },
                    "page": {"type": "INTEGER"},
                    "quote": {"type": "STRING"},
                },
                "required": ["rule", "page", "quote"],
            },
        },
        "exam_schedule": {
            "type": "ARRAY",
            "items": {
                "type": "OBJECT",
                "properties": {
                    "source": {"type": "STRING"},
                    "paper": {"type": "STRING"},
                    "date": {"type": "STRING", "nullable": True},
                    "time": {"type": "STRING", "nullable": True},
                    "page": {"type": "INTEGER"},
                },
                "required": ["paper", "page"],
            },
        },
        "faqs": {
            "type": "ARRAY",
            "items": {
                "type": "OBJECT",
                "properties": {
                    "source": {"type": "STRING"},
                    "question": {"type": "STRING"},
                    "answer": {"type": "STRING"},
                    "page": {"type": "INTEGER"},
                    "quote": {"type": "STRING"},
                },
                "required": ["question", "answer", "page", "quote"],
            },
        },
        "other_rules": {
            "type": "ARRAY",
            "items": {
                "type": "OBJECT",
                "properties": {
                    "source": {"type": "STRING"},
                    "rule": {"type": "STRING"},
                    "topic": {"type": "STRING"},
                    "page": {"type": "INTEGER"},
                    "quote": {"type": "STRING"},
                },
                "required": ["rule", "topic", "page", "quote"],
            },
        },
    },
    "required": [
        "body",
        "exam",
        "session",
        "key_dates",
        "eligibility",
        "fees",
        "documents",
        "form_rules",
        "faqs",
        "other_rules",
    ],
}

SYSTEM_INSTRUCTION = """You convert an official Indian notification (exam, admission, recruitment) into structured rules for SAARTHI.
Read ONLY the attached PDF(s). Never use outside knowledge.
Where multiple documents or notices are attached, if any dates, fees, or rules conflict between documents, the later-dated notice or public notice wins and supersedes the earlier dates/rules (e.g. extension or revised schedules replace the original schedule in the information bulletin).
Every rule must carry the PDF page number (the page of the PDF file, starting at 1) and a verbatim quote under 40 words copied exactly from that page.
The quote must be ONE contiguous span copied exactly from the PDF. In a table, quote only the cell text (e.g. "16 October 2026 to 24 November 2026"), never row label + cell joined together.
If something is not in the PDF, use null or an empty list. Never guess.
Dates as YYYY-MM-DD; keep the time (e.g. "23:50") when the PDF gives one.
List every field the PDF says can or cannot be corrected later.
Set "source" on every rule to the exact file name of the PDF the quote comes from.
If a PDF is an FAQ, add EVERY question and answer to "faqs". Put any other rule that changes what a student must do
(duplicate forms and what to do if you made one, helplines, ID or name rules, exam-day rules, reservations) in "other_rules". Always include the remedy when the PDF gives one for a mistake. Completeness matters more than brevity."""


def normalize_whitespace(text: str) -> str:
    """Normalizes whitespace and standardizes unicode punctuation for quote matching."""
    if not text:
        return ""
    text = unicodedata.normalize("NFKD", text)
    # Standardize common unicode quotes and hyphens
    text = re.sub(r"[\u2018\u2019\u201c\u201d'\"`]", "", text)
    text = re.sub(r"[\u2013\u2014\-]", "-", text)
    # Collapse all whitespace sequences into a single space
    return re.sub(r"\s+", " ", text).strip().lower()


def download_gcs_pdf(gcs_uri: str, storage_client: Optional[storage.Client] = None) -> bytes:
    """Downloads PDF bytes from GCS uri, with local fallback if file exists locally."""
    filename = os.path.basename(gcs_uri)
    # Check local data folder dynamically as fallback/cache
    if os.path.exists("data"):
        for root, _, files in os.walk("data"):
            if filename in files:
                local_path = os.path.join(root, filename)
                logger.info(f"Using local cached copy for {filename} from {local_path}")
                with open(local_path, "rb") as f:
                    return f.read()

    if storage_client is None:
        storage_client = storage.Client(project=PROJECT_ID)

    if not gcs_uri.startswith("gs://"):
        raise ValueError(f"Invalid GCS URI: {gcs_uri}")

    path_without_gs = gcs_uri[5:]
    bucket_name, blob_name = path_without_gs.split("/", 1)
    bucket = storage_client.bucket(bucket_name)
    blob = bucket.blob(blob_name)
    logger.info(f"Downloading {gcs_uri} from Cloud Storage...")
    return blob.download_as_bytes()


def extract_pages_from_pdf_bytes(pdf_bytes: bytes) -> list[str]:
    """Extracts text per page (0-indexed list) using pypdf."""
    reader = pypdf.PdfReader(io.BytesIO(pdf_bytes))
    pages = []
    for page in reader.pages:
        text = page.extract_text() or ""
        pages.append(normalize_whitespace(text))
    return pages


def verify_rule_quote(
    quote: str,
    page_num: int,
    pdf_pages_map: dict[str, list[str]],
    source_filename: Optional[str] = None,
    event_label: Optional[str] = None,
) -> tuple[bool, Optional[str]]:
    """
    Checks whether the whitespace-normalized quote appears on page, page-1, or page+1
    in the cited PDF. If source_filename is missing or invalid, checks all loaded PDFs.
    Returns (verified: bool, verified_by: Optional[str]) where verified_by is 'exact', 'cell', or None.
    """
    norm_quote = normalize_whitespace(quote)
    if not norm_quote:
        return False, None

    candidates_lists = []
    if source_filename and source_filename in pdf_pages_map:
        candidates_lists.append(pdf_pages_map[source_filename])
    else:
        # Check all available PDFs if source not specified or unmatched
        candidates_lists.extend(pdf_pages_map.values())

    p = page_num - 1  # 0-indexed page

    # 1. Exact match check
    for pages in candidates_lists:
        for check_p in [p, p - 1, p + 1]:
            if 0 <= check_p < len(pages):
                page_text = pages[check_p]
                if norm_quote in page_text:
                    return True, "exact"
                # If quote contains ellipsis '...', check prefix or suffix
                if "..." in quote:
                    parts = [normalize_whitespace(pt) for pt in quote.split("...") if normalize_whitespace(pt)]
                    if parts and all(pt in page_text for pt in parts):
                        return True, "exact"

    # 2. Verifier fallback: if the exact quote isn't found, split the quote on the event label
    # and accept it only if the date/value part appears verbatim on the cited page (±1).
    # Record verified_by = "cell".
    candidate_parts = []
    if event_label:
        norm_label = normalize_whitespace(event_label)
        if norm_label and norm_label in norm_quote:
            rem = norm_quote.split(norm_label, 1)[1].strip(" :-\t;,")
            if rem and len(rem) >= 4:
                candidate_parts.append(rem)
        elif norm_label:
            parts = re.split(re.escape(norm_label), norm_quote, flags=re.IGNORECASE)
            if len(parts) > 1:
                rem = parts[-1].strip(" :-\t;,")
                if rem and len(rem) >= 4:
                    candidate_parts.append(rem)

    # Also check if quote contains date/value range pattern
    date_range_match = re.search(
        r"\b(?:\d{1,2}(?:st|nd|rd|th)?\s+[a-z]+\s+\d{4}|\d{1,2}[./-]\d{1,2}[./-]\d{2,4}).*",
        norm_quote,
        re.IGNORECASE,
    )
    if date_range_match:
        d_val = date_range_match.group(0).strip(" :-\t;,")
        if d_val and len(d_val) >= 4 and d_val not in candidate_parts:
            candidate_parts.append(d_val)

    for val in candidate_parts:
        for pages in candidates_lists:
            for check_p in [p, p - 1, p + 1]:
                if 0 <= check_p < len(pages):
                    page_text = pages[check_p]
                    if val in page_text:
                        return True, "cell"

    return False, None


def verify_all_rules(rules: dict, pdf_pages_map: dict[str, list[str]]) -> tuple[dict, int, int]:
    """
    Iterates through all rule categories in rules dict, verifies quotes,
    sets verified=True/False, verified_by="exact"|"cell"|None, and counts total and verified rules.
    """
    rule_keys = [
        "key_dates",
        "eligibility",
        "fees",
        "documents",
        "form_rules",
        "faqs",
        "other_rules",
    ]

    total_rules = 0
    verified_count = 0

    for key in rule_keys:
        items = rules.get(key, [])
        if not isinstance(items, list):
            continue
        for item in items:
            if not isinstance(item, dict):
                continue
            if "quote" in item and item["quote"]:
                total_rules += 1
                page_num = item.get("page", 1)
                source_file = item.get("source")
                label = (
                    item.get("event")
                    or item.get("rule")
                    or item.get("item")
                    or item.get("category")
                    or item.get("topic")
                    or ""
                )
                is_ver, ver_by = verify_rule_quote(item["quote"], page_num, pdf_pages_map, source_file, label)
                item["verified"] = is_ver
                item["verified_by"] = ver_by
                if is_ver:
                    verified_count += 1
            else:
                item["verified"] = False
                item["verified_by"] = None

    return rules, total_rules, verified_count


def save_exam_to_firestore(
    exam_id: str,
    rules: dict,
    source_files: list[str],
    total_rules: int,
    verified_count: int,
    db: Optional[firestore.Client] = None,
    version: Optional[int] = None,
) -> int:
    """
    Saves rules to Firestore exams/{exam_id}, archiving previous version
    to exams/{exam_id}/versions/{v}.
    Returns the new version number.
    """
    if db is None:
        db = firestore.Client(project=PROJECT_ID)

    doc_ref = db.collection("exams").document(exam_id)
    doc_snap = doc_ref.get()

    prev_version = 0
    if doc_snap.exists:
        old_data = doc_snap.to_dict() or {}
        prev_version = old_data.get("version", 0)
        # Archive to exams/{exam_id}/versions/{n} if not already archived
        if prev_version > 0 and (version is None or version != prev_version):
            doc_ref.collection("versions").document(str(prev_version)).set(old_data)
            logger.info(f"Archived exams/{exam_id} version {prev_version} to subcollection.")

    new_version = version if version is not None else (prev_version + 1)
    now_iso = datetime.now(timezone.utc).isoformat()
    verified_ratio = round(verified_count / total_rules, 4) if total_rules > 0 else 0.0

    carry = {}
    if doc_snap.exists:
        # Keep fields set outside the rules pass (official site link); the form schema belongs to the old PDFs.
        carry = {k: old_data[k] for k in ("official_site", "display_name") if old_data.get(k) and not rules.get(k)}
    payload = {
        **rules,
        **carry,
        "version": new_version,
        "source_files": source_files,
        "ingested_at": now_iso,
        "rule_count": total_rules,
        "verified_count": verified_count,
        "verified_ratio": verified_ratio,
    }

    doc_ref.set(payload)
    logger.info(f"Saved exams/{exam_id} version {new_version} ({verified_count}/{total_rules} verified).")
    return new_version


def log_ingest_usage(
    exam_id: str,
    usage_metadata,
    latency_seconds: float,
    db: Optional[firestore.Client] = None,
):
    """Logs token usage, model, and latency to Firestore usage/{auto}."""
    if db is None:
        db = firestore.Client(project=PROJECT_ID)

    usage_data = {
        "model": MODEL_NAME,
        "operation": "ingest",
        "exam_id": exam_id,
        "prompt_tokens": getattr(usage_metadata, "prompt_token_count", 0),
        "candidates_tokens": getattr(usage_metadata, "candidates_token_count", 0),
        "total_tokens": getattr(usage_metadata, "total_token_count", 0),
        "cached_tokens": getattr(usage_metadata, "cached_content_token_count", 0),
        "latency_seconds": round(latency_seconds, 2),
        "timestamp": datetime.now(timezone.utc).isoformat(),
    }
    db.collection("usage").document().set(usage_data)
    logger.info(f"Logged ingest usage for {exam_id} to Firestore.")


def ingest_exam(
    exam_id: str,
    body: str,
    session: str,
    gcs_paths: list[str],
    progress_callback: Optional[Callable[[str, int, int, float, Optional[str]], None]] = None,
    version: Optional[int] = None,
) -> dict:
    """
    Full ingest pipeline:
    1. Call gemini-3.1-pro-preview with PDFs and schema.
    2. Download PDFs from GCS and extract text.
    3. Verify quotes on cited page +/- 1.
    4. Save to Firestore exams/{exam_id} with versioning.
    5. Log token usage.
    """
    start_time = time.time()

    def update_progress(status: str, rule_count: int = 0, verified_count: int = 0, error: Optional[str] = None):
        elapsed = round(time.time() - start_time, 2)
        if progress_callback:
            progress_callback(status, rule_count, verified_count, elapsed, error)

    try:
        update_progress("reading")

        # Step 1: Initialize clients
        genai_client = genai.Client(
            vertexai=True,
            project=PROJECT_ID,
            location=LOCATION,
            http_options=types.HttpOptions(timeout=900000),
        )
        storage_client = storage.Client(project=PROJECT_ID)
        firestore_client = firestore.Client(project=PROJECT_ID)

        # Build contents: Each PDF preceded by "Document: <file name>"
        contents = []
        for gcs_path in gcs_paths:
            file_name = os.path.basename(gcs_path)
            contents.append(types.Part.from_text(text=f"Document: {file_name}"))
            contents.append(types.Part.from_uri(file_uri=gcs_path, mime_type="application/pdf"))

        user_prompt = (
            f"Document(s) for {body} {exam_id} {session}. Extract all rules. "
            f"IMPORTANT: Where multiple documents or notices are attached, if any dates, fees, or rules conflict between documents, "
            f"the later-dated notice or public notice overrides and replaces earlier schedules (e.g. extension of registration/application dates replaces the dates in the information bulletin). "
            f"CRITICAL QUOTE RULE: The quote must be ONE contiguous span copied exactly from the PDF. In a table, quote only the cell text (e.g. '16 October 2026 to 24 November 2026'), never row label + cell joined together."
        )
        contents.append(user_prompt)

        logger.info(f"Calling {MODEL_NAME} for {exam_id} ({len(gcs_paths)} PDFs)...")
        gen_config = types.GenerateContentConfig(
            temperature=0,
            system_instruction=SYSTEM_INSTRUCTION,
            response_mime_type="application/json",
            response_schema=RESPONSE_SCHEMA,
        )

        response = genai_client.models.generate_content(
            model=MODEL_NAME,
            contents=contents,
            config=gen_config,
        )

        raw_text = response.text
        rules_dict = json.loads(raw_text)

        update_progress("verifying")

        # Step 2: Download PDFs and extract text for verification
        pdf_pages_map = {}
        for gcs_path in gcs_paths:
            file_name = os.path.basename(gcs_path)
            pdf_bytes = download_gcs_pdf(gcs_path, storage_client)
            pages = extract_pages_from_pdf_bytes(pdf_bytes)
            pdf_pages_map[file_name] = pages
            logger.info(f"Extracted {len(pages)} pages from {file_name}")

        # Step 3: Verify quotes
        rules_dict, total_rules, verified_count = verify_all_rules(rules_dict, pdf_pages_map)

        # Step 4: Persist in Firestore with versioning
        new_version = save_exam_to_firestore(
            exam_id=exam_id,
            rules=rules_dict,
            source_files=gcs_paths,
            total_rules=total_rules,
            verified_count=verified_count,
            db=firestore_client,
            version=version,
        )

        # Step 5: Log usage metadata
        duration = time.time() - start_time
        if hasattr(response, "usage_metadata") and response.usage_metadata:
            log_ingest_usage(exam_id, response.usage_metadata, duration, firestore_client)

        update_progress("done", rule_count=total_rules, verified_count=verified_count)

        return {
            "exam_id": exam_id,
            "version": new_version,
            "total_rules": total_rules,
            "verified_count": verified_count,
            "seconds": round(duration, 2),
            "rules": rules_dict,
        }

    except Exception as e:
        logger.exception(f"Ingest failed for {exam_id}: {e}")
        update_progress("error", error=str(e))
        raise
