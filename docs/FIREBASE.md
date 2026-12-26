# Tutor AI and Firebase AI Logic

Tutor AI can call the Gemini Developer API through Firebase AI Logic in the browser. The existing ErudAI server tutor proxy and the free model fallback still run when Firebase is unavailable, rate-limited, or App Check is not ready. Lite mode and offline study skip every live request.

The browser contains only the public Firebase web config. There is no separate Gemini API key in client code.

The npm package `firebase` is bundled to `assets/vendor/firebase-sdk.js` so the static app can load the SDK without serving `node_modules`. Rebuild that file with:

```bash
npm install
npm run bundle:firebase
```

## Local development

On `localhost`, `127.0.0.1` or `[::1]` only, the app sets `self.FIREBASE_APPCHECK_DEBUG_TOKEN = true` before App Check starts. That debug flag is not enabled on any other hostname.

1. Run `node ./scripts/serve.mjs` and open http://localhost:4173.
2. Open the browser developer tools.
3. Ask Tutor AI a question that the local solvers cannot answer, such as `explain photosynthesis`.
4. If App Check prints a debug token, register that token in the Firebase console. Do not commit the token, paste it into the repo, or ship it in a production build.

Register a debug token:

1. In the Firebase console, open **Security > App Check > Apps**.
2. Find the ErudAI web app, open the overflow menu, and choose **Manage debug tokens**.
3. Add the token from the local browser console.

## Console steps only the project owner can finish

These steps cannot be completed from this repository:

1. Open the Firebase project `erudai-learning-2cbfe`.
2. Go to **AI Services > AI Logic** and click **Get started**. Choose the **Gemini Developer API**.
3. Confirm the required APIs are enabled, including the Firebase AI Logic API.
4. Go to **Security > App Check > APIs** and confirm Firebase AI Logic is **Enforced**. If it is unenforced, enforce it.
5. Register a production attestation provider for the web app, such as reCAPTCHA Enterprise. Create the site key in Google Cloud / reCAPTCHA; this project does not invent or store a site key.
6. After a production site key exists, App Check can be initialised in the production app with that public site key. Until then, production Tutor AI falls back to the existing server proxy and free models.
7. Add the production hosting domain to the Firebase authorised domains and to the reCAPTCHA allowed domains. Do not add `localhost` to the reCAPTCHA allow list.

## Production App Check

Production builds must not set `FIREBASE_APPCHECK_DEBUG_TOKEN`. End users need a registered production attestation provider before Firebase AI Logic will accept requests while App Check is enforced.

## Fallback order

1. Local solvers, dictionary and saved knowledge.
2. Firebase AI Logic with Gemini, using streaming when the SDK can stream.
3. Existing `/api/tutor` server proxy, or the browser free-model router on static hosting.
4. Local guided prompts and saved notes.

Certificates and curriculum labels remain ErudAI study aids. They are not official school, exam or industry verification.
