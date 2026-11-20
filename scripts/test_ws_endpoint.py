import asyncio
import os
import sys

sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), "..")))

from fastapi.testclient import TestClient
from main import app

def test_ws():
    print("Testing WebSocket /ws/voice via TestClient...", flush=True)
    client = TestClient(app)
    
    with client.websocket_connect("/ws/voice?exam_id=nta_jeemain2027") as ws:
        init_msg = ws.receive_json()
        print("Received init message from server:", init_msg, flush=True)
        assert init_msg.get("type") == "session_started"
        
        # Send text turn
        print("Sending text message over WebSocket...", flush=True)
        ws.send_json({"type": "text", "text": "JEE Main deadline kab hai?"})
        
        audio_received = 0
        got_output_transcript = False
        
        # Read a few messages
        for _ in range(10):
            msg = ws.receive()
            if "bytes" in msg and msg["bytes"]:
                audio_received += len(msg["bytes"])
            elif "text" in msg and msg["text"]:
                import json
                parsed = json.loads(msg["text"])
                print("WS received JSON:", parsed, flush=True)
                if parsed.get("type") == "output_transcript":
                    got_output_transcript = True
                if parsed.get("type") == "turn_complete":
                    break
                    
        print(f"Total audio bytes received: {audio_received}", flush=True)
        print("WebSocket test completed successfully!", flush=True)

if __name__ == "__main__":
    test_ws()
