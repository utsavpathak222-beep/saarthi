"""Small per-client rate limits for the endpoints that cost money (Gemini calls) or can be enumerated.
In-memory per Cloud Run instance: enough to stop one client draining the budget; a load balancer
rule (Cloud Armor) is the production step."""
import time
from collections import OrderedDict

from fastapi import HTTPException, Request

_HITS: "OrderedDict[str, list[float]]" = OrderedDict()
_MAX_KEYS = 20000


def client_ip(request: Request) -> str:
    fwd = request.headers.get("x-forwarded-for", "")
    return fwd.split(",")[0].strip() if fwd else (request.client.host if request.client else "unknown")


def check(key: str, limit: int, window_s: int) -> None:
    now = time.time()
    hits = [t for t in _HITS.pop(key, []) if now - t < window_s]
    if len(hits) >= limit:
        _HITS[key] = hits
        wait = int(window_s - (now - hits[0])) + 1
        raise HTTPException(status_code=429, detail=f"Too many requests. Please try again in {wait} seconds.",
                            headers={"Retry-After": str(wait)})
    hits.append(now)
    _HITS[key] = hits
    while len(_HITS) > _MAX_KEYS:
        _HITS.popitem(last=False)


def limit(name: str, per_ip: int, window_s: int):
    """FastAPI dependency: `Depends(limit("ask", 30, 300))`."""
    async def dep(request: Request):
        check(f"{name}:{client_ip(request)}", per_ip, window_s)
    return dep


class BoundedCache(OrderedDict):
    """Dict that drops its oldest entries past maxsize, so caches cannot be grown until memory runs out."""

    def __init__(self, maxsize: int = 500):
        super().__init__()
        self.maxsize = maxsize

    def __setitem__(self, key, value):
        super().__setitem__(key, value)
        self.move_to_end(key)
        while len(self) > self.maxsize:
            self.popitem(last=False)
