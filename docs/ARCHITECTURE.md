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

The session cookie identifies the learner. While the browser is online, the server copy of profile and progress is authoritative. The local cache is used for offline study and is uploaded when a new account has no server progress yet.

## Live tutor

Local solvers, the dictionary and the starter knowledge base run first. Other questions are posted to `/api/tutor` only when Lite mode is off, the learner is signed in, and the browser is online. The server tries the free OVHcloud AI Endpoints API, then the free Pollinations APIs. `mode: "hint"` asks for a hint instead of the full answer. No API key is stored in the page. Lite mode returns a local message instead of making that request.

## Storage

Server: `data/erudai.sqlite` with learners, sessions and progress.

Browser cache: `erudaiProgress:<learnerId>`, `erudaiEngagement:<learnerId>`, `erudaiLearnerCache`, `erudaiTheme`, `erudaiEyeCare` and `erudaiLiteMode`. Missing ErudAI progress keys are copied from legacy `qonda*` keys without deleting them.

## Product routes

`overview`, `knowledge`, `academy`, `tutor`, `practice`, `curriculum`, `assessments`, `careers`, `simulations`, `experiments`, `opportunities`, `resources`, `xp`, `progress`, `goals`, `plan`, `profile`.
