# ErudAI security notes

ErudAI is a static, local-first site. Learner sign-in is a profile saved in this browser. It is not an online account, and it is not sent to a school, NSFAS or another application portal.

## What stays on the device

Progress, theme, eye care, Lite mode and the learner profile are stored in `localStorage`. An optional PIN is stored only as a SHA-256 hash. The PIN is a lock for a shared device. It is not a substitute for a real account system. Legacy `qonda*` keys are read once for migration and are not deleted.

## Untrusted content

- Learner text is inserted with escaping or `textContent`.
- Wikipedia extracts are treated as text. Article links open with `rel="noopener noreferrer"`.
- Opportunity and resource links are authored https URLs and open with `rel="noopener noreferrer"`.
- Thumbnails are accepted only from `https://upload.wikimedia.org/`.
- The calculator uses `safeEval`, a small parser. It does not call `eval` or `Function`.
- Backup import accepts JSON objects with a progress payload and then normalises fields.

## Live tutor

When Lite mode is off and the device is online, a question that the local tools cannot answer is sent to the free Pollinations text endpoint. No API key is placed in the browser. The question leaves the device. Learners should not type passwords, ID numbers, OTPs or NSFAS login details. Lite mode and offline use skip that request.

Tutor answers are assistive. They can be incomplete or wrong. Verify important claims against class notes, a textbook or a teacher.

## Opportunities

Bursary dates are copied from official pages and can change. The site links to those pages and does not collect applications.

## Hosting

Serve the files over HTTP(S), not `file://`. The service worker needs a secure context; `localhost` is enough for local use. `scripts/serve.mjs` sets `X-Content-Type-Options`, `Referrer-Policy` and `X-Frame-Options`. A public host should add HTTPS and a Content-Security-Policy that allows this origin, the Wikipedia API, Wikimedia images, and `https://text.pollinations.ai` if the live tutor stays enabled.
