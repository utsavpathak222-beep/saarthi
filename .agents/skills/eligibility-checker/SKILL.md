---
name: eligibility-checker
description: Use when building or changing the endpoint that answers a student's question or gives the profile verdict (can I apply, am I eligible, what is due) from the ingested rules and PDFs, or when changing the answer prompt.
---
# Eligibility and answer engine
- Fast path (default): gemini-3.8-flash, location global, temperature 0, thinking_level "low", on the rules JSON only (no PDFs). Measured 19 Nov: about 3k tokens and about 4 s per answer.
- Deep check (`?deep=1`, "Check the full notification" button): gemini-4-hydrogen, thinking_level "low", with the rules JSON plus the PDFs. Slow (30-90 s); fall back to gemini-3.8-flash plus PDFs on error or timeout (60 s). Show a spinner that says it is reading the full PDF.
- System prompt = prompts.md section 2, with today's date in Asia/Kolkata. Do not rewrite it casually: it scored 37/38 on ICAI.
- Context: rules JSON of the selected exam as text (each rule has source file, page, verbatim quote, verified). Deep path adds its PDFs as fileData parts each labelled "Document: <file name>". No explicit context cache: gemini-4-hydrogen rejects it, and the fast path is small enough not to need it.
- If the fast-path verdict is NOT IN THE NOTIFICATION, automatically re-ask gemini-3.8-flash with the rules JSON plus the PDFs (about 15 s, show "reading the full notification…") before telling the student it isn't there. Measured 19 Nov: rules-only Flash scored 10/15 on JEE; most misses were facts the rules lacked.
- Response for the UI: verdict line, 2-3 sentence explanation, citation parsed into {file, page, quote} for a card with a link to the PDF page.
- Log usage_metadata (prompt, cached, output tokens) and latency to Firestore `usage`.
- If prompts change, re-run eval/run_eval.py for both test sets and report the scores before demoing.
