# MANCI AI architecture

**Live entry point (v2.5.0):** `index.html` is the product shell. `js/app.js` restores the server session or shows the account gate, then loads `js/legacy/app.js`.

MANCI AI is an ES-module application served by a Node HTTP server. React is not used. `scripts/serve.mjs` serves the static app and the JSON API. Learner records live in SQLite through `node:sqlite`.

## Layers and data flow

`index.html → js/app.js → session restore or account gate → js/legacy/app.js → feature renderers → services and data modules → DOM, local cache, /api`.

- `server/` opens SQLite, hashes passwords and handles account, progress and tutor routes.
- `css/` holds tokens, reset, layout, components, themes, responsive rules and a compatibility layer.
- `js/core/` holds configuration, storage helpers, route normalisation and error reporting.
- `js/services/` owns the API client, progress sync, the learner session, Lite mode, the tutor, Wikipedia and the live AI call.
- `js/data/` holds subjects, courses, knowledge, careers, labs, simulations, picture quizzes, free resources and sourced opportunities.
- `sw.js` caches the study shell so saved lessons remain available offline. It does not cache `/api/`.

## API

- `GET /api/health`
- `GET /api/backend`
- `GET /api/tutor/chats`, `PUT /api/tutor/chats`
- `GET /api/bulletins`, `GET /api/markets`, `GET /api/markets/candles`
- `GET /api/chat/channels`, `GET /api/chat/:channel`, `POST /api/chat/:channel`, `POST /api/chat/:channel/react`, `POST /api/chat/:channel/pin`, `GET /api/chat/search`, `POST /api/chat/groups`, `POST /api/chat/dms`, WebSocket `/api/chat/ws`
- `GET /api/follow-sources`, `GET /api/follows`, `PUT /api/follows`
- `GET /api/social/feed`, `POST /api/social/action`
- `POST /api/register`, `POST /api/login`, `POST /api/logout`, `GET /api/me`
- `PUT /api/profile`
- `GET /api/progress`, `PUT /api/progress`
- `GET /api/plan`, `PUT /api/plan`
- `GET /api/tutor/models`
- `POST /api/tutor`
- `GET /api/family`, `POST /api/family/invite`, `DELETE /api/family/invite`, `POST /api/family/link`, `GET /api/family/:id`, `DELETE /api/family/:id`
- `GET /api/rooms`, `POST /api/rooms`, `POST /api/rooms/join`, `GET /api/rooms/:id`, `PUT /api/rooms/:id`, `DELETE /api/rooms/:id`
- `POST /api/rooms/:id/messages`, `PUT /api/rooms/:id/status`, `POST /api/rooms/:id/focus`, `POST /api/rooms/:id/report`, `POST /api/rooms/:id/remove`, `POST /api/rooms/:id/leave`
- `GET /api/certificates`, `POST /api/certificates`, `POST /api/certificates/verify`

The session cookie identifies the learner. Study preferences, generated study sets, review schedules, daily activity and topic mastery are stored in `progress.learning`. Changes waiting to sync are marked with `erudaiPending:<learnerId>` and uploaded when the connection returns. Current clients send a base revision and a mutation identifier. If the server copy has changed, `server/progress-sync.mjs` merges the two copies against their common revision using `js/services/merge-progress.js`. Mutation identifiers prevent a retry from applying the same changes twice when a response was lost. Older clients that send no sync information still replace the stored copy.

Plans are stored per learner in `learner_plans`, and daily AI usage is stored in `ai_usage`. The server enforces AI limits and access to career coaching. Other premium study tools are gated in the browser because they work offline. Checkout is not live; reviewers can switch plans unless `ERUDAI_DEMO_PLANS=off`.

## Tutor AI

Local solvers, the dictionary and the starter knowledge base run first. Other questions use the Tutor AI chat. The learner can leave the model on Auto or choose a model the app can actually call. Auto tries Groq first when `GROQ_API_KEY` is set on the server, then Grok when `XAI_API_KEY` is set, then ChatGPT when `OPENAI_API_KEY` is set, then Gemini Flash when `GEMINI_API_KEY` is set, then Firebase AI Logic, then the free server models. If Gemini fails, Auto keeps the remaining tutor providers. If a server key is missing, Auto keeps the remaining fallbacks, and the chat says that the missing model is not configured. Choosing Groq, Grok or ChatGPT without that key shows the same message and does not invent a browser key. `GET /api/tutor/models` lists Auto, Groq, Grok, ChatGPT, Gemini and the free models without returning any secret. Tutor answers can include a matching lesson picture or diagram from the app, which the learner can tap to enlarge. Lite mode can skip live Wikipedia pictures. `POST /api/tutor` accepts `model` as well as `mode` (`hint`, `explain`, `socratic`, `adaptive`, `reveal`, `generate` and `career`). Socratic and adaptive modes use the learner's grade, recent results and conversation history. The generate mode returns validated study material. Uploaded files are read in the browser; their text is sent to a live model only when the learner chooses AI generation. The page stores the public Firebase web config and the public reCAPTCHA Enterprise site key used by App Check on non-localhost hosts. Localhost uses the App Check debug provider. The page stores no Gemini API key, no Groq API key and no OpenAI API key. Lite mode returns a local message instead of making a live request.

## Storage

Server: `data/erudai.sqlite` with learners, sessions, progress, progress history, sync mutations, plans, AI usage, chats, follows, social actions and tutor chats. When `SUPABASE_URL` and `SUPABASE_ANON_KEY` are set, the server can also use Supabase Auth and the Postgres tables in `supabase/migrations/`. If those variables are unset, the local SQLite path stays in charge. The service role key never goes to the browser.

Browser cache: `erudaiProgress:<learnerId>`, `erudaiEngagement:<learnerId>`, `erudaiLearnerCache`, `erudaiTheme`, `erudaiEyeCare` and `erudaiLiteMode`. Missing MANCI AI progress keys are copied from legacy `qonda*` keys without deleting them.

## Product routes

`overview`, `welcome`, `study`, `create`, `review`, `knowledge`, `academy`, `tutor`, `practice`, `curriculum`, `assessments`, `careers`, `simulations`, `experiments`, `opportunities`, `resources`, `xp`, `progress`, `goals`, `plan`, `offline`, `premium`, `plans`, `family`, `rooms`, `certificates`, `profile`, `chat`, `markets`, `bulletins`, `social`, `ainav`.

Social posts (`#/social`) combine live public publisher headlines with labelled curated study and source cards. Learners can filter by platform, like, bookmark and share, and the Following view uses the same Markets follow list. The feed does not scrape private social accounts or claim official platform verification.

## Loading and offline files

The server compresses text assets with gzip and supports ETag revalidation. The service worker precaches core study files. Three.js and PDF.js are cached when first used; the learner can also save the PDF reader for offline use from the Progress page.

## Family sharing, study rooms and certificates

Parent accounts use the same accounts and sessions as learners, with `learners.role` set to `parent`. `server/community.mjs` checks each parent link or room membership before returning data. The parent dashboard receives a selected set of study fields. Certificates are issued by the server after checking the learner's synced progress.
