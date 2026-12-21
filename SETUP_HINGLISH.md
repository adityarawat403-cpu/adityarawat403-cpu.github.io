# ReplyShastra AI — Free Setup (bina paisa lagaye)

App ab seedha browser se AI ko call nahi karti. Beech mein ek free
backend (Cloudflare Worker) hai jahan API key chhupi rehti hai.
Pehle key app.html mein sabko dikh rahi thi — woh hata di gayi hai.
**Us purani OpenRouter key par kabhi credits mat daalna.**

## Tumhe sirf 2 free account/key banane hain (10 minute)

### Step 1: Free Gemini API key banao
1. Google AI Studio kholo: https://aistudio.google.com/apikey
2. Apne Google account se login karo
3. "Create API key" dabao, key copy kar lo
4. Billing/card kuch mat lagana — free tier bina card ke chalta hai
5. **Key kisi ko chat mein mat bhejna**, sirf Step 2 mein secret mein daalni hai

### Step 2: Free Cloudflare Worker banao (backend)
1. https://dash.cloudflare.com par free account banao (card nahi maangta)
2. Left menu: Workers & Pages → Create → Worker
3. Naam rakho: `replyshastra-api` → Deploy
4. "Edit code" kholo, wahan ka purana code mita ke is repo ki
   `backend/worker.js` file ka pura code paste karo → Deploy
5. Worker → Settings → Variables and Secrets → Add:
   - Type: Secret, Name: `GEMINI_API_KEY`, Value: Step 1 wali key
   - (Optional) `GROQ_API_KEY` — https://console.groq.com se free key,
     Gemini ki limit khatam ho to ye chalega
   - (Optional) `OPENROUTER_API_KEY` — nayi key banao, sirf free model chalega
6. Deploy ke baad Worker ka URL milega, jaise:
   `https://replyshastra-api.tumhara-naam.workers.dev`

### Step 3: App ko backend se jodo
`app.html` mein ye line hai:

```js
const API_URL = "";
```

Use aise kar do (apna Worker URL + `/chat`):

```js
const API_URL = "https://replyshastra-api.tumhara-naam.workers.dev/chat";
```

Phir app khol ke login karo aur ek situation likh ke test karo.

## Free limit ka sach
- Gemini free tier: roz ke kuch sau replies (model par depend karta hai)
- Groq free: roz ki limit hoti hai, badalti rehti hai
- OpenRouter `:free` model: bina khareede roz lagbhag 50 replies
- Isiliye app mein har user ke liye roz 5 free replies ki limit rakhi hai,
  aur backend teeno providers ko ek ke baad ek try karta hai.
- Jab users badhein aur paisa aane lage, tab paid plan sochna.
  Usse pehle ek rupya lagane ki zaroorat nahi.

## Safety / legal notes
- App respectful communication sikhati hai: stalking, zabardasti,
  jealousy games ya jhooth wale tareeke nahi diye jayenge.
- Privacy policy aur Terms pages repo mein pehle se hain — unhe live rakho.
- User ki situation AI provider ko jaati hai jawab banane ke liye;
  ye baat privacy page mein saaf likhi honi chahiye.
