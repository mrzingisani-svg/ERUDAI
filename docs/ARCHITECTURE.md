# ErudAI architecture

**Live entry point (v2.2.0):** `index.html` is the product shell. `js/app.js` shows the device-local learner gate, then loads `js/legacy/app.js`.

ErudAI is a static ES-module application. React is not used. There is no application backend.

## Layers and data flow

`index.html → js/app.js → learner gate → js/legacy/app.js → feature renderers → services and data modules → DOM / localStorage`.

- `css/` holds tokens, reset, layout, components, themes, responsive rules and a compatibility layer.
- `js/core/` holds configuration, storage helpers, route normalisation and error reporting.
- `js/services/` owns progress, the learner profile, Lite mode, the tutor, Wikipedia and the live AI call.
- `js/data/` holds subjects, courses, knowledge, careers, labs, simulations, picture quizzes, free resources and sourced opportunities.
- `sw.js` caches the study shell so saved lessons remain available offline.

## Live tutor

Local solvers, the dictionary and the starter knowledge base run first. Other questions are posted to `https://text.pollinations.ai/` only when Lite mode is off and the browser is online. No API key is stored in the page. Lite mode returns a local message instead of making that request.

## Storage

`erudaiProgress`, `erudaiEngagement`, `erudaiTheme`, `erudaiEyeCare`, `erudaiLearner`, `erudaiLearnerSession` and `erudaiLiteMode`. Missing ErudAI progress keys are copied from legacy `qonda*` keys without deleting them.

## Product routes

`overview`, `knowledge`, `academy`, `tutor`, `curriculum`, `assessments`, `careers`, `simulations`, `experiments`, `opportunities`, `resources`, `xp`, `progress`, `goals`, `plan`, `profile`.
