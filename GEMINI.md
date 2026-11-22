# SAARTHI project rules (workspace root: C:\Users\utsav\saarthi)

## Product
SAARTHI is the form-readiness layer for Indian students. It reads any official notification PDF (NTA, ICAI, UPSC, SSC and others) into page-cited rules. For the student's own profile and today's date, it answers four questions:
- Can I apply?
- What must I upload?
- What will get my form rejected?
- By when?

Every answer cites the document, page and a verbatim quote.

## Stack (Google only)
- **App:** Python 3.12, FastAPI, uvicorn. One Cloud Run service `saarthi` in asia-south1, project `saarthi-buildathon-2026`, default compute service account. Listen on `$PORT` (default 8080).
- **AI:** google-genai SDK in Vertex mode, no API keys.
  - Main client: `genai.Client(vertexai=True, project="saarthi-buildathon-2026", location="global")`.
    - `gemini-3.1-pro-preview`: ingest PDF to rules JSON, using responseSchema.
    - `gemini-3.8-flash` with `thinking_level="low"`: answers, fast path, from the rules JSON only (about 13k tokens for JEE). If the rules are silent, re-ask with the PDFs.
    - `gemini-4-hydrogen` with `thinking_level="low"`: deep check from rules JSON plus PDFs (`?deep=1`). Fallback `gemini-3.8-flash` plus PDFs.
    - `gemini-3.8-flash`: vision (photo, signature, marksheet).
  - Live voice: a SEPARATE client with `location="asia-south1"`, model `gemini-3.8-live`. It is NOT in `global`.
    - Audio in: PCM16 16 kHz. Audio out: PCM16 24 kHz.
    - The browser talks to our WebSocket, which proxies to Live.
  - No explicit context caching: gemini-4-hydrogen returns 400 for cachedContents. Parse each PDF once at ingest; answer from the small rules JSON.
  - Log `usage_metadata` on every call.
- **Data:**
  - Cloud Storage: `gs://saarthi-buildathon-2026-docs/<body>/<session>/*.pdf`. ICAI is under `icai/jan2027/`, NTA under `nta/jeemain2027/`.
  - Pass PDFs as `Part.from_uri(..., mime_type="application/pdf")`, each preceded by the text part `Document: <file name>`.
  - Firestore (native, asia-south1):
    - `exams/{exam_id}`: rules JSON, version, source files, ingested_at.
    - `exams/{exam_id}/versions/{n}`: history.
    - `profiles/{id}`: student profile.
    - `usage/{auto}`: tokens, latency, model, ₹ estimate.
- **Calendar:** "Add to Google Calendar" template links (no OAuth).
- **Hosting fallback:** Firebase Hosting `saarthi-buildathon-2026.web.app` rewrites to the Cloud Run service.
- **Banned:** gemini-2.5-* models (retired; gave wrong dates in tests).

## Rules for the agent
- Small steps. After each step, run the app locally, test it in the browser, and show me before moving on.
- One service. No ADK, no LangChain, no React. Plain HTML and vanilla JS in `static/`, mobile-first, large text.
- **Accounts (since Nov 2026):** Firebase Auth (email link + Google). The server verifies ID tokens in `accounts.current_user`; the browser never touches Firestore. Guest checks on the home page still work without sign-in. Photos and signatures are stored only on opt-in (`vault/{uid}/`), and delete is one tap. Never store Aadhaar images or full ID numbers (last 4 digits only).
- **Autofill extension (`extension/`):** fills fields from the profile using revocable `sdk_` device keys. It never clicks submit or pay and never touches captcha, OTP, password, payment or declaration fields.
- **Institutes (`institute.py`):** batches with join codes. Students confirm what is shared before joining; institutes see readiness only, never marks, ID digits or document images.
- Never hardcode exam facts in code or UI. Every fact comes from a rules JSON or a PDF, with page and quote.
- Hard checks (file size, format, date comparisons) are done in code. The model judges only visual and language tasks.
- Never store uploaded images. Never ask for an Aadhaar image.
- Show "Not an official NTA/ICAI/UPSC service. Always confirm on the official site." in the footer.
- Use `.venv\Scripts\python.exe`; libraries are already installed.
- requirements.txt: google-genai, fastapi, uvicorn[standard], google-cloud-firestore, google-cloud-storage, python-multipart, pillow, pypdf.
- Pin Python with `.python-version` = 3.12.
