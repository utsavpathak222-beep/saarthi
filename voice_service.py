"""
SAARTHI Voice Assistant (Gemini Live), in every site language
Location: asia-south1
Model: gemini-3.8-live
Client: genai.Client(vertexai=True, project="saarthi-buildathon-2026", location="asia-south1")

Audio in: PCM16 16 kHz (from browser WebSocket)
Audio out: PCM16 24 kHz (to browser WebSocket)
"""

import asyncio
import json
import logging
import os
import time
from datetime import datetime, timezone
from typing import Optional

from fastapi import WebSocket, WebSocketDisconnect
from google import genai
from google.cloud import firestore
from google.genai import types

from status import build_status_summary, get_exam_data

logger = logging.getLogger("saarthi.voice")
logging.basicConfig(level=logging.INFO)

PROJECT_ID = os.environ.get("GOOGLE_CLOUD_PROJECT", "saarthi-buildathon-2026")
LOCATION = "asia-south1"
MODEL_NAME = "gemini-3.8-live"


# Site language code -> (Gemini Live speech code, language name for the prompt).
VOICE_LANGS = {
    "en": ("en-IN", "English"), "hi": ("hi-IN", "Hindi"), "mr": ("mr-IN", "Marathi"),
    "bn": ("bn-IN", "Bengali"), "ta": ("ta-IN", "Tamil"), "te": ("te-IN", "Telugu"),
    "gu": ("gu-IN", "Gujarati"), "kn": ("kn-IN", "Kannada"), "ml": ("ml-IN", "Malayalam"),
    "pa": ("pa-IN", "Punjabi"), "or": ("or-IN", "Odia"),
}


def get_live_client() -> genai.Client:
    """Returns dedicated google-genai Vertex AI client in asia-south1 for Gemini Live."""
    return genai.Client(
        vertexai=True,
        project=PROJECT_ID,
        location=LOCATION,
    )


def log_voice_usage(exam_id: str, duration_seconds: float, db: Optional[firestore.Client] = None):
    """Logs each voice session to Firestore collection 'usage'."""
    try:
        if db is None:
            db = firestore.Client(project=PROJECT_ID)
        doc_data = {
            "operation": "voice",
            "model": MODEL_NAME,
            "location": LOCATION,
            "exam_id": exam_id,
            "duration_seconds": round(duration_seconds, 2),
            "timestamp": firestore.SERVER_TIMESTAMP,
            "created_at": datetime.now(timezone.utc).isoformat(),
        }
        db.collection("usage").add(doc_data)
        logger.info(f"Logged voice usage for {exam_id}: {duration_seconds:.2f}s")
    except Exception as e:
        logger.warning(f"Failed to log voice usage for {exam_id}: {e}")


def build_voice_system_instruction(exam_id: str, db: Optional[firestore.Client] = None, lang: str = "hi") -> str:
    """
    Constructs the system instruction per prompts/prompts.md section 5:
    - Base prompt in Hindi/English
    - Computed status from status.py (ensures voice matches the status card)
    - Selected exam's key_dates, fees, documents, and form_rules with page numbers
    - Directives to cite page numbers and say 'notification mein yeh nahi likha' when silent
    """
    rules = get_exam_data(exam_id, db=db)
    status_summary = build_status_summary(exam_id, db=db)

    can_apply = status_summary.get("can_apply", {})
    status_tag = can_apply.get("tag", can_apply.get("status", "STATUS"))
    status_msg = can_apply.get("message", "")
    deadline_date = can_apply.get("deadline_date", "")
    deadline_time = can_apply.get("deadline_time", "")
    active_window = can_apply.get("active_window", "")
    apply_page = can_apply.get("page", 1)
    apply_quote = can_apply.get("quote", "")

    body = rules.get("body", "")
    exam = rules.get("exam", "")
    session = rules.get("session", "")
    official_site = rules.get("official_site", "")

    # Format Key Dates
    dates_lines = []
    for d in rules.get("key_dates", []):
        s_date = d.get("start") or "N/A"
        e_date = d.get("end") or "N/A"
        t_time = f" ({d.get('time')})" if d.get("time") else ""
        dates_lines.append(
            f"- {d.get('event', '')} [{d.get('kind', '')}]: {s_date} to {e_date}{t_time} "
            f"(Source: {d.get('source', '')}, Page {d.get('page', 1)}: \"{d.get('quote', '')}\")"
        )
    dates_text = "\n".join(dates_lines) if dates_lines else "None provided."

    # Format Fees
    fee_lines = []
    for f in rules.get("fees", []):
        fee_lines.append(
            f"- {f.get('item', '')} ({f.get('category', '')}): ₹{f.get('amount_inr', 'N/A')} "
            f"{f.get('note', '')} (Page {f.get('page', 1)}: \"{f.get('quote', '')}\")"
        )
    fees_text = "\n".join(fee_lines) if fee_lines else "None provided."

    # Format Documents
    doc_lines = []
    for doc in rules.get("documents", []):
        fmt = doc.get("format", "standard")
        kb = f"{doc.get('min_kb', 0)}-{doc.get('max_kb', 'unlimited')} KB"
        vr = ", ".join(doc.get("visual_rules", []))
        doc_lines.append(
            f"- {doc.get('doc', '')}: Format {fmt}, Size {kb}, Rules: {vr} "
            f"(Page {doc.get('page', 1)}: \"{doc.get('quote', '')}\")"
        )
    docs_text = "\n".join(doc_lines) if doc_lines else "None provided."

    # Format Form Rules
    form_rules_lines = []
    for fr in rules.get("form_rules", []):
        form_rules_lines.append(
            f"- [{fr.get('kind', '')}] {fr.get('rule', '')} (Page {fr.get('page', 1)}: \"{fr.get('quote', '')}\")"
        )
    traps_text = "\n".join(form_rules_lines) if form_rules_lines else "None provided."

    lang_name = VOICE_LANGS.get(lang, VOICE_LANGS["hi"])[1]
    instruction = f"""You are SAARTHI, speaking with an Indian student about an official form. Start in {lang_name}. If the student speaks a different language, switch to their language. Keep exam names, dates and numbers exactly as written.
Keep each answer under 30 seconds. Give the verdict first, then the reason, then the source document and page.
Only use the facts below. Answer only from these rules, say the page number, and say "the notification does not say this" (in the student's language) when the rules don't cover it. If unsure, say so and point to the official site ({official_site}).

TODAY'S COMPUTED STATUS FOR THIS EXAM (Asia/Kolkata):
- Can student apply today?: {status_tag}
- Status Message: {status_msg}
- Active Window: {active_window}
- Deadline: {deadline_date} {deadline_time} IST
- Official Rule & Page: Page {apply_page}: "{apply_quote}"
(Important: Your spoken answer on whether they can apply today or when the deadline is MUST match this status: {status_tag} - {status_msg})

EXAM INFORMATION:
Exam: {exam}
Organizing Body: {body}
Session: {session}
Official Website: {official_site}

KEY DATES:
{dates_text}

FEES:
{fees_text}

DOCUMENT SPECIFICATIONS:
{docs_text}

FORM RULES & REJECTION TRAPS:
{traps_text}
"""
    return instruction.strip()


async def handle_voice_session(websocket: WebSocket, exam_id: str, lang: str = "hi"):
    """
    Handles live bidirectional audio streaming between browser and Gemini Live:
    Browser sends: 16 kHz PCM16 chunks (binary) or JSON control messages.
    Server sends: 24 kHz PCM16 chunks (binary) and JSON transcripts/status to browser.
    """
    await websocket.accept()
    session_start_time = time.time()
    logger.info(f"WebSocket /ws/voice connected for exam_id='{exam_id}'")

    try:
        system_instruction = build_voice_system_instruction(exam_id, lang=lang)
    except Exception as e:
        logger.exception(f"Error building voice system instruction for {exam_id}: {e}")
        system_instruction = (
            f"You are SAARTHI, speaking with an Indian student about exam {exam_id}. "
            f"Speak in {VOICE_LANGS.get(lang, VOICE_LANGS['hi'])[1]}. Answer briefly and say the page number."
        )

    client = get_live_client()
    config = types.LiveConnectConfig(
        response_modalities=[types.Modality.AUDIO],
        speech_config=types.SpeechConfig(language_code=VOICE_LANGS.get(lang, VOICE_LANGS["hi"])[0]),
        input_audio_transcription=types.AudioTranscriptionConfig(),
        output_audio_transcription=types.AudioTranscriptionConfig(),
        system_instruction=system_instruction,
    )

    try:
        logger.info(f"Connecting to Gemini Live model={MODEL_NAME} in location={LOCATION}...")
        async with client.aio.live.connect(model=MODEL_NAME, config=config) as live_session:
            logger.info("Connected to Gemini Live session. Beginning stream forwarding.")
            await websocket.send_json({"type": "session_started", "model": MODEL_NAME})

            async def forward_client_to_live():
                """Reads binary audio from browser WebSocket and sends to Gemini Live."""
                try:
                    while True:
                        msg = await websocket.receive()
                        if "bytes" in msg and msg["bytes"]:
                            pcm_bytes = msg["bytes"]
                            await live_session.send_realtime_input(
                                media=types.Blob(
                                    data=pcm_bytes,
                                    mime_type="audio/pcm;rate=16000",
                                )
                            )
                        elif "text" in msg and msg["text"]:
                            try:
                                data = json.loads(msg["text"])
                                m_type = data.get("type")
                                if m_type == "text":
                                    text_val = data.get("text", "")
                                    if text_val:
                                        await live_session.send_client_content(
                                            turns=[types.Content(role="user", parts=[types.Part.from_text(text=text_val)])],
                                            turn_complete=True
                                        )
                                elif m_type == "ping":
                                    await websocket.send_json({"type": "pong"})
                                elif m_type == "end_of_turn":
                                    await live_session.send_realtime_input(audio_stream_end=True)
                            except Exception as pe:
                                logger.debug(f"JSON parse error from client: {pe}")
                except (WebSocketDisconnect, asyncio.CancelledError):
                    pass
                except RuntimeError as re:
                    if "disconnect" in str(re).lower():
                        pass
                    else:
                        logger.warning(f"Runtime error in forward_client_to_live: {re}")
                except Exception as ex:
                    logger.warning(f"Error in forward_client_to_live: {ex}")

            async def forward_live_to_client():
                """Reads responses from Gemini Live and sends audio + transcripts to browser."""
                try:
                    async for response in live_session.receive():
                        server_content = response.server_content
                        if server_content is not None:
                            # 1. User speech input transcript
                            if server_content.input_transcription and server_content.input_transcription.text:
                                await websocket.send_json({
                                    "type": "input_transcript",
                                    "text": server_content.input_transcription.text,
                                    "finished": bool(server_content.input_transcription.finished),
                                })

                            # 2. Assistant speech output transcript
                            if server_content.output_transcription and server_content.output_transcription.text:
                                await websocket.send_json({
                                    "type": "output_transcript",
                                    "text": server_content.output_transcription.text,
                                    "finished": bool(server_content.output_transcription.finished),
                                })

                            # 3. Model audio chunks (PCM16 24 kHz)
                            model_turn = server_content.model_turn
                            if model_turn is not None:
                                for part in model_turn.parts:
                                    if part.inline_data and part.inline_data.data:
                                        # Binary audio frame
                                        await websocket.send_bytes(part.inline_data.data)

                            # 4. Turn completion signal
                            if server_content.turn_complete:
                                await websocket.send_json({"type": "turn_complete"})

                            # 5. User interrupted model speech
                            if server_content.interrupted:
                                await websocket.send_json({"type": "interrupted"})
                except (WebSocketDisconnect, asyncio.CancelledError):
                    pass
                except Exception as ex:
                    logger.warning(f"Error in forward_live_to_client: {ex}")

            # Run both streaming tasks concurrently
            tasks = [
                asyncio.create_task(forward_client_to_live()),
                asyncio.create_task(forward_live_to_client()),
            ]
            done, pending = await asyncio.wait(tasks, return_when=asyncio.FIRST_COMPLETED)
            for t in pending:
                t.cancel()

    except Exception as e:
        logger.exception(f"Gemini Live session error for {exam_id}: {e}")
        try:
            await websocket.send_json({
                "type": "error",
                "message": "Voice is unavailable right now, please type your question",
            })
        except Exception:
            pass
    finally:
        duration = max(0.1, time.time() - session_start_time)
        log_voice_usage(exam_id=exam_id, duration_seconds=duration)
        try:
            await websocket.close()
        except Exception:
            pass
        logger.info(f"Voice session ended for {exam_id} after {duration:.2f}s")
