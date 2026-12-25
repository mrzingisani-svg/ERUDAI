# ErudAI v2.1.0

**ErudAI — Where Intelligence Meets Education.** A local-first educational learning OS for South African FET (Grades 10–12) learners: CAPS checklists, hybrid Tutor (math / units / KB / Wikipedia), 12 interactive 3D labs, Academy courses, flashcards, XP, and eye-care controls.

## Run locally

```bash
node ./scripts/serve.mjs
```

Open **http://localhost:4173**. Prefer the local server over `file://` so ES modules and 3D assets load cleanly.

If npm is available: `npm run serve`.

## What runs

The live entry point is **`index.html`**, a static single-page application (v2.1.0) with:

- Overview dashboard, Pomodoro focus timer, XP & badges
- Encyclopedia + live Wikipedia search + flashcards
- Academy courses, quizzes, certificates
- Hybrid Tutor (linear/quadratic solvers, unit converter, stats, dictionary, verified KB, Wikipedia)
- CAPS curriculum checklists (14 subjects)
- 12 Three.js 3D simulation labs (2D canvas fallback)
- Hands-on labs, careers, goals, local JSON backup

Progress is stored only in the browser (`erudaiProgress`, `erudaiEngagement`, `erudaiTheme`, `erudaiEyeCare`), with non-destructive migration from legacy `qonda*` keys.

## Development checks

```bash
node ./scripts/check.mjs
node --test ./tests/core.test.js
node --check ./js/app.js
```

If npm is available: `npm run check`, `npm test`.

## Privacy note

This is a static local prototype. There is no account system, backend, or live model API key in the browser. Treat Tutor output as assistive — verify important claims. See `docs/SECURITY.md` before any public deployment.

Three.js is vendored at `assets/vendor/three.module.min.js` under the MIT licence.
