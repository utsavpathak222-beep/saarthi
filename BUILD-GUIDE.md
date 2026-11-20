# SAARTHI build guide v2 (19 Nov night): instructions only, no code

Antigravity writes the product code with Gemini. This file gives the build order and the prompts to paste in.

**What changed from v1:**
- SAARTHI now covers any exam body, not just ICAI.
- An ingest engine comes first.
- Answers come from the rules JSON instead of the whole PDF.

Why, from tests run 19 Nov:
- The 93-page JEE bulletin costs 97k tokens per question. With the full PDF, Hydrogen took 86 s per answer and Flash 15 s.
- With the relevant rules or pages as text (3.3k tokens), Flash answers in 3.9 s.

## 0. Setup (done; re-check in 2 minutes)
- Folder `C:\Users\utsav\saarthi`. It already holds the v2 GEMINI.md, the 4 v2 skills, prompts/prompts.md v2, the ICAI and NTA PDFs, demo-samples and `.venv` (pypdf added 19 Nov).
- PDFs are in Cloud Storage:
  - `gs://saarthi-buildathon-2026-docs/icai/jan2027/` (4 files)
  - `gs://saarthi-buildathon-2026-docs/nta/jeemain2027/` (bulletin, FAQ, syllabus)
- Antigravity IDE:
  - Open the folder.
  - Model: Gemini 3.8 Flash; thinking High for planning, Medium for edits.
  - Permissions: preset Default, plus allow rules for `command(gcloud)` and `command(python)`, plus `localhost` in Browser Actuation.
- First message to the agent, every session: "Read GEMINI.md. Use .venv\Scripts\python.exe; libraries are installed. Work in small steps and test each in the browser."

## 1. Google stack: what to build and what goes on a slide
Judges reward Google services that do real work in the demo, not a wall of logos. Every item in the first two groups is visible on screen or in the architecture.

| Google product | Job in SAARTHI | Where the jury sees it |
|---|---|---|
| **Gemini 3.1 Pro** (Vertex, structured output) | Reads any notification PDF into rules JSON with page and quote | Live ingest on stage |
| **Gemini 3.8 Flash** | Fast answers from the rules (about 13k tokens, about ₹1); vision checks of photos, signatures and marksheets | Every answer; document check |
| **Gemini 4 Hydrogen** | "Deep check": re-reads the full PDF for edge cases (async, about 30–90 s); also the eval answer model | Deep-check button; eval slide |
| **Gemini Live** (asia-south1) | Hindi voice | Mic button (stretch step) |
| **Cloud Run** | The app (one service) | Live URL |
| **Cloud Storage** | Official PDFs, versioned by exam and session | Architecture; ingest upload |
| **Firestore** | Versioned rules per exam, profiles, usage log | Admin and stats page |
| **Google Calendar** | Deadlines into the student's calendar | "Add to Calendar" |
| **Firebase Hosting** | Second URL (web.app) in case run.app is blocked | Backup |
| **Cloud Logging** | Errors and latency | If asked |
| **Antigravity + Agent Skills** | Built the product; 4 custom skills | Build slide |
| **Data Agent Kit** (dak-gcs, Firestore MCP) | Agent reads the bucket and the DB while building | Build slide |
| **Stitch** | UI design for the student screens | Build slide (one screenshot) |
| **Nano Banana** | Architecture diagram | Architecture slide |
| **AI Studio / Gemini CLI** | Prompt testing; backup build agent | Build slide |

**Slide-only roadmap (don't build):**
- Cloud Scheduler + Pub/Sub website watchers, with Gemma classifying new notices.
- BigQuery + Looker Studio for institute dashboards.
- WhatsApp alerts.
- DigiLocker/APAAR document fetch.

## 2. Build order with paste-in prompts
Use Planning mode: approve the plan, let it run, then test in the browser yourself.

### Step 1: ingest engine (tonight, 1h 30m). Nothing else works without it.
> Follow GEMINI.md and the notification-parser skill. Create a FastAPI app.
> 1) Module `ingest.py`: given an exam_id (e.g. "nta_jeemain2027"), body, session and the GCS PDF paths, call gemini-3.1-pro-preview (location global, temperature 0) with the PDFs as fileData parts, each preceded by "Document: <file name>", the system prompt and responseSchema from prompts/prompts.md section 1. Then download each PDF from GCS, extract page texts with pypdf, and set verified=true/false on every rule by checking that its whitespace-normalised quote appears on that page or the page before/after. Save to Firestore `exams/{exam_id}` with version, source_files, ingested_at and verified count, and keep the previous version in `exams/{exam_id}/versions/{n}`.
> 2) POST /api/ingest {exam_id, body, session, gcs_paths} runs it as a background job: return a job_id at once, and GET /api/ingest/{job_id} returns status (queued / reading / verifying / done / error) plus rule count, verified count and seconds. GET /api/exams lists ingested exams. GET /api/exams/{id} returns the rules. Ingest takes 2-4 minutes for a long PDF, so use a 900 s timeout everywhere.
> 3) Run it for: nta_jeemain2027 (gs://saarthi-buildathon-2026-docs/nta/jeemain2027/NTA_JEEMain2027_InformationBulletin.pdf and NTA_JEEMain2027_FAQ.pdf) and icai_foundation_jan2027 (all 4 PDFs in gs://saarthi-buildathon-2026-docs/icai/jan2027/). Print rule counts, verified counts and seconds taken. Use .venv\Scripts\python.exe; the libraries are already installed.

Measured 19 Nov with this exact prompt and schema (prep/eval/ingest_test.py): JEE bulletin + FAQ = 101 rules (48 of them FAQ answers), 100/101 quotes verified on their page, 156 s, 55k prompt tokens. (The first schema, without faqs/other_rules, gave only 37 rules and lost the FAQ.) ICAI Important Dates = 5 rules, 5/5 verified, 34 s. So: run ingest as a background job (return a job id, poll status), and set the Cloud Run request timeout to 900 s. Reference output: prep/eval/rules_nta_jeemain2027.json (also in saarthi\data).

Check yourself: expect the JEE rules to include:
- apply window 2026-10-24 to 2026-11-22 23:50, page 6
- photo 10–200 KB
- signature 10–100 KB
- the name-as-on-Class-X rule from the FAQ, page 4 (in `faqs`, source = the FAQ PDF)
- APAAR not mandatory (FAQ p.4) and the multiple-forms rule (bulletin p.7–8; good-faith duplicate exception p.13)
- ICAI (all 4 PDFs): photo jpg 20–50 KB, no selfies; signature 10–20 KB, black pen (Requirements PDF p.3)
If `faqs` is empty, the schema is missing the faqs/other_rules lists: copy them from prompts/prompts.md section 1.

### Step 2: cited answers, fast path (tonight, 1h)
> Follow the eligibility-checker skill. POST /api/ask {exam_id, profile, question}.
> Fast path: gemini-3.8-flash (location global, temperature 0, thinking_level low). Context = the exam's rules JSON as text. System prompt = prompts/prompts.md section 2 with today's date in Asia/Kolkata.
> Return {verdict, explanation, citation: {file, page, quote, verified}, model, latency_ms, tokens}. The citation must match a rule in the JSON; set verified from that rule.
> Auto-fallback: if the fast verdict is NOT IN THE NOTIFICATION, re-ask gemini-3.8-flash with the rules JSON plus the PDFs before answering (about 15 s; show "reading the full notification…"). Without this, rules-only Flash scored 10/15 on the JEE test set (19 Nov).
> Deep path, POST /api/ask?deep=1: gemini-4-hydrogen with thinking low, the rules JSON plus the exam's PDFs as fileData. Fall back to gemini-3.8-flash with the PDFs if Hydrogen errors or takes over 120 s.
> Log every call's usage_metadata, latency and model to Firestore `usage`.
> UI in static/index.html: pick the exam (from /api/exams), a profile form (name as typed for the form, DOB, Class 12 year or "appearing", category, gender, registration date for ICAI, language), and a chat box. Show the verdict in bold, the explanation, and the citation as a card with file, page, quote and a "verified on page" tick. Add a "Deep check" button under each answer. Footer: "Not an official NTA/ICAI service. Always confirm on the official site."
> Test: "Can I still apply for JEE Main Session 1 today?" and "I registered for CA Foundation on 10 Sep 2026. Can I write Jan 2027?"

Then deploy, so a live URL exists tonight:
> Deploy to Cloud Run as service "saarthi" in asia-south1, allow unauthenticated, min instances 1, max 3, memory 1Gi, timeout 900. Use the default compute service account. Show me the URL.

Set min instances to 1 for 20–21 Nov only, so there is no cold start on stage. Set it back to 0 after the event.

Then score the live build (run in PowerShell from `prep\eval`):
```powershell
$env:PYTHONUTF8=1; $env:TESTSET="nta_jeemain_2027_testset.json"; $env:ASK_URL="https://<your-url>/api/ask"; $env:EXAM_ID="nta_jeemain2027"; C:\Users\utsav\saarthi\.venv\Scripts\python.exe run_eval.py app gemini-3.8-flash
```
Repeat with `TESTSET` left out and `EXAM_ID="icai_foundation_jan2027"` for ICAI. Quote only these numbers on stage.

### Step 3: "My form status" card and calendar (Day 1, 1h)
This readiness checklist is the home screen and the first thing judges see. Chat sits below it, not in front of it.
> Follow the deadline-planner skill. When an exam and profile are chosen, show a status card built in code from the rules JSON and now() in Asia/Kolkata:
> (1) Can I still apply: open, closes in X hours / closed, next window. Use the key_dates kinds apply, late_fee and correction.
> (2) Am I eligible: send the profile to /api/ask with "Based on my profile, am I eligible to apply?" and show the verdict with citation.
> (3) Upload checklist: from documents[] (format, KB range, visual rules, page).
> (4) Form traps: from form_rules[] (name_as_on, multiple_forms, non_correctable fields), each with page.
> (5) Deadlines: each key date with status and days left, plus an "Add to Google Calendar" link.

### Step 4: document check plus marksheet consistency (Day 1, 1h 30m)
> Follow the document-checker skill. POST /api/check-doc (multipart: file, doc_type photo|signature|marksheet, exam_id, typed_name, typed_dob).
> Photo and signature: Pillow measures KB, format and pixel size, and code compares them to documents[] min_kb/max_kb/format. gemini-3.8-flash checks the visual_rules (prompts/prompts.md section 3) and returns JSON. Show each rule pass/fail with a fix and the page.
> Marksheet (image or PDF): gemini-3.8-flash extracts name and DOB (prompts/prompts.md 3b). Code compares them with typed_name and typed_dob, then shows match/mismatch plus the exam's name_as_on rule with page.
> Never store files.
> Wire the results into the Step 3 checklist: each upload turns its line green (PASS) or red (FAIL, with the fix and the page), and the top of the card reads "N things to fix before you submit" or "Ready to submit".
> Test: demo-samples/signature_bad_bluepen.jpg and signature_bad_too_big.jpg FAIL for ICAI, signature_good_black.jpg PASSES. photo_bad_too_big.jpg (357 KB) FAILS for JEE (max 200 KB) and ICAI (max 50 KB); photo_good.jpg (44.9 KB, 350x450) PASSES for both; photo_bad_selfie.jpg FAILS the plain-background rule.

### Step 5: live ingest from the UI, plus a stats page (Day 1, 1h)
> Add an "Add a notification" page: upload one or more PDFs, enter body, exam and session. Upload to gs://saarthi-buildathon-2026-docs/<body>/<session>/, call the ingest, and show progress: uploading → Gemini 3.1 Pro reading → verifying quotes → done (N rules, M verified, T seconds). The new exam then appears in the exam picker. **On stage, ingest a short PDF (1–5 pages, about 30–60 s), never the 93-page bulletin (about 4 min).** Use `data/ssc/SSC_Aadhaar_Biometric_Advisory_17Nov2026.pdf` (1 page, body "ssc", session "advisory_nov2026"). Pre-ingest the backup copy of the same PDF so you can switch if the network stalls.
> Add /stats: number of exams, rules and verified share. From Firestore `usage`: answers served, median latency, average tokens per answer, and ₹ per answer. Compute ₹ per answer with configurable price constants: gemini-3.8-flash $0.75 per 1M input tokens (Vertex introductory price to 31 Dec 2026), output per the Vertex pricing page, USD→INR 88.

### Step 5b: accessibility and UX pass (Day 1, 20 min; UX & accessibility = 10% of the score)
> Accessibility and UX pass, no new features. Make every screen mobile-first and usable at 360 px width; body text at least 16 px; buttons at least 44 px tall; every form field has a visible label; icon buttons and images have aria-labels; colour contrast at least 4.5:1; PASS/FAIL shown with text and an icon, not colour alone; full keyboard navigation with a visible focus ring; a Hindi / English toggle for all UI labels and the status card (answers already follow the profile language). Show a loading message during every wait (e.g. "reading the full notification…"). Test at 360 px width and with keyboard only, then redeploy.

### Step 6: Hindi voice with Gemini Live (Day 1, 1h 30m; only if Steps 1–5 are done and deployed)
> Add WebSocket /ws/voice. Open a Live session with a separate genai client (vertexai, location "asia-south1", model "gemini-3.8-live"), response_modalities AUDIO, speech_config language_code "hi-IN", and output_audio_transcription on. The system instruction is prompts/prompts.md section 5 plus the selected exam's key_dates, fees, documents and form_rules with pages.
> Browser: a mic button that captures 16 kHz PCM16 with an AudioWorklet and plays the 24 kHz PCM16 reply, with the transcript shown. Base it on Google's "plain-js-python-sdk-demo-app" sample (GoogleCloudPlatform/generative-ai, gemini/multimodal-live-api/native-audio-websocket-demo-apps). Reconnect on drop.

**Feature freeze before you leave the venue on Day 1.** Then do the final deploy from venue Wi-Fi.

## 3. Night of Day 1 (polish only)
1. Run the eval against the deployed app for both test sets and note the real numbers.
2. Open /stats, note ₹ per answer and median latency, and update the deck.
3. Architecture slide with Nano Banana in Antigravity:
   > Create a clean architecture diagram: Student (web, Hindi/English) → Cloud Run (FastAPI) → Gemini 3.8 Flash (answers, vision), Gemini 3.1 Pro (ingest), Gemini 4 Hydrogen (deep check), Gemini Live (voice, asia-south1) on Vertex AI; Cloud Storage (official PDFs) → ingest → Firestore (versioned rules with page-verified quotes, profiles, usage); Google Calendar links; Firebase Hosting fallback. Built with Antigravity, Agent Skills, Data Agent Kit, Stitch.
4. Record the backup demo video (OBS) and rehearse twice.
5. Submit after 11 PM Fri (window opens) and before 8 AM Sat.

## 4. If something breaks
| Symptom | Fix |
|---|---|
| `ConnectionResetError` on deploy, or run.app won't load | Phone hotspot, then Cloud Shell. Use the Firebase URL `saarthi-buildathon-2026.web.app` (edit serviceId to `saarthi` in `C:\Users\utsav\saarthi-webapp-fallback\firebase.json`, then `firebase deploy --only hosting`) |
| 404 "Publisher model not found" | Wrong location: text and vision use `global`, Live uses `asia-south1` |
| Answers take 30 s+ | You are on the deep path or sending PDFs. The fast path must send only the rules JSON to gemini-3.8-flash |
| Hydrogen errors or is slow | Deep path falls back to gemini-3.8-flash with PDFs (15 s on the JEE bulletin) |
| Answers slow (tonight's Flash calls took 7–95 s on the same 13k-token prompt) | Add an answer cache: Firestore `answers/{exam_id}_{hash(normalised question + profile + date)}`, 24 h, invalidated on re-ingest. Popular questions repeat at scale, so it's a real feature too; say so if asked. Stream the verdict line first. Deploy and test from venue Wi-Fi |
| Explicit context cache error | Hydrogen does not support explicit caching (tested 19 Nov). Don't use it |
| Ingest output missing pages or quotes | Check responseSchema is passed; re-run ingest; look at the unverified list |
| 403 from Vertex on Cloud Run | The compute SA already has aiplatform.user + storage.objectViewer; add storage.objectCreator for uploads |
| Boots then dies | Must listen on `$PORT`; check the Logs tab |
| Antigravity quota out | Antigravity terminal → `gemini -m gemini-3.8-flash` in the saarthi folder (Gemini CLI on Vertex), same prompts |

## 5. Submission checklist
- [ ] Live URL works on phone 5G; Firebase URL as backup
- [ ] Both exams ingested; one extra notification ingested live in rehearsal
- [ ] Eval re-run against the deployed app (real numbers in the deck)
- [ ] /stats shows ₹ per answer and latency
- [ ] Architecture slide (Nano Banana) and build slide (Antigravity, Skills, DAK, Stitch)
- [ ] Backup video recorded
- [ ] Repo or zip, as the organisers ask (format not in the agenda email: ask at the 11:30 mentor round)
- [ ] Submit when the window opens, Fri 20 Nov 11:00 PM; closes Sat 21 Nov 9:00 AM
