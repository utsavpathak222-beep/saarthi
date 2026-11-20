---
name: document-checker
description: Use when building the upload checks: photo and signature against an exam's official spec, and the marksheet name/DOB consistency check against what the student typed.
---
# Document checker
- Specs come from the selected exam's rules JSON `documents[]` (format, min_kb, max_kb, visual_rules, page). Never hardcode an exam's spec.
- Code decides size (KB), format and pixel dimensions with Pillow (pypdf for PDFs). gemini-3.8-flash judges only visual rules (prompts.md section 3) and returns JSON.
- Marksheet: gemini-3.8-flash extracts name and DOB (prompts.md 3b). Code compares with the name/DOB the student typed for the form; show match/mismatch plus the exam's own name rule with page (JEE: NTA FAQ p.4, name exactly as on Class X marksheet; Aadhaar mismatch alone does not affect candidature).
- Each rule shows pass/fail with a one-line fix and the source page.
- Never store uploads; never ask for an Aadhaar image.
- Test with demo-samples: blue-pen and 438 KB signatures FAIL for ICAI, black one PASSES; a 250 KB photo FAILS for JEE (limit 200 KB).
