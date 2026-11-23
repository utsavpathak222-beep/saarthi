"""Re-runs the audit exploits against a SAARTHI server and checks each one is now refused.
Usage: python tests/security_check.py [base_url]   (default http://localhost:8090)
Makes no Gemini calls: every request here must be rejected before any model runs."""
import io
import sys

import requests
from requests.adapters import HTTPAdapter
from urllib3.util.retry import Retry
_s = requests.Session()
_s.mount("https://", HTTPAdapter(max_retries=Retry(total=6, connect=6, read=6, backoff_factor=1, allowed_methods=None, status_forcelist=[])))
requests.get, requests.post, requests.delete, requests.put = _s.get, _s.post, _s.delete, _s.put  # this network resets connections; retry them

BASE = (sys.argv[1] if len(sys.argv) > 1 else "http://localhost:8090").rstrip("/")
results = []


def check(name, ok, detail=""):
    results.append(ok)
    print(("PASS " if ok else "FAIL ") + name + (f"  [{detail}]" if detail else ""))


# 1. Proof viewer cannot reach vault files or app files
for f in ("photo", "signature", "marksheet", "requirements.txt", "config", "main.py"):
    r = requests.get(f"{BASE}/api/page-image", params={"exam_id": "nta_jeemain2027", "file": f, "page": 1}, timeout=30)
    check(f"page-image refuses file={f}", r.status_code == 404, r.status_code)
r = requests.get(f"{BASE}/api/page-image", params={"exam_id": "../../etc", "file": "passwd", "page": 1}, timeout=30)
check("page-image refuses traversal exam_id", r.status_code in (400, 404), r.status_code)

# 2. Ingest lock-down
r = requests.post(f"{BASE}/api/ingest", json={"exam_id": "nta_jeemain2027", "body": "x", "session": "x",
                                              "gcs_paths": ["gs://saarthi-buildathon-2026-docs/vault/x/photo"]}, timeout=30)
check("/api/ingest needs team sign-in", r.status_code == 401, r.status_code)
r = requests.post(f"{BASE}/api/catalog/nta_jeemain2027/ingest", timeout=30)
check("catalog re-ingest of a ready exam refused", r.status_code == 409, r.status_code)
r = requests.post(f"{BASE}/api/upload-and-ingest", data={"body": "nta", "exam": "jeemain2027", "session": "x"},
                  files={"file": ("x.pdf", io.BytesIO(b"not a pdf at all"), "application/pdf")}, timeout=30)
check("upload refuses non-PDF bytes", r.status_code == 400, r.status_code)

# 3. CORS no longer reflects other origins
r = requests.options(f"{BASE}/api/me", headers={"Origin": "https://evil.example", "Access-Control-Request-Method": "GET",
                                                 "Access-Control-Request-Headers": "authorization"}, timeout=30)
check("CORS refuses evil origin", r.headers.get("access-control-allow-origin") != "https://evil.example",
      r.headers.get("access-control-allow-origin"))
check("CORS sends no credentials flag", r.headers.get("access-control-allow-credentials") != "true")

# 4. Security headers
r = requests.get(f"{BASE}/static/app.js", timeout=30)
check("nosniff header", r.headers.get("x-content-type-options") == "nosniff")
check("frame protection header", r.headers.get("x-frame-options") == "SAMEORIGIN")

# 5. Input caps
r = requests.post(f"{BASE}/api/ask", json={"exam_id": "nta_jeemain2027", "question": "x" * 5000}, timeout=30)
check("ask refuses a 5000-char question", r.status_code == 422, r.status_code)
big = io.BytesIO(b"\xff\xd8\xff" + b"0" * (6 * 1024 * 1024))
r = requests.post(f"{BASE}/api/check-doc", data={"doc_type": "photo", "exam_id": "nta_jeemain2027", "stage": "code"},
                  files={"file": ("big.jpg", big, "image/jpeg")}, timeout=60)
check("check-doc refuses a 6 MB file", r.status_code == 413, r.status_code)

# 6. Account routes need sign-in
for method, path in (("GET", "/api/me"), ("GET", "/api/me/export"), ("DELETE", "/api/me"), ("GET", "/api/batches")):
    r = requests.request(method, BASE + path, timeout=30)
    check(f"{method} {path} needs sign-in", r.status_code == 401, r.status_code)
r = requests.get(f"{BASE}/api/me", headers={"Authorization": "Bearer sdk_notarealkey"}, timeout=30)
check("unknown extension key refused", r.status_code == 401, r.status_code)

# 7. Rate limit on batch-code lookup (enumeration)
codes = [requests.get(f"{BASE}/api/batches/lookup", params={"code": f"ZZZZ{i:02d}"}, timeout=30).status_code for i in range(22)]
check("batch lookup rate-limited", 429 in codes, f"first 429 at #{codes.index(429) + 1}" if 429 in codes else codes[-1])

print(f"\n{sum(results)}/{len(results)} passed")
sys.exit(0 if all(results) else 1)
