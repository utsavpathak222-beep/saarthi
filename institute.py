"""Institute batches: a coaching institute or cyber café creates a batch, students join with a code,
and the institute sees each student's readiness (profile, documents, tracked exams, next deadline).
Institutes never see marks, ID digits or document images."""
import csv
import io
import re
import logging
import secrets
from datetime import datetime
from typing import Optional

from fastapi import APIRouter, Depends, HTTPException
from fastapi.responses import Response
from google.cloud import firestore
from pydantic import BaseModel, Field

from ratelimit import limit

from accounts import full_user, db, log_event, profile_completion, today_ist, consented
from forms import open_window

logger = logging.getLogger("saarthi.institute")
router = APIRouter()
CODE_CHARS = "ABCDEFGHJKMNPQRSTUVWXYZ23456789"  # no 0/O/1/I/L, easy to read aloud in a classroom


def _new_code() -> str:
    for _ in range(10):
        code = "".join(secrets.choice(CODE_CHARS) for _ in range(6))
        if not db().collection("batches").document(code).get().exists:
            return code
    raise HTTPException(status_code=500, detail="Could not create a join code. Try again.")


def _batch(code: str) -> tuple:
    code = (code or "").strip().upper()
    if not re.fullmatch(r"[A-Z0-9]{4,12}", code):  # empty or odd codes are a 404, not a Firestore error
        raise HTTPException(status_code=404, detail="No batch with that code.")
    snap = db().collection("batches").document(code).get()
    if not snap.exists:
        raise HTTPException(status_code=404, detail="No batch with that code.")
    return code, snap.to_dict()


def _owned(code: str, user: dict) -> tuple:
    code, b = _batch(code)
    if b.get("owner_uid") != user["uid"]:
        raise HTTPException(status_code=403, detail="Only the institute that created this batch can see it.")
    return code, b


class BatchIn(BaseModel):
    institute: str = Field(min_length=2, max_length=80)
    name: str = Field(min_length=2, max_length=80)


class JoinIn(BaseModel):
    code: str = Field(min_length=4, max_length=12)


@router.post("/api/batches")
async def create_batch(req: BatchIn, user: dict = Depends(full_user)):
    code = _new_code()
    db().collection("batches").document(code).set({
        "code": code, "institute": req.institute.strip(), "name": req.name.strip(),
        "owner_uid": user["uid"], "owner_email": user["email"], "member_count": 0,
        "created_at": firestore.SERVER_TIMESTAMP})
    log_event("batch_created", user["uid"], code=code)
    return {"code": code, "institute": req.institute.strip(), "name": req.name.strip(), "member_count": 0}


@router.get("/api/batches")
async def my_batches(user: dict = Depends(full_user)):
    q = db().collection("batches").where("owner_uid", "==", user["uid"]).stream()
    out = [{k: d.to_dict().get(k) for k in ("code", "institute", "name", "member_count")} for d in q]
    return {"batches": sorted(out, key=lambda b: b["name"] or "")}


@router.get("/api/batches/lookup", dependencies=[Depends(limit("batchcode", 20, 600))])
async def lookup(code: str):
    """Public: lets a student see which institute a code belongs to before agreeing to join."""
    code, b = _batch(code)
    return {"code": code, "institute": b.get("institute"), "name": b.get("name")}


@router.post("/api/batches/join", dependencies=[Depends(limit("batchcode", 20, 600))])
async def join(req: JoinIn, user: dict = Depends(full_user)):
    code, b = _batch(req.code)
    ref = db().collection("users").document(user["uid"])
    snap = ref.get()
    if not consented(snap):
        raise HTTPException(status_code=409, detail="Accept the data notice first.")
    member = db().collection("batches").document(code).collection("members").document(user["uid"])
    if not member.get().exists:
        member.set({"uid": user["uid"], "email": user["email"], "joined_at": firestore.SERVER_TIMESTAMP})
        db().collection("batches").document(code).update({"member_count": firestore.Increment(1)})
        ref.update({"batches": firestore.ArrayUnion([code])})
        log_event("batch_joined", user["uid"], code=code)
    return {"code": code, "institute": b.get("institute"), "name": b.get("name")}


@router.delete("/api/batches/{code}/membership")
async def leave(code: str, user: dict = Depends(full_user)):
    code, _ = _batch(code)
    member = db().collection("batches").document(code).collection("members").document(user["uid"])
    if member.get().exists:
        member.delete()
        db().collection("batches").document(code).update({"member_count": firestore.Increment(-1)})
    uref = db().collection("users").document(user["uid"])
    if uref.get().exists:  # never create an empty user record, which would look like a registered account
        uref.update({"batches": firestore.ArrayRemove([code])})
    return {"left": code}


@router.get("/api/me/batches")
async def my_memberships(user: dict = Depends(full_user)):
    snap = db().collection("users").document(user["uid"]).get()
    codes = (snap.to_dict() or {}).get("batches") or [] if snap.exists else []
    out = []
    for c in codes:
        b = db().collection("batches").document(c).get()
        if b.exists:
            out.append({"code": c, "institute": b.to_dict().get("institute"), "name": b.to_dict().get("name")})
    return {"batches": out}


def _exam_index() -> dict:
    idx = {}
    for d in db().collection("exams").stream():
        e = d.to_dict()
        w = open_window(e)
        idx[d.id] = {"name": e.get("exam") or d.id, "apply_by": w["end"] if w else None, "kind": w["kind"] if w else None}
    return idx


def _readiness(code: str) -> list[dict]:
    exams = _exam_index()
    rows = []
    for m in db().collection("batches").document(code).collection("members").stream():
        uid = m.id
        snap = db().collection("users").document(uid).get()
        if not snap.exists:
            continue
        u = snap.to_dict()
        p = u.get("profile") or {}
        docs = u.get("docs") or {}
        tracked = [t for t in u.get("tracked") or [] if t in exams]
        upcoming = sorted((exams[t]["apply_by"], exams[t]["name"], exams[t]["kind"]) for t in tracked if exams[t]["apply_by"])
        days = None
        if upcoming:
            days = (datetime.strptime(upcoming[0][0], "%Y-%m-%d").date() - today_ist()).days
        rows.append({
            "name": p.get("full_name") or "", "email": u.get("email") or m.to_dict().get("email"),
            "profile_pct": profile_completion(p),
            "photo": "photo" in docs, "signature": "signature" in docs, "marksheet": "marksheet" in docs,
            "tracked": len(tracked),
            "next_exam": upcoming[0][1] if upcoming else None, "next_deadline": upcoming[0][0] if upcoming else None,
            "days_left": days, "window": upcoming[0][2] if upcoming else None,
        })
    rows.sort(key=lambda r: (r["profile_pct"], r["name"]))
    return rows


@router.get("/api/batches/{code}")
async def batch_detail(code: str, user: dict = Depends(full_user)):
    code, b = _owned(code, user)
    rows = _readiness(code)
    n = len(rows)
    summary = {
        "students": n,
        "profile_complete": sum(1 for r in rows if r["profile_pct"] == 100),
        "docs_ready": sum(1 for r in rows if r["photo"] and r["signature"]),
        "deadline_7d": sum(1 for r in rows if r["days_left"] is not None and r["days_left"] <= 7),
    }
    return {"code": code, "institute": b.get("institute"), "name": b.get("name"), "summary": summary, "members": rows}


@router.get("/api/batches/{code}/export.csv")
async def batch_csv(code: str, user: dict = Depends(full_user)):
    code, b = _owned(code, user)
    buf = io.StringIO()
    w = csv.writer(buf)
    w.writerow(["Name", "Email", "Profile %", "Photo", "Signature", "Marksheet", "Exams tracked", "Next exam", "Apply by", "Days left"])
    yn = lambda v: "Yes" if v else "No"
    # A name like =HYPERLINK(...) must open as text in Excel, never as a formula.
    safe = lambda v: "'" + v if isinstance(v, str) and v[:1] in ("=", "+", "-", "@", "\t", "\r") else v
    for r in _readiness(code):
        w.writerow([safe(r["name"]), safe(r["email"]), r["profile_pct"], yn(r["photo"]), yn(r["signature"]), yn(r["marksheet"]),
                    r["tracked"], safe(r["next_exam"] or ""), r["next_deadline"] or "", "" if r["days_left"] is None else r["days_left"]])
    log_event("batch_exported", user["uid"], code=code)
    return Response(buf.getvalue(), media_type="text/csv",
                    headers={"Content-Disposition": f'attachment; filename="saarthi-{code}.csv"'})
