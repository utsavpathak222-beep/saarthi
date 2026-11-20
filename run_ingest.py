"""
SAARTHI Batch Ingestion Runner
Reads data/catalog.json, downloads notification PDFs for target exams,
uploads them to gs://saarthi-buildathon-2026-docs/<body>/<id>/,
and executes the ingest engine sequentially with Vertex AI Gemini 3.1 Pro & pypdf verification.
"""

import json
import logging
import os
import ssl
import sys
import time
import urllib.parse
import urllib.request
from typing import Optional

from google.cloud import storage

from ingest import PROJECT_ID, ingest_exam

logging.basicConfig(level=logging.INFO, format="%(asctime)s [%(levelname)s] %(message)s")
logger = logging.getLogger("saarthi.run_ingest")

BUCKET_NAME = "saarthi-buildathon-2026-docs"

TARGET_EXAM_IDS = [
    "xlri_xat2027",
    "nta_niftee2027",
    "asrb_t3t4_2026",
    "upsc_advt13_2026",
]

# Explicit blacklist
EXCLUDED_EXAM_IDS = {"apdsc2026"}

FILENAME_OVERRIDES = {
    "xlri_xat2027": "xat-bulletin-2027.pdf",
    "nta_niftee2027": "NTA_NIFTEE2027_InformationBulletin.pdf",
    "asrb_t3t4_2026": "ASRB_ICAR_T3T4_2026_Notification.pdf",
    "upsc_advt13_2026": "AdvtNo-13-2026-Engl-131126_0.pdf",
}


def progress_cb(status: str, rule_count: int, verified_count: int, seconds: float, error: Optional[str] = None):
    print(
        f"    [{status.upper():10s}] Elapsed: {seconds:6.1f}s | Rules: {rule_count} | Verified: {verified_count} {f'| Error: {error}' if error else ''}"
    )
    sys.stdout.flush()


def download_pdf(url: str) -> bytes:
    """Downloads PDF from URL using browser headers with standard HTTPS certificate verification ON."""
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
    logger.info(f"Downloading PDF from: {url}")
    with urllib.request.urlopen(req, context=ctx, timeout=120) as resp:
        data = resp.read()
    logger.info(f"Downloaded {len(data)} bytes.")
    return data


def upload_to_gcs(
    storage_client: storage.Client,
    pdf_bytes: bytes,
    body_folder: str,
    exam_id: str,
    filename: str,
) -> str:
    """Uploads PDF bytes to gs://saarthi-buildathon-2026-docs/<body>/<id>/<filename>."""
    blob_path = f"{body_folder}/{exam_id}/{filename}"
    bucket = storage_client.bucket(BUCKET_NAME)
    blob = bucket.blob(blob_path)

    logger.info(f"Uploading to gs://{BUCKET_NAME}/{blob_path}...")
    blob.upload_from_string(pdf_bytes, content_type="application/pdf")
    gcs_uri = f"gs://{BUCKET_NAME}/{blob_path}"
    logger.info(f"Successfully uploaded: {gcs_uri}")
    return gcs_uri


def get_body_folder(exam_id: str, body_name: str) -> str:
    """Determines the body folder prefix (e.g. xlri, nta, asrb, upsc)."""
    return exam_id.split("_")[0].lower()


def main():
    catalog_path = os.path.join("data", "catalog.json")
    if not os.path.exists(catalog_path):
        logger.error(f"Catalog file not found at {catalog_path}")
        sys.exit(1)

    with open(catalog_path, "r", encoding="utf-8") as f:
        catalog = json.load(f)

    all_exams = catalog.get("exams", [])
    target_catalog_items = []

    for eid in TARGET_EXAM_IDS:
        if eid in EXCLUDED_EXAM_IDS:
            logger.warning(f"Skipping excluded exam: {eid}")
            continue
        item = next((e for e in all_exams if e.get("id") == eid), None)
        if not item:
            logger.error(f"Exam {eid} not found in catalog.json!")
            continue
        target_catalog_items.append(item)

    print("=================================================================")
    print("SAARTHI BATCH EXAM INGESTION ENGINE")
    print(f"Total targets: {len(target_catalog_items)} exams")
    for item in target_catalog_items:
        print(f"  • {item['id']}: {item['name']} ({item['body']})")
    print("=================================================================\n")

    storage_client = storage.Client(project=PROJECT_ID)
    results = []

    for idx, item in enumerate(target_catalog_items, 1):
        exam_id = item["id"]
        body_name = item.get("body", "Exam Body")
        session_name = item.get("cycle") or item.get("session") or "2027"
        url = item.get("notification_url")
        body_folder = get_body_folder(exam_id, body_name)
        filename = FILENAME_OVERRIDES.get(
            exam_id,
            os.path.basename(urllib.parse.unquote(url.split("?")[0])) if url else f"{exam_id}.pdf",
        )

        print(f"\n[{idx}/{len(target_catalog_items)}] Ingesting {exam_id} ({item['name']})...")
        print(f"  Source URL : {url}")
        print(f"  Body Folder: {body_folder}")
        print(f"  File Name  : {filename}")

        t0 = time.time()
        try:
            # Step 1: Download PDF
            print("  Step 1: Downloading notification PDF...")
            pdf_bytes = download_pdf(url)

            # Step 2: Upload to GCS
            print(f"  Step 2: Uploading {len(pdf_bytes)} bytes to GCS...")
            gcs_uri = upload_to_gcs(
                storage_client=storage_client,
                pdf_bytes=pdf_bytes,
                body_folder=body_folder,
                exam_id=exam_id,
                filename=filename,
            )

            # Step 3: Run existing ingest
            print(f"  Step 3: Ingesting into Firestore rules via Gemini 3.1 Pro & pypdf...")
            res = ingest_exam(
                exam_id=exam_id,
                body=body_name,
                session=session_name,
                gcs_paths=[gcs_uri],
                progress_callback=progress_cb,
            )

            elapsed = round(time.time() - t0, 2)
            rule_count = res.get("total_rules", 0)
            verified_count = res.get("verified_count", 0)
            version = res.get("version", 1)

            print(
                f"  RESULT: SUCCESS in {elapsed}s | rule_count: {rule_count} | verified_count: {verified_count} | version: v{version}"
            )
            results.append({
                "exam_id": exam_id,
                "name": item["name"],
                "rule_count": rule_count,
                "verified_count": verified_count,
                "seconds": elapsed,
                "version": version,
                "status": "SUCCESS",
            })

        except Exception as e:
            elapsed = round(time.time() - t0, 2)
            logger.exception(f"Failed ingest for {exam_id}: {e}")
            print(f"  RESULT: FAILED in {elapsed}s | Error: {e}")
            results.append({
                "exam_id": exam_id,
                "name": item["name"],
                "rule_count": 0,
                "verified_count": 0,
                "seconds": elapsed,
                "version": 0,
                "status": "FAILED",
                "error": str(e),
            })

    print("\n=================================================================")
    print("FINAL BATCH INGESTION SUMMARY")
    print("=================================================================")
    print(f"{'EXAM ID':<22} | {'STATUS':<8} | {'RULES':<6} | {'VERIFIED':<8} | {'RATIO':<7} | {'SECONDS':<8}")
    print("-" * 75)
    for r in results:
        ratio_str = f"{(r['verified_count'] / r['rule_count'] * 100):.1f}%" if r['rule_count'] > 0 else "0.0%"
        print(
            f"{r['exam_id']:<22} | {r['status']:<8} | {r['rule_count']:<6} | {r['verified_count']:<8} | {ratio_str:<7} | {r['seconds']:<7.1f}s"
        )
    print("=================================================================")


if __name__ == "__main__":
    main()
