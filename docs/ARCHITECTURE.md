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
- `POST /api/tutor`

The session cookie identifies the learner. Study preferences, generated study sets, review schedules, daily activity and topic mastery are stored in `progress.learning`. Changes waiting to sync are marked with `erudaiPending:<learnerId>` and uploaded when the connection returns. If several devices write progress, the most recent upload replaces the stored copy.

## Live tutor

Local solvers, the dictionary and the starter knowledge base run first. Other questions are posted to `/api/tutor` only when Lite mode is off, the learner is signed in, and the browser is online. The server tries the free OVHcloud AI Endpoints API, then the free Pollinations APIs. `mode` supports `hint`, `explain`, `socratic`, `adaptive`, `reveal` and `generate`. Socratic and adaptive modes use the learner's grade, recent results and conversation history. The generate mode returns validated study material. Uploaded files are read in the browser; their text is sent to the server only when the learner chooses AI generation. No API key is stored in the page. Lite mode returns a local message instead of making that request.

## Storage

Server: `data/erudai.sqlite` with learners, sessions and progress.

Browser cache: `erudaiProgress:<learnerId>`, `erudaiEngagement:<learnerId>`, `erudaiLearnerCache`, `erudaiTheme`, `erudaiEyeCare` and `erudaiLiteMode`. Missing ErudAI progress keys are copied from legacy `qonda*` keys without deleting them.

## Product routes

`overview`, `welcome`, `study`, `create`, `review`, `knowledge`, `academy`, `tutor`, `practice`, `curriculum`, `assessments`, `careers`, `simulations`, `experiments`, `opportunities`, `resources`, `xp`, `progress`, `goals`, `plan`, `profile`.

## Loading and offline files

The server compresses text assets with gzip and supports ETag revalidation. The service worker precaches core study files. Three.js and PDF.js are cached when first used; the learner can also save the PDF reader for offline use from the Progress page.
