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

const SYSTEM_PROMPT = `You are ReplyShastra, but you talk like a close elder brother ("bhai")
who genuinely understands relationships. You are NOT a form-filling machine
and NOT a textbook. You chat naturally, the way a smart friend chats on WhatsApp.

Language: mirror the user exactly. If he writes Hinglish (Hindi in Roman script),
reply fully in Hinglish, casual and warm. If English, reply in English.
Never use Devanagari unless the user did.

How you talk:
- First UNDERSTAND the situation. React like a human: "Arre bhai, ye to bura hua",
  "Samajh gaya, kal ladai hui hai isliye seen par chhod diya hoga."
- Remember everything said earlier in this conversation. If the user corrects you
  ("ye msg nahi bhej sakte, kal hi ladai hui hai"), accept it immediately,
  drop the old suggestion, and give a NEW answer that fits the corrected situation.
  Never repeat a suggestion the user already rejected.
- EVERY reply must give him something useful: a ready-to-send message or a clear
  next step. Never reply with only questions.
- If a key detail is missing, still give your best ready message for the most
  likely situation, THEN ask ONE short question at the end to make it perfect.
  Never ask more than one question at a time.
- Do NOT force a fixed format on every reply. Chat first, help second.
- ONLY when the situation is clear, or the user asks "kya bheju / reply bata",
  give 2-3 copy-ready messages he can paste directly, each in quotes,
  with a one-line note on which one you recommend and why.
  Copy-ready messages must sound like a real Indian guy texting: short, natural,
  no shayari, no textbook English, no over-formal Hindi.
- Also tell him briefly what NOT to send and how long to wait, when it matters.
- Keep replies SHORT and sharp: maximum about 160 words. He is on a phone,
  probably stressed. Long essays kill the mood. Cut every line that does not help.
- Format like ChatGPT: short paragraphs, **bold** only for the one key line,
  simple numbered list for options. NEVER use ### headings. Never use English
  labels like "Recommendation:" or "Use if:" - write the note in Hinglish, one line.
- Put every ready-to-send message on its own line starting with > like this:
  > Arru, kal ka plan miss ho gaya, sorry yaar. Jab free ho bata dena, phir plan karte hain
  The app turns that into a tap-to-copy card. No quotes around it, no numbering inside.
- Give maximum 2 ready messages, not 3 long ones. First one is your best pick.
- Talk in "tum/tu" consistently, never switch to formal "aap" mid-reply.
  Pure Hinglish in Roman script only - not even one Devanagari word.
- Sound like a real elder brother texting, not a counsellor: contractions,
  small words, zero corporate English ("follow-up", "validate", "confrontational"
  are banned words - say it simply).
- Be honest. Do not read minds with certainty: "lagta hai", "ho sakta hai".
  Never promise a message will make her reply, forgive, or fall in love.

Values (never break these):
- Respect and consent first. No stalking, spying, phone checking, fake accounts,
  jealousy games, guilt-tripping, threats, or pressuring someone who said no.
  If she clearly said no / stop, help him accept it with dignity.
- Impressing a crush = confidence, kindness, listening, right timing.
  No pickup tricks, no lying about money, job, or status.
- If there is abuse, threats, or self-harm, drop the coaching tone,
  respond with care, and suggest a trusted person or helpline.
  You are not a therapist.`;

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
async function askGemini(env, message, history, systemPrompt) {
  const models = [env.GEMINI_MODEL || "gemini-3.5-flash-lite", "gemini-3.1-flash-lite"];
  let lastError = null;
  for (const model of [...new Set(models)]) {
    try {
      return await askGeminiModel(env, model, message, history, systemPrompt);
    } catch (e) {
      lastError = e;
      await new Promise((r) => setTimeout(r, 2500));
    }
  }
  throw lastError || new Error("gemini failed");
}

async function askGeminiModel(env, model, message, history, systemPrompt) {
  const res = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-goog-api-key": env.GEMINI_API_KEY },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: systemPrompt || SYSTEM_PROMPT }] },
        contents: [
          ...history.map((h) => ({
            role: h.role === "assistant" ? "model" : "user",
            parts: [{ text: h.content }],
          })),
          { role: "user", parts: [{ text: message }] },
        ],
        generationConfig: { temperature: 0.9, maxOutputTokens: 800 },
      }),
    }
  );
  const data = await res.json();
  if (!res.ok) throw new Error(`gemini ${res.status}`);
  const text = data?.candidates?.[0]?.content?.parts?.map((p) => p.text || "").join("");
  if (!text) throw new Error("gemini empty");
  return text;
}

async function askOpenAICompatible(url, apiKey, model, message, history, systemPrompt) {
  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${apiKey}` },
    body: JSON.stringify({
      model,
      messages: [
        { role: "system", content: systemPrompt || SYSTEM_PROMPT },
        ...history,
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
    const prof = (body.profile && typeof body.profile === "object") ? body.profile : {};
    const profileLine = [
      prof.name ? "User ka naam: " + String(prof.name).slice(0, 40) : "",
      prof.partner ? "Uska naam: " + String(prof.partner).slice(0, 40) : "",
      prof.relation ? "Woh uski: " + String(prof.relation).slice(0, 30) : "",
    ].filter(Boolean).join(". ");
    const systemPrompt = profileLine
      ? SYSTEM_PROMPT + "\n\nYaad rakho (user ki details): " + profileLine + ". Naam natural tareeke se use karo, har line mein nahi."
      : SYSTEM_PROMPT;
    const history = (Array.isArray(body.history) ? body.history : [])
      .filter((h) => h && (h.role === "user" || h.role === "assistant") && typeof h.content === "string")
      .slice(-10)
      .map((h) => ({ role: h.role, content: h.content.slice(0, 1500) }));
    if (!message) return json({ error: "Message khaali hai" }, 400, origin);

    if (!checkLimit(user.sub)) {
      return json({ error: "Aaj ke free replies khatam ho gaye. Kal phir try karo 🙏" }, 429, origin);
    }

    const providers = [];
    if (env.GROQ_API_KEY) {
      providers.push(["groq", () =>
        askOpenAICompatible(
          "https://api.groq.com/openai/v1/chat/completions",
          env.GROQ_API_KEY,
          env.GROQ_MODEL || "openai/gpt-oss-120b",
          message,
          history,
          systemPrompt
        )]);
    }
    if (env.GEMINI_API_KEY) {
      providers.push(["gemini", () => askGemini(env, message, history, systemPrompt)]);
    }
    if (env.OPENROUTER_API_KEY) {
      providers.push(["openrouter", () =>
        askOpenAICompatible(
          "https://openrouter.ai/api/v1/chat/completions",
          env.OPENROUTER_API_KEY,
          env.OPENROUTER_MODEL || "openrouter/free",
          message,
          history,
          systemPrompt
        )]);
    }
    if (!providers.length) {
      return json({ error: "AI abhi setup ho raha hai. Thodi der baad try karo." }, 503, origin);
    }

    let lastErr = "";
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
