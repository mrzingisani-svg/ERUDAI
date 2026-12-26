# ErudAI v2.3.0

**ErudAI — Where Intelligence Meets Education.** A local-first study app for South African FET learners in Grades 10–12. The interface is a monochrome glass design: white surfaces in light mode, black surfaces in dark mode, with a moving logo.

## Run locally

```bash
node ./scripts/serve.mjs
```

Open **http://localhost:4173**. Use the local server rather than `file://` so modules, the service worker and 3D assets load.

## What runs

- Learner sign-in saved on this device. There is no online account. An optional PIN locks the profile on a shared device.
- Overview, focus timer, XP and badges
- Encyclopedia, flashcards, and Wikipedia when Lite mode is off
- Academy courses, picture quizzes with instant feedback, and local certificates
- Hybrid tutor: local solvers first, then a free live tutor when Lite mode is off and the device is online
- CAPS starter checklists for 14 subjects
- Twelve simulation labs with pause and speed. Lite mode uses the light 2D canvas and does not download Three.js
- Opportunities with NSFAS, Funza Lushaka, DSAC heritage bursary and DHET scholarship dates, each linked to an official source
- Free official and open learning sites, plus an offline shelf
- Goals, weekly plan, theme, eye care and local JSON backup

After the first visit, the service worker keeps the study shell available offline. Lite mode also pauses the live tutor and Wikipedia.

Progress stays in the browser under `erudaiProgress`, `erudaiEngagement`, `erudaiTheme`, `erudaiEyeCare`, `erudaiLearner`, `erudaiLearnerSession` and `erudaiLiteMode`. Legacy `qonda*` keys are migrated without being deleted.

## Checks

```bash
node ./scripts/check.mjs
node --test ./tests/core.test.js
```

## Privacy

The learner profile is not sent to a school or to NSFAS. A live tutor question is sent to the free Pollinations text service only when Lite mode is off. Do not type passwords, ID numbers or application secrets into the tutor. Opportunity dates were checked on 25 December 2026 and can change — confirm on the official page before applying. See `docs/SECURITY.md`.

Three.js is vendored at `assets/vendor/three.module.min.js` under the MIT licence.
