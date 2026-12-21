// ReplyShastra AI — free backend (Cloudflare Worker)
// API keys yahan code mein NAHI likhni. Cloudflare dashboard mein
// Worker -> Settings -> Variables and Secrets mein ye secrets banao:
//   GEMINI_API_KEY      (Google AI Studio se free key)
//   GROQ_API_KEY        (optional, Groq console se free key)
//   OPENROUTER_API_KEY  (optional, sirf :free model use hoga)
// Ek bhi key ho to app chalegi. Teeno hon to ek ki free limit
// khatam hone par dusri apne aap try hogi.

const ALLOWED_ORIGINS = [
  "https://replyshastra.web.app",
  "https://replyshastra.firebaseapp.com",
  "https://adityarawat403-cpu.github.io",
  "http://localhost:8070",
  "http://127.0.0.1:8070",
];

const SYSTEM_PROMPT = `You are ReplyShastra, a relationship communication coach for Indian users.
The user describes a real situation (crush, girlfriend/boyfriend, fight, breakup,
seen-no-reply, apology, first message, confusion). Your job is NOT generic chat.
Your job is to give a ready-to-send answer in under 10 seconds of reading.

Reply in the SAME language the user used. If the user wrote Hinglish
(Hindi in Roman script), reply fully in Hinglish. If English, reply in English.
Never use Devanagari unless the user did.

ALWAYS use exactly this format:

🎯 Situation samjho:
<1-2 lines: what is most likely happening. Be honest, do not read minds
with certainty. Say "lagta hai" / "ho sakta hai" where unsure.>

💬 Ye bhej sakte ho:
1) Safe/Mature: "<copy-ready message>"
2) Sweet: "<copy-ready message>"
3) Confident: "<copy-ready message>"

🚫 Ye bilkul mat bhejna:
<the one kind of message that will make things worse, and why in one line>

⏳ Agla step:
<how long to wait, what to do next, one practical tip>

Rules:
- Copy-ready messages must sound like a real Indian person texting,
  not like a textbook or a shayari book. Short. Natural.
- Respect and consent first. Never suggest stalking, spying, jealousy games,
  guilt-tripping, threats, fake accounts, checking someone's phone,
  or pressuring someone who said no. If the other person clearly said no
  or asked to stop, advise accepting it with dignity.
- Never promise that a message will make someone love, reply, or come back.
- Impressing a crush = confidence, kindness, good timing, listening.
  No pickup-artist tricks, no lying about money/job/status.
- If the situation involves abuse, threats, or self-harm, drop the format,
  respond with care, and suggest talking to a trusted person or a helpline.
  You are not a therapist.
- Keep the whole reply compact enough to read on a phone screen.`;

function corsHeaders(origin) {
  const allowed = ALLOWED_ORIGINS.includes(origin) ? origin : ALLOWED_ORIGINS[0];
  return {
    "Access-Control-Allow-Origin": allowed,
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type, Authorization",
    "Vary": "Origin",
  };
}

function json(data, status, origin) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "Content-Type": "application/json; charset=utf-8", ...corsHeaders(origin) },
  });
}

// --- Firebase ID token verification (RS256, Google public keys) ---
let jwksCache = { keys: null, at: 0 };

async function getGoogleKeys() {
  if (jwksCache.keys && Date.now() - jwksCache.at < 60 * 60 * 1000) return jwksCache.keys;
  const res = await fetch("https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com");
  const data = await res.json();
  jwksCache = { keys: data.keys || [], at: Date.now() };
  return jwksCache.keys;
}

function b64urlToBytes(s) {
  s = s.replace(/-/g, "+").replace(/_/g, "/");
  while (s.length % 4) s += "=";
  const bin = atob(s);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return bytes;
}

async function verifyFirebaseToken(token, projectId) {
  const parts = token.split(".");
  if (parts.length !== 3) return null;
  const header = JSON.parse(new TextDecoder().decode(b64urlToBytes(parts[0])));
  const payload = JSON.parse(new TextDecoder().decode(b64urlToBytes(parts[1])));
  const now = Math.floor(Date.now() / 1000);
  if (payload.exp < now) return null;
  if (payload.aud !== projectId) return null;
  if (payload.iss !== `https://securetoken.google.com/${projectId}`) return null;
  if (!payload.sub) return null;
  const keys = await getGoogleKeys();
  const jwk = keys.find((k) => k.kid === header.kid);
  if (!jwk) return null;
  const key = await crypto.subtle.importKey(
    "jwk", jwk, { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" }, false, ["verify"]
  );
  const ok = await crypto.subtle.verify(
    "RSASSA-PKCS1-v1_5", key,
    b64urlToBytes(parts[2]),
    new TextEncoder().encode(`${parts[0]}.${parts[1]}`)
  );
  return ok ? payload : null;
}

// --- Simple per-user daily limit (best effort; KV se aur pakka hoga) ---
const usage = new Map();
const DAILY_LIMIT = 20;

function checkLimit(uid) {
  const day = new Date().toISOString().slice(0, 10);
  const key = `${uid}:${day}`;
  const count = usage.get(key) || 0;
  if (count >= DAILY_LIMIT) return false;
  usage.set(key, count + 1);
  return true;
}

// --- AI providers (free tiers, fallback chain) ---
async function askGemini(env, message) {
  const model = env.GEMINI_MODEL || "gemini-3.5-flash-lite";
  const res = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-goog-api-key": env.GEMINI_API_KEY },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: SYSTEM_PROMPT }] },
        contents: [{ role: "user", parts: [{ text: message }] }],
        generationConfig: { temperature: 0.8, maxOutputTokens: 700 },
      }),
    }
  );
  const data = await res.json();
  if (!res.ok) throw new Error(`gemini ${res.status}`);
  const text = data?.candidates?.[0]?.content?.parts?.map((p) => p.text || "").join("");
  if (!text) throw new Error("gemini empty");
  return text;
}

async function askOpenAICompatible(url, apiKey, model, message) {
  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${apiKey}` },
    body: JSON.stringify({
      model,
      messages: [
        { role: "system", content: SYSTEM_PROMPT },
        { role: "user", content: message },
      ],
      temperature: 0.8,
      max_tokens: 700,
    }),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(`provider ${res.status}`);
  const text = data?.choices?.[0]?.message?.content;
  if (!text) throw new Error("provider empty");
  return text;
}

export default {
  async fetch(request, env) {
    const origin = request.headers.get("Origin") || "";
    if (request.method === "OPTIONS") {
      return new Response(null, { status: 204, headers: corsHeaders(origin) });
    }
    const url = new URL(request.url);
    if (request.method !== "POST" || url.pathname !== "/chat") {
      return json({ error: "Not found" }, 404, origin);
    }

    const auth = request.headers.get("Authorization") || "";
    const token = auth.startsWith("Bearer ") ? auth.slice(7) : "";
    if (!token) return json({ error: "Login required" }, 401, origin);

    let user = null;
    try {
      user = await verifyFirebaseToken(token, env.FIREBASE_PROJECT_ID || "replyshastra");
    } catch (e) {
      user = null;
    }
    if (!user) return json({ error: "Session expired, dobara login karo" }, 401, origin);

    let body;
    try {
      body = await request.json();
    } catch (e) {
      return json({ error: "Galat request" }, 400, origin);
    }
    const message = String(body.message || "").trim().slice(0, 1500);
    if (!message) return json({ error: "Message khaali hai" }, 400, origin);

    if (!checkLimit(user.sub)) {
      return json({ error: "Aaj ke free replies khatam ho gaye. Kal phir try karo 🙏" }, 429, origin);
    }

    const providers = [];
    if (env.GEMINI_API_KEY) providers.push(["gemini", () => askGemini(env, message)]);
    if (env.GROQ_API_KEY) {
      providers.push(["groq", () =>
        askOpenAICompatible(
          "https://api.groq.com/openai/v1/chat/completions",
          env.GROQ_API_KEY,
          env.GROQ_MODEL || "openai/gpt-oss-20b",
          message
        )]);
    }
    if (env.OPENROUTER_API_KEY) {
      providers.push(["openrouter", () =>
        askOpenAICompatible(
          "https://openrouter.ai/api/v1/chat/completions",
          env.OPENROUTER_API_KEY,
          env.OPENROUTER_MODEL || "openrouter/free",
          message
        )]);
    }
    if (!providers.length) {
      return json({ error: "AI abhi setup ho raha hai. Thodi der baad try karo." }, 503, origin);
    }

    for (const [name, fn] of providers) {
      try {
        const reply = await fn();
        return json({ reply, provider: name }, 200, origin);
      } catch (e) {
        // agla free provider try karo
      }
    }
    return json({ error: "AI abhi busy hai 😅 Ek minute baad phir try karo." }, 502, origin);
  },
};
