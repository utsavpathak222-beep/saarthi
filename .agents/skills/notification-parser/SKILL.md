---
name: notification-parser
description: Use when ingesting any official notification PDF (NTA, ICAI, UPSC, SSC, state boards) into page-cited rules JSON, when adding a new exam, or when building the upload-a-PDF ingest flow.
---
# Notification ingester
- Model: gemini-3.1-pro-preview on Vertex (location global), temperature 0, responseMimeType application/json, responseSchema = prompts.md section 1.
- Input: every PDF for the exam from gs://saarthi-buildathon-2026-docs/<body>/<session>/, each preceded by a text part "Document: <file name>". New uploads go to that path first (Cloud Storage), then get ingested.
- Verify every quote in code: extract that page's text with pypdf, normalise whitespace, check the quote is present; set verified true/false per rule. Unverified rules show a grey "unverified" tag.
- Store in Firestore `exams/{body}_{exam}_{session}` (rules, version, source_files, ingested_at, verified_ratio) and copy the previous version to `exams/{id}/versions/{n}`.
- Show progress in the UI: uploading, reading with Gemini 3.1 Pro, verifying quotes, done (N rules, M verified, seconds taken).
- Never use outside knowledge. Null when absent.
- Every rule carries `source` (PDF file name). FAQ PDFs go into `faqs` (every Q&A); anything else a student must act on goes into `other_rules`. Without these the 19 Nov test lost the whole NTA FAQ.
- Ingesting the 93-page JEE bulletin takes 2–4 minutes: run it as a background job and poll; Cloud Run timeout 900 s.
