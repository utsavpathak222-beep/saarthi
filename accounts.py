"""
Student accounts: Firebase sign-in, DPDP consent, the profile vault and opt-in documents.

Only the server touches Firestore and Cloud Storage. The browser sends a Firebase ID token,
which is verified here with google-auth (no extra SDK).
"""

import hashlib
import io
import json
import secrets
import logging
import os
import time
from datetime import date, datetime, timedelta, timezone

IST = timezone(timedelta(hours=5, minutes=30))


def today_ist() -> date:
    return datetime.now(IST).date()
from typing import Any, Optional

from fastapi import APIRouter, Depends, File, Form, Header, HTTPException, Query, UploadFile
from fastapi.responses import Response
from google.auth.transport import requests as ga_requests
from google.cloud import firestore, storage
from google.oauth2 import id_token
from pydantic import BaseModel

from ingest import PROJECT_ID

logger = logging.getLogger("saarthi.accounts")
router = APIRouter()

# Private vault bucket, separate from the public notifications bucket so no proof-viewer path can reach it.
BUCKET_NAME = os.environ.get("SAARTHI_VAULT_BUCKET", f"{PROJECT_ID}-vault")
DEVICE_KEY_DAYS = 90
ADMIN_EMAILS = {e.strip().lower() for e in os.environ.get("SAARTHI_ADMIN_EMAILS", "").split(",") if e.strip()}
DOC_TYPES = ("photo", "signature", "marksheet")
CONSENT_VERSION = "2026-11-23"
DEVICE_PREFIX = "sdk_"  # long-lived, revocable key for the browser extension

# The canonical vault. Autofill maps any portal's labels onto these keys.
PROFILE_FIELDS: list[dict[str, Any]] = [
    # Personal
    {"key": "full_name", "label": "Full name (exactly as on Class 10 marksheet)", "group": "personal"},
    {"key": "father_name", "label": "Father's name", "group": "personal"},
    {"key": "mother_name", "label": "Mother's name", "group": "personal"},
    {"key": "dob", "label": "Date of birth", "group": "personal", "type": "date"},
    {"key": "gender", "label": "Gender", "group": "personal", "options": ["Male", "Female", "Transgender"]},
    {"key": "category", "label": "Category", "group": "personal", "options": ["General", "Gen-EWS", "OBC-NCL", "SC", "ST"]},
    {"key": "pwd", "label": "Person with disability (PwD)", "group": "personal", "options": ["No", "Yes"]},
    {"key": "nationality", "label": "Nationality", "group": "personal", "options": ["Indian", "OCI/PIO", "Foreign"]},
    # Contact
    {"key": "email", "label": "Email", "group": "contact", "type": "email"},
    {"key": "mobile", "label": "Mobile number", "group": "contact", "type": "tel"},
    {"key": "address_line1", "label": "Address line 1", "group": "contact"},
    {"key": "address_line2", "label": "Address line 2", "group": "contact"},
    {"key": "city", "label": "City / town", "group": "contact"},
    {"key": "district", "label": "District", "group": "contact"},
    {"key": "state", "label": "State", "group": "contact"},
    {"key": "pincode", "label": "PIN code", "group": "contact"},
    # Education
    {"key": "highest_qualification", "label": "Highest qualification so far", "group": "education",
     "options": ["Class 10", "Class 12 (appearing)", "Class 12 (passed)", "Graduation (final year)",
                 "Graduation (completed)", "Post-graduation (final year)", "Post-graduation (completed)"]},
    {"key": "class12_stream", "label": "Class 12 subjects", "group": "education",
     "options": ["Science (PCM)", "Science (PCB)", "Science (PCMB)", "Commerce", "Arts / Humanities", "Other"]},
    {"key": "grad_field", "label": "Degree subject (if in college)", "group": "education",
     "options": ["Engineering / Technology", "Science", "Commerce", "Arts / Humanities", "Agriculture",
                 "Medical / Dental / AYUSH", "Law", "Management", "Other"]},
    {"key": "teacher_training", "label": "Teacher training (D.El.Ed or B.Ed)", "group": "education",
     "options": ["No", "Pursuing", "Completed"]},
    {"key": "class10_board", "label": "Class 10 board", "group": "education"},
    {"key": "class10_year", "label": "Class 10 passing year", "group": "education"},
    {"key": "class10_roll", "label": "Class 10 roll number", "group": "education"},
    {"key": "class10_percent", "label": "Class 10 percentage / CGPA", "group": "education"},
    {"key": "class12_status", "label": "Class 12 status", "group": "education", "options": ["Passed", "Appearing"]},
    {"key": "class12_board", "label": "Class 12 board", "group": "education"},
    {"key": "class12_year", "label": "Class 12 passing year", "group": "education"},
    {"key": "class12_roll", "label": "Class 12 roll number", "group": "education"},
    {"key": "class12_percent", "label": "Class 12 percentage", "group": "education"},
    {"key": "grad_degree", "label": "Graduation degree", "group": "education"},
    {"key": "grad_university", "label": "Graduation university", "group": "education"},
    {"key": "grad_year", "label": "Graduation year", "group": "education"},
    {"key": "grad_percent", "label": "Graduation percentage", "group": "education"},
    # Identity (never the full number, never an image)
    {"key": "id_type", "label": "Photo ID type", "group": "identity", "options": ["Aadhaar", "PAN", "Passport", "Voter ID", "Driving licence"]},
    {"key": "id_last4", "label": "Photo ID, last 4 digits only", "group": "identity"},
    {"key": "apaar_id", "label": "APAAR / ABC ID (if you have one)", "group": "identity"},
    # Exam preferences
    {"key": "exam_city_1", "label": "Exam city, choice 1", "group": "preferences"},
    {"key": "exam_city_2", "label": "Exam city, choice 2", "group": "preferences"},
    {"key": "paper_language", "label": "Question paper language", "group": "preferences"},
]
PROFILE_KEYS = {f["key"] for f in PROFILE_FIELDS}

_db: Optional[firestore.Client] = None
_gcs: Optional[storage.Client] = None
_req = ga_requests.Request()


def db() -> firestore.Client:
    global _db
    if _db is None:
        _db = firestore.Client(project=PROJECT_ID)
    return _db


def bucket():
    global _gcs
    if _gcs is None:
        _gcs = storage.Client(project=PROJECT_ID)
    return _gcs.bucket(BUCKET_NAME)


def verify_token(token: str) -> dict:
    claims = id_token.verify_firebase_token(token, _req, audience=PROJECT_ID)
    if not claims or not claims.get("email"):
        raise ValueError("Token has no email")
    if not claims.get("email_verified"):
        raise ValueError("Email not verified")
    return claims


def _key_hash(key: str) -> str:
    return hashlib.sha256(key.encode()).hexdigest()


async def current_user(authorization: Optional[str] = Header(None)) -> dict:
    if not authorization or not authorization.lower().startswith("bearer "):
        raise HTTPException(status_code=401, detail="Sign in to use this.")
    token = authorization.split(" ", 1)[1].strip()
    if token.startswith(DEVICE_PREFIX):
        snap = db().collection("device_keys").document(_key_hash(token)).get()
        if not snap.exists:
            raise HTTPException(status_code=401, detail="This extension was disconnected. Connect it again from My profile.")
        d = snap.to_dict()
        created = d.get("created_at")
        if created and datetime.now(timezone.utc) - created > timedelta(days=DEVICE_KEY_DAYS):
            snap.reference.delete()
            raise HTTPException(status_code=401, detail="This extension key expired. Connect it again from My profile.")
        return {"uid": d["uid"], "email": d["email"], "device": True}
    try:
        claims = verify_token(token)
    except Exception as e:
        logger.info(f"Token rejected: {e}")
        raise HTTPException(status_code=401, detail="Your sign-in has expired. Please sign in again.")
    return {"uid": claims["user_id"], "email": claims["email"].lower()}


async def full_user(user: dict = Depends(current_user)) -> dict:
    """A real sign-in. Extension keys can only map and fill fields, never change or delete the account."""
    if user.get("device"):
        raise HTTPException(status_code=403, detail="Do this from the SAARTHI site, not the extension.")
    return user


async def admin_user(user: dict = Depends(full_user)) -> dict:
    if user["email"] not in ADMIN_EMAILS:
        raise HTTPException(status_code=403, detail="Only the SAARTHI team can do this.")
    return user


async def optional_user(authorization: Optional[str] = Header(None)) -> Optional[dict]:
    if not authorization:
        return None
    try:
        return await current_user(authorization)
    except HTTPException:
        return None


def age_on(dob: str, today: Optional[date] = None) -> Optional[int]:
    try:
        d = datetime.strptime(dob[:10], "%Y-%m-%d").date()
    except (TypeError, ValueError):
        return None
    t = today or today_ist()
    return t.year - d.year - ((t.month, t.day) < (d.month, d.day))


def profile_completion(profile: dict) -> int:
    core = [f["key"] for f in PROFILE_FIELDS if f["group"] in ("personal", "contact")]
    core += ["class10_board", "class10_year", "class12_status", "class12_board"]
    filled = sum(1 for k in core if str(profile.get(k) or "").strip())
    return round(100 * filled / len(core))


def log_event(kind: str, uid: Optional[str] = None, **extra) -> None:
    """Counts for /stats. Never blocks the request."""
    try:
        db().collection("events").add({"kind": kind, "uid": uid, "at": firestore.SERVER_TIMESTAMP, **extra})
    except Exception as e:
        logger.debug(f"event log failed: {e}")


def consented(snap) -> bool:
    return bool(snap.exists and ((snap.to_dict() or {}).get("consent") or {}).get("terms"))


def _user_doc(uid: str):
    return db().collection("users").document(uid)


def public_user(snap_dict: dict) -> dict:
    out = dict(snap_dict)
    for k in ("created_at", "updated_at", "consent_at"):
        if hasattr(out.get(k), "isoformat"):
            out[k] = out[k].isoformat()
    profile = out.get("profile") or {}
    out["completion"] = profile_completion(profile)
    out["age"] = age_on(profile.get("dob", ""))
    docs = out.get("docs") or {}
    out["docs"] = {t: {"kb": docs[t].get("kb"), "content_type": docs[t].get("type")}
                   for t in DOC_TYPES if isinstance(docs.get(t), dict)}
    return out


# ---------- Routes ----------

@router.get("/api/profile-schema")
async def profile_schema():
    return {"fields": PROFILE_FIELDS, "consent_version": CONSENT_VERSION}


@router.get("/api/me")
async def get_me(user: dict = Depends(full_user)):
    snap = _user_doc(user["uid"]).get()
    if not consented(snap):
        return {"uid": user["uid"], "email": user["email"], "registered": False}
    return {**public_user(snap.to_dict()), "uid": user["uid"], "registered": True}


class ConsentRequest(BaseModel):
    accept_terms: bool
    marketing: bool = False
    store_documents: bool = False
    parent_email: Optional[str] = None
    parent_consent: bool = False
    source: Optional[str] = None  # "direct" or an institute join code


@router.post("/api/me/consent")
async def give_consent(req: ConsentRequest, user: dict = Depends(full_user)):
    if not req.accept_terms:
        raise HTTPException(status_code=400, detail="Please accept how SAARTHI uses your data to continue.")
    ref = _user_doc(user["uid"])
    snap = ref.get()
    data = {
        "email": user["email"],
        "consent": {
            "version": CONSENT_VERSION,
            "terms": True,
            "marketing": bool(req.marketing),
            "store_documents": bool(req.store_documents),
            "parent_email": (req.parent_email or "").strip().lower() or None,
            "parent_consent": bool(req.parent_consent),
        },
        "consent_at": firestore.SERVER_TIMESTAMP,
        "updated_at": firestore.SERVER_TIMESTAMP,
    }
    if not snap.exists:
        data.update({"created_at": firestore.SERVER_TIMESTAMP, "source": req.source or "direct",
                     "profile": {"email": user["email"]}, "tracked": [], "docs": {}})
        log_event("signup", user["uid"], source=req.source or "direct")
    ref.set(data, merge=True)
    if not req.store_documents:
        _delete_docs(user["uid"])
        ref.update({"docs": {}})
    return await get_me(user)


class ProfileUpdate(BaseModel):
    profile: dict[str, Any]


@router.put("/api/me/profile")
async def put_profile(req: ProfileUpdate, user: dict = Depends(full_user)):
    ref = _user_doc(user["uid"])
    snap = ref.get()
    if not consented(snap):
        raise HTTPException(status_code=409, detail="Accept the data notice first.")
    current = (snap.to_dict() or {}).get("profile") or {}
    for k, v in req.profile.items():
        if k in PROFILE_KEYS:
            v = str(v).strip()[:200] if v is not None else ""
            if k == "id_last4":
                v = "".join(ch for ch in v if ch.isalnum())[-4:]
            current[k] = v
    age = age_on(current.get("dob", ""))
    consent = (snap.to_dict() or {}).get("consent") or {}
    if age is not None and age < 18 and not (consent.get("parent_consent") and consent.get("parent_email")):
        raise HTTPException(status_code=409, detail="This date of birth is under 18. A parent or guardian must agree first: "
                            "open 'Your data' on this page, tick 'I am under 18' and add their email.")
    ref.set({"profile": current, "updated_at": firestore.SERVER_TIMESTAMP}, merge=True)
    if profile_completion(current) == 100:
        log_event("profile_complete", user["uid"])
    return await get_me(user)


class TrackUpdate(BaseModel):
    tracked: list[str]


@router.put("/api/me/tracked")
async def put_tracked(req: TrackUpdate, user: dict = Depends(full_user)):
    ids = sorted({str(x)[:80] for x in req.tracked})[:50]
    ref = _user_doc(user["uid"])
    snap = ref.get()
    before = set(((snap.to_dict() or {}).get("tracked") or []) if snap.exists else [])
    ref.set({"tracked": ids, "updated_at": firestore.SERVER_TIMESTAMP}, merge=True)
    for x in set(ids) - before:
        log_event("exam_tracked", user["uid"], exam_id=x)
    return {"tracked": ids}


@router.post("/api/me/docs/{doc_type}")
async def upload_doc(doc_type: str, file: UploadFile = File(...), user: dict = Depends(full_user)):
    if doc_type not in DOC_TYPES:
        raise HTTPException(status_code=400, detail="Unknown document type.")
    snap = _user_doc(user["uid"]).get()
    if not snap.exists or not ((snap.to_dict() or {}).get("consent") or {}).get("store_documents"):
        raise HTTPException(status_code=403, detail="Turn on 'Save my photo and signature' first.")
    content = await file.read()
    if not content or len(content) > 5 * 1024 * 1024:
        raise HTTPException(status_code=400, detail="File must be under 5 MB.")
    ctype = file.content_type or "application/octet-stream"
    if ctype not in ("image/jpeg", "image/png", "application/pdf"):
        raise HTTPException(status_code=400, detail="Use a JPG, PNG or PDF.")
    blob = bucket().blob(f"vault/{user['uid']}/{doc_type}")
    blob.upload_from_string(content, content_type=ctype)
    _user_doc(user["uid"]).set({"docs": {doc_type: {"kb": round(len(content) / 1024, 1), "type": ctype,
                                                     "name": (file.filename or doc_type)[:80],
                                                     "at": time.time()}}}, merge=True)
    log_event("doc_saved", user["uid"], doc_type=doc_type)
    return {"saved": doc_type, "kb": round(len(content) / 1024, 1)}


@router.get("/api/me/docs/{doc_type}")
async def get_doc(doc_type: str, exam_id: Optional[str] = Query(None, max_length=80),
                  min_kb: Optional[float] = Query(None, gt=0, le=5000), max_kb: Optional[float] = Query(None, gt=0, le=5000),
                  jpeg_only: bool = False, user: dict = Depends(current_user)):
    """The saved file. With an exam or a size range (the extension reads it from the portal's own label),
    a photo or signature is re-encoded to fit that form's limits; the saved original never changes."""
    if doc_type not in DOC_TYPES:
        raise HTTPException(status_code=400, detail="Unknown document type.")
    blob = bucket().blob(f"vault/{user['uid']}/{doc_type}")
    if not blob.exists():
        raise HTTPException(status_code=404, detail="Not saved.")
    data = blob.download_as_bytes()
    ctype = blob.content_type or "application/octet-stream"
    headers = {"Cache-Control": "no-store"}
    lo, hi, fmt, w, h = min_kb, max_kb, "", None, None
    if exam_id and not (lo or hi):
        try:
            from checker import find_doc_spec
            from status import get_exam_data
            spec = find_doc_spec(get_exam_data(exam_id).get("documents", []), doc_type) or {}
            if spec.get("doc") == doc_type:  # a live-photo or other spec says nothing about this file
                lo, hi, fmt, w, h = spec.get("min_kb"), spec.get("max_kb"), (spec.get("format") or "").lower(), spec.get("width"), spec.get("height")
        except Exception as e:
            logger.info(f"no document spec for {exam_id}/{doc_type}: {e}")
    if lo and hi and lo >= hi:
        lo = None
    if lo or hi:
        n = lambda x: "" if not x else (f"{x:g}" if isinstance(x, (int, float)) else str(x))
        headers["X-Saarthi-Limit"] = f"{n(lo)}-{n(hi)} KB"
    if doc_type in ("photo", "signature") and ctype in ("image/jpeg", "image/png"):
        wants_jpeg = jpeg_only or ("jp" in fmt and "png" not in fmt)
        too_big = bool(hi) and len(data) > hi * 1000
        too_small = bool(lo) and len(data) < lo * 1024
        if too_big or too_small or (wants_jpeg and ctype == "image/png"):
            import asyncio
            from checker import fit_image
            before = len(data)
            data = await asyncio.to_thread(fit_image, data, doc_type, lo, hi, w, h)
            ctype = "image/jpeg"
            headers["X-Saarthi-Fit"] = f"{round(before / 1024)} KB to {round(len(data) / 1024)} KB"
    return Response(content=data, media_type=ctype, headers=headers)


@router.delete("/api/me/docs/{doc_type}")
async def delete_doc(doc_type: str, user: dict = Depends(full_user)):
    if doc_type not in DOC_TYPES:
        raise HTTPException(status_code=400, detail="Unknown document type.")
    try:
        bucket().blob(f"vault/{user['uid']}/{doc_type}").delete()
    except Exception:
        pass
    _user_doc(user["uid"]).set({"docs": {doc_type: firestore.DELETE_FIELD}}, merge=True)
    return {"deleted": doc_type}


def _delete_docs(uid: str) -> None:
    try:
        for b in bucket().list_blobs(prefix=f"vault/{uid}/"):
            b.delete()
    except Exception as e:
        logger.warning(f"vault cleanup failed for {uid}: {e}")


@router.post("/api/me/device-key")
async def create_device_key(user: dict = Depends(full_user)):
    """Key for the SAARTHI Autofill extension. Stored only as a hash; revoked with one call."""
    if user.get("device"):
        raise HTTPException(status_code=403, detail="Connect from the SAARTHI site.")
    if not consented(_user_doc(user["uid"]).get()):
        raise HTTPException(status_code=409, detail="Accept the data notice first.")
    key = DEVICE_PREFIX + secrets.token_urlsafe(32)
    db().collection("device_keys").document(_key_hash(key)).set(
        {"uid": user["uid"], "email": user["email"], "created_at": firestore.SERVER_TIMESTAMP})
    log_event("extension_connected", user["uid"])
    return {"key": key}


def _revoke_device_keys(uid: str) -> int:
    n = 0
    for d in db().collection("device_keys").where("uid", "==", uid).stream():
        d.reference.delete()
        n += 1
    return n


@router.delete("/api/me/device-keys")
async def revoke_device_keys(user: dict = Depends(current_user)):
    return {"revoked": _revoke_device_keys(user["uid"])}


@router.get("/api/me/export")
async def export_me(user: dict = Depends(full_user)):
    snap = _user_doc(user["uid"]).get()
    raw = snap.to_dict() if snap.exists else {}
    data = public_user(raw) if snap.exists else {}
    data["documents_saved"] = {t: {k: str(v) for k, v in (raw.get("docs") or {}).get(t, {}).items()}
                               for t in (raw.get("docs") or {})}
    data["activity"] = [{k: str(v) for k, v in e.to_dict().items() if k != "uid"}
                        for e in db().collection("events").where("uid", "==", user["uid"]).stream()]
    data["extension_keys"] = sum(1 for _ in db().collection("device_keys").where("uid", "==", user["uid"]).stream())
    body = json.dumps({"uid": user["uid"], **data}, indent=2, ensure_ascii=False, default=str)
    return Response(content=body, media_type="application/json",
                    headers={"Content-Disposition": "attachment; filename=saarthi-my-data.json"})


ACTIVITY_KINDS = {"signup", "profile_complete", "doc_saved", "extension_connected", "form_prefilled",
                  "autofill_run", "eligibility_checked", "batch_joined", "exam_tracked"}


def student_stats() -> dict:
    """Aggregate counts for /stats. No names, emails or per-student rows ever leave this function."""
    from collections import Counter
    users = [u.to_dict() or {} for u in db().collection("users").stream()]
    tracked = Counter(x for u in users for x in (u.get("tracked") or []))
    kinds = Counter()
    fields_filled = 0
    for e in db().collection("events").stream():
        d = e.to_dict() or {}
        kinds[d.get("kind")] += 1
        if d.get("kind") == "autofill_run":
            fields_filled += int(d.get("filled") or 0)
    names = {}
    for x, _ in tracked.most_common(5):
        snap = db().collection("exams").document(x).get()
        ex = snap.to_dict() if snap.exists else {}
        names[x] = ex.get("display_name") or ex.get("exam") or x
    return {
        "students": len(users),
        "profiles_complete": sum(1 for u in users if profile_completion(u.get("profile") or {}) == 100),
        "docs_opt_in": sum(1 for u in users if (u.get("consent") or {}).get("store_documents")),
        "marketing_opt_in": sum(1 for u in users if (u.get("consent") or {}).get("marketing")),
        "exams_tracked": sum(tracked.values()),
        "forms_prefilled": kinds["form_prefilled"],
        "autofill_runs": kinds["autofill_run"],
        "fields_autofilled": fields_filled,
        "eligibility_checks": kinds["eligibility_checked"],
        "top_tracked": [{"exam_id": x, "exam": names[x], "students": n} for x, n in tracked.most_common(5)],
    }


@router.get("/api/me/activity")
async def my_activity(user: dict = Depends(full_user)):
    """The student's own log: forms pre-filled, autofill runs, eligibility checks. Newest first."""
    rows = []
    for e in db().collection("events").where("uid", "==", user["uid"]).stream():
        d = e.to_dict()
        if d.get("kind") not in ACTIVITY_KINDS:
            continue
        at = d.get("at")
        rows.append({k: d.get(k) for k in ("kind", "exam_id", "portal", "page_title", "filled", "fields", "verdict", "doc_type", "code")
                     if d.get(k) not in (None, "")} | {"at": at.isoformat() if hasattr(at, "isoformat") else None})
    rows.sort(key=lambda r: r.get("at") or "", reverse=True)
    names = {}
    for r in rows:
        x = r.get("exam_id")
        if x and x not in names:
            snap = db().collection("exams").document(x).get()
            ex = snap.to_dict() if snap.exists else {}
            names[x] = ex.get("display_name") or ex.get("exam") or x
        if x:
            r["exam"] = names[x]
    return {"activity": rows[:60], "total": len(rows)}


def _delete_auth_account(uid: str) -> None:
    """Server-side delete of the Firebase login, so it goes even if the browser call fails."""
    try:
        import google.auth
        from google.auth.transport.requests import AuthorizedSession
        creds, _ = google.auth.default(scopes=["https://www.googleapis.com/auth/cloud-platform"])
        r = AuthorizedSession(creds).post(
            f"https://identitytoolkit.googleapis.com/v1/projects/{PROJECT_ID}/accounts:delete",
            json={"localId": uid}, headers={"x-goog-user-project": PROJECT_ID}, timeout=10)
        if r.status_code >= 400 and "USER_NOT_FOUND" not in r.text:
            logger.warning(f"auth delete for {uid}: {r.status_code} {r.text[:200]}")
    except Exception as e:
        logger.warning(f"auth delete failed for {uid}: {e}")


@router.delete("/api/me")
async def delete_me(user: dict = Depends(full_user)):
    """Deletes the profile, saved documents and batch memberships. The Firebase login itself
    is deleted by the browser (user.delete()) right after this call."""
    uid = user["uid"]
    _delete_docs(uid)
    _revoke_device_keys(uid)
    snap = _user_doc(uid).get()
    for batch_id in ((snap.to_dict() or {}).get("batches") or []) if snap.exists else []:
        try:
            db().collection("batches").document(batch_id).collection("members").document(uid).delete()
            db().collection("batches").document(batch_id).update({"member_count": firestore.Increment(-1)})
        except Exception as e:
            logger.warning(f"membership cleanup failed for {uid}/{batch_id}: {e}")
    for b in db().collection("batches").where("owner_uid", "==", uid).stream():
        for m in b.reference.collection("members").stream():
            db().collection("users").document(m.id).set({"batches": firestore.ArrayRemove([b.id])}, merge=True)
            m.reference.delete()
        b.reference.delete()
    for e in db().collection("events").where("uid", "==", uid).stream():
        e.reference.delete()
    _user_doc(uid).delete()
    _delete_auth_account(uid)
    log_event("account_deleted", None)
    return {"deleted": True}
