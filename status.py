"""
SAARTHI Form Readiness Checklist & Deadline Planner
Evaluates application window status, builds upload checklist, form traps,
and Google Calendar deadlines in code from rules JSON and now() in Asia/Kolkata.
Pure code execution: under 50ms.
"""

import json
import logging
import time
import os
import re
import urllib.parse
from datetime import datetime, timedelta, timezone
from typing import Any, Optional

from google.cloud import firestore

from ingest import PROJECT_ID

logger = logging.getLogger("saarthi.status")
logging.basicConfig(level=logging.INFO)

IST = timezone(timedelta(hours=5, minutes=30))

# Cache for loaded exam rules
EXAM_RULES_CACHE: dict[str, tuple[float, dict]] = {}


def get_exam_data(exam_id: str, db: Optional[firestore.Client] = None) -> dict:
    """Gets rules dict from memory cache or Firestore, with local file fallback."""
    hit = EXAM_RULES_CACHE.get(exam_id)
    if hit and time.time() - hit[0] < 60:
        return hit[1]

    data = None
    try:
        if db is None:
            db = firestore.Client(project=PROJECT_ID)
        doc = db.collection("exams").document(exam_id).get()
        if doc.exists:
            data = doc.to_dict() or {}
    except Exception as e:
        logger.warning(f"Could not load '{exam_id}' from Firestore ({e}), attempting local fallback...")

    if not data:
        # Check local fallback in data/rules_{exam_id}.json
        candidate_paths = [
            os.path.join(os.path.dirname(__file__), "data", f"rules_{exam_id}.json"),
            os.path.join(os.path.dirname(__file__), "data", f"{exam_id}.json"),
        ]
        for p in candidate_paths:
            if os.path.exists(p):
                try:
                    with open(p, "r", encoding="utf-8") as f:
                        data = json.load(f)
                    logger.info(f"Loaded rules for '{exam_id}' from fallback file {p}")
                    break
                except Exception as fe:
                    logger.warning(f"Failed to read local fallback {p}: {fe}")

    if not data:
        raise ValueError(f"Exam '{exam_id}' not found in registry.")

    EXAM_RULES_CACHE[exam_id] = (time.time(), data)
    return data


def parse_datetime_ist(date_str: Optional[str], time_str: Optional[str], is_end: bool = False) -> Optional[datetime]:
    """
    Parses date (YYYY-MM-DD) and time (e.g. 23:50 or 10:00) into an Asia/Kolkata aware datetime.
    If no time provided, defaults to 23:59:59 for end dates and 00:00:00 for start dates.
    """
    if not date_str:
        return None

    try:
        dt = datetime.strptime(date_str.strip(), "%Y-%m-%d")
    except ValueError:
        return None

    hour = 23 if is_end else 0
    minute = 59 if is_end else 0
    second = 59 if is_end else 0

    if time_str:
        m = re.search(r"(\d{1,2}):(\d{2})", time_str)
        if m:
            h = int(m.group(1))
            mn = int(m.group(2))
            if 0 <= h <= 23 and 0 <= mn <= 59:
                hour = h
                minute = mn
                second = 0

    return datetime(dt.year, dt.month, dt.day, hour, minute, second, tzinfo=IST)


def format_display_date(dt: datetime) -> str:
    """Formats date like '5 Jan 2027' or '22 Nov 2026'."""
    return f"{dt.day} {dt.strftime('%b %Y')}"


def format_date_range(start_str: Optional[str], end_str: Optional[str]) -> str:
    """Formats start and end dates into a readable range like '20–22 Nov 2026' or '24 Oct – 22 Nov 2026'."""
    if not start_str and not end_str:
        return ""
    if start_str and not end_str:
        try:
            dt = datetime.strptime(start_str.strip(), "%Y-%m-%d")
            return f"From {format_display_date(dt)}"
        except Exception:
            return f"From {start_str}"
    if not start_str and end_str:
        try:
            dt = datetime.strptime(end_str.strip(), "%Y-%m-%d")
            return f"Until {format_display_date(dt)}"
        except Exception:
            return f"Until {end_str}"

    try:
        s_dt = datetime.strptime(start_str.strip(), "%Y-%m-%d")
        e_dt = datetime.strptime(end_str.strip(), "%Y-%m-%d")
        if s_dt.year == e_dt.year and s_dt.month == e_dt.month:
            return f"{s_dt.day}–{e_dt.day} {s_dt.strftime('%b %Y')}"
        elif s_dt.year == e_dt.year:
            return f"{s_dt.day} {s_dt.strftime('%b')} – {e_dt.day} {e_dt.strftime('%b %Y')}"
        else:
            return f"{s_dt.day} {s_dt.strftime('%b %Y')} – {e_dt.day} {e_dt.strftime('%b %Y')}"
    except Exception:
        return f"{start_str} to {end_str}"


def normalize_window_name(name: str) -> str:
    """Strips start/end date prefixes and suffixes to extract the core window name."""
    s = name.strip()
    s = re.sub(r"\s+", " ", s)
    prefix_patterns = [
        r"^(start|opening|commencement)\s+date\s+(for|of)?\s*",
        r"^(last|end|closing)\s+date\s+(for|of)?\s*",
        r"^(commencement|opening|start|deadline)\s+(for|of)?\s*",
    ]
    for pat in prefix_patterns:
        s = re.sub(pat, "", s, flags=re.I).strip()
    suffix_patterns = [
        r"\s+(start|opening|commencement)\s+date$",
        r"\s+(last|end|closing)\s+date$",
        r"\s+(start|end|starts|ends)$",
    ]
    for pat in suffix_patterns:
        s = re.sub(pat, "", s, flags=re.I).strip()
    s = re.sub(r"\s*\((without|with)\s+late\s+fee\)$", "", s, flags=re.I).strip()
    s = re.sub(r"\s+(without|with)\s+late\s+fee$", "", s, flags=re.I).strip()
    return s.strip()


def merge_key_dates(key_dates: list) -> list:
    """
    Pairs and merges key dates:
    1. First tries matching by normalized name, source, and kind.
    2. Then for kinds ('apply', 'late_fee', 'correction'), pairs by kind and source:
       if one entry has only a start and another has only an end (start < end),
       merges them into one window.
    3. For late_fee or correction entry with only an end date placed right after an apply/late_fee window,
       infers start date as the day after that preceding window ends.
    """
    paired: dict[int, int] = {}  # start_index -> end_index
    used_indices: set[int] = set()

    # Pass 1: Match by normalized name, kind, and source
    for i, kd1 in enumerate(key_dates):
        s1 = kd1.get("start")
        e1 = kd1.get("end")
        if s1 and not e1:
            norm1 = normalize_window_name(kd1.get("event", ""))
            kind1 = kd1.get("kind", "")
            src1 = kd1.get("source", "")

            for j, kd2 in enumerate(key_dates):
                if j in used_indices or j == i:
                    continue
                s2 = kd2.get("start")
                e2 = kd2.get("end")
                if e2 and not s2:
                    norm2 = normalize_window_name(kd2.get("event", ""))
                    kind2 = kd2.get("kind", "")
                    src2 = kd2.get("source", "")
                    if norm1.lower() == norm2.lower() and kind1 == kind2 and (not src1 or not src2 or src1 == src2):
                        d1 = parse_datetime_ist(s1, kd1.get("time"))
                        d2 = parse_datetime_ist(e2, kd2.get("time"), is_end=True)
                        if d1 and d2 and d1 <= d2:
                            paired[i] = j
                            used_indices.add(i)
                            used_indices.add(j)
                            break

    # Pass 2: Pair windows by kind, not by name:
    # for kinds apply, late_fee and correction, if one entry has only a start and another
    # of the same kind and source has only an end (start < end), merge them into one window.
    pair_kinds = {"apply", "late_fee", "correction"}
    for i, kd1 in enumerate(key_dates):
        if i in used_indices:
            continue
        s1 = kd1.get("start")
        e1 = kd1.get("end")
        kind1 = kd1.get("kind", "").lower()

        if s1 and not e1 and kind1 in pair_kinds:
            src1 = kd1.get("source", "")
            d1 = parse_datetime_ist(s1, kd1.get("time"))

            best_j = None
            best_score = float("inf")

            for j, kd2 in enumerate(key_dates):
                if j in used_indices or j == i:
                    continue
                s2 = kd2.get("start")
                e2 = kd2.get("end")
                kind2 = kd2.get("kind", "").lower()
                src2 = kd2.get("source", "")

                if e2 and not s2 and kind1 == kind2 and (not src1 or not src2 or src1 == src2):
                    d2 = parse_datetime_ist(e2, kd2.get("time"), is_end=True)
                    if d1 and d2 and d1 < d2:
                        page_dist = abs(kd1.get("page", 0) - kd2.get("page", 0))
                        idx_dist = abs(j - i)
                        score = page_dist * 10 + idx_dist
                        if score < best_score:
                            best_score = score
                            best_j = j

            if best_j is not None:
                paired[i] = best_j
                used_indices.add(i)
                used_indices.add(best_j)

    merged: list[dict] = []
    for idx, kd in enumerate(key_dates):
        if idx in paired:
            kd1 = kd
            kd2 = key_dates[paired[idx]]
            norm1 = normalize_window_name(kd1.get("event", ""))
            norm2 = normalize_window_name(kd2.get("event", ""))

            combined_name = norm1 if norm1 else (norm2 if norm2 else kd1.get("event", ""))
            if combined_name and combined_name[0].islower():
                combined_name = combined_name[0].upper() + combined_name[1:]

            merged_entry = {
                "event": combined_name,
                "kind": kd1.get("kind"),
                "start": kd1.get("start"),
                "end": kd2.get("end"),
                "start_time": kd1.get("time"),
                "end_time": kd2.get("time"),
                "time": kd2.get("time") or kd1.get("time"),
                "page": kd1.get("page") or kd2.get("page", 1),
                "quote": f"{kd1.get('quote', '')}; {kd2.get('quote', '')}".strip("; "),
                "source": kd1.get("source") or kd2.get("source", ""),
                "verified": kd1.get("verified", False) and kd2.get("verified", False),
            }
            merged.append(merged_entry)
        elif idx in paired.values():
            # Merged with start entry
            continue
        else:
            merged.append(dict(kd))

    # Rule 2: A late_fee or correction entry with only an end date, placed right after
    # an apply window, starts the day after that window ends.
    for idx, entry in enumerate(merged):
        k = entry.get("kind", "").lower()
        if k in ("late_fee", "correction") and not entry.get("start") and entry.get("end"):
            for prev_idx in range(idx - 1, -1, -1):
                prev_entry = merged[prev_idx]
                prev_kind = prev_entry.get("kind", "").lower()
                if prev_kind in ("apply", "late_fee") and prev_entry.get("end"):
                    prev_end = prev_entry["end"]
                    try:
                        prev_end_dt = datetime.strptime(prev_end.strip(), "%Y-%m-%d")
                        inferred_start_dt = prev_end_dt + timedelta(days=1)
                        inferred_start_str = inferred_start_dt.strftime("%Y-%m-%d")

                        end_dt = datetime.strptime(entry["end"].strip(), "%Y-%m-%d")
                        if inferred_start_dt <= end_dt:
                            entry["start"] = inferred_start_str
                            logger.info(
                                f"Inferred start date {inferred_start_str} for {entry.get('event')} "
                                f"(day after preceding {prev_kind} window ending {prev_end})"
                            )
                    except Exception as e:
                        logger.warning(f"Failed to infer start date for {entry.get('event')}: {e}")
                    break

    return merged


def generate_google_calendar_url(
    title: str,
    start_dt: Optional[datetime],
    end_dt: Optional[datetime],
    source: str,
    page: int,
    quote: str,
) -> str:
    """
    Builds Google Calendar template link per deadline-planner skill:
    https://calendar.google.com/calendar/render?action=TEMPLATE&text=<title>&dates=<start>/<end>&details=<details>&ctz=Asia/Kolkata
    """
    if not start_dt and not end_dt:
        return ""

    if not start_dt and end_dt:
        start_dt = end_dt - timedelta(hours=1)
    elif start_dt and not end_dt:
        end_dt = start_dt + timedelta(hours=1)

    fmt = "%Y%m%dT%H%M%S"
    dates_val = f"{start_dt.strftime(fmt)}/{end_dt.strftime(fmt)}"

    desc = f"SAARTHI Official Deadline: {title}\nSource: {source}, page {page}\n\nOfficial Quote:\n\"{quote}\"\n\nConfirm at official site."

    params = {
        "action": "TEMPLATE",
        "text": title,
        "dates": dates_val,
        "details": desc,
        "ctz": "Asia/Kolkata",
    }
    return f"https://calendar.google.com/calendar/render?{urllib.parse.urlencode(params)}"


def find_unopened_parent_apply_window(entry: dict, apply_windows: list[dict], now_ist: datetime) -> Optional[dict]:
    """
    Checks if an end-only deadline belongs to an apply window of the same session
    that hasn't opened yet (start_dt > now_ist).
    """
    event_text = entry.get("event", "").lower()
    end_str = entry.get("end")
    end_dt = parse_datetime_ist(end_str, entry.get("time"), is_end=True)

    session_tokens = re.findall(
        r"(?:session|phase|round|term|cycle)\s*\d+|\b(?:january|february|march|april|may|june|july|august|september|october|november|december)\s*\d{4}\b",
        event_text,
        re.I,
    )

    for w in apply_windows:
        w_text = w.get("event", "").lower()
        w_start = parse_datetime_ist(w.get("start"), w.get("start_time"), is_end=False)
        w_end = parse_datetime_ist(w.get("end"), w.get("end_time") or w.get("time"), is_end=True)

        if not w_start or w_start <= now_ist:
            # Window has already opened
            continue

        # Check token match (e.g. Session 2)
        if session_tokens:
            for tok in session_tokens:
                if tok.lower() in w_text:
                    return {**w, "start_dt": w_start, "end_dt": w_end}

        # Check end date match (same end date or within 3 days)
        if w_end and end_dt:
            if abs((end_dt.date() - w_end.date()).days) <= 3:
                return {**w, "start_dt": w_start, "end_dt": w_end}

    return None


def evaluate_can_apply(key_dates: list, now_ist: datetime) -> dict:
    """
    Evaluates whether the student can apply today based on application, late fee,
    and correction windows in key_dates.
    """
    merged_kds = merge_key_dates(key_dates)
    target_kinds = {"apply", "late_fee", "correction"}
    windows = []

    for kd in merged_kds:
        kind = kd.get("kind", "").lower()
        if kind not in target_kinds:
            continue

        start_time = kd.get("start_time")
        end_time = kd.get("end_time") or kd.get("time")

        s = parse_datetime_ist(kd.get("start"), start_time, is_end=False)
        e = parse_datetime_ist(kd.get("end"), end_time, is_end=True)
        event = kd.get("event", "Application Event")

        windows.append({
            "event": event,
            "kind": kind,
            "start_dt": s,
            "end_dt": e,
            "page": kd.get("page", 1),
            "quote": kd.get("quote", ""),
            "source": kd.get("source", ""),
        })

    # Check for active windows (start_dt <= now_ist <= end_dt)
    active_windows = [
        w for w in windows if w["start_dt"] and w["end_dt"] and (w["start_dt"] <= now_ist <= w["end_dt"])
    ]

    # Priority: regular apply > late fee > correction
    regular_active = [w for w in active_windows if w["kind"] == "apply"]
    late_active = [w for w in active_windows if w["kind"] == "late_fee"]
    corr_active = [w for w in active_windows if w["kind"] == "correction"]

    if regular_active:
        w = regular_active[0]
        delta = w["end_dt"] - now_ist
        hours_left = int(delta.total_seconds() // 3600)
        date_str = w["end_dt"].strftime("%d %b %Y")
        time_str = w["end_dt"].strftime("%H:%M")

        if delta.days >= 2:
            countdown = f"Closes in {delta.days} days ({date_str} at {time_str} IST)"
        elif hours_left >= 1:
            countdown = f"Closes in {hours_left} hours ({date_str} at {time_str} IST)"
        else:
            mins_left = max(1, int(delta.total_seconds() // 60))
            countdown = f"Closes in {mins_left} minutes ({time_str} IST)"

        return {
            "status": "OPEN",
            "tag": "OPEN (REGULAR WINDOW)",
            "color": "pass",
            "message": f"Online application is currently open. {countdown}.",
            "active_window": w["event"],
            "deadline_date": date_str,
            "deadline_time": time_str,
            "page": w["page"],
            "quote": w["quote"],
        }

    if late_active:
        w = late_active[0]
        delta = w["end_dt"] - now_ist
        hours_left = int(delta.total_seconds() // 3600)
        date_str = w["end_dt"].strftime("%d %b %Y")
        time_str = w["end_dt"].strftime("%H:%M")

        return {
            "status": "OPEN_LATE_FEE",
            "tag": "OPEN (LATE FEE)",
            "color": "warn",
            "message": f"Regular application window closed. Late fee submission window is open until {date_str} ({time_str} IST). Closes in {hours_left} hours.",
            "active_window": w["event"],
            "deadline_date": date_str,
            "deadline_time": time_str,
            "page": w["page"],
            "quote": w["quote"],
        }

    if corr_active:
        w = corr_active[0]
        date_str = w["end_dt"].strftime("%d %b %Y")
        time_str = w["end_dt"].strftime("%H:%M")

        return {
            "status": "CORRECTION_OPEN",
            "tag": "CORRECTION WINDOW OPEN",
            "color": "info",
            "message": "Only for candidates who already submitted the form. New applications are closed.",
            "active_window": w["event"],
            "deadline_date": date_str,
            "deadline_time": time_str,
            "page": w["page"],
            "quote": w["quote"],
        }

    # Upcoming windows
    upcoming = [w for w in windows if w["start_dt"] and w["start_dt"] > now_ist]
    if upcoming:
        upcoming.sort(key=lambda w: w["start_dt"])
        next_w = upcoming[0]
        start_date = next_w["start_dt"].strftime("%d %b %Y")
        start_time = next_w["start_dt"].strftime("%H:%M")
        kind_label = next_w["kind"].replace("_", " ").title()

        return {
            "status": "CLOSED",
            "tag": "CLOSED (NEXT WINDOW SOON)",
            "color": "warn",
            "message": f"Application window is currently closed. Next window ({kind_label}) opens on {start_date} at {start_time} IST.",
            "next_window": next_w["event"],
            "next_start": f"{start_date} {start_time} IST",
            "page": next_w["page"],
            "quote": next_w["quote"],
        }

    # All closed
    closed_ends = [w["end_dt"] for w in windows if w["end_dt"] and w["end_dt"] < now_ist]
    if closed_ends:
        last_end_str = max(closed_ends).strftime("%d %b %Y")
        msg = f"All application windows for this session have closed (closed on {last_end_str})."
    else:
        msg = "All application windows for this session have closed."
    return {
        "status": "CLOSED",
        "tag": "CLOSED",
        "color": "fail",
        "message": msg,
        "next_window": None,
        "page": None,
        "quote": None,
    }


def build_deadlines_list(key_dates: list, now_ist: datetime) -> list[dict]:
    """
    Builds chronological deadline schedule with status, relative label,
    and Google Calendar template links.
    """
    merged_kds = merge_key_dates(key_dates)

    # Extract apply windows (with start & end) to identify unopened sessions
    apply_windows = [
        kd for kd in merged_kds
        if kd.get("kind") == "apply" and kd.get("start") and kd.get("end")
    ]

    deadlines = []

    for kd in merged_kds:
        event = kd.get("event", "Official Deadline")
        kind = kd.get("kind", "other")
        start_str = kd.get("start")
        end_str = kd.get("end")
        page = kd.get("page", 1)
        quote = kd.get("quote", "")
        source = kd.get("source", "Official Notification")

        start_time_str = kd.get("start_time")
        end_time_str = kd.get("end_time") or kd.get("time")
        time_str = end_time_str or start_time_str

        start_dt = parse_datetime_ist(start_str, start_time_str, is_end=False)
        end_dt = parse_datetime_ist(end_str, end_time_str, is_end=True)

        status = "upcoming"
        relative_label = "Upcoming"

        if start_dt and end_dt:
            # Full window
            if now_ist > end_dt:
                status = "closed"
                days_ago = (now_ist.date() - end_dt.date()).days
                relative_label = f"Closed {days_ago} day{'s' if days_ago != 1 else ''} ago" if days_ago > 0 else "Closed today"
            elif start_dt <= now_ist <= end_dt:
                status = "open"
                delta = end_dt - now_ist
                hours_left = int(delta.total_seconds() // 3600)
                if hours_left <= 72:
                    relative_label = f"Closes in {hours_left} hours"
                else:
                    relative_label = f"Closes in {delta.days} days"
            else:
                status = "upcoming"
                days_until = (start_dt.date() - now_ist.date()).days
                relative_label = f"Starts in {days_until} days" if days_until > 0 else "Starts today"

        elif not start_dt and end_dt:
            # Rule 1: A key_date with only end date is a deadline, not a window. Never mark it "open".
            if now_ist > end_dt:
                status = "closed"
                relative_label = "Passed"
            else:
                unopened_window = find_unopened_parent_apply_window(kd, apply_windows, now_ist)
                if unopened_window and unopened_window.get("start_dt"):
                    status = "upcoming"
                    open_str = format_display_date(unopened_window["start_dt"])
                    relative_label = f"Upcoming (window opens {open_str})"
                else:
                    status = "upcoming"
                    delta = end_dt - now_ist
                    days_left = (end_dt.date() - now_ist.date()).days
                    if days_left >= 1:
                        relative_label = f"Due in {days_left} day{'s' if days_left != 1 else ''}"
                    else:
                        hours_left = int(delta.total_seconds() // 3600)
                        if hours_left >= 1:
                            relative_label = f"Due in {hours_left} hour{'s' if hours_left != 1 else ''}"
                        else:
                            relative_label = "Due today"

        elif start_dt and not end_dt:
            # Lone start date
            if now_ist < start_dt:
                status = "upcoming"
                days_until = (start_dt.date() - now_ist.date()).days
                relative_label = f"Starts in {days_until} days" if days_until > 0 else "Starts today"
            else:
                # An entry with only a start date whose window has already ended must not say "open"
                status = "closed"
                relative_label = "Passed"

        date_range_display = format_date_range(start_str, end_str)

        cal_url = generate_google_calendar_url(
            title=event,
            start_dt=start_dt,
            end_dt=end_dt,
            source=source,
            page=page,
            quote=quote,
        )

        deadlines.append({
            "event": event,
            "kind": kind,
            "start": start_str,
            "end": end_str,
            "time": time_str,
            "date_range": date_range_display,
            "page": page,
            "quote": quote,
            "source": source,
            "status": status,
            "relative_label": relative_label,
            "calendar_url": cal_url,
            "verified": kd.get("verified", False),
            "verified_by": kd.get("verified_by"),
        })

    # Sort deadlines: open first, then upcoming, then closed
    priority = {"open": 0, "upcoming": 1, "closed": 2}
    deadlines.sort(key=lambda d: priority.get(d["status"], 3))
    return deadlines


def build_status_summary(exam_id: str, db: Optional[firestore.Client] = None) -> dict:
    """
    Builds the instant (<50ms) status card from the rules JSON:
    - banner: "Upload your documents to check them"
    - can_apply: calculated in code
    - documents_checklist: from documents[]
    - form_traps: from form_rules[]
    - deadlines: key_dates with calendar links
    """
    rules_data = get_exam_data(exam_id, db)
    now_ist = datetime.now(IST)

    key_dates = rules_data.get("key_dates", [])
    documents = rules_data.get("documents", [])
    form_rules = rules_data.get("form_rules", [])

    can_apply = evaluate_can_apply(key_dates, now_ist)
    deadlines = build_deadlines_list(key_dates, now_ist)

    # Documents checklist
    doc_checklist = []
    for d in documents:
        doc_checklist.append({
            "doc": d.get("doc", "Document"),
            "format": d.get("format", "JPG / PDF"),
            "min_kb": d.get("min_kb"),
            "max_kb": d.get("max_kb"),
            "visual_rules": d.get("visual_rules", []),
            "page": d.get("page", 1),
            "quote": d.get("quote", ""),
            "source": d.get("source", ""),
        })

    # Form traps (name_as_on, multiple_forms, non_correctable fields, etc.)
    form_traps = []
    for fr in form_rules:
        form_traps.append({
            "rule": fr.get("rule", ""),
            "kind": fr.get("kind", "other"),
            "page": fr.get("page", 1),
            "quote": fr.get("quote", ""),
            "source": fr.get("source", ""),
        })

    return {
        "exam_id": exam_id,
        "body": rules_data.get("body", ""),
        "exam": rules_data.get("display_name") or rules_data.get("exam", ""),
        "session": rules_data.get("session", ""),
        "official_site": rules_data.get("official_site", ""),
        "as_of_date": now_ist.strftime("%Y-%m-%d %H:%M:%S IST"),
        "document_banner": "Upload your documents to check them",
        "can_apply": can_apply,
        "documents_checklist": doc_checklist,
        "form_traps": form_traps,
        "deadlines": deadlines,
    }
