// Cloudflare Pages Function: POST /chat
// Browser -> this function (in Cloudflare) -> AI -> back to browser.
// Primary AI: Cloudflare Workers AI (free tier, bound as env.AI in wrangler.toml)
// Backup AI:  Pollinations free service (no API key)

const AI_NAME = "Kevin Ai";
const AI_MODELS = [
  "@cf/meta/llama-3.2-3b-instruct",
  "@cf/openai/gpt-oss-20b",
];

function json(obj, status = 200) {
  return new Response(JSON.stringify(obj), {
    status,
    headers: {
      "Content-Type": "application/json",
      "Access-Control-Allow-Origin": "*",
    },
  });
}

export async function onRequestOptions() {
  return new Response(null, {
    headers: {
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Methods": "POST, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type",
    },
  });
}

export async function onRequestPost(context) {
  const { env, request } = context;
  try {
    const data = await request.json().catch(() => ({}));
    const message = String(data.message || "").trim();
    if (!message) return json({ error: "Empty message" }, 400);

    const rawHistory = Array.isArray(data.history) ? data.history : [];
    const history = rawHistory.slice(-10).filter(
      (m) => m && (m.role === "user" || m.role === "assistant") && m.content
    );

    // 1) Cloudflare Workers AI (primary)
    if (env.AI && typeof env.AI.run === "function") {
      const messages = [
        { role: "system", content: `You are ${AI_NAME}, a friendly AI assistant. Answer simply, clearly, and helpfully.` },
        ...history.map((m) => ({ role: m.role, content: String(m.content) })),
        { role: "user", content: message },
      ];
      for (const model of AI_MODELS) {
        try {
          const result = await env.AI.run(model, {
            messages,
            max_tokens: 512,
            temperature: 0.7,
          });
          const reply = String(result?.response || "").trim();
          if (reply) return json({ reply, provider: "cloudflare" });
        } catch (e) {
          // model unavailable in this account/region -> try the next one
        }
      }
    }

    // 2) Pollinations free service (backup, no API key)
    const recent = history
      .slice(-6)
      .map((m) => `${m.role === "user" ? "User" : "Assistant"}: ${m.content}`)
      .join("\n");
    const prompt =
      `You are ${AI_NAME}, a friendly AI assistant. Answer simply, clearly, and helpfully.\n\n` +
      (recent ? recent + "\n" : "") +
      `User: ${message}\nAssistant:`;

    const url =
      "https://text.pollinations.ai/" +
      encodeURIComponent(prompt) +
      "?model=openai";

    const upstream = await fetch(url, { headers: { "User-Agent": "KevinAi/1.0" } });
    const text = (await upstream.text()).trim();
    if (!upstream.ok || !text || text.startsWith("Free limit reached")) {
      return json({ error: "AI service unavailable" }, 502);
    }
    return json({ reply: text, provider: "backup" });
  } catch (e) {
    return json({ error: String(e) }, 502);
  }
}
