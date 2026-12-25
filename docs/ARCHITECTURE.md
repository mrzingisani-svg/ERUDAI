# ErudAI architecture

**Live entry point (v2.1.0):** `index.html` is the product shell. `js/app.js` boots shared chrome, then loads `js/legacy/app.js`, which starts the hash-routed single-page app.

ErudAI is a lightweight static application using browser-native ES modules. React is not used.

## Layers and data flow

`index.html → js/app.js → js/legacy/app.js → feature renderers → services and data modules → DOM / localStorage`.

- `css/` holds tokens, reset, layout, components, themes, responsive rules and a small compatibility layer.
- `js/core/` holds configuration, storage helpers, route normalisation and error reporting.
- `js/components/` owns brand, navigation and toast behaviour.
- `js/services/` owns progress, the local tutor, Wikipedia access and the demo AI boundary.
- `js/data/` holds starter subjects, courses, knowledge, careers, labs and simulations.
- `js/features/` renders each route and the simulation runtime.
- `js/shared/` holds escaping, validation and `safeEval`.

## Storage compatibility

If `erudaiProgress`, `erudaiTheme` or `erudaiEngagement` are missing, ErudAI copies values from `qondaProgress`, `qondaTheme` and `qondaEngagement` without deleting the legacy keys.

## Product routes

`overview`, `knowledge`, `academy`, `tutor`, `curriculum`, `assessments`, `careers`, `simulations`, `experiments`, `xp`, `progress`, `goals`, `plan`.
