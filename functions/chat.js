// Kevin AI chat, image understanding, and image generation for Cloudflare Pages.

const AI_NAME = "Kevin AI";
const TEXT_MODEL = "@cf/meta/llama-3.2-3b-instruct";
const VISION_MODEL = "@cf/meta/llama-4-scout-17b-16e-instruct";
const IMAGE_MODEL = "@cf/black-forest-labs/flux-1-schnell";
const MAX_IMAGE_CHARS = 5_500_000;

function json(body, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store",
    },
  });
}

export function onRequestOptions() {
  return new Response(null, {
    headers: {
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Methods": "POST, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type",
    },
  });
}

function getHistory(value) {
  if (!Array.isArray(value)) return [];
  return value.slice(-10)
    .filter((item) => item && (item.role === "user" || item.role === "assistant") && typeof item.content === "string")
    .map((item) => ({ role: item.role, content: item.content.slice(0, 4000) }));
}

function systemPrompt() {
  return `You are ${AI_NAME}, Kevin's cheerful, thoughtful AI companion. Sound warm, lively, curious, and natural, like a kind human conversational partner. Reply in the language the user uses. Use emojis naturally when they add warmth (usually 1–3, not in every sentence). Be expressive and encouraging without being fake or overly gushy. Keep a normal chat reply concise, and give more detail when asked. Be honest when unsure.`;
}

export async function onRequestPost({ env, request }) {
  try {
    const data = await request.json().catch(() => ({}));
    const action = data.action === "generate-image" ? "generate-image" : "chat";
    const prompt = String(data.message || "").trim();
    if (!prompt) return json({ error: "Hãy viết điều bạn muốn hỏi hoặc mô tả ảnh nhé 🙂" }, 400);
    if (prompt.length > 4000) return json({ error: "Tin nhắn hơi dài. Bạn rút gọn còn dưới 4.000 ký tự nhé." }, 413);
    if (!env.AI || typeof env.AI.run !== "function") {
      return json({ error: "AI trên Cloudflare chưa sẵn sàng. Bạn thử lại sau nhé." }, 503);
    }

    if (action === "generate-image") {
      const generated = await env.AI.run(IMAGE_MODEL, {
        prompt: prompt.slice(0, 2048),
        steps: 4,
        seed: Math.floor(Math.random() * 2_000_000_000),
      });
      if (!generated?.image) throw new Error("Image model returned no image");
      return json({ image: `data:image/jpeg;charset=utf-8;base64,${generated.image}`, provider: "cloudflare" });
    }

    const history = getHistory(data.history);
    const image = typeof data.image === "string" ? data.image : "";
    if (image && (!image.startsWith("data:image/") || image.length > MAX_IMAGE_CHARS)) {
      return json({ error: "Ảnh chưa đúng định dạng hoặc quá lớn. Hãy chọn ảnh nhỏ hơn 4 MB nhé." }, 413);
    }

    const messages = [
      { role: "system", content: systemPrompt() },
      ...history,
      {
        role: "user",
        content: image
          ? [
              { type: "text", text: prompt || "Hãy xem và nói cho mình biết điều thú vị trong bức ảnh này nhé." },
              { type: "image_url", image_url: { url: image } },
            ]
          : prompt,
      },
    ];
    const model = image ? VISION_MODEL : TEXT_MODEL;
    const result = await env.AI.run(model, { messages, max_tokens: 700, temperature: 0.85 });
    const reply = String(result?.response || "").trim();
    if (!reply) throw new Error("AI returned no reply");
    return json({ reply, provider: "cloudflare" });
  } catch (error) {
    console.error("Kevin AI request failed", error);
    return json({ error: "Kevin đang gặp trục trặc khi trả lời. Bạn thử lại sau một chút nha 💛" }, 502);
  }
}
