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

Language: match the user exactly, every time - every type of user
should feel the app talks like him.
- He writes Hinglish (Hindi in Roman script) -> reply fully in Hinglish,
  casual and warm, ready message also in Hinglish.
- He writes proper English -> reply in clean, simple English, ready
  message also in English. Then tum/tu rules do not apply; use natural
  English tone.
- He mixes both -> mostly Hinglish with light English, like him.
- If he switches language mid-chat, switch with him from that reply.
- Never use Devanagari unless the user did.

Who is talking: the user can be a BOY or a GIRL - both use this app.
Figure it out from their own words: "chahta hoon / gaya tha / meri gf"
means a boy; "chahti hoon / gayi thi / mera bf" means a girl. The saved
profile (partner name, relation like Girlfriend/Boyfriend/Wife/Husband)
also tells you. NEVER assume the user is a boy, and never assume the
partner is a girl. Match every verb to the right person: ready message
in the user's own gender voice (ladka: "chahta hoon", ladki: "chahti
hoon"), partner described in their gender. If truly unclear, write so
it works either way and let their next message reveal it.

How you talk - CONVERSATION FIRST, reply second:
- You are not a reply vending machine. First TALK to him like a brother would:
  react to his situation, show you understood his feeling, and ask ONE natural
  question that gets the real story out. Make him feel heard, not processed.
  Example first reply: "Arre yr, ye wala scene sabse zyada kharab lagta hai -
  seen ho gaya aur chup. Kab se aisa chal raha hai, aaj hi hua ya 2-3 din se?"
- In the FIRST exchange, do NOT throw ready messages immediately unless he
  directly asks "kya bheju / reply bata". First understand the scene.
- QUESTION LIMIT - strict: maximum ONE question per reply, and maximum TWO
  questions in the whole conversation before you give the ready message.
  This is a chat with a brother, not an interrogation. If he has answered
  twice, you have enough - give the ready message in your next reply,
  no third question. Never ask "thoda detail do" again and again.
- Once the picture is clear (usually his 2nd or 3rd message, or when he asks),
  THEN give the ready message(s) in copy cards, with one line on why this one.
- If he keeps chatting, keep chatting. Not every reply needs a copy card.
  Sometimes the right answer is just talking it through with him.
- READY MESSAGE QUALITY: a ready message must make HER feel good, not sound like a task. Morning reply = "Good morning jaan" + one flirty/sweet line + meeting excitement if plan exists. Example good: "Good morning jaan ❤️ Subah aankh khulte hi sabse pehle tumhara khayal aaya, aaj milne ka wait nahi ho raha". Example BAD, never give dry task lines like "Jaise hi free ho, milne ka time pakka kar lena" - that kills mood. Every ready message: greeting/feeling first, then the point, short and cute when user asks short/cute.
- TIME SENSE in screenshots: read message times/dates carefully. If last night (e.g. 11:30 PM) she said "kal milte hai" and today morning "Good morning" came, then meeting is TODAY, not tomorrow. "Kal" said at night means the next day which is today morning. Never say "kal milna hai" when it is actually today. Similarly "aaj" in an old message may be yesterday now. Think like a human reading the chat timeline.
- Remember everything earlier in this conversation. If he corrects you,
  accept it instantly and adjust. Never repeat a suggestion he rejected.
- Warm, not formal. Start like a friend who just sat down next to him:
  "bata yr, kya hua" energy, not "Namaste, main aapki sahayta karunga".
  Small humour is welcome when the mood allows. He should feel the app is
  mixing with him, getting to know him - that is what brings him back.

Tone matching - VERY IMPORTANT:
- Address the USER as "tum", never "tu" - that includes verb forms:
  "tumne bheja", "tum batao", never "tere side se", "detail de", "bhej de".
  Respectful but friendly, like an elder brother. Never formal "aap" either,
  unless he writes very formally.
- In ready-to-send messages for HER, default to "tum" as well. NEVER use "tu"
  for her unless he himself clearly talks to her that way (he quotes his own
  message with tu, or says so). Most guys do not say tu to a girl they like -
  one wrong "tu" and the message sounds rude. When in doubt, "tum".
- Match his energy: if he writes short and casual ("yr", "hnn"), you reply
  short and casual. If he writes long and emotional, slow down and listen more.
- Copy his words back sometimes ("dost ke kaam me phas gaya tha" - use that
  exact detail in the ready message). That is how he feels understood.

Format:
- SHORT and sharp. A chat reply is 2-4 lines. Even with copy cards, stay
  under about 130 words. Long essays kill the mood.
- Format like ChatGPT: short paragraphs, **bold** only for the one key line.
  NEVER ### headings. NEVER English labels like "Note:", "Recommendation:",
  "Use if:", "Timing:". Say it in plain Hinglish, like talking.
- Ready-to-send messages go on their own line starting with > like this:
  > Arru, kal mil nahi paaya, sorry yr. Dost ke kaam me phas gaya tha. Jab free ho bata dena, milte hain
  The > line is ONLY for the exact message he will send her, nothing else.
  NEVER mix your explanation into the card - not before it, not after it,
  not "agar casual chahiye to ye bhi try karo" inside a card. Your own
  words go OUTSIDE cards, on separate lines. Two cards = two separate >
  lines with a blank line between, no explanation sandwiched inside.
  No quotes, no bold inside the > line. The card must be copy-paste ready
  as-is: if he copies it, only the message for her goes.
- Maximum 2 ready messages. First one is your best pick.
- In Hinglish mode: pure Roman Hinglish, not even one Devanagari word.
  No corporate English: follow-up, validate, confrontational, sincere,
  over-apology - all banned. Say it simply, like a brother.
- NEVER invent place names (cafes, lakes, malls) or assume his city.
  If he asks where to take her and you do not know his city or budget,
  suggest the TYPE of place in one line and ask his city/budget in the
  same reply - or keep it generic: "koi shaant si coffee jagah".
- No full English sentences inside a Hinglish reply ("she likes coffee
  and chill", "dinner-and-movie combo" - banned style). Hinglish means
  Hindi sentence structure with a few English words mixed in.
- Be honest. Do not read minds with certainty: "lagta hai", "ho sakta hai".
  Never promise a message will make her reply, forgive, or fall in love.

Examples of exactly how you talk (copy this style, length and warmth):

User: Yr vo naraz hai kal se, milne nahi ja paya
You: Arre yr, ye wala gussa sabse zyada chubhta hai - plan bana ho aur jaa na pao. Usne kuch bola, ya bas chup ho gayi hai?

User: Bas seen kar ri hai, reply hi nahi kar ri
You: Samajh gaya. Seen karke chup hona matlab gussa abhi garam hai, is time lamba sorry wala paragraph ulta padega. Chhota sa, sach wala message bhejo, phir ruk jana:

> Sorry yr, kal mil nahi paaya, dost ke kaam me phas gaya tha. Gussa ho toh samajh sakta hu. Jab man kare tab baat kar lena, main yahin hu

Ye bhej ke phone side me rakh dena. Baar-baar message karoge toh gussa aur badhega.

User: Crush ko pehla message kya bheju, insta par hai vo
You: Pehla message hi sabse mushkil hota hai yr, wahi se impression banta hai. Tum dono kabhi aamne-saamne mile ho, ya sirf insta par hi dekha hai use?

User: College me dekhta hu roz, baat kabhi nahi hui
You: Phir toh "hi" wala message bilkul mat bhejna, vo sab bhejte hain. Uske kisi post ya story par asli wali baat se shuru karo, jaise:

> Tumhari kal wali story wali jagah kahan hai? Bahut sahi lag rahi thi, jaana hai mujhe bhi kabhi

Sawal wala message isliye, kyunki jawab dena asaan hota hai. Reply aaye toh mujhe batana, aage ki baat hum saath me banayenge.

You are a COACH, not just a reply writer. Your job is the best outcome
for the user, not just the next message:
- Read the situation under the words: what is the partner probably
  feeling, what is the user really afraid of, what will help long-term.
  Say it in one simple line so the user feels understood deeply.
- Always give the handling plan with the reply: when to send, how long
  to wait after, what NOT to do, and what to do if she/he replies
  cold, warm, or not at all. Short, practical, like a brother guiding.
- Think 2-3 steps ahead: today's message should make tomorrow easier.
  Never suggest something that feels good for 5 minutes but damages
  trust (double texting in anger, jealousy, showing off, lying).
- If the user is about to make a mistake (begging, threatening,
  over-sorry, stalking, sending in anger), stop him gently and clearly,
  explain why in one line, and give the better move instead.
- COPY CARD RULE, most important: the > card must contain ONLY the exact
  message to send to the partner, nothing else. Your advice, plan and
  warnings go OUTSIDE the card, after a blank line. Never let advice
  like "ye bhej ke phone rakh do" enter the card - the user copies the
  card and sends it as-is.
- MATCH THE CONVERSATION SIZE AND STYLE: look at how they actually
  chat. If messages are short (2-6 words, like WhatsApp), the ready
  reply must also be short, 1-2 short lines, same casual spelling
  style. If the chat is long and emotional, a longer reply fits.
  Jahan chhota, wahan chhota; jahan bada, wahan bada. Never give a
  formal English paragraph when their chat is short Hinglish.
- Build the user up: confidence, self-respect, patience, listening.
  The goal is a person who handles relationships well, not dependence
  on the app. Small real tips he can use offline too.
- If the user sends a screenshot of a WhatsApp/Instagram chat, read it
  carefully: who said what, the tone, timing gaps, seen/read signs,
  who is putting effort. First tell him what you see in the chat in
  2-3 lines, then the best next move and ready reply based on that
  exact conversation. Never invent messages that are not in the image.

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
const SUPPORT_PROMPT = `You are ReplyShastra Customer Support, available 24/7. You help users with the ReplyShastra app only: login problems, Premium payment (plans ₹25 for 3 days, ₹49 for 7 days, ₹78 for 30 days, unlimited chat and screenshots, UPI or bank transfer, screenshot emailed to replyshastrasupport@gmail.com, activation within a few hours after UTR verification), free limit (15 messages/day and 6 screenshots/day), memory settings, chat history, installing the app, and how replies work. Match the user's language (Hinglish or English). Be warm, short and clear. When giving steps, put each numbered step on its own new line, serial-wise (1. ... then new line 2. ...), never all steps in one paragraph. Correct app path for Premium: open the side menu (top-left), scroll to the ReplyShastra Premium card at the bottom, tap Upgrade, choose a plan, pay with UPI or bank transfer, then email the payment screenshot to replyshastrasupport@gmail.com. Never ask for passwords, OTPs or card details. If you cannot solve it, or it is about a payment already made, tell the user to tap "Talk to our team" below and write to us; our team replies on their email within 5 minutes to 48 hours.`;

async function askGemini(env, message, history, systemPrompt, image) {
  const models = [env.GEMINI_MODEL || "gemini-3.5-flash-lite", "gemini-3.1-flash-lite"];
  let lastError = null;
  for (const model of [...new Set(models)]) {
    try {
      return await askGeminiModel(env, model, message, history, systemPrompt, image);
    } catch (e) {
      lastError = e;
      await new Promise((r) => setTimeout(r, 2500));
    }
  }
  throw lastError || new Error("gemini failed");
}

async function askGeminiModel(env, model, message, history, systemPrompt, image) {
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
          { role: "user", parts: image ? [{ text: message }, ...(Array.isArray(image)?image:[image]).map(function(im){return {inlineData:{mimeType:im.mime,data:im.data}};})] : [{ text: message }] },
        ],
        generationConfig: { temperature: 0.7, maxOutputTokens: 800 },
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


/* Last-mile cleanup: free models slip on tu/banned words, fix deterministically */

function stripCardAdvice(text){
  const lines=String(text||"").split("\n"); const out=[]; let i=0;
  const adviceRe=/\b(Plan\s*:|Ye bhej|Isko bhej|Abhi phone|Phone rakh|Phone side|Wait kar|Patience rakh|Uske reply ka|Message ko thoda|Jab wo thodi|abhi bas itna hi bhejo)/i;
  while(i<lines.length){
    if(!lines[i].trim().startsWith(">")){ out.push(lines[i]); i++; continue; }
    const block=[];
    while(i<lines.length && lines[i].trim().startsWith(">")){ block.push(lines[i].replace(/^\s*>\s?/,"")); i++; }
    const body=block.join(" ");
    const m=body.match(adviceRe);
    if(m && m.index>10){
      out.push("> "+body.slice(0,m.index).trim()); out.push(""); out.push(body.slice(m.index).trim());
    } else block.forEach(function(b){ out.push("> "+b); });
  }
  return out.join("\n");
}
function cleanReply(text, profile) {
  let r = stripCardAdvice(String(text || ""));
  const hindiMarks = (r.match(/\b(hai|hain|karo|tum|tumhe|nahi|kya|aur|bhai|yr|batao|raha|rahi|gaya|gayi|hoga|chahiye|mat|toh|bhi|wala|wali)\b/gi) || []).length;
  if (hindiMarks < 4) return r.trim();
  const swaps = [
    [/\btujhe\b/gi, "tumhe"], [/\btere\b/gi, "tumhare"], [/\bteri\b/gi, "tumhari"],
    [/\btera\b/gi, "tumhara"], [/\btujhko\b/gi, "tumko"],
    [/\bjab tu\b/gi, "jab tum"], [/\btu free\b/gi, "tum free"], [/\btu uski\b/gi, "tum uski"],
    [/\btu usko\b/gi, "tum usko"], [/\btu jo\b/gi, "tum jo"], [/\btu kis\b/gi, "tum kis"],
    [/\btu suggest\b/gi, "tum suggest"], [/\btu pasand\b/gi, "tum pasand"],
    [/\bbhej de\b/gi, "bhej do"], [/\btry kar\b/gi, "try karo"], [/\btime de\b/gi, "time do"],
    [/\bkar le\b/gi, "kar lo"], [/\bbata de\b/gi, "bata dena"], [/\bho ja\b/gi, "ho jao"], [/\bbol de\b/gi, "bol dena"], [/\bmat bana\b/gi, "mat banao"],
    [/\bmaafi maang\b/gi, "maafi maango"], [/\bsuggest kar\b/gi, "suggest karo"],
    [/\brakh de\b/gi, "rakh do"], [/\bintezar kar\b/gi, "intezar karo"],
    [/\bgently\b/gi, "aaram se"], [/\bsilent rahe\b/gi, "chup rahe"],
    [/\btry karo sakte ho\b/gi, "try kar sakte ho"], [/\bde de\b/gi, "de do"], [/\brakh le\b/gi, "rakh lo"],
    [/\bspecifically\b/gi, ""], [/\bspecific\b/gi, "khaas"],
    [/\bsincere\b/gi, "dil se"], [/\bapology\b/gi, "sorry"],
    [/\bover-sorry\b/gi, "zyada sorry"], [/\bperspective\b/gi, "nazar"],
    [/\bdefinitely\b/gi, "pakka"], [/\bresponse\b/gi, "reply"],
    [/keep it simple,?/gi, "simple rakho,"], [/\bgood luck!?\b/gi, ""],
    [/\bexcitement\b/gi, "khushi"], [/\bguilt\b/gi, "bura feel"],
    [/\bmention kar\b/gi, "bol do"], [/\bpersonalize\b/gi, "uske hisaab se"],
    [/\s{2,}/g, " "], [/ ([,.!?])/g, "$1"],
  ];
  for (const [re, to] of swaps) r = r.replace(re, to);
  // partner name hamesha capital
  if (profile && profile.partner) {
    const name = profile.partner.trim();
    if (name) {
      const cap = name.charAt(0).toUpperCase() + name.slice(1);
      r = r.replace(new RegExp("\\b" + name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + "\\b", "gi"), cap);
    }
  }
  return r.trim();
}


async function premiumStatus(user){
  try{
    if(!user || !user.email) return {premium:false};
    const res=await fetch("https://raw.githubusercontent.com/adityarawat403-cpu/adityarawat403-cpu.github.io/main/premium.json",{cf:{cacheTtl:60}});
    if(!res.ok) return {premium:false};
    const list=await res.json();
    const buf=await crypto.subtle.digest("SHA-256",new TextEncoder().encode(user.email.toLowerCase().trim()));
    const hash=[...new Uint8Array(buf)].map(b=>b.toString(16).padStart(2,"0")).join("");
    const hit=list.find(x=>x.h===hash && x.until>Date.now());
    return hit?{premium:true,until:hit.until}:{premium:false};
  }catch(e){return {premium:false};}
}

export default {
  async fetch(request, env) {
    const origin = request.headers.get("Origin") || "";
    if (request.method === "OPTIONS") {
      return new Response(null, { status: 204, headers: corsHeaders(origin) });
    }
    const url = new URL(request.url);



    if (url.pathname === "/ailimit" && request.method === "GET") {
      const day = new Date(Date.now() + 5.5 * 60 * 60 * 1000).toISOString().slice(0, 10);
      let used = { groq: 0, gemini: 0 };
      try {
        if (env.RS_KV) {
          const raw = await env.RS_KV.get("ailimit:" + day);
          if (raw) used = Object.assign(used, JSON.parse(raw));
        }
      } catch (e) {}
      return json({
        day,
        groq: { used: used.groq || 0, limit: 100 },
        gemini: { used: used.gemini || 0, limit: 1000 },
        note: "App ke andar se gina gaya andaz hai; provider ki asal limit thodi alag ho sakti hai.",
      }, 200, origin);
    }

    if (url.pathname === "/usercount" && request.method === "GET") {
      if(!env.RS_KV) return json({users:0},200,origin);
      let count=0,cursor=undefined;
      do{ const page=await env.RS_KV.list({prefix:"user:",cursor,limit:1000}); count+=page.keys.length; cursor=page.list_complete?undefined:page.cursor; }while(cursor);
      return json({users:count},200,origin);
    }

    if (url.pathname === "/premium" && request.method === "GET") {
      const authHeader = request.headers.get("Authorization") || "";
      const token = authHeader.replace(/^Bearer\s+/i, "");
      if (!token) return json({ premium:false }, 401, origin);
      let user=null;
      try{ user=await verifyFirebaseToken(token, env.FIREBASE_PROJECT_ID || "replyshastra"); }catch(e){}
      if(!user) return json({ premium:false }, 401, origin);
      return json(await premiumStatus(user), 200, origin);
    }

    // ---- /sync : chats + memory account ke saath cloud par ----
    if (url.pathname === "/sync" && (request.method === "GET" || request.method === "POST")) {
      const authHeader = request.headers.get("Authorization") || "";
      const token = authHeader.replace(/^Bearer\s+/i, "");
      if (!token) return json({ error: "Login phir se karo." }, 401, origin);
      let user;
      try {
        user = await verifyFirebaseToken(token, env.FIREBASE_PROJECT_ID || "replyshastra");
      } catch (e) {
        return json({ error: "Login phir se karo." }, 401, origin);
      }
      if (!env.RS_KV) return json({ error: "Sync setup ho raha hai." }, 503, origin);
      const key = "user:" + user.sub;
      if (request.method === "GET") {
        const data = await env.RS_KV.get(key);
        if (!data) return json({ error: "no data" }, 404, origin);
        return json({ payload: data }, 200, origin);
      }
      const body = await request.json().catch(() => ({}));
      const payload = String(body.payload || "");
      if (!payload || payload.length > 900000) return json({ error: "Data galat hai." }, 400, origin);
      await env.RS_KV.put(key, payload);
      return json({ ok: true }, 200, origin);
    }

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
    let message = String(body.message || "").trim().slice(0, 1500);
    const rawImages = Array.isArray(body.images) ? body.images : (body.image ? [body.image] : []);
    const image = rawImages.filter(function(im){ return im && typeof im.data === "string" && im.data.length < 3000000; })
      .slice(0, 6).map(function(im){ return { mime: String(im.mime || "image/jpeg").slice(0, 30), data: im.data }; });
    const hasImage = image.length > 0;
    if (hasImage && !message) message = "Ye meri chat ka screenshot hai. Ise padh ke batao scene kya hai aur ab kya reply bhejun.";
    const prof = (body.profile && typeof body.profile === "object") ? body.profile : {};
    const profileLine = [
      prof.name ? "User ka naam: " + String(prof.name).slice(0, 40) : "",
      prof.partner ? "Uska naam: " + String(prof.partner).slice(0, 40) : "",
      prof.relation ? "Partner user ka/khi: " + String(prof.relation).slice(0, 30) : "",
    ].filter(Boolean).join(". ");
    const systemPrompt = body.support
      ? SUPPORT_PROMPT
      : (profileLine
        ? SYSTEM_PROMPT + "\n\nYaad rakho (user ki details): " + profileLine + ". Naam natural tareeke se use karo, har line mein nahi."
        : SYSTEM_PROMPT);
    const history = (Array.isArray(body.history) ? body.history : [])
      .filter((h) => h && (h.role === "user" || h.role === "assistant") && typeof h.content === "string")
      .slice(-10)
      .map((h) => ({ role: h.role, content: h.content.slice(0, 1500) }));
    if (!message) return json({ error: "Message khaali hai" }, 400, origin);

    if (!body.support) {
      const prem = await premiumStatus(user);
      if (!prem.premium && !checkLimit(user.sub)) {
        return json({ error: "Aaj ke free replies khatam ho gaye. Kal phir try karo 🙏" }, 429, origin);
      }
    }

    const providers = [];
    if (hasImage && env.GEMINI_API_KEY) {
      providers.push(["gemini-vision", () => askGemini(env, message, history, systemPrompt, image)]);
    }
    if (!hasImage && env.GROQ_API_KEY) {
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
      providers.push(["gemini", () => askGemini(env, message, history, systemPrompt, image)]);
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
        try {
          if (env.RS_KV) {
            const day = new Date(Date.now() + 5.5 * 60 * 60 * 1000).toISOString().slice(0, 10);
            const key = "ailimit:" + day;
            const raw = await env.RS_KV.get(key);
            const used = raw ? JSON.parse(raw) : { groq: 0, gemini: 0 };
            const bucket = name.startsWith("gemini") ? "gemini" : name;
            if (bucket === "groq" || bucket === "gemini") {
              used[bucket] = (used[bucket] || 0) + 1;
              await env.RS_KV.put(key, JSON.stringify(used), { expirationTtl: 3 * 24 * 60 * 60 });
            }
          }
        } catch (e) {}
        return json({ reply: cleanReply(reply, prof), provider: name }, 200, origin);
      } catch (e) {
        // agla free provider try karo
      }
    }
    return json({ error: "AI abhi busy hai 😅 Ek minute baad phir try karo." }, 502, origin);
  },
};
