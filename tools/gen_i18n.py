"""Generate UI string files for more Indian languages from the English dictionary.

Usage: python tools/gen_i18n.py [lang ...]
Reads static/i18n/_en_source.json (exported from app.js I18N.en) and writes static/i18n/<code>.json.
Machine translation with Gemini; the page tells students that these languages are machine translated.
"""
import json
import os
import sys
from concurrent.futures import ThreadPoolExecutor

from google import genai
from google.genai import types

PROJECT_ID = "saarthi-buildathon-2026"
MODEL = "gemini-3.8-flash"
ROOT = os.path.join(os.path.dirname(__file__), "..", "static", "i18n")
LANGS = {
    "hi": "Hindi",
    "mr": "Marathi", "bn": "Bengali", "ta": "Tamil", "te": "Telugu", "gu": "Gujarati",
    "kn": "Kannada", "ml": "Malayalam", "pa": "Punjabi (Gurmukhi)", "or": "Odia",
}

PROMPT = """Translate the values of this JSON object from English into {lang} for a website that helps Indian students fill government exam and job application forms.
Rules:
- Return a JSON object with exactly the same keys. Translate values only.
- Keep placeholders like {{n}}, {{size}}, {{name}} exactly as they are.
- Keep HTML tags, emoji, URLs, numbers and dates unchanged.
- Keep these in English or their usual Latin form: SAARTHI, JEE, NEET, CA, CMA, CS, UPSC, SSC, NTA, ICAI, PDF, KB, OTP, CAPTCHA, Aadhaar, ID, exam names.
- Use simple, everyday words a Class 12 student would use. Polite, short, clear.
"""


def translate(client, code, name, en):
    only = [k for k in os.environ.get("KEYS", "").split(",") if k]
    keys = only or list(en.keys())
    path = os.path.join(ROOT, f"{code}.json")
    out = json.load(open(path, encoding="utf-8")) if only and os.path.exists(path) else {}
    for i in range(0, len(keys), 110):
        chunk = {k: en[k] for k in keys[i:i + 110]}
        resp = client.models.generate_content(
            model=MODEL,
            contents=PROMPT.format(lang=name) + "\n" + json.dumps(chunk, ensure_ascii=False),
            config=types.GenerateContentConfig(response_mime_type="application/json", temperature=0.2),
        )
        part = json.loads(resp.text)
        missing = [k for k in chunk if k not in part]
        for k in missing:
            part[k] = chunk[k]
        out.update({k: part[k] for k in chunk})
    with open(path, "w", encoding="utf-8") as f:
        json.dump(out, f, ensure_ascii=False, indent=0)
    return code, len(out)


def main():
    en = json.load(open(os.path.join(ROOT, "_en_source.json"), encoding="utf-8"))
    codes = sys.argv[1:] or list(LANGS)
    client = genai.Client(vertexai=True, project=PROJECT_ID, location="global")
    with ThreadPoolExecutor(max_workers=5) as ex:
        for code, n in ex.map(lambda c: translate(client, c, LANGS[c], en), codes):
            print(code, n)


if __name__ == "__main__":
    main()
