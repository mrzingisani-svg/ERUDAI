# MANCI AI security notes

MANCI AI has a Node backend. Learners create an account with a username and password. The profile is stored by this server. It is not sent to a school, NSFAS or another application portal.

## Accounts and sessions

Passwords are stored with scrypt and a random salt. The session token is random, kept only as a SHA-256 hash in SQLite, and sent to the browser in an HttpOnly `SameSite=Lax` cookie. Sign-in failures are rate-limited in memory. State-changing API calls accept JSON and reject a mismatched `Origin`.

A public deployment must serve the app over HTTPS and set the session cookie `Secure`.

## What stays on the device

Theme, eye care and Lite mode stay in `localStorage`. After sign-in, the browser also keeps a cache of the learner profile and that learner's progress so saved lessons still open offline. The cache is not an account password. Legacy `qonda*` keys are read once for migration and are not deleted.

## Untrusted content

- Learner text is inserted with escaping or `textContent`.
- Wikipedia extracts are treated as text. Article links open with `rel="noopener noreferrer"`.
- Opportunity and resource links are authored https URLs and open with `rel="noopener noreferrer"`.
- Thumbnails are accepted only from `https://upload.wikimedia.org/`.
- The calculator uses `safeEval`, a small parser. It does not call `eval` or `Function`.
- Backup import accepts JSON objects with a progress payload and then normalises fields.
- The static server refuses paths outside the site and does not serve `data/` or `server/`.
- Supabase uses `SUPABASE_URL`, `SUPABASE_ANON_KEY` and `SUPABASE_SERVICE_ROLE_KEY` from the server environment. The service role key stays on the server. If those variables are unset, accounts stay on the local SQLite server.

## Tutor AI

When Lite mode is off and the device is online, a question that the local tools cannot answer can go to Groq, Grok, ChatGPT, Firebase AI Logic, or the free server models. Auto uses Groq first only when the server has `GROQ_API_KEY`, then Grok when the server has `XAI_API_KEY`, then ChatGPT when the server has `OPENAI_API_KEY`. The browser never receives those keys. If a key is missing, Tutor AI keeps the remaining fallbacks and tells the learner that the model is not configured. The page includes the public Firebase web config and the public reCAPTCHA Enterprise site key used by App Check. It does not include a Gemini API key, a Groq API key, an xAI API key, an OpenAI API key, or an App Check debug token. If Firebase AI Logic is unavailable, rate-limited, or App Check is not ready, the question is posted to `/api/tutor`. The server calls Groq when configured, then Grok when configured, then ChatGPT when configured, then free OVHcloud and Pollinations text APIs, and tries the next one if the first is busy. The question leaves the learner's device. Learners should not type passwords, ID numbers, OTPs or NSFAS login details. Lite mode and offline use skip live requests.

App Check debug mode is enabled only on localhost. Other hosts use reCAPTCHA Enterprise. See `docs/FIREBASE.md`.

Tutor answers are assistive. They can be incomplete or wrong. Verify important claims against class notes, a textbook or a teacher.

Uploaded notes and PDFs are read in the browser. Instant study-set generation stays on the device. If the learner chooses AI generation, the extracted text is sent through the same authenticated tutor proxy. Saved study sets are included in the learner's synced progress.

## Plans and advertising

Checkout is not live. Any signed-in learner can change their own plan for review. Set `ERUDAI_DEMO_PLANS=off` before a public release and connect a payment provider whose verified server-side events update `learner_plans`. The app collects no payment details. Study pages show no ads and make no requests to advertising networks. Premium tools that run offline are controlled by the browser interface.

## Chat, comments, posting and private notes

Live study chat is stored on the MANCI AI server and shared with signed-in learners. Comments and posts stay on the learner's device. The forms reject phone numbers, email addresses, 13-digit ID numbers and similar personal details. Private notes stay on the Private page and are not copied into posting, comments or chat. Study rooms remain private and still reject contact details. Chat `/ai` answers and Tutor AI may use Gemini Flash only when `GEMINI_API_KEY` is set on the server. The browser never receives that key. Gemini and other tutor answers must not claim personalized financial advice.

## Family sharing and study rooms

A learner must create an invitation before a parent can link to their account. The invitation is single-use and expires after 24 hours; the server stores only its hash. Parent responses exclude passwords, tutor conversations, personal study sets and CV drafts. Either side can revoke access.

Study rooms have no public directory. Only members can read a room. Message length and frequency are limited, and basic filters reject links, contact details and some abusive language. A reported message is hidden for all room members and its report is stored with the message. There is no separate administrator dashboard for reviewing reports.

Certificates reflect progress saved by the learner's browser. They are MANCI AI completion records and do not prove identity or supervised assessment.

## Opportunities

Bursary dates are copied from official pages and can change. The site links to those pages and does not collect applications.

## Hosting

Serve the app with `scripts/serve.mjs`, or another host that can run the same API, over HTTP(S), not `file://`. The service worker needs a secure context; `localhost` is enough for local use. The server sets `X-Content-Type-Options`, `Referrer-Policy` and `X-Frame-Options`. A public host should add HTTPS and a Content-Security-Policy that allows this origin, the Wikipedia API, Wikimedia images, and the Firebase / Google APIs used by Tutor AI. Fallback tutor calls can still happen on the server.
