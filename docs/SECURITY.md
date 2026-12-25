# ErudAI security notes

ErudAI is a static, local-first site. There is no account system, backend, or live model API key in the browser.

## What stays on the device

Progress, theme and eye-care settings are stored in `localStorage` under `erudaiProgress`, `erudaiEngagement`, `erudaiTheme` and `erudaiEyeCare`. Legacy `qonda*` keys are read once for migration and are not deleted.

## Untrusted content

- Learner text is inserted with escaping or `textContent`.
- Wikipedia extracts are treated as text. Article links open with `rel="noopener noreferrer"`.
- Thumbnails are accepted only from `https://upload.wikimedia.org/`.
- The calculator uses `safeEval`, a small parser. It does not call `eval` or `Function`.
- Backup import accepts JSON objects with a progress payload and then normalises fields.

## Tutor limits

Tutor answers are assistive. They can be incomplete. Verify important claims against class notes, a textbook or a teacher.

## Hosting

Serve the files over HTTP(S), not `file://`. The included `scripts/serve.mjs` sets `X-Content-Type-Options`, `Referrer-Policy` and `X-Frame-Options`. A public host should add HTTPS and a Content-Security-Policy that allows this origin plus Wikipedia and Wikimedia image hosts if those features stay enabled.
