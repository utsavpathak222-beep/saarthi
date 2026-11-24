"""Keep answers fast when one Gemini model is slow.

The primary model gets a head start. If it has not answered within `hedge_after` seconds, the backup model
is asked in parallel and whichever answers first is used. After a slow call the primary is skipped: a tiny
background ping re-tests it every two minutes, and only a fast ping brings it back, so no student request
waits on a slow model. Same prompt, same config, same output format; only the model differs.
"""

import concurrent.futures as cf
import logging
import os
import threading
import time

logger = logging.getLogger("saarthi.modelroute")

BACKUP = {"gemini-3.8-flash": os.environ.get("SAARTHI_BACKUP_MODEL", "gemini-3.5-flash")}
SKIP_SECONDS = 1800      # upper bound; a fast background ping clears it sooner
PROBE_EVERY = 120
PROBE_FAST = 6.0
_POOL = cf.ThreadPoolExecutor(max_workers=32, thread_name_prefix="gemini")
_slow_until: dict[str, float] = {}
_last_probe: dict[str, float] = {}
_lock = threading.Lock()


def _mark_slow(model: str) -> None:
    with _lock:
        _slow_until[model] = time.time() + SKIP_SECONDS


def _is_slow(model: str) -> bool:
    with _lock:
        return time.time() < _slow_until.get(model, 0)


def _probe(client, model: str) -> None:
    t0 = time.time()
    try:
        client.models.generate_content(model=model, contents=["Reply with the single word: ok"])
        took = time.time() - t0
    except Exception as e:
        logger.warning(f"probe of {model} failed: {e}")
        return
    if took < PROBE_FAST:
        with _lock:
            _slow_until.pop(model, None)
        logger.info(f"{model} answered a probe in {took:.1f}s; using it again")
    else:
        logger.info(f"{model} still slow ({took:.1f}s probe); staying on the backup")


def _maybe_probe(client, model: str) -> None:
    with _lock:
        if time.time() - _last_probe.get(model, 0) < PROBE_EVERY:
            return
        _last_probe[model] = time.time()
    _POOL.submit(_probe, client, model)


def check_at_start(model: str = "gemini-3.8-flash") -> None:
    """Run once when a server starts: if the primary is slow right now, start this server on the backup."""
    from google import genai
    from ingest import PROJECT_ID
    client = genai.Client(vertexai=True, project=PROJECT_ID, location="global")
    t0 = time.time()
    try:
        client.models.generate_content(model=model, contents=["Reply with the single word: ok"])
        took = time.time() - t0
    except Exception as e:
        logger.warning(f"start check of {model} failed: {e}")
        took = 999
    with _lock:
        _last_probe[model] = time.time()
    if took >= PROBE_FAST:
        _mark_slow(model)
        logger.warning(f"{model} took {took:.1f}s at start; this server starts on the backup")


def status() -> dict:
    """For /api/health: which primaries are currently being skipped."""
    now = time.time()
    with _lock:
        return {m: round(t - now) for m, t in _slow_until.items() if t > now}


def generate(client, model: str, contents, config, hedge_after: float = 10.0):
    """Returns (response, model_that_answered)."""
    backup = BACKUP.get(model)
    if os.environ.get("SAARTHI_FORCE_BACKUP") == "1" and backup:  # test switch, never set in production
        return client.models.generate_content(model=backup, contents=contents, config=config), backup
    if not backup or backup == model:
        return client.models.generate_content(model=model, contents=contents, config=config), model
    if _is_slow(model):
        _maybe_probe(client, model)
        try:
            return client.models.generate_content(model=backup, contents=contents, config=config), backup
        except Exception as e:  # backup failed: fall through to the primary rather than fail the student
            logger.warning(f"backup {backup} failed while {model} is skipped: {e}")
            return client.models.generate_content(model=model, contents=contents, config=config), model

    first = _POOL.submit(client.models.generate_content, model=model, contents=contents, config=config)
    try:
        return first.result(timeout=hedge_after), model
    except cf.TimeoutError:
        logger.warning(f"{model} slower than {hedge_after}s; asking {backup} in parallel")
        _mark_slow(model)
    except Exception as e:
        logger.warning(f"{model} failed ({e}); asking {backup}")
        _mark_slow(model)
        return client.models.generate_content(model=backup, contents=contents, config=config), backup

    second = _POOL.submit(client.models.generate_content, model=backup, contents=contents, config=config)
    names = {first: model, second: backup}
    pending = {first, second}
    last_err = None
    while pending:
        done, pending = cf.wait(pending, return_when=cf.FIRST_COMPLETED)
        for f in done:
            try:
                return f.result(), names[f]
            except Exception as e:
                last_err = e
                logger.warning(f"{names[f]} failed: {e}")
    raise last_err
