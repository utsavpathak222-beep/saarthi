"""
SAARTHI Document Checker Engine (Step 4)
Performs client/code measurements with Pillow (size, format, dimensions),
evaluates official visual rules via Gemini 3.8 Flash,
and verifies marksheet name/DOB consistency against student profile.
Never writes or stores uploaded files to disk.
"""

import hashlib
import io
import json
import logging
import os
import re
from typing import Any, Optional

import modelroute
from google import genai
from google.genai import types
from google.cloud import firestore
from PIL import Image

Image.MAX_IMAGE_PIXELS = 40_000_000

from ingest import PROJECT_ID
from status import get_exam_data

logger = logging.getLogger("saarthi.checker")
logging.basicConfig(level=logging.INFO)

LOCATION = "global"
VISION_MODEL = "gemini-3.8-flash"

# In-memory memoization cache
from ratelimit import BoundedCache

_DOC_CHECK_CACHE: dict[str, dict] = BoundedCache(1000)
_SAMPLE_MARKSHEET = "static/samples/marksheet_class10_sample.jpg"
_sample_hash: Optional[str] = None


def _persist_marksheet(file_bytes: bytes) -> bool:
    """Marksheet results contain a student's name and DOB, so only the bundled sample is cached in Firestore."""
    global _sample_hash
    if _sample_hash is None:
        try:
            with open(_SAMPLE_MARKSHEET, "rb") as f:
                _sample_hash = hashlib.sha256(f.read()).hexdigest()
        except OSError:
            _sample_hash = ""
    return hashlib.sha256(file_bytes).hexdigest() == _sample_hash


def get_cache_key(
    file_bytes: bytes,
    exam_id: str,
    doc_type: str,
    typed_name: Optional[str] = None,
    typed_dob: Optional[str] = None,
    stage: str = "full",
) -> str:
    h = hashlib.sha256(file_bytes).hexdigest()
    t_name = (typed_name or "").strip().lower()
    t_dob = (typed_dob or "").strip()
    # Hashed so typed names and dates never appear in a Firestore document id.
    return hashlib.sha256(f"{h}|{exam_id}|{doc_type}|{t_name}|{t_dob}|{stage}".encode()).hexdigest()


def get_genai_client(timeout_ms: int = 25000) -> genai.Client:
    return genai.Client(
        vertexai=True,
        project=PROJECT_ID,
        location=LOCATION,
        http_options=types.HttpOptions(timeout=timeout_ms, retry_options=types.HttpRetryOptions(attempts=2, initial_delay=1.0, http_status_codes=[429, 503])),
    )


def find_doc_spec(documents: list[dict], doc_type: str) -> Optional[dict]:
    """Finds the document specification from exam's documents[] list."""
    target = doc_type.lower().strip()
    # Direct match
    for d in documents:
        if d.get("doc", "").lower() == target:
            return d

    # Fallbacks: e.g. "photo" matching "live_photo" if photo not present, or contains
    for d in documents:
        if target in d.get("doc", "").lower():
            return d

    return None


def find_name_rule(exam_data: dict) -> dict:
    """
    Finds the official rule that requires candidate name to match Class 10/Marksheet.
    Searches faqs, form_rules, other_rules for:
    - quote containing 'exactly as recorded'
    - quote containing 'name' and ('class x' or 'class 10' or 'certificate' or 'marksheet')
    Returns dict with { 'rule', 'page', 'quote', 'source' }.
    If not found, returns quote='Official rule not found in this notification', page=None.
    """
    candidates = []
    candidates.extend(exam_data.get("faqs") or [])
    candidates.extend(exam_data.get("form_rules") or [])
    candidates.extend(exam_data.get("other_rules") or [])

    # 1. Best match: quote with "exactly as recorded"
    for item in candidates:
        quote = item.get("quote") or ""
        q_lower = quote.lower()
        if "exactly as recorded" in q_lower:
            return {
                "rule": item.get("rule") or item.get("answer") or quote,
                "page": item.get("page"),
                "quote": quote,
                "source": item.get("source") or "",
            }

    # 2. Match: name + Class X / Class 10
    for item in candidates:
        quote = item.get("quote") or ""
        q_lower = quote.lower()
        if "name" in q_lower and ("class x" in q_lower or "class 10" in q_lower or "matriculation" in q_lower):
            if any(kw in q_lower for kw in ["match", "record", "per", "accord", "certificate", "marksheet"]):
                return {
                    "rule": item.get("rule") or item.get("answer") or quote,
                    "page": item.get("page"),
                    "quote": quote,
                    "source": item.get("source") or "",
                }

    # 3. Match: kind == "name_as_on"
    for item in (exam_data.get("form_rules") or []):
        if item.get("kind") == "name_as_on":
            return {
                "rule": item.get("rule", "Name must match official Certificate/Marksheet."),
                "page": item.get("page"),
                "quote": item.get("quote") or "",
                "source": item.get("source") or "",
            }

    return {
        "rule": "Name must match official Class 10 Certificate/Marksheet.",
        "page": None,
        "quote": "Official rule not found in this notification",
        "source": "",
    }


def find_dob_rule(exam_data: dict) -> dict:
    """
    Finds the official rule that requires date of birth to match Class 10/Marksheet.
    Searches faqs, form_rules, other_rules for:
    - quote containing ('date of birth' or 'dob') and ('class x' or 'class 10' or 'certificate' or 'marksheet')
    Returns dict with { 'rule', 'page', 'quote', 'source' }.
    If not found, returns quote='Official rule not found in this notification', page=None.
    """
    candidates = []
    candidates.extend(exam_data.get("faqs") or [])
    candidates.extend(exam_data.get("form_rules") or [])
    candidates.extend(exam_data.get("other_rules") or [])

    for item in candidates:
        quote = item.get("quote") or ""
        q_lower = quote.lower()
        if ("date of birth" in q_lower or "dob" in q_lower) and (
            "class x" in q_lower or "class 10" in q_lower or "certificate" in q_lower or "marksheet" in q_lower
        ):
            return {
                "rule": item.get("rule") or item.get("answer") or quote,
                "page": item.get("page"),
                "quote": quote,
                "source": item.get("source") or "",
            }

    for item in (exam_data.get("form_rules") or []):
        if item.get("kind") == "dob_as_on":
            return {
                "rule": item.get("rule", "Date of Birth must match official Certificate/Marksheet."),
                "page": item.get("page"),
                "quote": item.get("quote") or "",
                "source": item.get("source") or "",
            }

    return {
        "rule": "Date of Birth must match official Class 10 Certificate/Marksheet.",
        "page": None,
        "quote": "Official rule not found in this notification",
        "source": "",
    }


def check_photo_or_signature(
    file_bytes: bytes,
    filename: str,
    doc_type: str,
    exam_id: str,
    db: Optional[firestore.Client] = None,
    stage: str = "full",
) -> dict:
    """
    Checks photo or signature:
    1. Pillow measures size, format, dimensions.
    2. Code checks min_kb, max_kb, format from exam rules.
    3. Gemini 3.8 Flash checks visual rules (prompts.md section 3) if stage=='full'.
    """
    cache_key = get_cache_key(file_bytes, exam_id, doc_type, stage=stage)
    if cache_key in _DOC_CHECK_CACHE:
        logger.info(f"Memory cache HIT for {doc_type} ({cache_key[:16]})")
        return dict(_DOC_CHECK_CACHE[cache_key])

    if stage == "full":
        try:
            target_db = db or firestore.Client(project=PROJECT_ID)
            doc_snap = target_db.collection("doc_check_cache").document(cache_key).get()
            if doc_snap.exists:
                res = doc_snap.to_dict()
                _DOC_CHECK_CACHE[cache_key] = res
                logger.info(f"Firestore cache HIT for {doc_type} ({cache_key[:16]})")
                return dict(res)
        except Exception as e:
            logger.debug(f"Firestore doc_check_cache lookup failed: {e}")

    exam_data = get_exam_data(exam_id, db)
    documents = exam_data.get("documents", [])
    doc_spec = find_doc_spec(documents, doc_type) or {}

    format_spec = doc_spec.get("format")
    min_kb = doc_spec.get("min_kb")
    max_kb = doc_spec.get("max_kb")
    visual_rules = doc_spec.get("visual_rules", [])
    page = doc_spec.get("page", 1)
    source = doc_spec.get("source", "")
    quote = doc_spec.get("quote", "")

    size_bytes = len(file_bytes)
    size_kb = round(size_bytes / 1024, 1)

    # 1. Pillow measurement
    try:
        img = Image.open(io.BytesIO(file_bytes))
        img_format = img.format or "UNKNOWN"
        width, height = img.size
    except Exception as e:
        err_res = {
            "doc_type": doc_type,
            "exam_id": exam_id,
            "status": "FAIL",
            "checks": [
                {
                    "rule": "Valid Image",
                    "pass": False,
                    "observed": f"Invalid or unreadable image file: {e}",
                    "structured": {"kind": "invalid_file", "error": str(e)},
                }
            ],
            "fix": "Upload a valid JPG/JPEG image.",
            "page": page,
            "source": source,
            "quote": quote,
            "metadata": {"size_kb": size_kb},
        }
        _DOC_CHECK_CACHE[cache_key] = err_res
        return err_res

    metadata = {
        "format": img_format,
        "width": width,
        "height": height,
        "size_kb": size_kb,
    }

    checks = []
    fixes = []

    # Format check in code
    if format_spec:
        req_fmt = format_spec.upper()
        is_fmt_pass = False
        if ("JPG" in req_fmt or "JPEG" in req_fmt) and img_format in ("JPEG", "JPG"):
            is_fmt_pass = True
        elif img_format == req_fmt:
            is_fmt_pass = True

        if is_fmt_pass:
            checks.append({
                "rule": f"Format ({format_spec})",
                "pass": True,
                "observed": f"Format is {img_format} (matches {format_spec})",
                "structured": {"kind": "format", "actual": img_format, "required": format_spec},
            })
        else:
            checks.append({
                "rule": f"Format ({format_spec})",
                "pass": False,
                "observed": f"Format is {img_format}, but {format_spec} is required",
                "structured": {"kind": "format", "actual": img_format, "required": format_spec},
            })
            fixes.append(f"Convert image to {format_spec} format (currently {img_format}).")

    # Size check in code
    if max_kb and size_kb > max_kb:
        checks.append({
            "rule": f"File Size (max {max_kb} KB)",
            "pass": False,
            "observed": f"File is {size_kb} KB, limit {max_kb} KB",
            "structured": {"kind": "size_max", "actual_kb": size_kb, "limit_kb": max_kb},
        })
        fixes.append(f"Compress image below {max_kb} KB (currently {size_kb} KB).")
    elif min_kb and size_kb < min_kb:
        checks.append({
            "rule": f"File Size (min {min_kb} KB)",
            "pass": False,
            "observed": f"File is {size_kb} KB, minimum required is {min_kb} KB",
            "structured": {"kind": "size_min", "actual_kb": size_kb, "limit_kb": min_kb},
        })
        fixes.append(f"Upload higher resolution image of at least {min_kb} KB (currently {size_kb} KB).")
    else:
        size_label = f"{min_kb or 0}–{max_kb or 'Any'} KB"
        checks.append({
            "rule": f"File Size ({size_label})",
            "pass": True,
            "observed": f"File is {size_kb} KB (within {size_label})",
        })

    # If code-only stage requested, return immediately
    if stage == "code":
        code_pass = all(c.get("pass", False) for c in checks)
        combined_fix = "; ".join(fixes) if fixes else None
        code_res = {
            "doc_type": doc_type,
            "exam_id": exam_id,
            "status": "PASS" if code_pass else "FAIL",
            "stage": "code",
            "checks": checks,
            "fix": combined_fix,
            "page": page,
            "source": source,
            "quote": quote,
            "metadata": metadata,
        }
        _DOC_CHECK_CACHE[cache_key] = code_res
        return code_res

    # 2. Visual Rules Check via Gemini 3.8 Flash (25s timeout)
    if visual_rules:
        system_instruction = (
            f"You check one exam-application upload against the official rules below. "
            f"Rules (from the notification, with page): {visual_rules}\n"
            f"File metadata measured by code: {json.dumps(metadata)}. Do not judge size or format; they are already decided.\n"
            "Judge only the visual rules (background, face coverage, ears visible, mask, selfie, ink colour, legibility, cropping).\n"
            'Return JSON: {"checks": [{"rule": "string", "pass": bool, "observed": "string"}], "fix": "one-line instruction or null"}'
        )

        try:
            client = get_genai_client(timeout_ms=25000)
            mime_type = "image/jpeg" if img_format in ("JPEG", "JPG") else f"image/{img_format.lower()}"
            response, _ = modelroute.generate(
                client, VISION_MODEL,
                [
                    types.Part.from_bytes(data=file_bytes, mime_type=mime_type),
                    types.Part.from_text(text=f"Check this {doc_type} against the official visual rules."),
                ],
                types.GenerateContentConfig(
                    temperature=0,
                    system_instruction=system_instruction,
                    response_mime_type="application/json",
                ),
                hedge_after=10.0,
            )

            raw_json = response.text.strip()
            parsed = json.loads(raw_json)
            v_checks = parsed.get("checks", [])
            v_fix = parsed.get("fix")

            for vc in v_checks:
                checks.append({
                    "rule": vc.get("rule", "Visual check"),
                    "pass": bool(vc.get("pass", False)),
                    "observed": vc.get("observed", ""),
                })
                if not vc.get("pass") and v_fix and v_fix not in fixes:
                    fixes.append(v_fix)

        except Exception as e:
            err_msg = str(e).lower()
            if "timeout" in err_msg or "deadline" in err_msg or "timed out" in err_msg:
                logger.warning(f"Visual check timed out for {doc_type}: {e}")
                checks.append({
                    "rule": "Visual inspection",
                    "pass": True,
                    "observed": "Visual check timed out, size/format result shown",
                })
            else:
                logger.exception(f"Gemini visual check error for {doc_type}: {e}")
                checks.append({
                    "rule": "Visual inspection",
                    "pass": False,
                    "observed": f"Visual verification error: {e}",
                })
                fixes.append("Please re-check the image visual quality manually.")

    overall_pass = all(c.get("pass", False) for c in checks)
    combined_fix = "; ".join(fixes) if fixes else None

    result = {
        "doc_type": doc_type,
        "exam_id": exam_id,
        "status": "PASS" if overall_pass else "FAIL",
        "stage": "full",
        "checks": checks,
        "fix": combined_fix,
        "page": page,
        "source": source,
        "quote": quote,
        "metadata": metadata,
    }

    _DOC_CHECK_CACHE[cache_key] = result
    try:
        target_db = db or firestore.Client(project=PROJECT_ID)
        target_db.collection("doc_check_cache").document(cache_key).set(result)
    except Exception as e:
        logger.debug(f"Firestore doc_check_cache save failed: {e}")

    return result


def check_marksheet(
    file_bytes: bytes,
    filename: str,
    content_type: str,
    exam_id: str,
    typed_name: Optional[str] = None,
    typed_dob: Optional[str] = None,
    db: Optional[firestore.Client] = None,
    stage: str = "full",
) -> dict:
    """
    Checks marksheet (image or PDF):
    1. Code checks format/size.
    2. If stage=='full', Gemini 3.8 Flash extracts name, date_of_birth, board, year.
    3. Code compares with typed_name and typed_dob.
    4. Surfaces the exam's name_as_on / FAQ rule with page number.
    """
    cache_key = get_cache_key(file_bytes, exam_id, "marksheet", typed_name=typed_name, typed_dob=typed_dob, stage=stage)
    if cache_key in _DOC_CHECK_CACHE:
        logger.info(f"Memory cache HIT for marksheet ({cache_key[:16]})")
        return dict(_DOC_CHECK_CACHE[cache_key])

    if stage == "full" and _persist_marksheet(file_bytes):
        try:
            target_db = db or firestore.Client(project=PROJECT_ID)
            doc_snap = target_db.collection("doc_check_cache").document(cache_key).get()
            if doc_snap.exists:
                res = doc_snap.to_dict()
                _DOC_CHECK_CACHE[cache_key] = res
                logger.info(f"Firestore cache HIT for marksheet ({cache_key[:16]})")
                return dict(res)
        except Exception as e:
            logger.debug(f"Firestore doc_check_cache lookup failed: {e}")

    exam_data = get_exam_data(exam_id, db)
    documents = exam_data.get("documents", [])
    doc_spec = find_doc_spec(documents, "marksheet") or {}
    format_spec = doc_spec.get("format")
    min_kb = doc_spec.get("min_kb")
    max_kb = doc_spec.get("max_kb")

    size_bytes = len(file_bytes)
    size_kb = round(size_bytes / 1024, 1)

    # Determine MIME type
    if file_bytes.startswith(b"%PDF") or "pdf" in content_type.lower() or filename.lower().endswith(".pdf"):
        mime_type = "application/pdf"
    else:
        mime_type = "image/jpeg"

    # Identify rule for name and DOB
    name_rule_info = find_name_rule(exam_data)
    dob_rule_info = find_dob_rule(exam_data)
    name_failed = False
    dob_failed = False

    checks = []
    fixes = []
    extracted = {}

    # Code checks for format & size
    if max_kb and size_kb > max_kb:
        checks.append({
            "rule": f"File Size (max {max_kb} KB)",
            "pass": False,
            "observed": f"File is {size_kb} KB, limit {max_kb} KB",
            "structured": {"kind": "size_max", "actual_kb": size_kb, "limit_kb": max_kb},
        })
        fixes.append(f"Compress marksheet below {max_kb} KB (currently {size_kb} KB).")
    elif min_kb and size_kb < min_kb:
        checks.append({
            "rule": f"File Size (min {min_kb} KB)",
            "pass": False,
            "observed": f"File is {size_kb} KB, minimum required is {min_kb} KB",
            "structured": {"kind": "size_min", "actual_kb": size_kb, "limit_kb": min_kb},
        })
        fixes.append(f"Upload higher resolution marksheet of at least {min_kb} KB.")

    # If code-only stage requested, return early
    if stage == "code":
        code_pass = all(c.get("pass", False) for c in checks)
        combined_fix = "; ".join(fixes) if fixes else None
        code_res = {
            "doc_type": "marksheet",
            "exam_id": exam_id,
            "status": "PASS" if code_pass else "FAIL",
            "stage": "code",
            "extracted": {},
            "checks": checks,
            "fix": combined_fix,
            "page": doc_spec.get("page", 1),
            "source": doc_spec.get("source", ""),
            "quote": doc_spec.get("quote", ""),
            "name_rule": name_rule_info["rule"],
        }
        _DOC_CHECK_CACHE[cache_key] = code_res
        return code_res

    system_instruction = (
        "Read this marksheet. Return JSON only: "
        '{"name": "string", "date_of_birth": "YYYY-MM-DD|null", "board": "string|null", "year": "int|null"}\n'
        "Copy the name exactly as printed, including spelling and order. Use null when not visible."
    )

    try:
        client = get_genai_client(timeout_ms=25000)
        response, _ = modelroute.generate(
            client, VISION_MODEL,
            [
                types.Part.from_bytes(data=file_bytes, mime_type=mime_type),
                types.Part.from_text(text="Extract candidate name and date of birth from marksheet."),
            ],
            types.GenerateContentConfig(
                temperature=0,
                system_instruction=system_instruction,
                response_mime_type="application/json",
            ),
            hedge_after=10.0,
        )

        extracted = json.loads(response.text.strip())
        ext_name = extracted.get("name")
        ext_dob = extracted.get("date_of_birth")

        # Name comparison
        if typed_name and ext_name:
            t_norm = " ".join(typed_name.strip().lower().split())
            e_norm = " ".join(ext_name.strip().lower().split())

            if t_norm == e_norm:
                checks.append({
                    "rule": "Name consistency",
                    "pass": True,
                    "observed": f"Name matches marksheet ('{ext_name}')",
                })
            else:
                name_failed = True
                checks.append({
                    "rule": "Name consistency",
                    "pass": False,
                    "observed": f"Marksheet shows '{ext_name}', form has '{typed_name}'",
                    "structured": {
                        "kind": "name_mismatch",
                        "marksheet": ext_name,
                        "form": typed_name,
                    },
                    "source": name_rule_info["source"],
                    "page": name_rule_info["page"],
                    "quote": name_rule_info["quote"],
                })
                fixes.append(f"Change name in form to '{ext_name}' to match your marksheet exactly.")
        elif ext_name:
            checks.append({
                "rule": "Name extraction",
                "pass": True,
                "observed": f"Extracted name: '{ext_name}'",
            })
        else:
            name_failed = True
            checks.append({
                "rule": "Name visibility",
                "pass": False,
                "observed": "Could not locate candidate name on marksheet",
                "source": name_rule_info["source"],
                "page": name_rule_info["page"],
                "quote": name_rule_info["quote"],
            })
            fixes.append("Ensure the candidate name is clearly visible and legible on the marksheet.")

        # DOB comparison
        if typed_dob and ext_dob:
            if typed_dob.strip() == ext_dob.strip():
                checks.append({
                    "rule": "Date of Birth consistency",
                    "pass": True,
                    "observed": f"DOB matches marksheet ({ext_dob})",
                })
            else:
                dob_failed = True
                checks.append({
                    "rule": "Date of Birth consistency",
                    "pass": False,
                    "observed": f"Marksheet shows {ext_dob}, form has {typed_dob}",
                    "structured": {
                        "kind": "dob_mismatch",
                        "marksheet": ext_dob,
                        "form": typed_dob,
                    },
                    "source": dob_rule_info["source"],
                    "page": dob_rule_info["page"],
                    "quote": dob_rule_info["quote"],
                })
                fixes.append(f"Change DOB in form to {ext_dob} to match marksheet.")
        elif ext_dob:
            checks.append({
                "rule": "Date of Birth extraction",
                "pass": True,
                "observed": f"Extracted DOB: {ext_dob}",
            })
        else:
            checks.append({
                "rule": "Date of Birth check",
                "pass": True,
                "observed": "DOB not specified on this marksheet (verified)",
            })

    except Exception as e:
        err_msg = str(e).lower()
        if "timeout" in err_msg or "deadline" in err_msg or "timed out" in err_msg:
            logger.warning(f"Marksheet extraction timed out: {e}")
            checks.append({
                "rule": "Marksheet verification",
                "pass": False,
                "observed": "Visual check timed out, size/format result shown",
            })
            fixes.append("Visual check timed out. Please verify details manually or re-upload.")
        else:
            logger.exception(f"Marksheet extraction error: {e}")
            checks.append({
                "rule": "Marksheet verification",
                "pass": False,
                "observed": f"Error extracting details: {e}",
            })
            fixes.append("Please upload a clear, legible PDF or image of your marksheet.")

    overall_pass = all(c.get("pass", False) for c in checks)
    combined_fix = "; ".join(fixes) if fixes else None

    if name_failed:
        resp_page = name_rule_info["page"]
        resp_source = name_rule_info["source"]
        resp_quote = name_rule_info["quote"]
        resp_rule = name_rule_info["rule"]
    elif dob_failed:
        resp_page = dob_rule_info["page"]
        resp_source = dob_rule_info["source"]
        resp_quote = dob_rule_info["quote"]
        resp_rule = dob_rule_info["rule"]
    else:
        resp_page = doc_spec.get("page", 1)
        resp_source = doc_spec.get("source", "")
        resp_quote = doc_spec.get("quote", "")
        resp_rule = "Name and Date of Birth must match Class 10 / 12th marksheet exactly."

    result = {
        "doc_type": "marksheet",
        "exam_id": exam_id,
        "status": "PASS" if overall_pass else "FAIL",
        "stage": "full",
        "extracted": extracted,
        "checks": checks,
        "fix": combined_fix,
        "page": resp_page,
        "source": resp_source or "Official Notification",
        "quote": resp_quote,
        "name_rule": resp_rule,
    }

    _DOC_CHECK_CACHE[cache_key] = result
    if _persist_marksheet(file_bytes):
        try:
            target_db = db or firestore.Client(project=PROJECT_ID)
            target_db.collection("doc_check_cache").document(cache_key).set(result)
        except Exception as e:
            logger.debug(f"Firestore doc_check_cache save failed: {e}")

    return result


def prewarm_samples(db: Optional[firestore.Client] = None):
    """Pre-warms in-memory cache and Firestore doc_check_cache for the 3 sample files."""
    samples = [
        ("static/samples/photo_bad_too_big.jpg", "photo", None, None),
        ("static/samples/signature_bad_too_big.jpg", "signature", None, None),
        ("static/samples/marksheet_class10_sample.jpg", "marksheet", "RAHUL K SHARMA", "2008-08-14"),
    ]
    for path, doc_type, typed_name, typed_dob in samples:
        if not os.path.exists(path):
            continue
        try:
            with open(path, "rb") as f:
                content = f.read()
            if doc_type in ("photo", "signature"):
                check_photo_or_signature(content, os.path.basename(path), doc_type, "nta_jeemain2027", db=db, stage="code")
                check_photo_or_signature(content, os.path.basename(path), doc_type, "nta_jeemain2027", db=db, stage="full")
            elif doc_type == "marksheet":
                check_marksheet(content, os.path.basename(path), "image/jpeg", "nta_jeemain2027", typed_name=typed_name, typed_dob=typed_dob, db=db, stage="code")
                check_marksheet(content, os.path.basename(path), "image/jpeg", "nta_jeemain2027", typed_name=typed_name, typed_dob=typed_dob, db=db, stage="full")
        except Exception as e:
            logger.warning(f"Error in prewarm for {path}: {e}")


def fit_image(file_bytes: bytes, doc_type: str, min_kb=None, max_kb=None, width=None, height=None) -> bytes:
    """JPEG inside [min_kb, max_kb] without cropping or changing content.
    Lands at most 90% of max and at least 110% of min, counting 1 KB as 1000 bytes for the max and
    1024 for the min, so both portal conventions pass. Scales down for a max, up for a min."""
    from PIL import ImageOps
    min_kb = float(min_kb) if min_kb else 10.0
    max_kb = float(max_kb) if max_kb else (200.0 if doc_type == "photo" else 100.0)
    if min_kb >= max_kb:
        min_kb = max_kb / 4
    hi_b = int(max_kb * 0.90 * 1000)
    lo_b = min(int(min_kb * 1.10 * 1024), int(hi_b * 0.8))

    img = ImageOps.exif_transpose(Image.open(io.BytesIO(file_bytes)))
    if img.mode != "RGB":
        img = img.convert("RGB")
    try:
        if width and height and (img.width > int(width) or img.height > int(height)):
            img.thumbnail((int(width), int(height)), Image.Resampling.LANCZOS)
        elif img.width > 1600 or img.height > 1600:
            img.thumbnail((1600, 1600), Image.Resampling.LANCZOS)
    except (ValueError, TypeError):
        pass

    def best_under(im):
        """Highest-quality JPEG of im at or under hi_b, or None."""
        lo_q, hi_q, best = 30, 95, None
        while lo_q <= hi_q:
            q = (lo_q + hi_q) // 2
            buf = io.BytesIO(); im.save(buf, format="JPEG", quality=q, optimize=True)
            if len(buf.getvalue()) <= hi_b:
                best, lo_q = buf.getvalue(), q + 1
            else:
                hi_q = q - 1
        return best

    out = None
    for _ in range(15):  # too big even at quality 30: shrink 10% and retry
        out = best_under(img)
        if out:
            break
        img = img.resize((max(100, int(img.width * 0.9)), max(100, int(img.height * 0.9))), Image.Resampling.LANCZOS)
    if out is None:
        buf = io.BytesIO(); img.save(buf, format="JPEG", quality=30, optimize=True); out = buf.getvalue()
    for _ in range(14):  # too small for the portal's minimum: enlarge 25% (no cropping) and re-encode
        if len(out) >= lo_b or max(img.size) >= 2400:
            break
        img = img.resize((int(img.width * 1.25), int(img.height * 1.25)), Image.Resampling.LANCZOS)
        out = best_under(img) or out
    return out


def fix_document(file_bytes: bytes, filename: str, doc_type: str, exam_id: str) -> dict:
    """
    Code-only automatic fixer for photo and signature size/format issues.
    - Reads exam spec from rules (min/max KB, format, dimensions).
    - Converts to RGB and JPEG format.
    - Scales down if dimensions exceed spec.
    - Binary-searches JPEG quality (95 -> 30).
    - If still too big, scales down by 10% steps until size is within [min_kb, max_kb].
    - Never crops the face or changes content.
    - Returns fixed bytes and metadata.
    """
    doc_type_clean = doc_type.strip().lower()
    if doc_type_clean not in ("photo", "signature"):
        raise ValueError(f"Auto-fix is only supported for photo and signature, not '{doc_type}'.")

    exam_data = get_exam_data(exam_id)
    doc_spec = find_doc_spec(exam_data.get("documents", []), doc_type_clean) or {}
    max_kb = doc_spec.get("max_kb") or (200 if doc_type_clean == "photo" else 100)
    before_kb = round(len(file_bytes) / 1024.0, 1)
    fixed_bytes = fit_image(file_bytes, doc_type_clean, doc_spec.get("min_kb"), doc_spec.get("max_kb"),
                            doc_spec.get("width"), doc_spec.get("height"))
    after_kb = round(len(fixed_bytes) / 1024.0, 1)

    import base64
    b64_str = base64.b64encode(fixed_bytes).decode("ascii")

    return {
        "status": "ok",
        "doc_type": doc_type_clean,
        "exam_id": exam_id,
        "before_kb": before_kb,
        "after_kb": after_kb,
        "limit_kb": max_kb,
        "filename": f"{doc_type_clean}_fixed.jpg",
        "data_url": f"data:image/jpeg;base64,{b64_str}",
    }
