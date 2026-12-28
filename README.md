# MANCI AI v2.6.0

**MANCI AI — Built for work, learning, and life.** School study is Grade 12 only: Mathematics, Mathematical Literacy, Physics / Science, English, Afrikaans FAL and past papers. Modern skills cover work, money, news, code and everyday knowledge. The interface is a monochrome glass design: white surfaces in light mode, black surfaces in dark mode, with a moving logo.

The Node server stores learner accounts and study progress, and it proxies Tutor AI when Firebase AI Logic is unavailable. Lite mode still keeps saved lessons available when the connection is poor.

- **Tutor AI:** The tutor page is a chat thread with a bottom composer and a model picker. Auto or a chosen model can answer. If `GROQ_API_KEY` is set on the server, Auto tries Groq first. If `XAI_API_KEY` is set, Auto can use Grok next. If `OPENAI_API_KEY` is set, Auto can use ChatGPT after that. Those keys stay on the server. If a chosen model is missing its key, the chat says so once. Auto keeps Firebase Gemini and the free fallback models without listing every unset key. Answers can show a lesson picture or diagram that the learner can tap to enlarge. Lite mode and offline study skip live requests. Local solvers still run first.
- **4-Model Free AI Engine with Automatic Rate-Limit Fallback:** Rotates across 4 verified, zero-key, CORS-enabled models (`Llama 3.3 70B`, `Mistral Small 3.2`, `LLM7 Free Router`, and `Pollinations Fast`) with per-model cooldown tracking. Server keys stay on the server. The tutor does not ask learners to paste an API key into the browser.
- **World-Class Design & Firebase Ready:** Modern obsidian/teal/indigo glassmorphism across light, dark, and eye-care themes, responsive mobile navigation, and ready-to-deploy `firebase.json` hosting config.

## Deploy to Firebase Hosting

```bash
npx -y firebase-tools@latest login
npx -y firebase-tools@latest deploy --only hosting
```

## Run locally

```bash
node ./scripts/serve.mjs
```

Open **http://localhost:4173**. Use the local server rather than `file://` so the account API, modules, the service worker and 3D assets load. To enable Groq, set `GROQ_API_KEY` in the server environment before starting `scripts/serve.mjs`. To enable Grok, set `XAI_API_KEY` the same way. To enable ChatGPT, set `OPENAI_API_KEY` the same way. To enable Gemini Flash, set `GEMINI_API_KEY` the same way. If `REDIS_URL` is set, chat fan-out and short-lived market cache use Redis. If Redis is not configured, the app still runs on the single-server SQLite path. Do not put those keys in browser code.

The SQLite file is created at `data/erudai.sqlite`. Set `ERUDAI_DB` to use another path, or `PORT` to change the port.

If `SUPABASE_URL` and `SUPABASE_ANON_KEY` are set, the server can use Supabase Auth and the Postgres schema in `supabase/migrations/`. Keep `SUPABASE_SERVICE_ROLE_KEY` on the server only. If those variables are unset, MANCI AI stays on the local SQLite path so tests and the preview still work. See `docs/SUPABASE.md`. Copy `.env.example` for the placeholder names. Do not commit real keys.

## What runs

- Learner accounts with a username and password. The session is an HttpOnly cookie.
- Overview, focus timer, XP and badges, saved to the signed-in account
- Encyclopedia, flashcards, and Wikipedia when Lite mode is off
- Academy courses, picture quizzes with instant feedback, and local certificates
- Practice with mastery stars, hints and worked solutions
- Tutor AI: local solvers first, then Firebase AI Logic, then free live APIs through `/api/tutor` when Lite mode is off and the device is online. Guide me asks for a hint before the full explanation
- Grade 12 CAPS ATP aligned study-help checklists for Mathematics, Mathematical Literacy, Physics / Science, English and Afrikaans FAL. Alignment has not been independently verified.
- Unofficial Grade 12 past-paper practice
- Modern skills, plus live Chats with channels, group rooms, direct messages, replies, reactions, pins, search, attachments, Social posts, Comments, Live, Posting and Private
- Markets with published prices, a 15-minute candlestick chart, RSI(14) / MACD(12,26,9) from real candles, a News Bulletin, and Choose Who to Follow
- Social posts: public publisher headlines plus labelled curated study and source cards, with platform filters, likes, bookmarks, shares, and a Following view from Markets follows. MANCI AI does not scrape private accounts or claim official platform verification.
- Twelve simulation labs with pause and speed. Lite mode uses the light 2D canvas and does not download Three.js
- Opportunities with NSFAS, Funza Lushaka, DSAC heritage bursary and DHET scholarship dates, each linked to an official source
- Free official and open learning sites, plus an offline shelf
- Goals, weekly plan, theme, eye care and local JSON backup

After the first visit, the service worker keeps the study shell available offline. It does not cache `/api/` responses. Lite mode also pauses Tutor AI and Wikipedia.

The server stores the account profile and synced progress. Changes that have not yet synced remain on the device and are uploaded before the server copy is loaded. The browser keeps a local copy under `erudaiProgress:<learnerId>`, `erudaiEngagement:<learnerId>`, `erudaiLearnerCache`, `erudaiTheme`, `erudaiEyeCare` and `erudaiLiteMode` so a signed-in learner can keep studying offline. Legacy `qonda*` keys are migrated without being deleted.

## Checks

```bash
node ./scripts/check.mjs
npm test
```

## Privacy

The learner profile is stored by this MANCI AI server. It is not sent to a school or to NSFAS. A Tutor AI question, or notes for optional AI generation, may be sent to Groq from the server when `GROQ_API_KEY` is set, to Grok from the server when `XAI_API_KEY` is set, to ChatGPT from the server when `OPENAI_API_KEY` is set, or to Firebase AI Logic, or from the server to the free OVHcloud or Pollinations text service, only when Lite mode is off. The browser holds the public Firebase web config and no Gemini, Groq, Grok or OpenAI API key. Set `GROQ_API_KEY`, `XAI_API_KEY`, `OPENAI_API_KEY` or `GEMINI_API_KEY` in the server environment to enable those models. Do not type passwords, ID numbers or application secrets into Tutor AI. Opportunity dates were checked on 25 December 2026 and can change — confirm on the official page before applying. See `docs/SECURITY.md` and `docs/FIREBASE.md`.

Three.js is vendored at `assets/vendor/three.module.min.js` under the MIT licence.

## Phase 1 study tools

- New learners create a free account and choose subjects, a daily XP goal, a preferred study format and their confidence level.
- **Short lessons** contains 4–6 minute modules with text, summaries, diagrams, browser read-aloud and quizzes.
- **Create study set** accepts PDF, TXT and Markdown files, pasted notes, or existing lessons. Instant generation works on the device. Optional AI generation uses the existing `/api/tutor` server proxy and falls back to local generation if the AI service is unavailable. Scanned PDFs without selectable text are not supported.
- **Flashcard review** schedules cards according to the learner's rating.
- **Tutor AI** offers Socratic and adaptive conversations, as well as the existing hint and explanation modes.
- **Progress** shows daily activity, streaks, XP levels, badges and mastery by topic. **Plan** shows a personalised study path.
- Curriculum labels describe intended or learner-selected alignment. MANCI AI has not independently verified these mappings.
- Progress changed offline is kept on the device and synced when the connection returns. Use **Save for offline study** on the Progress page to also save the PDF reader.

Run all tests with `npm test`. PDF reading uses PDF.js 4.10.38, vendored in `assets/vendor/pdfjs/` under the Apache 2.0 licence and loaded only when needed.

## Phase 2 plans and offline study

Checkout is not live. The **Plans** page lets a reviewer switch between plans without paying. Student Pass, Pro and Career are shown as free for a limited time. The table retains the proposed monthly prices in South African rand for future reference.

| Plan | Proposed price | Included |
| --- | --- | --- |
| Free | R0 | Core lessons, flashcards, quizzes, progress, study paths and offline study; 10 live AI requests per day; 5 saved study sets; no ads |
| Student Pass | R29 | 40 live AI requests per day; 10 saved study sets; downloadable revision sheets |
| Pro | R79 | Student Pass features; 100 live AI requests per day; 20 saved study sets; timed practice exams; subject reports |
| Career | R149 | Pro features; 200 live AI requests per day; career roadmaps; CV builder; interview practice |

The app does not load an advertising network or collect payment details. Downgrading keeps existing study sets. Set `ERUDAI_DEMO_PLANS=off` on the server to disable plan switching before making the app public.

**Offline study** checks and repairs saved files, optionally downloads the PDF reader, and provides a downloadable text study pack, quizzes, the study path and saved tutor answers. Changes sync when the connection returns. The server combines independent changes from different devices, adds XP earned on each device, keeps the latest flashcard review, and preserves a study set if one device deleted it while another changed it.

## Phase 3 family sharing, study rooms and certificates

- **Share with a parent:** a learner creates a single-use invitation code that expires after 24 hours. A parent creates their own account from the sign-in page and enters the code. The parent gets a read-only dashboard with progress, streaks, goals, weekly plans, recent study and certificates. Passwords, tutor conversations, notes and CV drafts are not shared. Either account can remove the link.
- **Study rooms:** learners create private rooms and join with a code. Each room has up to 8 learners, a shared lesson, member status and a shared focus timer. Members see first names. Messages are limited to 200 characters and 6 messages per minute; links, contact details and some abusive language are blocked. Reporting a message hides it for the room. The room creator can lock the room, remove learners or close it. Messages are deleted after 7 days when a study room is next accessed.
- **Certificates:** learners can earn a MANCI AI completion certificate after completing every lesson and passing the quiz for an Academy course, or completing a named learning path. Certificates can be printed, saved as PDF, downloaded and checked by ID while signed in. They are not official school, exam or industry certificates.

These features are available on every plan. Student Pass, Pro and Career remain free for a limited time, and checkout is not live.
