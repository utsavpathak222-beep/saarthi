# SAARTHI

An AI form assistant for Indian exam applications. SAARTHI reads each exam's official notification once and turns it into checkable rules, each linked to the page and quote it came from. A student builds one profile; SAARTHI checks it against the rules, fixes photos and signatures, and pre-fills the form. The student solves the CAPTCHA, reviews every field and submits. SAARTHI never submits a form.

Live: https://saarthi-321232997426.asia-south1.run.app

## How it works
- `ingest.py`, `run_ingest.py`: Gemini 3.1 Pro on Vertex AI turns notice PDFs into rules; code checks every quote against its page.
- `answer.py`, `modelroute.py`: answers come only from verified rules (Gemini 3.8 Flash).
- `checker.py`: photo, signature and marksheet checks.
- `forms.py`, `static/form.*`: pre-filled form and printable fill sheet.
- `voice_service.py`: spoken questions in Indian languages (Gemini Live).
- `accounts.py`, `static/auth.js`: Firebase Auth, tokens verified on the server.
- `institute.py`: institute batches.
- `extension/`: Chrome extension (Manifest V3) that fills fields from the profile. It skips CAPTCHA, OTP, password and payment fields and never clicks submit or pay. Tested only on the sample portal at `/demo-portal`.

## Stack
Python FastAPI on Google Cloud Run (Mumbai), Firestore, Cloud Storage, Firebase Auth, Vertex AI (Gemini), Cloud Scheduler.

## Status
27 of 38 exams fully verified; 694 of 754 rules quote-checked. No pilot or paying customer yet.

## Run locally
```
python -m venv .venv && .venv\Scripts\pip install -r requirements.txt
.venv\Scripts\uvicorn main:app --reload
```
Needs a Google Cloud project with Vertex AI, Firestore and Firebase Auth, and Application Default Credentials (`gcloud auth application-default login`).

The Firebase web config in `static/auth.js` is a public client identifier, not a secret.

Built by Utsav Pathak for the Google DeepMind x Google Cloud Startup Buildathon 2026.
