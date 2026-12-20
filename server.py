#!/usr/bin/env python3
"""
Kevin Ai - local server (no pip install needed)

Run it:
    python3 server.py
Then open in your browser:
    http://localhost:8000

How it works:
    Browser  ->  this server  ->  free AI service (Pollinations)
                                      ->  back to browser
On Cloudflare Pages, functions/chat.js does this same job in the cloud,
so the local server is only needed for running Kevin Ai on your own Mac.
"""

import json
import ssl
import urllib.parse
import urllib.request
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

PORT = 8000
AI_NAME = "Kevin Ai"  # <-- change your AI's name here too if you want
HERE = Path(__file__).parent

# Python on macOS sometimes cannot find certificates. Use certifi if available.
try:
    import certifi
    SSL_CONTEXT = ssl.create_default_context(cafile=certifi.where())
except Exception:
    SSL_CONTEXT = ssl.create_default_context()


def build_prompt(message, history):
    """Turn the conversation history into one prompt for the free AI."""
    recent = ""
    for item in (history or [])[-6:]:
        who = "User" if item.get("role") == "user" else "Assistant"
        recent += f"{who}: {item.get('content', '')}\n"
    return (
        f"You are {AI_NAME}, a friendly AI assistant. "
        "Answer simply, clearly, and helpfully.\n\n"
        + recent
        + f"User: {message}\nAssistant:"
    )


class Handler(SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=str(HERE), **kwargs)

    def log_message(self, *args):
        pass  # keep the terminal quiet

    def do_POST(self):
        if self.path != "/chat":
            self.send_response(404)
            self.end_headers()
            return

        try:
            length = int(self.headers.get("Content-Length", 0))
            data = json.loads(self.rfile.read(length) or b"{}")
            message = str(data.get("message", "")).strip()
            if not message:
                raise ValueError("Empty message")

            prompt = build_prompt(message, data.get("history", []))
            url = "https://text.pollinations.ai/" + urllib.parse.quote(prompt) \
                  + "?model=openai"

            request = urllib.request.Request(url, headers={"User-Agent": "KevinAi/1.0"})
            with urllib.request.urlopen(request, timeout=30, context=SSL_CONTEXT) as resp:
                reply = resp.read().decode("utf-8", "replace").strip()
            if reply.startswith("Free limit reached"):
                raise ValueError("Free AI is busy (rate limit). Try again in a minute.")

            self._send_json(200, {"reply": reply})
        except Exception as exc:
            self._send_json(502, {"error": str(exc)})

    def _send_json(self, code, obj):
        body = json.dumps(obj).encode("utf-8")
        self.send_response(code)
        self.send_header("Content-Type", "application/json")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)


if __name__ == "__main__":
    print("=" * 50)
    print("  Kevin Ai is running!")
    print("  Open this in your browser:")
    print(f"    http://localhost:{PORT}")
    print("  Press Ctrl+C to stop.")
    print("=" * 50)
    ThreadingHTTPServer(("127.0.0.1", PORT), Handler).serve_forever()
