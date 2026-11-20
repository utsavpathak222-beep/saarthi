"""
SAARTHI Official PDF Proof Viewer Engine
Renders official notification pages via PyMuPDF at ~1.6x,
applies yellow highlights on cited quotes,
and manages memory & local caching of official PDFs from GCS.
"""

import logging
import os
import shutil
import tempfile
from typing import Optional

import pymupdf
from google.cloud import storage

from ingest import PROJECT_ID

logger = logging.getLogger("saarthi.pdf_viewer")
logging.basicConfig(level=logging.INFO)

BUCKET_NAME = "saarthi-buildathon-2026-docs"
CACHE_DIR = os.path.join(tempfile.gettempdir(), "saarthi_pdf_cache")
os.makedirs(CACHE_DIR, exist_ok=True)

# In-memory PNG cache: key -> (png_bytes, top_ratio)
_PAGE_IMAGE_CACHE: dict[str, tuple[bytes, float]] = {}


def get_local_pdf(exam_id: str, filename: str) -> str:
    """
    Locates or downloads the official notification PDF.
    1. Checks local temp cache
    2. Checks workspace data/ directory
    3. Downloads from GCS bucket saarthi-buildathon-2026-docs
    """
    clean_name = os.path.basename(filename).strip()
    if not clean_name:
        raise ValueError("Filename is empty.")

    dest_path = os.path.join(CACHE_DIR, clean_name)
    if os.path.exists(dest_path) and os.path.getsize(dest_path) > 1024:
        return dest_path

    # Check local data directory in workspace
    for root in ["data", "."]:
        if not os.path.exists(root):
            continue
        for dirpath, _, files in os.walk(root):
            if clean_name in files:
                src_path = os.path.join(dirpath, clean_name)
                try:
                    shutil.copyfile(src_path, dest_path)
                    logger.info(f"Copied {clean_name} from local workspace: {src_path}")
                    return dest_path
                except Exception as e:
                    logger.warning(f"Failed to copy local file: {e}")

    # Download from Cloud Storage bucket
    try:
        client = storage.Client(project=PROJECT_ID)
        bucket = client.bucket(BUCKET_NAME)

        # First try exact prefix match if exam_id matches known prefix
        prefix_map = {
            "nta_jeemain2027": "nta/jeemain2027/",
            "icai_jan2027": "icai/jan2027/",
        }
        prefix = prefix_map.get(exam_id, "")
        target_blob = None

        if prefix:
            b = bucket.get_blob(f"{prefix}{clean_name}")
            if b:
                target_blob = b

        if not target_blob:
            # Search bucket blobs
            for blob in bucket.list_blobs():
                if blob.name.endswith("/" + clean_name) or blob.name == clean_name:
                    target_blob = blob
                    break

        if target_blob:
            target_blob.download_to_filename(dest_path)
            logger.info(f"Downloaded {clean_name} from gs://{BUCKET_NAME}/{target_blob.name}")
            return dest_path
    except Exception as e:
        logger.error(f"Error accessing GCS for {clean_name}: {e}")

    if os.path.exists(dest_path) and os.path.getsize(dest_path) > 0:
        return dest_path

    raise FileNotFoundError(f"PDF '{clean_name}' could not be found locally or in gs://{BUCKET_NAME}/")


def render_page_image_with_meta(exam_id: str, filename: str, page_num: int, quote: Optional[str] = None) -> tuple[bytes, float]:
    """
    Renders that PDF page with PyMuPDF at ~1.6x,
    adds a yellow highlight on the quote (page.search_for on the quote,
    or progressively shorter prefixes of it if no exact hit),
    returns (PNG bytes, highlight_top_ratio).
    """
    clean_name = os.path.basename(filename).strip()
    q_str = (quote or "").strip()
    cache_key = f"{exam_id}_{clean_name}_{page_num}_{q_str}"

    if cache_key in _PAGE_IMAGE_CACHE:
        return _PAGE_IMAGE_CACHE[cache_key]

    local_path = get_local_pdf(exam_id, clean_name)
    doc = pymupdf.open(local_path)

    # Convert 1-based page number to 0-based index
    total_pages = len(doc)
    page_idx = max(0, min(page_num - 1, total_pages - 1))
    page = doc[page_idx]
    page_height = page.rect.height or 1.0

    highlight_top_ratio = 0.0

    if q_str and q_str != "Official rule not found in this notification" and q_str != "इस अधिसूचना में आधिकारिक नियम नहीं मिला":
        clean_q = " ".join(q_str.split())
        rects = page.search_for(clean_q)

        # Progressively try shorter prefixes if full quote didn't match directly
        if not rects:
            for length in [90, 75, 60, 45, 30, 20]:
                if len(clean_q) > length:
                    sub = clean_q[:length]
                    rects = page.search_for(sub)
                    if rects:
                        break

        # If still no match, search for distinctive 3-word phrase
        if not rects:
            words = [w for w in clean_q.split() if len(w) > 3]
            for i in range(min(8, len(words) - 2)):
                phrase = " ".join(words[i:i+3])
                rects = page.search_for(phrase)
                if rects:
                    break

        # Apply yellow highlight annotations and capture top position
        if rects:
            first_r = rects[0]
            highlight_top_ratio = round(max(0.0, min(1.0, float(first_r.y0) / page_height)), 4)

        for r in rects:
            try:
                annot = page.add_highlight_annot(r)
                annot.set_colors(stroke=(1.0, 0.95, 0.2))  # vivid bright yellow
                annot.update()
            except Exception as e:
                logger.warning(f"Failed to add highlight annot: {e}")

    # Render at ~1.6x for crisp mobile & desktop inspection
    mat = pymupdf.Matrix(1.6, 1.6)
    pix = page.get_pixmap(matrix=mat)
    png_bytes = pix.tobytes("png")

    result = (png_bytes, highlight_top_ratio)
    _PAGE_IMAGE_CACHE[cache_key] = result
    return result


def render_page_image(exam_id: str, filename: str, page_num: int, quote: Optional[str] = None) -> bytes:
    """Backward-compatible helper returning PNG bytes only."""
    png_bytes, _ = render_page_image_with_meta(exam_id, filename, page_num, quote)
    return png_bytes

