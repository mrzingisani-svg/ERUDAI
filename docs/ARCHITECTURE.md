# ErudAI architecture

**Live entry point (v2.5.0):** `index.html` is the product shell. `js/app.js` restores the server session or shows the account gate, then loads `js/legacy/app.js`.

ErudAI is an ES-module application served by a Node HTTP server. React is not used. `scripts/serve.mjs` serves the static app and the JSON API. Learner records live in SQLite through `node:sqlite`.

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
- `POST /api/register`, `POST /api/login`, `POST /api/logout`, `GET /api/me`
- `PUT /api/profile`
- `GET /api/progress`, `PUT /api/progress`
- `GET /api/plan`, `PUT /api/plan`
- `POST /api/tutor`
- `GET /api/family`, `POST /api/family/invite`, `DELETE /api/family/invite`, `POST /api/family/link`, `GET /api/family/:id`, `DELETE /api/family/:id`
- `GET /api/rooms`, `POST /api/rooms`, `POST /api/rooms/join`, `GET /api/rooms/:id`, `PUT /api/rooms/:id`, `DELETE /api/rooms/:id`
- `POST /api/rooms/:id/messages`, `PUT /api/rooms/:id/status`, `POST /api/rooms/:id/focus`, `POST /api/rooms/:id/report`, `POST /api/rooms/:id/remove`, `POST /api/rooms/:id/leave`
- `GET /api/certificates`, `POST /api/certificates`, `POST /api/certificates/verify`

The session cookie identifies the learner. Study preferences, generated study sets, review schedules, daily activity and topic mastery are stored in `progress.learning`. Changes waiting to sync are marked with `erudaiPending:<learnerId>` and uploaded when the connection returns. Current clients send a base revision and a mutation identifier. If the server copy has changed, `server/progress-sync.mjs` merges the two copies against their common revision using `js/services/merge-progress.js`. Mutation identifiers prevent a retry from applying the same changes twice when a response was lost. Older clients that send no sync information still replace the stored copy.

Plans are stored per learner in `learner_plans`, and daily AI usage is stored in `ai_usage`. The server enforces AI limits and access to career coaching. Other premium study tools are gated in the browser because they work offline. Checkout is not live; reviewers can switch plans unless `ERUDAI_DEMO_PLANS=off`.

## Tutor AI

Local solvers, the dictionary and the starter knowledge base run first. Other questions try Firebase AI Logic in the browser when Lite mode is off and the device is online. If Firebase is unavailable, rate-limited, or App Check is not set up, the app uses `/api/tutor` or the browser free-model router. The server tries the free OVHcloud AI Endpoints API, then the free Pollinations APIs. `mode` supports `hint`, `explain`, `socratic`, `adaptive`, `reveal`, `generate` and `career`. Socratic and adaptive modes use the learner's grade, recent results and conversation history. The generate mode returns validated study material. Uploaded files are read in the browser; their text is sent to a live model only when the learner chooses AI generation. The page stores the public Firebase web config and the public reCAPTCHA Enterprise site key used by App Check on non-localhost hosts. Localhost uses the App Check debug provider. The page stores no Gemini API key. Lite mode returns a local message instead of making a live request.

## Storage

Server: `data/erudai.sqlite` with learners, sessions, progress, progress history, sync mutations, plans and AI usage.

Browser cache: `erudaiProgress:<learnerId>`, `erudaiEngagement:<learnerId>`, `erudaiLearnerCache`, `erudaiTheme`, `erudaiEyeCare` and `erudaiLiteMode`. Missing ErudAI progress keys are copied from legacy `qonda*` keys without deleting them.

## Product routes

`overview`, `welcome`, `study`, `create`, `review`, `knowledge`, `academy`, `tutor`, `practice`, `curriculum`, `assessments`, `careers`, `simulations`, `experiments`, `opportunities`, `resources`, `xp`, `progress`, `goals`, `plan`, `offline`, `premium`, `plans`, `family`, `rooms`, `certificates`, `profile`.

## Loading and offline files

The server compresses text assets with gzip and supports ETag revalidation. The service worker precaches core study files. Three.js and PDF.js are cached when first used; the learner can also save the PDF reader for offline use from the Progress page.

## Family sharing, study rooms and certificates

Parent accounts use the same accounts and sessions as learners, with `learners.role` set to `parent`. `server/community.mjs` checks each parent link or room membership before returning data. The parent dashboard receives a selected set of study fields. Certificates are issued by the server after checking the learner's synced progress.
