"""
SAARTHI FastAPI Web Application
Provides the ingest API, background job tracking, exam rules inspection, and browser dashboard.
"""

import asyncio
import logging
import os
import re
import json
import time
import uuid
from typing import Any, Optional

from fastapi import BackgroundTasks, Depends, FastAPI, HTTPException, File, Form, Request, UploadFile, WebSocket
from fastapi.middleware.cors import CORSMiddleware
from fastapi.middleware.gzip import GZipMiddleware
from fastapi.responses import FileResponse, HTMLResponse, JSONResponse, Response
from starlette.exceptions import HTTPException as StarletteHTTPException
from fastapi.staticfiles import StaticFiles
from google.cloud import firestore
from pydantic import BaseModel, Field, field_validator

import ratelimit
from ratelimit import limit

SAARTHI_ORIGIN = re.compile(r"https://([a-z0-9-]+---)?(saarthi-tzmkvprbra-el\.a\.run\.app|saarthi-321232997426\.asia-south1\.run\.app)|http://(localhost|127\.0\.0\.1):8090")
VOICE_MAX_SECONDS = 300

import modelroute
from ingest import PROJECT_ID, ingest_exam
from answer import ask_exam
from status import build_status_summary
from checker import check_photo_or_signature, check_marksheet, prewarm_samples, fix_document
from pdf_viewer import render_page_image, render_page_image_with_meta
from voice_service import handle_voice_session, VOICE_LANGS
import accounts
from accounts import admin_user
import forms
import institute
from catalog_service import (
    get_grouped_catalog,
    ingest_catalog_item,
    get_system_stats,
    BUCKET_NAME,
)

logger = logging.getLogger("saarthi.api")
logging.basicConfig(level=logging.INFO)

app = FastAPI(
    title="SAARTHI Form-Readiness Layer",
    description="Official exam notification parser and student form-readiness assistant.",
    version="1.0.0",
    docs_url=None, redoc_url=None, openapi_url=None,
)

app.add_middleware(GZipMiddleware, minimum_size=1024)


@app.middleware("http")
async def revalidate_static(request, call_next):
    # Static files keep their ETag, but browsers must revalidate so a deploy never serves stale JS/CSS.
    response = await call_next(request)
    if request.url.path.startswith(("/static/", "/extension/")):
        response.headers.setdefault("Cache-Control", "no-cache")
    response.headers.setdefault("X-Content-Type-Options", "nosniff")
    response.headers.setdefault("Referrer-Policy", "strict-origin-when-cross-origin")
    response.headers.setdefault("X-Frame-Options", "SAMEORIGIN")
    response.headers.setdefault("Strict-Transport-Security", "max-age=31536000")
    # Conservative CSP: blocks plugins, <base> hijacking and framing by other sites without touching sign-in scripts.
    response.headers.setdefault("Content-Security-Policy", "object-src 'none'; base-uri 'self'; frame-ancestors 'self'")
    response.headers.setdefault("Permissions-Policy", "camera=(self), microphone=(self), geolocation=(), payment=()")
    if request.url.path in ("/", "/stats"):
        response.headers.setdefault("Cache-Control", "no-cache")
    return response


MAX_PDF_BYTES = 20 * 1024 * 1024
MAX_IMAGE_BYTES = 5 * 1024 * 1024


async def read_capped(file: UploadFile, cap: int) -> bytes:
    data = await file.read(cap + 1)
    if not data:
        raise HTTPException(status_code=400, detail="Uploaded file is empty.")
    if len(data) > cap:
        raise HTTPException(status_code=413, detail=f"File is too large. The limit is {cap // (1024 * 1024)} MB.")
    return data


app.include_router(accounts.router)
app.include_router(forms.router)
app.include_router(institute.router)
app.add_middleware(
    CORSMiddleware,
    # Same-origin pages need no CORS; this allows only SAARTHI's own hosts (live, verN tags, local dev).
    allow_origin_regex=r"https://([a-z0-9-]+---)?(saarthi-tzmkvprbra-el\.a\.run\.app|saarthi-321232997426\.asia-south1\.run\.app)",
    allow_credentials=False,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Background job tracking. Cloud Run can run several instances, so a status poll may land on an
# instance that never saw the job: every write is mirrored to Firestore and lookups fall back to it.
_jobs_db = None


def _jobs_collection():
    global _jobs_db
    if _jobs_db is None:
        _jobs_db = firestore.Client(project=PROJECT_ID)
    return _jobs_db.collection("ingest_jobs")


def _persist_job(job: dict) -> None:
    try:
        _jobs_collection().document(job["job_id"]).set(dict(job))
    except Exception as e:  # status mirroring must never break the ingest itself
        logger.warning(f"Could not persist job {job.get('job_id')}: {e}")


class _JobDoc(dict):
    def __setitem__(self, key, value):
        super().__setitem__(key, value)
        _persist_job(self)


class _JobStore(dict):
    def __setitem__(self, key, value):
        doc = _JobDoc(value)
        super().__setitem__(key, doc)
        _persist_job(doc)

    def get(self, key, default=None):
        hit = super().get(key)
        if hit is not None:
            return hit
        try:
            snap = _jobs_collection().document(key).get()
            if snap.exists:
                return snap.to_dict()
        except Exception as e:
            logger.warning(f"Could not load job {key}: {e}")
        return default


JOBS: dict[str, dict[str, Any]] = _JobStore()


class IngestRequest(BaseModel):
    exam_id: str
    body: str
    session: str
    gcs_paths: list[str]


class IngestJobStatus(BaseModel):
    job_id: str
    status: str
    rule_count: int
    verified_count: int
    seconds: float
    error: Optional[str] = None


class AskRequest(BaseModel):
    exam_id: str = Field(max_length=80)
    profile: dict[str, Any] = Field(default_factory=dict, max_length=40)
    question: str = Field(min_length=1, max_length=600)

    @field_validator("profile")
    @classmethod
    def _small_values(cls, v):
        if any(len(str(x)) > 300 for x in v.values()) or any(len(str(k)) > 60 for k in v):
            raise ValueError("Profile values are too long.")
        return v


class StatusRequest(BaseModel):
    exam_id: str


def run_ingest_job(job_id: str, req: IngestRequest):
    """Background worker for PDF ingestion with status callbacks."""
    def progress_callback(status: str, rule_count: int, verified_count: int, seconds: float, error: Optional[str] = None):
        if job_id in JOBS:
            JOBS[job_id]["status"] = status
            JOBS[job_id]["rule_count"] = rule_count
            JOBS[job_id]["verified_count"] = verified_count
            JOBS[job_id]["seconds"] = seconds
            JOBS[job_id]["error"] = error

    try:
        logger.info(f"Starting background ingest job {job_id} for {req.exam_id}")
        ingest_exam(
            exam_id=req.exam_id,
            body=req.body,
            session=req.session,
            gcs_paths=req.gcs_paths,
            progress_callback=progress_callback,
        )
    except Exception as e:
        logger.exception(f"Job {job_id} failed: {e}")
        JOBS[job_id]["status"] = "error"
        JOBS[job_id]["error"] = str(e)


@app.post("/api/ingest", response_model=dict)
async def start_ingest(req: IngestRequest, background_tasks: BackgroundTasks, _admin: dict = Depends(admin_user)):
    """Team-only: ingest PDFs already in the docs bucket. Students use upload-and-ingest or the catalog."""
    if not req.gcs_paths or any(not g.startswith(f"gs://{BUCKET_NAME}/") or "/vault/" in g or ".." in g
                                for g in req.gcs_paths):
        raise HTTPException(status_code=400, detail="Files must be notification PDFs in the SAARTHI docs bucket.")
    job_id = str(uuid.uuid4())
    JOBS[job_id] = {
        "job_id": job_id,
        "exam_id": req.exam_id,
        "status": "queued",
        "rule_count": 0,
        "verified_count": 0,
        "seconds": 0.0,
        "error": None,
        "created_at": time.time(),
    }
    background_tasks.add_task(run_ingest_job, job_id, req)
    return {"job_id": job_id, "status": "queued"}


@app.get("/api/ingest/{job_id}", response_model=IngestJobStatus)
async def get_ingest_status(job_id: str):
    """Polls ingestion status (queued, reading, verifying, done, error)."""
    job = JOBS.get(job_id)
    if not job:
        raise HTTPException(status_code=404, detail="Job not found")
    return IngestJobStatus(
        job_id=job["job_id"],
        status=job["status"],
        rule_count=job["rule_count"],
        verified_count=job["verified_count"],
        seconds=job["seconds"],
        error=job.get("error"),
    )


@app.get("/api/catalog")
def get_catalog_api():
    """Returns all catalog entries grouped into Exams and Government jobs with computed badge status."""
    try:
        return get_grouped_catalog()
    except Exception as e:
        logger.exception(f"Failed to fetch catalog: {e}")
        raise HTTPException(status_code=500, detail="Something went wrong. Please try again.")


@app.post("/api/catalog/{catalog_id}/ingest", dependencies=[Depends(limit("ingest", 4, 3600)), Depends(ratelimit.capped("ingest"))])
def ingest_catalog_endpoint(catalog_id: str):
    """
    On-demand ingest for a catalog entry with strict HTTPS certificate verification.
    If download fails, switches entry to 'manual_upload' and raises error.
    """
    if firestore.Client(project=PROJECT_ID).collection("exams").document(catalog_id).get().exists:
        raise HTTPException(status_code=409, detail="This exam is already checked and ready. Open it from the list.")
    try:
        job_id = ingest_catalog_item(catalog_id, JOBS)
        return {"job_id": job_id, "status": "downloading", "exam_id": catalog_id}
    except ValueError as ve:
        raise HTTPException(status_code=400, detail=str(ve))
    except Exception as e:
        logger.exception(f"Catalog ingest failed for {catalog_id}: {e}")
        raise HTTPException(status_code=500, detail="Could not start the check. Please try again.")


@app.post("/api/upload-and-ingest", dependencies=[Depends(limit("ingest", 4, 3600)), Depends(ratelimit.capped("ingest"))])
async def upload_and_ingest_endpoint(
    file: UploadFile = File(...),
    body: str = Form(..., max_length=120),
    exam: str = Form(..., max_length=120),
    session: str = Form(..., max_length=60),
    user: dict = Depends(accounts.full_user),
):
    """
    Manual 'Add a notification' upload (PDF + body + exam + session)
    for anything not in the catalog.
    """
    try:
        from google.cloud import storage

        clean_slug = re.sub(r"[^a-z0-9]+", "_", f"{body}_{exam}_{session}".lower()).strip("_")
        exam_id = clean_slug[:40] or f"custom_{int(time.time())}"
        # A student upload never replaces an exam that already exists: it gets its own id.
        if firestore.Client(project=PROJECT_ID).collection("exams").document(exam_id).get().exists:
            exam_id = f"{exam_id[:33]}_u{uuid.uuid4().hex[:5]}"

        pdf_bytes = await read_capped(file, MAX_PDF_BYTES)
        if not pdf_bytes.startswith(b"%PDF"):
            raise HTTPException(status_code=400, detail="Please upload the notification as a PDF file.")

        base = re.sub(r"[^A-Za-z0-9._-]+", "_", os.path.basename(file.filename or ""))[:80].strip("._")
        filename = base if base.lower().endswith(".pdf") else f"{base or exam_id}.pdf"
        storage_client = storage.Client(project=PROJECT_ID)
        bucket = storage_client.bucket(BUCKET_NAME)
        gcs_blob_name = f"{exam_id}/{filename}"
        blob = bucket.blob(gcs_blob_name)
        blob.upload_from_string(pdf_bytes, content_type="application/pdf")
        gcs_path = f"gs://{BUCKET_NAME}/{gcs_blob_name}"

        job_id = str(uuid.uuid4())
        JOBS[job_id] = {
            "job_id": job_id,
            "exam_id": exam_id,
            "status": "reading",
            "rule_count": 0,
            "verified_count": 0,
            "seconds": 0.0,
            "error": None,
            "created_at": time.time(),
        }

        def progress_callback(status: str, rule_count: int, verified_count: int, seconds: float, error: Optional[str] = None):
            if job_id in JOBS:
                JOBS[job_id]["status"] = status
                JOBS[job_id]["rule_count"] = rule_count
                JOBS[job_id]["verified_count"] = verified_count
                JOBS[job_id]["seconds"] = seconds
                JOBS[job_id]["error"] = error

        def run_worker():
            try:
                ingest_exam(
                    exam_id=exam_id,
                    body=body,
                    session=session,
                    gcs_paths=[gcs_path],
                    progress_callback=progress_callback,
                )
                # Provenance: this exam came from a signed-in user's upload, not from the curated catalog.
                firestore.Client(project=PROJECT_ID).collection("exams").document(exam_id).set(
                    {"origin": "user_upload", "uploaded_by": user["uid"]}, merge=True)
                accounts.log_event("exam_uploaded", user["uid"], exam_id=exam_id)
            except Exception as err:
                logger.exception(f"Manual ingest failed for {exam_id}: {err}")
                JOBS[job_id]["status"] = "error"
                JOBS[job_id]["error"] = "Could not read this notification. Check that it is the official PDF and try again."

        import threading
        t = threading.Thread(target=run_worker, daemon=True)
        t.start()

        return {"job_id": job_id, "exam_id": exam_id, "status": "reading"}
    except HTTPException:
        raise
    except Exception as e:
        logger.exception(f"Manual upload failed: {e}")
        raise HTTPException(status_code=500, detail="Upload failed. Please try again.")


_STATS_CACHE: dict = {}


@app.get("/api/stats", dependencies=[Depends(limit("stats", 30, 60))])
def get_stats_api():
    """Returns system stats: ready exams vs catalog total, rules, verified %, answers served, latency, tokens, cost."""
    hit = _STATS_CACHE.get("v")
    if hit and time.time() - hit[0] < 60:
        return hit[1]
    try:
        out = get_system_stats()
        try:
            out["students"] = accounts.student_stats()
        except Exception as e:
            logger.warning(f"student stats failed: {e}")
        _STATS_CACHE["v"] = (time.time(), out)
        return out
    except Exception as e:
        logger.exception(f"Failed to get stats: {e}")
        raise HTTPException(status_code=500, detail="Something went wrong. Please try again.")


@app.post("/api/status")
def get_status_post(req: StatusRequest):
    """
    Returns the Form Readiness Checklist in pure code (<50ms):
    can_apply, documents_checklist, form_traps, deadlines, and banner.
    Does not call LLM.
    """
    try:
        return build_status_summary(req.exam_id)
    except ValueError as ve:
        raise HTTPException(status_code=404, detail=str(ve))
    except Exception as e:
        logger.exception(f"Error building status for {req.exam_id}: {e}")
        raise HTTPException(status_code=500, detail="Something went wrong. Please try again.")


@app.get("/api/status/{exam_id}")
def get_status_get(exam_id: str):
    """GET variant of /api/status for convenience and instant curl queries."""
    try:
        return build_status_summary(exam_id)
    except ValueError as ve:
        raise HTTPException(status_code=404, detail=str(ve))
    except Exception as e:
        logger.exception(f"Error building status for {exam_id}: {e}")
        raise HTTPException(status_code=500, detail="Something went wrong. Please try again.")


@app.get("/favicon.ico", include_in_schema=False)
async def favicon_ico():
    return Response(status_code=204)


@app.on_event("startup")
async def startup_event():
    logger.info("Application starting up: prewarming sample doc check cache in background...")
    asyncio.create_task(asyncio.to_thread(prewarm_samples))
    asyncio.create_task(asyncio.to_thread(modelroute.check_at_start))


# The demo's own sample files (Rahul's photo, signature, marksheet). Their results are cached by the checker, so
# repeat runs cost nothing; they skip the per-IP limit so rehearsals or a shared venue Wi-Fi IP never block the demo.
import hashlib as _hashlib
_SAMPLE_DIR = os.path.join(os.path.dirname(__file__), "static", "samples")
SAMPLE_HASHES = set()
if os.path.isdir(_SAMPLE_DIR):
    for _n in os.listdir(_SAMPLE_DIR):
        with open(os.path.join(_SAMPLE_DIR, _n), "rb") as _f:
            SAMPLE_HASHES.add(_hashlib.sha256(_f.read()).hexdigest())


def _is_sample(content: bytes) -> bool:
    return _hashlib.sha256(content).hexdigest() in SAMPLE_HASHES


@app.post("/api/check-doc")
async def check_document_endpoint(
    request: Request,
    file: UploadFile = File(...),
    doc_type: str = Form(...),
    exam_id: str = Form(...),
    typed_name: Optional[str] = Form(None),
    typed_dob: Optional[str] = Form(None),
    stage: str = Form("full"),
):
    """
    Checks an uploaded document (photo, signature, or marksheet):
    - Photo/Signature: Pillow measures KB, format, dimensions; Gemini 3.8 Flash evaluates visual rules.
    - Marksheet: Gemini 3.8 Flash extracts name/DOB; code checks consistency against student profile.
    - Runs in asyncio.to_thread to avoid blocking FastAPI event loop during concurrent checks.
    - Supports stage='code' (instant Pillow checks) vs stage='full' (code + Gemini vision).
    - Never stores files to disk.
    """
    try:
        content = await read_capped(file, MAX_IMAGE_BYTES)
        sample = _is_sample(content)
        if not sample:
            ratelimit.check(f"checkdoc:{ratelimit.client_ip(request)}", 40, 600)

        doc_type_clean = doc_type.strip().lower()
        if doc_type_clean not in ("photo", "signature", "marksheet"):
            raise HTTPException(status_code=400, detail="Unsupported doc_type. Expected photo, signature or marksheet.")
        if stage != "code" and not sample:  # only the Gemini stage counts against the daily cap; Pillow checks are free
            ratelimit.daily_cap("checkdoc")
        if doc_type_clean in ("photo", "signature"):
            result = await asyncio.to_thread(
                check_photo_or_signature,
                file_bytes=content,
                filename=file.filename or f"{doc_type_clean}.jpg",
                doc_type=doc_type_clean,
                exam_id=exam_id,
                stage=stage,
            )
        elif doc_type_clean == "marksheet":
            result = await asyncio.to_thread(
                check_marksheet,
                file_bytes=content,
                filename=file.filename or "marksheet",
                content_type=file.content_type or "",
                exam_id=exam_id,
                typed_name=typed_name,
                typed_dob=typed_dob,
                stage=stage,
            )
        else:
            raise HTTPException(
                status_code=400,
                detail=f"Unsupported doc_type '{doc_type}'. Expected 'photo', 'signature', or 'marksheet'.",
            )

        return result
    except HTTPException:
        raise
    except Exception as e:
        logger.exception(f"Error in /api/check-doc: {e}")
        raise HTTPException(status_code=500, detail="Something went wrong. Please try again.")


@app.post("/api/fix-doc")
async def fix_document_endpoint(
    request: Request,
    file: UploadFile = File(...),
    doc_type: str = Form(...),
    exam_id: str = Form(...),
):
    """
    Auto-fixes photo or signature size & format failures using Pillow:
    Converts to JPEG, scales down if needed, binary-searches JPEG quality (95->30).
    Never crops the face or changes content.
    Returns fixed file data_url and before/after KB.
    """
    try:
        content = await read_capped(file, MAX_IMAGE_BYTES)
        if not _is_sample(content):  # Pillow only, but still limited for anything that isn't the demo sample
            ratelimit.check(f"fixdoc:{ratelimit.client_ip(request)}", 40, 600)

        doc_type_clean = doc_type.strip().lower()
        if doc_type_clean not in ("photo", "signature"):
            raise HTTPException(
                status_code=400,
                detail=f"Auto-fix is only supported for 'photo' and 'signature', not '{doc_type}'.",
            )

        result = await asyncio.to_thread(
            fix_document,
            file_bytes=content,
            filename=file.filename or f"{doc_type_clean}.jpg",
            doc_type=doc_type_clean,
            exam_id=exam_id,
        )
        return result
    except HTTPException:
        raise
    except Exception as e:
        logger.exception(f"Error in /api/fix-doc: {e}")
        raise HTTPException(status_code=500, detail="Something went wrong. Please try again.")


@app.get("/api/page-image", dependencies=[Depends(limit("page", 120, 60))])
async def page_image_endpoint(
    exam_id: str,
    file: str,
    page: int,
    quote: Optional[str] = None,
):
    """
    Renders official notification PDF page at ~1.6x via PyMuPDF with yellow highlight on cited quote.
    Caches rendered PNG in memory.
    """
    try:
        if page < 1:
            raise HTTPException(status_code=400, detail="Page number must be >= 1.")
        if not re.fullmatch(r"[A-Za-z0-9_.-]{1,120}", exam_id) or ".." in exam_id or "/" in file or "\\" in file or ".." in file:
            raise HTTPException(status_code=404, detail="Not found.")

        png_bytes, top_ratio = await asyncio.to_thread(
            render_page_image_with_meta,
            exam_id=exam_id,
            filename=file,
            page_num=page,
            quote=quote,
        )
        headers = {
            "X-Highlight-Found": "1" if top_ratio > 0.0 else "0",
            "X-Highlight-Top-Ratio": f"{top_ratio:.4f}",
            "Access-Control-Expose-Headers": "X-Highlight-Found, X-Highlight-Top-Ratio",
        }
        return Response(content=png_bytes, media_type="image/png", headers=headers)
    except HTTPException:
        raise
    except FileNotFoundError as fe:
        raise HTTPException(status_code=404, detail=str(fe))
    except Exception as e:
        logger.exception(f"Error rendering page image for {file} p.{page}: {e}")
        raise HTTPException(status_code=500, detail="Something went wrong. Please try again.")


_ASK_CACHE = ratelimit.BoundedCache(300)


@app.post("/api/ask", dependencies=[Depends(limit("ask", 40, 120))])
def ask_question_endpoint(req: AskRequest, request: Request, deep: int = 0):
    """
    Answers student questions using the rules JSON and/or official PDFs.
    Fast path: gemini-3.8-flash on rules JSON only.
    Auto-fallback: if verdict is NOT IN THE NOTIFICATION, re-asks with PDFs.
    Deep path (?deep=1): gemini-4-hydrogen on rules JSON + PDFs.
    """
    try:
        is_deep = bool(deep)
        if is_deep:
            ratelimit.check(f"askdeep:{ratelimit.client_ip(request)}", 6, 600)
            ratelimit.daily_cap("askdeep")
        # Same exam, profile and question within 15 minutes gets the same answer without a second paid call
        # (the demo's sample student asks the identical question every run).
        key = json.dumps([req.exam_id, req.profile, req.question.strip().lower(), is_deep], sort_keys=True, default=str)
        hit = _ASK_CACHE.get(key)
        if hit and time.time() - hit[0] < 900:
            return hit[1]
        ratelimit.daily_cap("ask")  # counted only on a real Gemini call, not on cache hits
        result = ask_exam(
            exam_id=req.exam_id,
            profile=req.profile,
            question=req.question,
            deep=is_deep,
        )
        _ASK_CACHE[key] = (time.time(), result)
        return result
    except HTTPException:
        raise
    except ValueError as ve:
        raise HTTPException(status_code=404, detail=str(ve))
    except Exception as e:
        logger.exception(f"Error in /api/ask: {e}")
        raise HTTPException(status_code=500, detail="Something went wrong. Please try again.")


@app.get("/api/exams")
def list_exams(mine: str = ""):
    """Lists ingested exams. A user-uploaded exam is listed only for the browser that added it (?mine=id,id),
    so one person's upload never shows up on everyone's home page."""
    try:
        db = firestore.Client(project=PROJECT_ID)
        docs = db.collection("exams").stream()
        own = {x for x in mine.split(",")[:20] if x}
        exams = []
        for d in docs:
            data = d.to_dict()
            if data.get("origin") == "user_upload" and d.id not in own:
                continue
            exams.append({
                "id": d.id,
                "body": data.get("body", ""),
                "exam": data.get("display_name") or data.get("exam", ""),
                "session": data.get("session", ""),
                "version": data.get("version", 1),
                "rule_count": data.get("rule_count", len(data.get("key_dates", []))),
                "user_upload": data.get("origin") == "user_upload",
                "verified_count": data.get("verified_count", 0),
                "verified_ratio": data.get("verified_ratio", 0.0),
                "ingested_at": data.get("ingested_at"),
                "official_site": data.get("official_site"),
                "has_form": bool((data.get("form_schema") or {}).get("found")),
            })
        return exams
    except Exception as e:
        logger.exception(f"Failed to list exams: {e}")
        raise HTTPException(status_code=500, detail="Something went wrong. Please try again.")


@app.get("/api/exams/{exam_id}")
def get_exam(exam_id: str):
    """Returns the full rules document for an exam."""
    try:
        db = firestore.Client(project=PROJECT_ID)
        doc = db.collection("exams").document(exam_id).get()
        if not doc.exists:
            raise HTTPException(status_code=404, detail=f"Exam '{exam_id}' not found")
        return doc.to_dict()
    except HTTPException:
        raise
    except Exception as e:
        logger.exception(f"Failed to get exam {exam_id}: {e}")
        raise HTTPException(status_code=500, detail="Something went wrong. Please try again.")


@app.websocket("/ws/voice")
async def websocket_voice_endpoint(websocket: WebSocket, exam_id: Optional[str] = None):
    """
    Live voice assistant WebSocket for Gemini Live (gemini-3.8-live in asia-south1).
    Streams 16 kHz PCM16 from browser to Live, streams 24 kHz PCM16 + transcripts back to browser.
    """
    target_exam = exam_id or websocket.query_params.get("exam_id") or "nta_jeemain2027"
    origin = websocket.headers.get("origin", "")
    ip = (websocket.headers.get("x-forwarded-for", "").split(",")[-1].strip()
          or (websocket.client.host if websocket.client else "unknown"))
    try:
        if not SAARTHI_ORIGIN.fullmatch(origin):
            raise HTTPException(status_code=403)
        ratelimit.check(f"voice:{ip}", 6, 600)
        ratelimit.daily_cap("voice")
    except HTTPException:
        await websocket.close(code=1008)
        return
    try:
        # Hard cap per session: a voice call costs money every second it stays open.
        lang = websocket.query_params.get("lang", "hi")
        lang = lang if lang in VOICE_LANGS else "hi"
        await asyncio.wait_for(handle_voice_session(websocket=websocket, exam_id=target_exam, lang=lang), VOICE_MAX_SECONDS)
    except asyncio.TimeoutError:
        try:
            await websocket.close(code=1000, reason="Session time limit reached")
        except Exception:
            pass


@app.get("/api/health")
async def health_check():
    return {"status": "ok", "app": "saarthi", "time": time.time(), "on_backup": sorted(modelroute.status())}


class PilotInterest(BaseModel):
    name: str = Field(min_length=2, max_length=80)
    institute: str = Field(min_length=2, max_length=120)
    city: str = Field(min_length=2, max_length=60)
    role: str = Field(default="", max_length=60)
    contact: str = Field(min_length=6, max_length=120)
    students: int = Field(default=0, ge=0, le=200000)
    exams: str = Field(default="", max_length=200)
    consent: bool = False
    website: str = Field(default="", max_length=200)  # honeypot: real users never see it

    @field_validator("contact")
    @classmethod
    def _contact(cls, v: str) -> str:
        c = re.sub(r"\s+", "", v)
        if re.fullmatch(r"[^@]+@[^@]+\.[^@]{2,}", c) or re.fullmatch(r"(\+?91-?)?[6-9]\d{9}", c):
            return c
        raise ValueError("Enter an email address or a 10-digit mobile number.")


@app.post("/api/pilot-interest", dependencies=[Depends(limit("pilot", 30, 3600))])
async def pilot_interest(body: PilotInterest):
    """For-institutes page: store a pilot lead in Firestore. No IP or device data is kept."""
    if body.website:
        return {"ok": True}
    if not body.consent:
        raise HTTPException(400, "Tick the box so we can contact you about the pilot.")
    doc = body.model_dump(exclude={"website"})
    doc.update({k: doc[k].strip() for k in ("name", "institute", "city", "role", "exams")})
    doc.update(source="for-institutes", created_at=firestore.SERVER_TIMESTAMP)
    await asyncio.to_thread(lambda: firestore.Client(project=PROJECT_ID).collection("pilot_interest").add(doc))
    return {"ok": True}


# Serve static frontend
NOT_FOUND_HTML = """<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Page not found | SAARTHI</title><link rel="icon" href="/static/brand/saarthi-mark.svg"><style>body{margin:0;font-family:system-ui,sans-serif;background:#F5F3FF;color:#1E1B4B;display:grid;place-items:center;min-height:100vh;text-align:center;padding:16px}a{display:inline-block;margin-top:18px;background:#4F46E5;color:#fff;padding:12px 22px;border-radius:10px;text-decoration:none;font-weight:600}</style></head>
<body><main><h1>This page does not exist</h1><p>The link may be old or mistyped.</p><a href="/">Go to SAARTHI home</a></main></body></html>"""
static_dir = os.path.join(os.path.dirname(__file__), "static")
if os.path.exists(static_dir):
    app.mount("/static", StaticFiles(directory=static_dir), name="static")
    ext_dir = os.path.join(os.path.dirname(__file__), "extension")
    if os.path.isdir(ext_dir):
        app.mount("/extension", StaticFiles(directory=ext_dir), name="extension")

    @app.get("/robots.txt", include_in_schema=False)
    async def robots_txt():
        return Response("User-agent: *\nDisallow: /api/\nAllow: /\n", media_type="text/plain")

    @app.exception_handler(StarletteHTTPException)
    async def not_found_page(request: Request, exc: StarletteHTTPException):
        # Browsers asking for a missing page get a readable page; API clients keep the JSON error.
        if exc.status_code == 404 and not request.url.path.startswith("/api/") and "text/html" in request.headers.get("accept", ""):
            return HTMLResponse(NOT_FOUND_HTML, status_code=404)
        return JSONResponse({"detail": exc.detail}, status_code=exc.status_code, headers=getattr(exc, "headers", None))

    @app.api_route("/", methods=["GET", "HEAD"])
    async def serve_index():
        return FileResponse(os.path.join(static_dir, "index.html"))

    def _page(name: str):
        async def handler():
            return FileResponse(os.path.join(static_dir, name), headers={"Cache-Control": "no-cache"})
        return handler

    for _route, _file in (("/me", "me.html"), ("/form", "form.html"),
                          ("/demo-portal", "demo-portal.html"), ("/institute", "institute.html"),
                          ("/for-institutes", "for-institutes.html"),
                          ("/privacy", "privacy.html"),
                          ("/how-it-works", "how.html"), ("/about", "how.html")):
        app.add_api_route(_route, _page(_file), methods=["GET", "HEAD"], include_in_schema=False)

    @app.get("/stats")
    async def serve_stats_page():
        stats_file = os.path.join(static_dir, "stats.html")
        if os.path.exists(stats_file):
            return FileResponse(stats_file)
        return FileResponse(os.path.join(static_dir, "index.html"))


if __name__ == "__main__":
    import uvicorn
    port = int(os.environ.get("PORT", 8080))
    uvicorn.run("main:app", host="0.0.0.0", port=port, reload=False)
