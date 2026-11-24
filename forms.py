"""
Per-exam application form fields, the pre-filled form, and autofill mapping for any portal.

- extract_form_schema(): Gemini 3.1 Pro reads the notification PDFs and lists the application
  form's fields, each with page and quote (verified against the PDF text like the rules are).
- /api/forms/{exam_id}: the student's vault laid onto that form, with code checks.
- /api/autofill/map: the extension sends a page's field labels; Gemini Flash maps them to vault
  keys. Code fills values, formats dates and picks options. It never submits anything.
"""

import json
import logging
import os
import re
import time
from datetime import datetime
from typing import Any, Optional

from fastapi import APIRouter, Depends, HTTPException
from google import genai
from google.cloud import firestore
from google.genai import types
from pydantic import BaseModel, Field, field_validator

from ratelimit import limit, capped, check as ratelimit_check
from accounts import PROFILE_FIELDS, PROFILE_KEYS, age_on, today_ist, current_user, full_user, db, log_event, optional_user, consented
from ingest import PROJECT_ID, download_gcs_pdf, extract_pages_from_pdf_bytes, verify_rule_quote

logger = logging.getLogger("saarthi.forms")
from ratelimit import BoundedCache
_PREFILL_SEEN = BoundedCache(5000)
router = APIRouter()

SCHEMA_MODEL = "gemini-3.1-pro-preview"
MAP_MODEL = "gemini-3.8-flash"
_client: Optional[genai.Client] = None


def client() -> genai.Client:
    global _client
    if _client is None:
        _client = genai.Client(vertexai=True, project=PROJECT_ID, location="global",
                               http_options=types.HttpOptions(timeout=600000))
    return _client


def _usage(kind: str, exam_id: str, resp, seconds: float, model: str) -> None:
    um = getattr(resp, "usage_metadata", None)
    if not um:
        return
    try:
        db().collection("usage").add({
            "kind": kind, "exam_id": exam_id, "model": model, "seconds": round(seconds, 2),
            "prompt_tokens": getattr(um, "prompt_token_count", 0) or 0,
            "candidates_tokens": getattr(um, "candidates_token_count", 0) or 0,
            "total_tokens": getattr(um, "total_token_count", 0) or 0,
            "at": firestore.SERVER_TIMESTAMP,
        })
    except Exception as e:
        logger.debug(f"usage log failed: {e}")


# ---------- Form schema extraction ----------

KEY_ENUM = sorted(PROFILE_KEYS) + ["none"]
FORM_SCHEMA = {
    "type": "OBJECT",
    "properties": {
        "found": {"type": "BOOLEAN", "description": "False if the documents do not describe the application form at all."},
        "sections": {
            "type": "ARRAY",
            "items": {
                "type": "OBJECT",
                "properties": {
                    "title": {"type": "STRING"},
                    "fields": {
                        "type": "ARRAY",
                        "items": {
                            "type": "OBJECT",
                            "properties": {
                                "label": {"type": "STRING"},
                                "profile_key": {"type": "STRING", "enum": KEY_ENUM},
                                "required": {"type": "BOOLEAN"},
                                "constraint": {"type": "STRING", "description": "Any limit or instruction for this field from the document, else empty."},
                                "source": {"type": "STRING"},
                                "page": {"type": "INTEGER"},
                                "quote": {"type": "STRING"},
                            },
                            "required": ["label", "profile_key", "required", "constraint", "source", "page", "quote"],
                        },
                    },
                },
                "required": ["title", "fields"],
            },
        },
        "uploads": {
            "type": "ARRAY",
            "items": {
                "type": "OBJECT",
                "properties": {
                    "doc": {"type": "STRING", "enum": ["photo", "signature", "marksheet", "category_certificate", "pwd_certificate", "id_proof", "other"]},
                    "label": {"type": "STRING"},
                    "source": {"type": "STRING"},
                    "page": {"type": "INTEGER"},
                    "quote": {"type": "STRING"},
                },
                "required": ["doc", "label", "source", "page", "quote"],
            },
        },
    },
    "required": ["found", "sections", "uploads"],
}

SCHEMA_PROMPT = """You read an official Indian exam or recruitment notification and list the fields a candidate fills in the ONLINE APPLICATION FORM.
Rules:
- Only fields the documents actually mention or clearly imply for the application form (registration, personal, contact, education, exam centre choices, declarations). Never invent fields.
- Group them into the sections the documents use (for example Registration, Personal details, Contact, Academic details, Exam city choice).
- profile_key: the closest key from the enum; use "none" when no key fits. A "result mode" or "grading type" field (percentage vs CGPA) is "none", not the marks key (for example a declaration checkbox or a field specific to this exam).
- constraint: the document's own limit or warning for that field (for example "Name must match Class 10 certificate"), else "".
- source = the exact file name given before the document; page = PDF page number; quote = ONE contiguous span copied exactly from that page that mentions the field.
- uploads: documents the candidate uploads in the form, with page and quote.
- If the documents do not describe the application form at all, return found=false and empty lists."""


def _text_poor(page_text: str | None) -> bool:
    """True for scanned pages: only a running header/footer survives text extraction."""
    return len(re.sub(r"\s+", " ", page_text or "").strip()) < 120


def extract_form_schema(exam_id: str) -> dict:
    snap = db().collection("exams").document(exam_id).get()
    if not snap.exists:
        raise ValueError(f"Unknown exam {exam_id}")
    exam = snap.to_dict()
    paths = exam.get("source_files") or []
    contents: list[Any] = []
    pages_map: dict[str, list[str]] = {}
    for p in paths:
        name = os.path.basename(p)
        contents.append(types.Part.from_text(text=f"Document: {name}"))
        contents.append(types.Part.from_uri(file_uri=p, mime_type="application/pdf"))
        try:
            pages_map[name] = extract_pages_from_pdf_bytes(download_gcs_pdf(p))
        except Exception as e:
            logger.warning(f"could not read {p} for quote checks: {e}")
    contents.append(f"List the application form fields for {exam.get('exam') or exam_id}.")
    t0 = time.time()
    resp = client().models.generate_content(
        model=SCHEMA_MODEL, contents=contents,
        config=types.GenerateContentConfig(temperature=0, system_instruction=SCHEMA_PROMPT,
                                           response_mime_type="application/json", response_schema=FORM_SCHEMA))
    _usage("form_schema", exam_id, resp, time.time() - t0, SCHEMA_MODEL)
    schema = json.loads(resp.text)
    total = verified = image_only = 0
    for item in [f for s in schema.get("sections", []) for f in s.get("fields", [])] + schema.get("uploads", []):
        total += 1
        page_no = int(item.get("page") or 0)
        ok, _ = verify_rule_quote(item.get("quote", ""), page_no, pages_map, item.get("source"))
        src_pages = pages_map.get(item.get("source") or "", [])
        on_image = 0 < page_no <= len(src_pages) and _text_poor(src_pages[page_no - 1])
        item["verified"] = bool(ok)
        item["on_image"] = bool(on_image and not ok)  # scanned page: no text layer to match against
        verified += int(ok)
        image_only += int(item["on_image"])
    schema.update({"verified_count": verified, "image_count": image_only, "total": total, "model": SCHEMA_MODEL,
                   "extracted_at": datetime.utcnow().isoformat() + "Z"})
    db().collection("exams").document(exam_id).set({"form_schema": schema}, merge=True)
    logger.info(f"form schema for {exam_id}: {total} items, {verified} verified")
    return schema


# ---------- Answers that change from form to form ----------
# Exam city, paper, post or programme choices differ per exam, so they are saved per exam, never in the
# shared profile. Only labels from that exam's own field list (or the preference keys) are accepted, and
# nothing sensitive (password, Aadhaar number, bank details, declarations) can be stored.

PER_EXAM_KEYS = {"exam_city_1", "exam_city_2", "paper_language"}
_NO_STORE = re.compile(r"password|passcode|captcha|otp|security (question|answer)|aadhaa?r|bank|account|ifsc|"
                       r"upi|card|declar|i agree|undertak|hereby|consent|certify|username|user ?id|registration (no|number)|"
                       r"otr|roll (no|number)|application (no|number)", re.I)


def _answer_key(label: str) -> str:
    return "x_" + re.sub(r"[^a-z0-9]+", "_", (label or "").lower()).strip("_")[:60]


def _answerable(field: dict) -> bool:
    """A field the student may save an answer for, for this exam only."""
    key = field.get("profile_key")
    if key in PER_EXAM_KEYS:
        return True
    return key == "none" and not _NO_STORE.search(field.get("label") or "") and not _NOT_A_VALUE.search(field.get("label") or "")


def _schema_answer_slots(schema: dict) -> dict:
    """answer key -> label, for every answerable field in this exam's form."""
    out = {}
    for sec in (schema or {}).get("sections", []):
        for f in sec.get("fields", []):
            f = _fix_field(f)
            if not _answerable(f):
                continue
            k = f["profile_key"] if f.get("profile_key") in PER_EXAM_KEYS else _answer_key(f.get("label"))
            out.setdefault(k, f.get("label") or k)
    for k in PER_EXAM_KEYS:  # every exam can override the shared city and language choices
        out.setdefault(k, next(x["label"] for x in PROFILE_FIELDS if x["key"] == k))
    return out


def _exam_answers(user_doc: dict, exam_id: str) -> dict:
    return ((user_doc or {}).get("exam_answers") or {}).get(exam_id) or {}


class AnswersUpdate(BaseModel):
    answers: dict[str, str] = Field(max_length=60)


@router.put("/api/me/exam-answers/{exam_id}")
def put_exam_answers(exam_id: str, req: AnswersUpdate, user: dict = Depends(full_user)):
    if len(exam_id) > 80:
        raise HTTPException(status_code=400, detail="Unknown exam.")
    snap = db().collection("exams").document(exam_id).get()
    if not snap.exists:
        raise HTTPException(status_code=404, detail="Exam not found.")
    slots = _schema_answer_slots((snap.to_dict() or {}).get("form_schema") or {})
    ref = db().collection("users").document(user["uid"])
    us = ref.get()
    if not consented(us):
        raise HTTPException(status_code=409, detail="Accept the data notice first.")
    u = us.to_dict() or {}
    age = age_on((u.get("profile") or {}).get("dob", ""))
    consent = u.get("consent") or {}
    if age is not None and age < 18 and not (consent.get("parent_consent") and consent.get("parent_email")):
        raise HTTPException(status_code=409, detail="Under 18: a parent or guardian must agree first, on My profile.")
    current = _exam_answers(u, exam_id)
    for k, v in req.answers.items():
        if k not in slots:
            raise HTTPException(status_code=400, detail=f"'{k}' is not a field of this form.")
        v = str(v or "").strip()[:120]
        if v:
            current[k] = v
        else:
            current.pop(k, None)
    ref.set({"exam_answers": {exam_id: current}, "updated_at": firestore.SERVER_TIMESTAMP}, merge=True)
    return {"exam_id": exam_id, "answers": current}


# ---------- Pre-filled form with code checks ----------

def _checks(key: str, value: str, profile: dict) -> list[str]:
    """Hard checks in code. Returns plain-language problems."""
    v = (value or "").strip()
    out = []
    if not v:
        return out
    if key == "pincode" and not re.fullmatch(r"\d{6}", v):
        out.append("PIN code must be 6 digits.")
    if key == "mobile" and not re.fullmatch(r"(\+91[- ]?)?[6-9]\d{9}", v):
        out.append("Mobile must be a 10-digit Indian number.")
    if key == "email" and not re.fullmatch(r"[^@\s]+@[^@\s]+\.[^@\s]+", v):
        out.append("Email looks wrong.")
    if key in ("full_name", "father_name", "mother_name"):
        if re.search(r"[^A-Za-z .'ऀ-ॿ-]", v):
            out.append("Use letters only, as printed on the certificate.")
        if v != v.upper() and key == "full_name":
            out.append("Many forms print names in capitals; type it exactly as on the Class 10 certificate.")
    if key == "dob":
        a = age_on(v)
        if a is None:
            out.append("Use the date format YYYY-MM-DD.")
        elif a < 13 or a > 70:
            out.append("Check the date of birth.")
    if key == "id_last4" and len(v) != 4:
        out.append("Only the last 4 characters are kept.")
    return out


_NOT_A_VALUE = re.compile(r"result mode|mode of result|grading (type|system)|cgpa or percentage", re.I)
_LIVE = re.compile(r"\blive\b|captured at|webcam", re.I)


def _fix_field(f: dict) -> dict:
    """Corrects mappings the extractor commonly gets wrong, so stored schemas need no re-run."""
    if _NOT_A_VALUE.search(f.get("label") or ""):
        f = {**f, "profile_key": "none", "constraint": f.get("constraint") or "Choose Percentage or CGPA on the site."}
    return f


def _display(key: str, value: str) -> str:
    if key == "dob" and re.fullmatch(r"\d{4}-\d{2}-\d{2}", value or ""):
        y, m, d = value.split("-")
        return f"{d}/{m}/{y}"
    return value


def _upload_status(u: dict, profile: dict, docs: dict) -> str:
    label = (u.get("label") or "").lower()
    doc = u.get("doc")
    if _LIVE.search(label):
        return "at_site"
    if doc == "pwd_certificate" or re.search(r"disab|udid|pwbd|pwd", label):
        if profile and profile.get("pwd") != "Yes":
            return "not_needed"
    if doc == "category_certificate" or re.search(r"caste|category cert|ews cert|obc cert", label):
        if profile and profile.get("category") == "General":
            return "not_needed"
    return "saved" if docs.get(doc) else "needed"


@router.get("/api/forms/{exam_id}")
def get_prefilled_form(exam_id: str, user: Optional[dict] = Depends(optional_user)):
    snap = db().collection("exams").document(exam_id).get()
    if not snap.exists:
        raise HTTPException(status_code=404, detail="Exam not found.")
    exam = snap.to_dict()
    schema = exam.get("form_schema")
    if not schema:
        raise HTTPException(status_code=404, detail="Form fields for this exam are not read yet.")
    profile, docs, answers = {}, {}, {}
    if user:
        us = db().collection("users").document(user["uid"]).get()
        if us.exists:
            u = us.to_dict()
            profile, docs, answers = u.get("profile") or {}, u.get("docs") or {}, _exam_answers(u, exam_id)
    sections, filled, missing, problems = [], 0, 0, 0
    for s in schema.get("sections", []):
        rows = []
        for f in s.get("fields", []):
            f = _fix_field(f)
            key = f.get("profile_key")
            akey = (key if key in PER_EXAM_KEYS else _answer_key(f.get("label"))) if _answerable(f) else None
            answer = answers.get(akey, "") if akey else ""
            value = answer or (profile.get(key, "") if key and key != "none" else "")
            issues = _checks(key, value, profile) if key and key != "none" else []
            status = "filled" if value else ("manual" if key == "none" else "missing")
            f = {**f, "answer_key": akey, "per_exam": bool(answer)}
            filled += status == "filled"
            missing += status == "missing"
            problems += bool(issues)
            rows.append({**f, "value": value, "display": _display(key, value), "status": status, "issues": issues})
        sections.append({"title": s.get("title"), "fields": rows})
    uploads = []
    for u in schema.get("uploads", []):
        st = _upload_status(u, profile, docs)
        uploads.append({**u, "status": st, "saved": st == "saved"})
    # Count a pre-filled form once per student, exam and day, not on every page reload.
    seen_key = (user["uid"], exam_id, datetime.now().strftime("%Y-%m-%d")) if user else None
    if seen_key and seen_key not in _PREFILL_SEEN:
        _PREFILL_SEEN[seen_key] = True
        log_event("form_prefilled", user["uid"], exam_id=exam_id)
    return {
        "exam_id": exam_id, "exam": exam.get("display_name") or exam.get("exam"), "body": exam.get("body"),
        "official_site": exam.get("official_site"), "signed_in": bool(user),
        "sections": sections, "uploads": uploads,
        "summary": {"filled": filled, "missing": missing, "problems": problems},
        "verified_count": schema.get("verified_count"), "image_count": schema.get("image_count"),
        "total": schema.get("total"),
    }


# ---------- Autofill mapping ----------

SENSITIVE = re.compile(r"captcha|\botp\b|one.?time|password|passcode|\bpin\b(?!\s*code)|\bcvv\b|card.?(no|number)|expiry|\bupi\b|"
                       r"net.?banking|\bifsc\b|account.?(no|number)|security.?(code|answer|question)|aadhaar|"
                       r"verif\w*.?code|characters? (shown|in the image)|security check|"
                       r"declar|i agree|undertak|hereby|i accept|terms|i confirm|certify|consent", re.I)
# Words that always mean "never fill", even when the label also says mobile or email ("Mobile OTP").
_ALWAYS = re.compile(r"captcha|\botp\b|one.?time|password|passcode|\bpin\b(?!\s*code)|verif\w*.?code|characters? shown|"
                     r"declar|i agree|i confirm|certify|undertak|hereby", re.I)
_CONTACT = re.compile(r"mobile|phone|e-?mail", re.I)
_POSTAL = re.compile(r"pin\s*-?code|pincode|postal|zip", re.I)  # name="pin" with label "Pin Code" is the postal code


def _is_sensitive(f) -> bool:
    text = " ".join([f.label, f.name, f.placeholder])
    if not SENSITIVE.search(text):
        return False
    label = re.sub(r"\([^)]*\)|\botp\s+(will|would|shall)\s+be\s+sent[^.]*", " ", f.label, flags=re.I)  # "(OTP will be sent)" is a hint, not what the box asks for
    if _ALWAYS.search(label) or (_ALWAYS.search(f.name) and not _POSTAL.search(label)):
        return True
    if _POSTAL.search(label):
        return False
    # "Mobile No. (OTP will be sent)" is the mobile field, not the OTP box: the OTP word is only in the hint.
    return not _CONTACT.search(f.label)


class PageField(BaseModel):
    index: int
    label: str = ""
    name: str = ""
    type: str = "text"
    placeholder: str = ""
    options: list[str] = []

    # Long labels are trimmed, not rejected: real portals have wordy hints, but the prompt stays bounded.
    @field_validator("label", "name", "placeholder", mode="before")
    @classmethod
    def _trim(cls, v):
        return str(v or "")[:300]

    @field_validator("type", mode="before")
    @classmethod
    def _trim_type(cls, v):
        return str(v or "text")[:20]

    @field_validator("options", mode="before")
    @classmethod
    def _trim_opts(cls, v):
        return [str(o)[:120] for o in (v or [])[:60]]


class MapRequest(BaseModel):
    exam_id: Optional[str] = Field(None, max_length=80)
    page_title: str = ""
    portal: str = ""  # host name of the form site, for the student's activity log
    fields: list[PageField] = Field(max_length=300)

    @field_validator("page_title", "portal", mode="before")
    @classmethod
    def _trim(cls, v):
        return str(v or "")[:200]


MAP_SCHEMA = {
    "type": "OBJECT",
    "properties": {"mappings": {"type": "ARRAY", "items": {
        "type": "OBJECT",
        "properties": {
            "index": {"type": "INTEGER"},
            "profile_key": {"type": "STRING", "enum": KEY_ENUM},
            "date_format": {"type": "STRING", "description": "If the field wants a date: the format, e.g. DD/MM/YYYY. Else empty."},
        },
        "required": ["index", "profile_key", "date_format"]}}},
    "required": ["mappings"],
}


def _format_date(iso: str, fmt: str, input_type: str) -> str:
    try:
        d = datetime.strptime(iso[:10], "%Y-%m-%d")
    except ValueError:
        return iso
    if input_type == "date" or not fmt:
        return d.strftime("%Y-%m-%d")
    f = fmt.upper().replace("YYYY", "%Y").replace("YY", "%y").replace("MM", "%m").replace("DD", "%d")
    return d.strftime(f)


def _pick_option(value: str, options: list[str]) -> Optional[str]:
    v = value.strip().lower()
    if not v:
        return None
    norm = lambda s: re.sub(r"[^a-z0-9]", "", s.lower())
    for o in options:
        if o.strip().lower() == v or norm(o) == norm(value):
            return o
    aliases = {"general": ["gen", "ur", "unreserved", "general"], "gen-ews": ["ews"], "obc-ncl": ["obc"],
               "male": ["m", "male"], "female": ["f", "female"], "no": ["no", "n"], "yes": ["yes", "y"],
               "passed": ["passed", "pass"], "appearing": ["appearing", "appeared", "awaited"]}
    for o in options:
        no = norm(o)
        for alias in aliases.get(v, []):
            if no == alias or no.startswith(alias):
                return o
    for o in options:
        if norm(value) and norm(value) in norm(o):
            return o
    return None


@router.post("/api/autofill/map", dependencies=[Depends(limit("autofill", 40, 600)), Depends(capped("autofill"))])
def autofill_map(req: MapRequest, user: dict = Depends(current_user)):
    ratelimit_check(f"autofill-uid:{user['uid']}", 120, 3600)
    us = db().collection("users").document(user["uid"]).get()
    udoc = (us.to_dict() or {}) if us.exists else {}
    profile = dict(udoc.get("profile") or {})
    if not profile:
        raise HTTPException(status_code=409, detail="Fill your SAARTHI profile first.")
    # This exam's own answers (exam city, paper, post choice) win over the shared profile for this form only.
    extras: dict[str, tuple[str, str]] = {}
    if req.exam_id:
        esnap = db().collection("exams").document(req.exam_id).get()
        slots = _schema_answer_slots(((esnap.to_dict() or {}).get("form_schema") or {}) if esnap.exists else {})
        for k, v in _exam_answers(udoc, req.exam_id).items():
            if k in PER_EXAM_KEYS:
                profile[k] = v
            elif k in slots:
                extras[k] = (slots[k], v)
    fields = [f for f in req.fields[:120] if not _is_sensitive(f)
              and f.type not in ("password", "file", "submit", "button", "hidden", "checkbox", "reset", "image")]
    skipped = len(req.fields) - len(fields)
    if not fields:
        return {"fills": [], "skipped": skipped}
    keys = "\n".join(f"- {f['key']}: {f['label']}" for f in PROFILE_FIELDS)
    if extras:
        keys += "\n" + "\n".join(f"- {k}: {lab} (the student's answer for this exam)" for k, (lab, _) in extras.items())
    page = "\n".join(
        f"[{f.index}] label={f.label!r} name={f.name!r} type={f.type} placeholder={f.placeholder!r}"
        + (f" options={f.options[:12]}" if f.options else "") for f in fields)
    prompt = (f"Page: {req.page_title}\nMap each form field on this page to one profile key, or 'none' if no key fits "
              f"or you are unsure. Never map a field to a key with a different meaning (father's name is not the "
              f"candidate's name).\nProfile keys:\n{keys}\n\nPage fields:\n{page}")
    t0 = time.time()
    schema = MAP_SCHEMA
    if extras:
        schema = json.loads(json.dumps(MAP_SCHEMA))
        schema["properties"]["mappings"]["items"]["properties"]["profile_key"]["enum"] = KEY_ENUM + sorted(extras)
    cfg = types.GenerateContentConfig(temperature=0, response_mime_type="application/json", response_schema=schema,
                                      thinking_config=types.ThinkingConfig(thinking_level="LOW"))
    resp = None
    for attempt in range(2):  # one retry for transient network resets
        try:
            resp = client().models.generate_content(model=MAP_MODEL, contents=[prompt], config=cfg)
            break
        except Exception as e:
            logger.warning(f"autofill map attempt {attempt + 1} failed: {e}")
    if resp is None:
        raise HTTPException(status_code=503, detail="Could not reach the matching service. Try again in a moment.")
    _usage("autofill_map", req.exam_id or "", resp, time.time() - t0, MAP_MODEL)
    by_index = {f.index: f for f in fields}
    fills = []
    try:
        mappings = json.loads(resp.text or "{}").get("mappings", [])
    except (ValueError, AttributeError):
        raise HTTPException(status_code=503, detail="Could not match this page. Try again in a moment.")
    for m in mappings:
        f = by_index.get(m.get("index"))
        key = m.get("profile_key")
        if not f or (key not in PROFILE_KEYS and key not in extras):
            continue
        value = str(extras[key][1] if key in extras else profile.get(key) or "")
        if not value:
            continue
        if key == "dob":
            value = _format_date(value, m.get("date_format", ""), f.type)
        if f.options:
            picked = _pick_option(value, f.options)
            if not picked:
                continue
            value = picked
        fills.append({"index": f.index, "key": key, "value": value})
    log_event("autofill_run", user["uid"], exam_id=req.exam_id, filled=len(fills), fields=len(req.fields),
              portal=req.portal.strip().lower()[:80], page_title=req.page_title.strip()[:120])
    return {"fills": fills, "skipped": skipped, "seconds": round(time.time() - t0, 2)}


@router.get("/api/me/autofill-context")
def autofill_context(portal: str = "", user: dict = Depends(current_user)):
    """Exams the extension can fill for: the ones the student tracks or saved answers for.
    Suggests the exam whose official site matches the portal the student has open."""
    us = db().collection("users").document(user["uid"]).get()
    u = (us.to_dict() or {}) if us.exists else {}
    ids = list(dict.fromkeys(list(u.get("tracked") or []) + list((u.get("exam_answers") or {}).keys())))[:40]
    host = re.sub(r"^www\.", "", (portal or "").strip().lower())[:120]
    exams, suggested = [], None
    snaps = db().get_all([db().collection("exams").document(x) for x in ids]) if ids else []
    for snap in snaps:
        if not snap.exists:
            continue
        e = snap.to_dict() or {}
        site = re.sub(r"^https?://", "", (e.get("official_site") or "").lower()).split("/")[0]
        site = re.sub(r"^www\.", "", site)
        exams.append({"id": snap.id, "name": e.get("display_name") or e.get("exam") or snap.id})
        if host and site and suggested is None and (host == site or host.endswith("." + site) or site.endswith("." + host)):
            suggested = snap.id
    exams.sort(key=lambda x: x["name"])
    return {"exams": exams, "suggested": suggested}

# ---------- Eligibility, fee and deadline check (cited) ----------

CHECK_SCHEMA = {
    "type": "OBJECT",
    "properties": {
        "verdict": {"type": "STRING", "enum": ["eligible", "not_eligible", "check"]},
        "reasons": {"type": "ARRAY", "items": {"type": "OBJECT", "properties": {
            "text": {"type": "STRING", "description": "One plain sentence about this student, e.g. 'You are appearing in Class 12 in 2027, which is allowed.'"},
            "ok": {"type": "BOOLEAN"},
            "rule_index": {"type": "INTEGER", "description": "Index into the RULES list this sentence relies on, or -1."}},
            "required": ["text", "ok", "rule_index"]}},
        "fee_index": {"type": "INTEGER", "description": "Index into the FEES list that applies to this student, or -1 if unclear."},
        "fee_note": {"type": "STRING", "description": "Short note on why that fee row applies, or what is unclear."},
    },
    "required": ["verdict", "reasons", "fee_index", "fee_note"],
}
from ratelimit import BoundedCache

_check_cache: dict[str, dict] = BoundedCache(2000)


def _cite(item: dict) -> dict:
    return {k: item.get(k) for k in ("source", "page", "quote", "verified")}


WINDOW_KINDS = ("apply", "late_fee", "correction")


def open_window(exam: dict) -> Optional[dict]:
    """The next window that still closes in the future: regular apply, late fee or correction."""
    today = today_ist().isoformat()
    live = [k for k in exam.get("key_dates") or [] if k.get("kind") in WINDOW_KINDS
            and re.fullmatch(r"\d{4}-\d{2}-\d{2}", k.get("end") or "") and k["end"] >= today]
    if not live:
        return None
    k = sorted(live, key=lambda x: x["end"])[0]
    days = (datetime.strptime(k["end"], "%Y-%m-%d").date() - today_ist()).days
    return {"kind": k.get("kind"), "event": k.get("event"), "start": k.get("start"), "end": k.get("end"),
            "time": k.get("time"), "days_left": days, **_cite(k)}


def _deadline(exam: dict) -> Optional[dict]:
    return open_window(exam)


@router.get("/api/forms/{exam_id}/check", dependencies=[Depends(limit("eligibility", 20, 600)), Depends(capped("eligibility"))])
def eligibility_check(exam_id: str, lang: str = "en", user: dict = Depends(full_user)):
    hindi = lang == "hi"
    snap = db().collection("exams").document(exam_id).get()
    if not snap.exists:
        raise HTTPException(status_code=404, detail="Exam not found.")
    exam = snap.to_dict()
    us = db().collection("users").document(user["uid"]).get()
    profile = (us.to_dict() or {}).get("profile", {}) if us.exists else {}
    keys = ("dob", "gender", "category", "pwd", "nationality", "class12_status", "class12_year", "class12_percent",
            "class10_year", "grad_degree", "grad_year", "grad_percent")
    facts = {k: profile.get(k) for k in keys if profile.get(k)}
    rules = exam.get("eligibility") or []
    fees = exam.get("fees") or []
    cache_key = f"{exam_id}:{exam.get('version')}:{today_ist()}:{'hi' if hindi else 'en'}:{json.dumps(facts, sort_keys=True)}"
    if cache_key not in _check_cache:
        if not facts.get("dob") and not facts.get("class12_status"):
            raise HTTPException(status_code=409, detail="Add your date of birth and education to your profile first.")
        age = age_on(facts.get("dob", ""))
        prompt = (
            f"Exam: {exam.get('exam')} ({exam.get('body')}). Today: {today_ist().isoformat()}.\n"
            f"Student facts (from their profile): {json.dumps(facts)}; age today: {age}.\n\n"
            "RULES (eligibility, from the official notification):\n"
            + "\n".join(f"[{i}] ({r.get('kind')}) {r.get('rule')}" for i, r in enumerate(rules))
            + "\n\nFEES:\n" + "\n".join(f"[{i}] {f.get('item')} | {f.get('category')} | Rs {f.get('amount_inr')}"
                                       f"{' | ' + f['note'] if f.get('note') else ''}" for i, f in enumerate(fees))
            + "\n\nDecide whether this student meets each eligibility rule using ONLY the rules above and the facts "
              "given. If a needed fact is missing, or a rule depends on something not in the facts (for example the "
              "age limit's cut-off date or attempts already used), say what to check and use verdict 'check'. "
              "Never invent a rule. Pick the one fee row for this student's category and gender for the main paper "
              "at centres in India."
            + (" Write every reason text and the fee note in simple Hindi (Devanagari); keep numbers, dates and "
               "exam names as they are." if hindi else ""))
        t0 = time.time()
        resp = None
        for attempt in range(2):
            try:
                resp = client().models.generate_content(
                    model=MAP_MODEL, contents=[prompt],
                    config=types.GenerateContentConfig(temperature=0, response_mime_type="application/json",
                                                       response_schema=CHECK_SCHEMA,
                                                       thinking_config=types.ThinkingConfig(thinking_level="LOW")))
                break
            except Exception as e:
                logger.warning(f"eligibility attempt {attempt + 1} failed: {e}")
        if resp is None:
            raise HTTPException(status_code=503, detail="Could not run the check right now. Try again in a moment.")
        _usage("eligibility_check", exam_id, resp, time.time() - t0, MAP_MODEL)
        _check_cache[cache_key] = json.loads(resp.text)
    out = _check_cache[cache_key]
    reasons = []
    for r in out.get("reasons", []):
        i = r.get("rule_index", -1)
        cite = _cite(rules[i]) if 0 <= i < len(rules) else None
        reasons.append({"text": r.get("text"), "ok": r.get("ok"), "rule": rules[i].get("rule") if cite else None, "cite": cite})
    fi = out.get("fee_index", -1)
    fee = None
    if 0 <= fi < len(fees):
        f = fees[fi]
        fee = {"amount_inr": f.get("amount_inr"), "item": f.get("item"), "category": f.get("category"),
               "note": out.get("fee_note"), "cite": _cite(f)}
    log_event("eligibility_checked", user["uid"], exam_id=exam_id, verdict=out.get("verdict"))
    return {"exam_id": exam_id, "verdict": out.get("verdict"), "reasons": reasons, "fee": fee,
            "fee_note": out.get("fee_note"), "deadline": _deadline(exam)}
