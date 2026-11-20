import asyncio
import os
import sys

sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), "..")))

from google import genai
from google.genai import types
from voice_service import build_voice_system_instruction, get_live_client, MODEL_NAME

async def main():
    print("Testing Live Voice for JEE Main query...", flush=True)
    system_instruction = build_voice_system_instruction("nta_jeemain2027")
    client = get_live_client()
    config = types.LiveConnectConfig(
        response_modalities=[types.Modality.AUDIO],
        speech_config=types.SpeechConfig(language_code="hi-IN"),
        input_audio_transcription=types.AudioTranscriptionConfig(),
        output_audio_transcription=types.AudioTranscriptionConfig(),
        system_instruction=system_instruction,
    )
    
    question = "JEE Main ka form kab tak bhar sakte hain?"
    print(f"Connecting to {MODEL_NAME} in asia-south1...", flush=True)
    
    full_output_transcript = []
    audio_bytes_received = 0
    
    async with client.aio.live.connect(model=MODEL_NAME, config=config) as session:
        print(f"Connected! Sending question: '{question}'...", flush=True)
        await session.send_client_content(
            turns=[types.Content(role="user", parts=[types.Part.from_text(text=question)])],
            turn_complete=True
        )
        
        async for response in session.receive():
            sc = response.server_content
            if sc:
                if sc.output_transcription and sc.output_transcription.text:
                    txt = sc.output_transcription.text
                    print(f"Output transcript chunk: {txt}", flush=True)
                    full_output_transcript.append(txt)
                if sc.model_turn:
                    for part in sc.model_turn.parts:
                        if part.inline_data and part.inline_data.data:
                            audio_bytes_received += len(part.inline_data.data)
                if sc.turn_complete:
                    print("Turn complete received!", flush=True)
                    break

    reply = "".join(full_output_transcript)
    print("\n--- Spoken Answer Transcript ---", flush=True)
    print(reply, flush=True)
    print(f"\nAudio bytes received (PCM16 24kHz): {audio_bytes_received}", flush=True)
    
    has_22_nov = ("22" in reply) and ("नवंबर" in reply or "November" in reply or "Nov" in reply or "नवेम्बर" in reply)
    has_page_6 = ("6" in reply) and ("page" in reply.lower() or "पृष्ठ" in reply or "पेज" in reply)
    
    print("\n--- Verification ---", flush=True)
    print(f"  Cites 22 November: {has_22_nov}", flush=True)
    print(f"  Cites Page 6: {has_page_6}", flush=True)
    
    if has_22_nov and has_page_6:
        print("\nSUCCESS: Spoken answer cites 22 November and page 6!", flush=True)
    else:
        print(f"\nOutput review: 22_nov={has_22_nov}, page_6={has_page_6}", flush=True)

if __name__ == "__main__":
    asyncio.run(main())
