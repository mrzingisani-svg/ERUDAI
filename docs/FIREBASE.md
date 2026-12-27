# Tutor AI and Firebase AI Logic

Tutor AI can call the Gemini Developer API through Firebase AI Logic in the browser. The existing MANCI AI server tutor proxy and the free model fallback still run when Firebase is unavailable, rate-limited, or App Check is not ready. Lite mode and offline study skip every live request.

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
3. Ask Tutor AI a question that the local solvers and starter encyclopedia cannot answer, such as `Why do Grade 11 learners compare the Calvin cycle with light-dependent reactions?`. Use **Explain fully** so the question goes to live AI.
4. If App Check prints a debug token, register that token in the Firebase console. Do not commit the token, paste it into the repo, or ship it in a production build.

Register a debug token:

1. In the Firebase console, open **Security > App Check > Apps**.
2. Find the MANCI AI web app, open the overflow menu, and choose **Manage debug tokens**.
3. Add the token from the local browser console.

## Console steps only the project owner can finish

These steps cannot be completed from this repository:

1. Open the Firebase project `erudai-learning-2cbfe`.
2. Go to **AI Services > AI Logic** and click **Get started**. Choose the **Gemini Developer API**.
3. Confirm the required APIs are enabled, including the Firebase AI Logic API.
4. Go to **Security > App Check > APIs** and confirm Firebase AI Logic is **Enforced**. If it is unenforced, enforce it.
5. Register the MANCI AI web app in **Security > App Check** with the reCAPTCHA Enterprise provider and the public site key already used by the app.
6. Add each production hosting domain to the Firebase authorised domains and to the reCAPTCHA allowed domains. Do not add `localhost` to the reCAPTCHA allow list.
7. Register the localhost debug token from the local browser console if local Gemini calls should succeed while App Check is enforced.

## Production App Check

On every host except `localhost`, `127.0.0.1` and `[::1]`, the app starts App Check with `ReCaptchaEnterpriseProvider` and the public site key. Production builds must not set `FIREBASE_APPCHECK_DEBUG_TOKEN`. The owner still has to register that site key with App Check in the Firebase console and allow the production domains on the reCAPTCHA key.

Firebase App Check exchanges the browser reCAPTCHA token with Firebase. Tutor AI does not need a separate browser call to the reCAPTCHA Enterprise assessments API. A sample server-side assessment body is saved at `server/request.json` with placeholders only:

`POST https://recaptchaenterprise.googleapis.com/v1/projects/erudai-learning-2cbfe/assessments?key=API_KEY`

A live assessment still needs a real reCAPTCHA token and a Google API key stored in a server environment variable. Do not put that API key in browser code, and do not send an assessment with placeholder values.

## Fallback order

1. Local solvers, dictionary and saved knowledge.
2. Groq through `/api/tutor` when Auto is selected and `GROQ_API_KEY` is set on the server.
3. Grok through `/api/tutor` when Auto is selected and `XAI_API_KEY` is set on the server.
4. ChatGPT through `/api/tutor` when Auto is selected and `OPENAI_API_KEY` is set on the server.
5. Firebase AI Logic with Gemini, using streaming when the SDK can stream.
6. Existing `/api/tutor` server proxy, or the browser free-model router on static hosting.
7. Local guided prompts and saved notes.

If `GROQ_API_KEY` is missing, Auto skips Groq. If `XAI_API_KEY` is missing, Auto skips Grok. If `OPENAI_API_KEY` is missing, Auto skips ChatGPT and keeps the remaining fallbacks. Choosing Groq, Grok or ChatGPT without that server key shows that the key is not set.

Certificates and curriculum labels remain MANCI AI study aids. They are not official school, exam or industry verification.
