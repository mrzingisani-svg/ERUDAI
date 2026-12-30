import {
  FIREBASE_CONFIG,
  FIREBASE_TUTOR_MODEL,
  FIREBASE_TUTOR_MODEL_FALLBACK,
  RECAPTCHA_ENTERPRISE_SITE_KEY
} from '../core/firebase-config.js';

const SDK_URL = new URL('../../assets/vendor/firebase-sdk.js', import.meta.url).href;

let sdkPromise = null;
let appPromise = null;
let lastError = '';
let lastModel = '';

export function isLocalhostHost(hostname = globalThis.location?.hostname || '') {
  return hostname === 'localhost' || hostname === '127.0.0.1' || hostname === '[::1]';
}

export function getFirebaseTutorStatus() {
  return { model: lastModel, error: lastError };
}

async function loadSdk() {
  if (!sdkPromise) {
    sdkPromise = import(SDK_URL).catch(error => {
      sdkPromise = null;
      throw error;
    });
  }
  return sdkPromise;
}

function enableLocalAppCheckDebug() {
  if (typeof self === 'undefined' || !isLocalhostHost()) return;
  // Localhost only. Never set this on a production hostname, and never commit a token value.
  self.FIREBASE_APPCHECK_DEBUG_TOKEN = true;
}

async function liveNetworkAllowed() {
  if (typeof navigator === 'undefined') return false;
  try {
    const [{ isLiteMode }, { isOffline }] = await Promise.all([
      import('./lite.js'),
      import('./learner.js')
    ]);
    return !isLiteMode() && !isOffline();
  } catch {
    return navigator.onLine !== false;
  }
}

async function maybeInitAnalytics(sdk, app) {
  if (!(await liveNetworkAllowed())) return;
  try {
    if (await sdk.analyticsSupported()) sdk.getAnalytics(app);
  } catch {
    // Analytics is optional and must not block tutoring, lite mode or blocked browsers.
  }
}

async function ensureApp() {
  if (appPromise) return appPromise;
  appPromise = (async () => {
    const sdk = await loadSdk();
    enableLocalAppCheckDebug();
    const app = sdk.getApps().length ? sdk.getApp() : sdk.initializeApp(FIREBASE_CONFIG);
    try {
      if (isLocalhostHost()) {
        sdk.initializeAppCheck(app, {
          provider: new sdk.CustomProvider({
            getToken: () => Promise.reject(new Error('App Check debug token is not available.'))
          }),
          isTokenAutoRefreshEnabled: true
        });
      } else {
        sdk.initializeAppCheck(app, {
          provider: new sdk.ReCaptchaEnterpriseProvider(RECAPTCHA_ENTERPRISE_SITE_KEY),
          isTokenAutoRefreshEnabled: true
        });
      }
    } catch (error) {
      lastError = error?.message || 'App Check could not start.';
    }
    maybeInitAnalytics(sdk, app);
    return { sdk, app };
  })().catch(error => {
    appPromise = null;
    throw error;
  });
  return appPromise;
}

function toGeminiHistory(history) {
  if (!Array.isArray(history)) return [];
  return history
    .filter(item => item && (item.role === 'user' || item.role === 'assistant') && item.content)
    .slice(-8)
    .map(item => ({
      role: item.role === 'assistant' ? 'model' : 'user',
      parts: [{ text: String(item.content).slice(0, 800) }]
    }));
}

function classifyFirebaseError(error) {
  const message = String(error?.message || error || '');
  const status = error?.customErrorData?.status || error?.status;
  if (status === 429 || /429|RESOURCE_EXHAUSTED|quota|rate.?limit/i.test(message)) {
    return 'Firebase AI Logic is rate-limited.';
  }
  if (/app.?check|AppCheck|403/i.test(message) && /app.?check|attestation|unauthenticated/i.test(message)) {
    return 'Firebase App Check rejected the request.';
  }
  if (/API_NOT_ENABLED|firebasevertexai|AI Logic|Get started/i.test(message)) {
    return 'Firebase AI Logic is not enabled for this project yet.';
  }
  if (error?.name === 'AbortError') return 'Request cancelled.';
  return message.slice(0, 180) || 'Firebase AI Logic is unavailable.';
}

async function generateWithModel(sdk, app, modelName, { system, contents, signal, stream, onChunk, maxOutputTokens }) {
  const ai = sdk.getAI(app, { backend: new sdk.GoogleAIBackend() });
  const model = sdk.getGenerativeModel(ai, {
    model: modelName,
    systemInstruction: system,
    generationConfig: {
      temperature: 0.4,
      maxOutputTokens
    }
  });
  const request = { contents };
  const options = signal ? { signal } : undefined;
  if (stream && typeof model.generateContentStream === 'function') {
    const result = await model.generateContentStream(request, options);
    let text = '';
    for await (const chunk of result.stream) {
      const piece = typeof chunk.text === 'function' ? chunk.text() : '';
      if (piece) {
        text += piece;
        onChunk?.(text);
      }
    }
    if (!text) {
      const final = await result.response;
      text = typeof final.text === 'function' ? final.text() : '';
    }
    return String(text || '').trim();
  }
  const result = await model.generateContent(request, options);
  return String(result.response?.text?.() || '').trim();
}

async function requestFirebaseTutor(question, {
  mode = 'explain',
  system,
  history = [],
  signal,
  onChunk
} = {}) {
  lastError = '';
  lastModel = '';
  if (typeof window === 'undefined') throw new Error('Firebase AI Logic runs in the browser.');
  if (!(await liveNetworkAllowed())) throw new Error('Lite mode or offline use skips Firebase AI Logic.');
  const { sdk, app } = await ensureApp();
  const contents = [
    ...toGeminiHistory(history),
    { role: 'user', parts: [{ text: String(question) }] }
  ];
  const maxOutputTokens = mode === 'generate' ? 1800 : 700;
  const stream = mode !== 'generate';
  const models = [FIREBASE_TUTOR_MODEL, FIREBASE_TUTOR_MODEL_FALLBACK];
  let lastFailure = null;
  for (const modelName of models) {
    try {
      const answer = await generateWithModel(sdk, app, modelName, {
        system,
        contents,
        signal,
        stream,
        onChunk,
        maxOutputTokens
      });
      if (!answer) throw new Error('Firebase AI Logic returned an empty answer.');
      lastModel = modelName;
      return {
        mode: 'live',
        provider: 'firebase-ai',
        modelName: modelName === FIREBASE_TUTOR_MODEL ? 'Tutor AI · Gemini Helium' : 'Tutor AI · Gemini Flash-Lite',
        modelId: modelName,
        fallbackUsed: modelName !== FIREBASE_TUTOR_MODEL,
        answer: answer.slice(0, mode === 'generate' ? 20_000 : 4000)
      };
    } catch (error) {
      if (signal?.aborted || error?.name === 'AbortError') throw error;
      lastFailure = error;
      lastError = classifyFirebaseError(error);
      if (/rate-limited/i.test(lastError)) break;
    }
  }
  throw new Error(lastError || classifyFirebaseError(lastFailure));
}

export async function askFirebaseTutor(question, options = {}) {
  const controller = new AbortController();
  const forward = () => controller.abort(options.signal?.reason);
  if (options.signal?.aborted) forward();
  else options.signal?.addEventListener('abort', forward, { once: true });
  let timer;
  try {
    const timeout = new Promise((_, reject) => {
      timer = setTimeout(() => {
        controller.abort();
        reject(new Error('Firebase Gemini timed out. Try again or configure the hosted Gemini API key.'));
      }, 25000);
    });
    return await Promise.race([requestFirebaseTutor(question, { ...options, signal: controller.signal }), timeout]);
  } finally {
    clearTimeout(timer);
    options.signal?.removeEventListener('abort', forward);
  }
}
