"""
SAARTHI Catalog & Stats Service
Handles:
1. Loading and retrieving catalog entries from Firestore collection "catalog".
2. Grouping by "Exams" and "Government jobs".
3. Determining live badge status:
   - "ready" (if exams/{id} exists in Firestore)
   - "auto" (Available - fetch "auto")
   - "manual_upload" (Upload needed - fetch "manual_upload")
   - "none" (Not released - fetch "none")
4. On-demand ingestion for catalog entries (POST /api/catalog/{id}/ingest):
   - Strict HTTPS certificate verification ON.
   - If download or cert fails, marks entry in Firestore as "manual_upload" and raises clear error.
   - Uploads to gs://saarthi-buildathon-2026-docs/<id>/
   - Runs background ingest job with exam_id = catalog_id.
5. Stats aggregation (GET /api/stats):
   - Ready exams count vs Catalog total count.
   - Total rules and verified rules share %.
   - Usage statistics from Firestore "usage":
     - Answers served, median latency, average tokens per answer.
     - Cost in INR per answer with configurable pricing constants.
"""

import json
import logging
import os
import re
import ssl
import statistics
import time
import urllib.parse
import urllib.request
import uuid
from typing import Any, Optional

from google.cloud import firestore, storage

from ingest import PROJECT_ID, ingest_exam

logger = logging.getLogger("saarthi.catalog")

BUCKET_NAME = "saarthi-buildathon-2026-docs"

# Pricing constants per user specification
FLASH_INPUT_PRICE_PER_M = 0.75   # $0.75 per 1M input tokens (Vertex intro price)
FLASH_OUTPUT_PRICE_PER_M = 3.00  # $3.00 per 1M output tokens (Vertex pricing)
USD_TO_INR = 88.0                # USD -> INR exchange rate

# Cache for ready exam IDs
_READY_EXAMS_CACHE: set[str] = set()
_LAST_CACHE_UPDATE: float = 0.0
_CACHE_TTL = 15.0  # seconds


def get_ready_exam_ids(db: Optional[firestore.Client] = None, force_refresh: bool = False) -> set[str]:
    """Returns set of all exam IDs that currently exist in Firestore exams collection."""
    global _READY_EXAMS_CACHE, _LAST_CACHE_UPDATE
    now = time.time()
    if not force_refresh and _READY_EXAMS_CACHE and (now - _LAST_CACHE_UPDATE < _CACHE_TTL):
        return _READY_EXAMS_CACHE

    if db is None:
        db = firestore.Client(project=PROJECT_ID)

    docs = db.collection("exams").stream()
    ids = {d.id for d in docs}
    _READY_EXAMS_CACHE = ids
    _LAST_CACHE_UPDATE = now
    return ids


_META_PATH = os.path.join(os.path.dirname(__file__), "config", "catalog_meta.json")
_META_CACHE: dict = {}


def get_catalog_meta() -> dict:
    """Groups, usual minimum qualification and similar options (config/catalog_meta.json). Guidance only."""
    if not _META_CACHE:
        try:
            with open(_META_PATH, encoding="utf-8") as fh:
                _META_CACHE.update(json.load(fh))
        except Exception as e:  # the catalog still works without it
            logger.warning(f"catalog_meta.json not loaded: {e}")
    return _META_CACHE


def get_catalog_entries(db: Optional[firestore.Client] = None) -> list[dict]:
    """
    Returns all catalog entries with live computed badges:
    - ready: an exams/{id} doc exists
    - auto: fetch == "auto"
    - manual_upload: fetch == "manual_upload"
    - none: fetch == "none"
    """
    if db is None:
        db = firestore.Client(project=PROJECT_ID)

    ready_ids = get_ready_exam_ids(db)
    docs = db.collection("catalog").stream()
    entries = []

    for d in docs:
        item = d.to_dict() or {}
        item["id"] = d.id
        eid = d.id

        if eid in ready_ids:
            item["badge"] = "ready"
            item["badge_label"] = "Ready"
        else:
            fetch_val = item.get("fetch", "none")
            if fetch_val == "auto":
                item["badge"] = "auto"
                item["badge_label"] = "Available"
            elif fetch_val == "manual_upload":
                item["badge"] = "manual_upload"
                item["badge_label"] = "Upload needed"
            else:
                item["badge"] = "none"
                item["badge_label"] = "Not released"

        meta = get_catalog_meta().get("items", {}).get(eid)
        if meta:
            item["guide"] = meta
        entries.append(item)

    # Sort: ready first, then auto, then manual_upload, then none; then by name
    badge_order = {"ready": 0, "auto": 1, "manual_upload": 2, "none": 3}
    entries.sort(key=lambda x: (badge_order.get(x.get("badge", "none"), 4), x.get("name", "")))
    return entries


def get_grouped_catalog(db: Optional[firestore.Client] = None) -> dict:
    """Returns catalog grouped into 'Exams' and 'Government jobs'."""
    entries = get_catalog_entries(db)
    exams_group = []
    jobs_group = []

    for e in entries:
        category = e.get("category", "exam")
        if category == "job":
            jobs_group.append(e)
        else:
            exams_group.append(e)

    return {
        "exams": exams_group,
        "jobs": jobs_group,
        "total": len(entries),
        "ready_count": sum(1 for e in entries if e.get("badge") == "ready"),
        "groups": get_catalog_meta().get("groups", {}),
        "group_order": get_catalog_meta().get("order", []),
    }


def download_file_strict_ssl(url: str, timeout: int = 120) -> bytes:
    """
    Downloads file from URL with standard HTTPS certificate verification ON.
    Never disables SSL/TLS certificate verification.
    """
    ctx = ssl.create_default_context()
    req = urllib.request.Request(
        url,
        headers={
            "User-Agent": (
                "Mozilla/5.0 (Windows NT 10.0; Win64; x64) "
                "AppleWebKit/537.36 (KHTML, like Gecko) "
                "Chrome/120.0.0.0 Safari/537.36"
            ),
            "Accept": "application/pdf,*/*",
        },
    )
    with urllib.request.urlopen(req, context=ctx, timeout=timeout) as resp:
        return resp.read()


def ingest_catalog_item(
    catalog_id: str,
    jobs_registry: dict,
    db: Optional[firestore.Client] = None,
    storage_client: Optional[storage.Client] = None,
) -> str:
    """
    Downloads notification_url and updates with strict HTTPS certificate verification,
    uploads to Cloud Storage gs://saarthi-buildathon-2026-docs/<id>/,
    and runs the background ingest job.
    """
    if catalog_id == "apdsc2026":
        raise ValueError("apdsc2026 is reserved for the live on-stage demo and cannot be ingested automatically.")

    if db is None:
        db = firestore.Client(project=PROJECT_ID)
    if storage_client is None:
        storage_client = storage.Client(project=PROJECT_ID)

    doc_ref = db.collection("catalog").document(catalog_id)
    doc_snap = doc_ref.get()
    if not doc_snap.exists:
        raise ValueError(f"Catalog entry '{catalog_id}' not found.")

    item = doc_snap.to_dict() or {}
    notif_url = item.get("notification_url")
    if not notif_url:
        raise ValueError(f"Catalog entry '{catalog_id}' has no notification_url.")

    job_id = str(uuid.uuid4())
    jobs_registry[job_id] = {
        "job_id": job_id,
        "exam_id": catalog_id,
        "status": "downloading",
        "rule_count": 0,
        "verified_count": 0,
        "seconds": 0.0,
        "error": None,
        "created_at": time.time(),
    }

    urls_to_fetch = [notif_url]
    for upd in item.get("updates", []):
        if isinstance(upd, dict) and upd.get("url"):
            urls_to_fetch.append(upd["url"])

    # Ingest background worker
    def progress_callback(status: str, rule_count: int, verified_count: int, seconds: float, error: Optional[str] = None):
        if job_id in jobs_registry:
            jobs_registry[job_id]["status"] = status
            jobs_registry[job_id]["rule_count"] = rule_count
            jobs_registry[job_id]["verified_count"] = verified_count
            jobs_registry[job_id]["seconds"] = seconds
            jobs_registry[job_id]["error"] = error

    def run_worker():
        downloaded_files = []
        bucket = storage_client.bucket(BUCKET_NAME)
        start_time = time.time()
        try:
            for idx, url in enumerate(urls_to_fetch):
                parsed = urllib.parse.urlparse(url)
                filename = os.path.basename(parsed.path) or f"{catalog_id}_notice_{idx+1}.pdf"
                if not filename.lower().endswith(".pdf"):
                    filename += ".pdf"

                logger.info(f"Downloading {url} with strict HTTPS verification...")
                pdf_bytes = download_file_strict_ssl(url)
                gcs_blob_name = f"{catalog_id}/{filename}"
                blob = bucket.blob(gcs_blob_name)
                blob.upload_from_string(pdf_bytes, content_type="application/pdf")
                gcs_uri = f"gs://{BUCKET_NAME}/{gcs_blob_name}"
                downloaded_files.append(gcs_uri)
                logger.info(f"Uploaded {filename} to {gcs_uri} ({len(pdf_bytes)} bytes)")
        except Exception as e:
            logger.exception(f"Strict SSL download failed for {catalog_id} at {url}: {e}")
            # Switch entry in catalog to manual_upload per requirement
            try:
                doc_ref.update({
                    "fetch": "manual_upload",
                    "notes": f"Automated download failed ({e}). Please upload PDF manually.",
                })
            except Exception as fe:
                logger.warning(f"Failed to update catalog entry {catalog_id}: {fe}")
            jobs_registry[job_id]["status"] = "error"
            jobs_registry[job_id]["error"] = f"Download or SSL certificate verification failed: {e}"
            return

        try:
            logger.info(f"Running ingest for {catalog_id} with {len(downloaded_files)} PDFs...")
            ingest_exam(
                exam_id=catalog_id,
                body=item.get("body", catalog_id),
                session=item.get("cycle", "2027"),
                gcs_paths=downloaded_files,
                progress_callback=progress_callback,
            )
            # Refresh ready cache
            get_ready_exam_ids(db, force_refresh=True)
        except Exception as err:
            logger.exception(f"Background ingest failed for {catalog_id}: {err}")
            jobs_registry[job_id]["status"] = "error"
            jobs_registry[job_id]["error"] = str(err)

    import threading
    t = threading.Thread(target=run_worker, daemon=True)
    t.start()

    return job_id


def get_system_stats(db: Optional[firestore.Client] = None) -> dict:
    """
    Computes system stats:
    - Exams Ready vs Catalog Total
    - Total rules and verified share %
    - Usage stats: answers served, median latency, average tokens, ₹ per answer
    """
    if db is None:
        db = firestore.Client(project=PROJECT_ID)

    catalog_docs = list(db.collection("catalog").stream())
    catalog_total = len(catalog_docs)

    exams_docs = list(db.collection("exams").stream())
    ready_count = len(exams_docs)

    total_rules = 0
    verified_rules = 0
    for doc in exams_docs:
        d = doc.to_dict() or {}
        rc = d.get("rule_count", 0)
        vc = d.get("verified_count", 0)
        total_rules += rc
        verified_rules += vc

    verified_share = round((verified_rules / total_rules * 100), 1) if total_rules > 0 else 0.0

    # Query usage telemetry
    usage_docs = list(db.collection("usage").stream())
    ask_records = []
    voice_records = []

    for u in usage_docs:
        d = u.to_dict() or {}
        op = d.get("operation")
        if not op and d.get("kind"):  # autofill / eligibility / form-schema calls log "kind"; they are not answers
            continue
        if op == "voice":
            voice_records.append(d)
        elif op in ("ask", "ask_deep", "answer") or ("question" in d) or (op not in ("ingest", "doc_check")):
            ask_records.append(d)

    answers_served = len(ask_records)
    voice_sessions_count = len(voice_records)
    latencies = []
    total_tokens = 0
    total_cost_usd = 0.0

    for r in ask_records:
        lat = r.get("latency_seconds")
        if lat is None and "latency_ms" in r:
            lat = r.get("latency_ms", 0) / 1000.0
        if lat is not None and lat > 0:
            latencies.append(lat)

        p_tok = r.get("prompt_tokens", 0)
        c_tok = r.get("candidates_tokens", 0)
        t_tok = r.get("total_tokens", p_tok + c_tok)
        total_tokens += t_tok

        cost_usd = (p_tok * FLASH_INPUT_PRICE_PER_M / 1_000_000) + (c_tok * FLASH_OUTPUT_PRICE_PER_M / 1_000_000)
        total_cost_usd += cost_usd

    median_latency = round(statistics.median(latencies), 2) if latencies else 0.0
    avg_tokens = round(total_tokens / answers_served, 1) if answers_served else 0.0
    total_cost_inr = total_cost_usd * USD_TO_INR
    cost_per_answer_inr = round(total_cost_inr / answers_served, 3) if answers_served else 0.0

    return {
        "exams_ready": ready_count,
        "catalog_total": catalog_total,
        "total_rules": total_rules,
        "verified_rules": verified_rules,
        "verified_share_percent": verified_share,
        "answers_served": answers_served,
        "voice_sessions": voice_sessions_count,
        "median_latency_seconds": median_latency,
        "average_tokens_per_answer": avg_tokens,
        "cost_per_answer_inr": cost_per_answer_inr,
        "pricing_constants": {
            "gemini_3_8_flash_input_per_m": FLASH_INPUT_PRICE_PER_M,
            "gemini_3_8_flash_output_per_m": FLASH_OUTPUT_PRICE_PER_M,
            "usd_to_inr": USD_TO_INR,
        },
    }
