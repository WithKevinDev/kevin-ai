# Kevin Ai

A working AI chatbot website. No coding, no API key needed.

- Website: https://kevin-ai.pages.dev (Cloudflare Pages)
- Code: this GitHub repo — push to `main` and Cloudflare redeploys automatically

## How to use it (locally)

1. Open **Terminal** (press `Cmd + Space`, type `Terminal`, press Enter)
2. Paste this and press Enter:

```
cd ~/Desktop/kevin-ai && python3 server.py
```

3. Open your browser to: **http://localhost:8000**
4. Type a message and press Enter. Chat with Kevin Ai!

To stop the server, press `Ctrl + C` in Terminal.

Or simply double-click `index.html` — it also works, with an offline backup brain.

## Files

| File | What it is |
|---|---|
| `index.html` | The chatbot page you see and type in |
| `server.py` | Local helper for running on your Mac |
| `functions/chat.js` | Cloudflare Pages Function — connects the page to a real AI in the cloud |
| `wrangler.toml` | Cloudflare settings (project name: `kevin-ai`) |

## How does it work? (simple version)

1. You type a message in the browser.
2. `functions/chat.js` (running on Cloudflare) asks Cloudflare Workers AI
   (free tier, bound as `AI` in `wrangler.toml`) to answer.
3. The AI replies, and you see the reply.
   If Workers AI is unavailable, it falls back to a free AI service
   (Pollinations — no API key needed).

On your Mac, `server.py` talks to the free backup service directly.

## Make it yours

- Change the AI's name: open `index.html`, find `AI_NAME`, change `"Kevin Ai"`.
  (Change it in `server.py` and `functions/chat.js` too.)
- Change the colors: in `index.html`, search for `#2563eb` (the blue).

## Deploy updates

- **Automatic:** push to GitHub `main` — Cloudflare Pages rebuilds kevin-ai.pages.dev
- **Manual:** `npx wrangler pages deploy . --project-name=kevin-ai --branch=main`
