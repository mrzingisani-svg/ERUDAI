import { hostedTutorStatus, hostedTutorRequest, hostedTregSearch } from './tutor-web.js';
import { hostedTregConfigured, askHostedTreg } from './treg-hosted.js';
import {
  AUTO_MODEL_ID,
  FREE_AI_MODELS,
  BYO_PROVIDERS,
  buildTutorCatalog,
  chatgptMissingMessage,
  createCooldownTracker,
  geminiMissingMessage,
  grokMissingMessage,
  groqMissingMessage,
  tregMissingMessage,
  isChatGptModelId,
  isGeminiModelId,
  isGrokModelId,
  isGroqModelId,
  isTregModelId,
  isServerModelId
} from './ai-models.js';
import { updateUsage } from './plans.js';
import { updateProgress } from './progress.js';

const BYO_STORAGE_KEY = 'erudaiByoAiKey';
const MODEL_STORAGE_KEY = 'erudaiAiModel';
const SYSTEM = 'You are Tutor AI for MANCI AI. School help is Grade 12 only: Mathematics, Mathematical Literacy, Physics or Science, English, Afrikaans FAL and past-paper practice. You may also help with modern skills such as freelancing, content creation, AI, money, investing education, fake news checks, news, CVs, opportunities, knowledge, DIY safety, bursaries, code, vibe coding, defensive digital safety, economics, history, theories and news bulletins. Do not invent NSFAS dates or official curriculum quotations. Do not claim that content is officially verified or endorsed by CAPS, the DBE, or an examination body. Do not help with crime, unauthorised access, or sharing personal data. If you are unsure, say so.';

const clientCooldowns = createCooldownTracker({ rateLimitMs: 60_000, errorMs: 25_000 });
let lastProviderId = '';
let lastFallbackUsed = false;
let lastServerModels = null;
let lastCatalog = null;
let hostedGeminiServer = false;

function notifyModels() {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('erudai-ai-models-changed', {
      detail: { models: getAiModelStatus(), activeId: lastProviderId, fallbackUsed: lastFallbackUsed }
    }));
  }
}

export function getAiModelStatus() {
  const base = Array.isArray(lastServerModels) && lastServerModels.length
    ? lastServerModels
    : clientCooldowns.snapshot(FREE_AI_MODELS);
  return base.map(item => ({ ...item, active: item.id === lastProviderId }));
}

export function getLastAiMeta() {
  return { provider: lastProviderId, fallbackUsed: lastFallbackUsed };
}

export function getPreferredAiModel() {
  try {
    const stored = localStorage.getItem(MODEL_STORAGE_KEY);
    if (stored === AUTO_MODEL_ID || stored === 'firebase-ai' || isServerModelId(stored)) return stored;
  } catch {
    // Storage unavailable.
  }
  return AUTO_MODEL_ID;
}

export function setPreferredAiModel(modelId) {
  const next = modelId === 'firebase-ai' || isServerModelId(modelId) ? modelId : AUTO_MODEL_ID;
  try { localStorage.setItem(MODEL_STORAGE_KEY, next); } catch { /* ignore */ }
  notifyModels();
  return next;
}

export function getTutorCatalog() {
  return lastCatalog || buildTutorCatalog({ groqConfigured: false, chatgptConfigured: false, grokConfigured: false, geminiConfigured: false, tregConfigured: false, staticHost: isStaticHost() });
}

export async function loadTutorCatalog() {
  if (isStaticHost()) {
    const status = await hostedTutorStatus();
    const tregConfigured = status.tregConfigured === true || await hostedTregConfigured();
    hostedGeminiServer = status.geminiConfigured === true;
    lastCatalog = buildTutorCatalog({ geminiConfigured: true, geminiHosted: true, tregConfigured, tregHosted: true, staticHost: true });
    notifyModels();
    return lastCatalog;
  }
  try {
    const response = await fetch('/api/tutor/models', {
      credentials: 'same-origin',
      headers: { Accept: 'application/json' }
    });
    if (response.ok) {
      const data = await response.json();
      lastCatalog = {
        groqConfigured: Boolean(data.groqConfigured),
        groqMessage: String(data.groqMessage || ''),
        chatgptConfigured: Boolean(data.chatgptConfigured),
        chatgptMessage: String(data.chatgptMessage || ''),
        grokConfigured: Boolean(data.grokConfigured),
        grokMessage: String(data.grokMessage || ''),
        geminiConfigured: Boolean(data.geminiConfigured),
        geminiMessage: String(data.geminiMessage || ''),
        tregConfigured: Boolean(data.tregConfigured),
        tregMessage: String(data.tregMessage || ''),
        models: Array.isArray(data.models) ? data.models : buildTutorCatalog().models
      };
      notifyModels();
      return lastCatalog;
    }
  } catch {
    // Fall through to the local catalog.
  }
  lastCatalog = buildTutorCatalog({ groqConfigured: false, chatgptConfigured: false, grokConfigured: false, geminiConfigured: false, tregConfigured: false, staticHost: isStaticHost() });
  notifyModels();
  return lastCatalog;
}

export function getByoConfig() {
  try {
    const raw = localStorage.getItem(BYO_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (parsed && parsed.apiKey && BYO_PROVIDERS[parsed.provider]) {
      return { provider: parsed.provider, apiKey: String(parsed.apiKey).trim() };
    }
  } catch {
    // Storage unavailable.
  }
  return null;
}

export function saveByoConfig(provider, apiKey) {
  const cleanKey = String(apiKey || '').trim();
  if (!BYO_PROVIDERS[provider] || !cleanKey) {
    clearByoConfig();
    return null;
  }
  const config = { provider, apiKey: cleanKey };
  try { localStorage.setItem(BYO_STORAGE_KEY, JSON.stringify(config)); } catch { /* ignore */ }
  notifyModels();
  return config;
}

export function clearByoConfig() {
  try { localStorage.removeItem(BYO_STORAGE_KEY); } catch { /* ignore */ }
  notifyModels();
}

function cleanText(value, max) {
  return typeof value === 'string' || typeof value === 'number'
    ? String(value).replace(/\s+/g, ' ').trim().slice(0, max)
    : '';
}

export function buildClientPrompt(mode, context) {
  let prompt = `${SYSTEM} Explain clearly and show the working for calculations.`;
  if (mode === 'hint') prompt = `${SYSTEM} Give one short hint that helps the learner start. Do not give the final answer or the full solution.`;
  else if (mode === 'socratic') prompt = `${SYSTEM} Use the Socratic method. Ask exactly one short guiding question at a time. End with a question mark. Use at most 60 words.`;
  else if (mode === 'adaptive') prompt = `${SYSTEM} Guide the learner in small steps. Explain one idea, give a simple example, and end with a short check question.`;
  else if (mode === 'reveal') prompt = `${SYSTEM} Respond to the learner's attempt, then give a clear worked explanation and the answer. End with one way to check the answer.`;
  else if (mode === 'career') prompt = `${SYSTEM} Act as a practical career preparation coach for a school learner. Suggest one clear improvement.`;
  else if (mode === 'generate') {
    return `${SYSTEM} Return only valid JSON without markdown: {"summary":["short sentence"],"flashcards":[{"front":"question","back":"answer"}],"quiz":[{"q":"question","options":["a","b","c","d"],"answer":0,"explanation":"why"}],"diagram":[{"label":"concept","detail":"description"}]}`;
  }
  if (context && context.grade) prompt += ` Learner: Grade ${context.grade}.`;
  return prompt;
}

function parseMaterial(answer) {
  const start = answer.indexOf('{');
  const end = answer.lastIndexOf('}');
  if (start < 0 || end <= start) return null;
  try {
    const data = JSON.parse(answer.slice(start, end + 1));
    const list = v => Array.isArray(v) ? v : [];
    const summary = list(data.summary).map(item => cleanText(item, 300)).filter(Boolean).slice(0, 4);
    const flashcards = list(data.flashcards)
      .map(item => ({ front: cleanText(item?.front, 300), back: cleanText(item?.back, 500) }))
      .filter(item => item.front && item.back).slice(0, 8);
    const quiz = list(data.quiz).flatMap(item => {
      const options = list(item?.options).map(option => cleanText(option, 200));
      const q = cleanText(item?.q, 300);
      if (!q || options.length < 2 || options.length > 4 || options.some(o => !o)) return [];
      if (!Number.isInteger(item.answer) || item.answer < 0 || item.answer >= options.length) return [];
      return [{ q, options, answer: item.answer, explanation: cleanText(item.explanation, 500) }];
    }).slice(0, 8);
    const diagram = list(data.diagram)
      .map(item => ({ label: cleanText(item?.label, 60), detail: cleanText(item?.detail, 160) }))
      .filter(item => item.label).slice(0, 5);
    if (!flashcards.length || !quiz.length) return null;
    return { summary, flashcards, quiz, diagram };
  } catch {
    return null;
  }
}

async function readCompletionText(response) {
  const raw = (await response.text()).trim();
  if (!raw) return '';
  try {
    const data = JSON.parse(raw);
    const content = data?.choices?.[0]?.message?.content;
    if (typeof content === 'string' && content.trim()) return content.trim();
    if (Array.isArray(content)) {
      const joined = content.map(part => typeof part === 'string' ? part : (part?.text || '')).join('').trim();
      if (joined) return joined;
    }
    if (typeof data?.answer === 'string' && data.answer.trim()) return data.answer.trim();
  } catch {
    // Plain-text fallback
  }
  return raw;
}

export async function askDirectFreeAi(question, { mode = 'explain', context = null, history = [], signal, fetchImpl = fetch, tracker = clientCooldowns, preferredModel = AUTO_MODEL_ID } = {}) {
  const safeHistory = Array.isArray(history)
    ? history.slice(-8).filter(item => item && (item.role === 'user' || item.role === 'assistant'))
      .map(item => ({ role: item.role, content: cleanText(item.content, 800) }))
    : [];
  const messages = [
    { role: 'system', content: buildClientPrompt(mode, context) },
    ...safeHistory,
    { role: 'user', content: mode === 'generate' ? `Source text:\n<source>\n${question}\n</source>` : question }
  ];

  const pool = FREE_AI_MODELS.some(model => model.id === preferredModel)
    ? [FREE_AI_MODELS.find(model => model.id === preferredModel), ...FREE_AI_MODELS.filter(model => model.id !== preferredModel)]
    : FREE_AI_MODELS;
  const { ready, cooling } = tracker.orderModels(pool);
  const candidates = ready.length ? [...ready, ...cooling.slice(0, 1)] : cooling;
  const attempts = [];
  let busy = false;

  for (let i = 0; i < candidates.length; i += 1) {
    if (signal?.aborted) throw new Error('Request cancelled.');
    const provider = candidates[i];
    const startedAt = Date.now();
    const timeout = new AbortController();
    const timer = setTimeout(() => timeout.abort(), mode === 'generate' ? 24_000 : 15_000);
    const onAbort = () => timeout.abort();
    signal?.addEventListener('abort', onAbort, { once: true });
    try {
      const headers = { 'Content-Type': 'application/json', Accept: 'application/json, text/plain' };
      if (provider.apiKey) headers.Authorization = `Bearer ${provider.apiKey}`;
      const response = await fetchImpl(provider.url, {
        method: 'POST',
        signal: timeout.signal,
        headers,
        body: JSON.stringify({
          model: provider.model,
          messages,
          max_tokens: mode === 'generate' ? provider.maxTokensGenerate : provider.maxTokensChat
        })
      });
      if (response.status === 402 || response.status === 429) {
        busy = true;
        if (!provider.apiKey) tracker.markRateLimited(provider.id, response);
        attempts.push({ id: provider.id, name: provider.name, status: response.status });
        continue;
      }
      if (!response.ok) {
        if (!provider.apiKey) tracker.markFailed(provider.id, `HTTP ${response.status}`);
        attempts.push({ id: provider.id, name: provider.name, status: response.status });
        continue;
      }
      const answer = (await readCompletionText(response)).replace(/<think>[\s\S]*?<\/think>/g, '').trim()
        .slice(0, mode === 'generate' ? 20_000 : 4000);
      if (!answer) {
        if (!provider.apiKey) tracker.markFailed(provider.id, 'Empty answer');
        attempts.push({ id: provider.id, name: provider.name, status: 'empty' });
        continue;
      }
      if (mode === 'generate') {
        const material = parseMaterial(answer);
        if (!material) {
          attempts.push({ id: provider.id, name: provider.name, status: 'invalid-json' });
          continue;
        }
        if (!provider.apiKey) tracker.markSuccess(provider.id, Date.now() - startedAt);
        lastProviderId = provider.id;
        lastFallbackUsed = i > 0 || ready.length === 0;
        lastServerModels = null;
        notifyModels();
        return {
          mode: 'live',
          provider: provider.id,
          modelName: provider.name,
          modelId: provider.model,
          fallbackUsed: lastFallbackUsed,
          attempts: [...attempts, { id: provider.id, name: provider.name, status: 'ok' }],
          answer: 'Study material created.',
          material
        };
      }
      if (!provider.apiKey) tracker.markSuccess(provider.id, Date.now() - startedAt);
      lastProviderId = provider.id;
      lastFallbackUsed = i > 0 || ready.length === 0;
      lastServerModels = null;
      notifyModels();
      return {
        mode: 'live',
        provider: provider.id,
        modelName: provider.name,
        modelId: provider.model,
        fallbackUsed: lastFallbackUsed,
        attempts: [...attempts, { id: provider.id, name: provider.name, status: 'ok' }],
        answer
      };
    } catch {
      if (!provider.apiKey) tracker.markFailed(provider.id, 'Timeout / CORS');
      attempts.push({ id: provider.id, name: provider.name, status: 'error' });
    } finally {
      clearTimeout(timer);
      signal?.removeEventListener('abort', onAbort);
    }
  }

  // Final emergency GET fallback to Pollinations plain text
  if (mode !== 'generate' && !signal?.aborted) {
    try {
      const promptText = `${messages[0].content}\n\nStudent: ${question}\nTutor AI:`.slice(0, 1200);
      const response = await fetchImpl(`https://text.pollinations.ai/${encodeURIComponent(promptText)}?model=openai-fast`, {
        signal: AbortSignal.timeout(10_000)
      });
      if (response.ok) {
        const answer = (await response.text()).replace(/<think>[\s\S]*?<\/think>/g, '').trim().slice(0, 4000);
        if (answer) {
          lastProviderId = 'pollinations';
          lastFallbackUsed = true;
          notifyModels();
          return {
            mode: 'live',
            provider: 'pollinations',
            modelName: 'Pollinations Fast (backup)',
            modelId: 'openai-fast',
            fallbackUsed: true,
            attempts: [...attempts, { id: 'pollinations', name: 'Pollinations Fast (backup)', status: 'ok' }],
            answer
          };
        }
      }
    } catch {
      // Fall through.
    }
  }

  notifyModels();
  throw new Error(busy ? 'The free study models are busy. Try again shortly.' : 'The free study models are temporarily unavailable. Use the local solvers or try again.');
}

function saveTutorTurn(mode, question, history, answer) {
  if (!['explain', 'adaptive', 'reveal'].includes(mode)) return;
  const original = mode === 'reveal'
    ? (history?.find(item => item.role === 'user')?.content || question)
    : question;
  updateProgress(progress => {
    const previous = Array.isArray(progress.learning.savedTutor) ? progress.learning.savedTutor : [];
    progress.learning.savedTutor = [
      { question: original.slice(0, 300), answer: answer.slice(0, 2000), at: Date.now() },
      ...previous.filter(item => item.question !== original.slice(0, 300))
    ].slice(0, 10);
  });
}

function isStaticHost() {
  return typeof document !== 'undefined' && document.documentElement.dataset.staticMode === 'true';
}

async function askFirebaseGemini(question, { cleanMode, context, history, signal, onChunk }) {
  const { askFirebaseTutor } = await import('./firebase-ai.js');
  try {
    return await askFirebaseTutor(question, { mode: cleanMode, system: buildClientPrompt(cleanMode, context), history, signal, onChunk });
  } catch (error) {
    if (signal?.aborted) throw error;
    throw new Error('Gemini via Firebase could not connect. ' + (error.message || '') + ' A Gemini API key can also be configured in Supabase Edge Function secrets.');
  }
}

async function askFirebaseFirst(question, { cleanMode, context, history, signal, onChunk }) {
  if (typeof window === 'undefined') return null;
  try {
    const { askFirebaseTutor } = await import('./firebase-ai.js');
    const firebase = await askFirebaseTutor(question, {
      mode: cleanMode,
      system: buildClientPrompt(cleanMode, context),
      history,
      signal,
      onChunk
    });
    if (cleanMode === 'generate') {
      const material = parseMaterial(firebase.answer);
      if (!material) return null;
      lastProviderId = firebase.provider;
      lastFallbackUsed = Boolean(firebase.fallbackUsed);
      notifyModels();
      return {
        ...firebase,
        answer: 'Study material created.',
        material
      };
    }
    lastProviderId = firebase.provider;
    lastFallbackUsed = Boolean(firebase.fallbackUsed);
    notifyModels();
    return firebase;
  } catch (error) {
    if (signal?.aborted || error?.name === 'AbortError') throw error;
    return null;
  }
}

async function askServerTutor(question, { endpoint, cleanMode, context, history, signal, preferredModel }) {
  const timeout = new AbortController();
  const timer = setTimeout(() => timeout.abort(), 50000);
  const onAbort = () => timeout.abort();
  signal?.addEventListener('abort', onAbort, { once: true });
  let response;
  let tryDirectFallback = false;
  try {
    response = await fetch(endpoint, {
      method: 'POST',
      credentials: 'same-origin',
      signal: timeout.signal,
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify({
        question,
        mode: cleanMode,
        model: preferredModel,
        ...(context ? { context } : {}),
        ...(history ? { history } : {})
      })
    });
  } catch (error) {
    if (error?.name === 'AbortError') throw new Error('Tutor AI took too long. Try again, or use the local tools.');
    tryDirectFallback = true;
  } finally {
    clearTimeout(timer);
    signal?.removeEventListener('abort', onAbort);
  }

  if (tryDirectFallback || (response && response.status === 404)) {
    if (isGroqModelId(preferredModel)) throw new Error(groqMissingMessage({ staticHost: true }));
    if (isGrokModelId(preferredModel)) throw new Error(grokMissingMessage({ staticHost: true }));
    if (isChatGptModelId(preferredModel)) throw new Error(chatgptMissingMessage({ staticHost: true }));
    if (isGeminiModelId(preferredModel)) throw new Error(geminiMissingMessage({ staticHost: true }));
    if (isTregModelId(preferredModel)) throw new Error(tregMissingMessage({ staticHost: true }));
    return askDirectFreeAi(question, { mode: cleanMode, context, history, signal, preferredModel });
  }

  const contentType = response.headers?.get?.('content-type') || '';
  if (!contentType.includes('application/json') && response.status !== 401 && response.status !== 429 && response.status !== 503) {
    if (isGroqModelId(preferredModel)) throw new Error(groqMissingMessage({ staticHost: true }));
    if (isGrokModelId(preferredModel)) throw new Error(grokMissingMessage({ staticHost: true }));
    if (isChatGptModelId(preferredModel)) throw new Error(chatgptMissingMessage({ staticHost: true }));
    if (isGeminiModelId(preferredModel)) throw new Error(geminiMissingMessage({ staticHost: true }));
    if (isTregModelId(preferredModel)) throw new Error(tregMissingMessage({ staticHost: true }));
    return askDirectFreeAi(question, { mode: cleanMode, context, history, signal, preferredModel });
  }

  const data = await response.json().catch(() => ({}));
  if (response.status === 401) throw new Error('Sign in again to use Tutor AI.');
  if (response.status === 503 || response.status === 429) {
    throw new Error(data.error || 'The free tutor is busy. Try again later, or use the local tools.');
  }
  if (!response.ok) throw new Error(data.error || 'Tutor AI could not answer just now.');
  const answer = String(data.answer ?? '').trim();
  if (!answer) throw new Error('Tutor AI returned an empty answer.');
  if (data.provider) lastProviderId = data.provider;
  lastFallbackUsed = Boolean(data.fallbackUsed);
  if (Array.isArray(data.models)) lastServerModels = data.models;
  if (typeof data.groqConfigured === 'boolean' || typeof data.chatgptConfigured === 'boolean' || typeof data.grokConfigured === 'boolean' || typeof data.geminiConfigured === 'boolean' || typeof data.tregConfigured === 'boolean') {
    lastCatalog = buildTutorCatalog({
      groqConfigured: Boolean(data.groqConfigured),
      chatgptConfigured: Boolean(data.chatgptConfigured),
      grokConfigured: Boolean(data.grokConfigured),
      geminiConfigured: Boolean(data.geminiConfigured),
      tregConfigured: Boolean(data.tregConfigured)
    });
  }
  notifyModels();
  updateUsage(data.usage);
  return {
    mode: data.mode || 'live',
    provider: data.provider || '',
    modelName: data.modelName || data.provider || 'Free AI',
    fallbackUsed: Boolean(data.fallbackUsed),
    answer: answer.slice(0, 4000),
    ...(data.groundedBy ? { groundedBy: data.groundedBy } : {}),
    ...(Array.isArray(data.sources) ? { sources: data.sources } : {}),
    ...(data.material ? { material: data.material } : {})
  };
}

export function createAiService({ endpoint = '/api/tutor' } = {}) {
  return {
    async ask(prompt, { signal, live = true, mode = 'explain', context, history, onChunk, model } = {}) {
      const question = String(prompt ?? '').trim();
      if (!question) {
        return { mode: 'demo', answer: 'Ask a question to get a study explanation.' };
      }
      if (!live) {
        return {
          mode: 'demo',
          answer: 'Lite mode is on, so Tutor AI is paused. Use the local solvers, dictionary and saved notes, then check important claims in your textbook.'
        };
      }
      const cleanMode = ['hint', 'explain', 'socratic', 'adaptive', 'reveal', 'generate', 'career'].includes(mode) ? mode : 'explain';
      const clipped = question.slice(0, cleanMode === 'generate' ? 6000 : 1200);
      const preferred = model === 'firebase-ai' || isServerModelId(model) ? model : getPreferredAiModel();
      const catalog = lastCatalog || await loadTutorCatalog();

      if (isGroqModelId(preferred)) {
        if (isStaticHost() || !catalog.groqConfigured) {
          throw new Error(catalog.groqMessage || groqMissingMessage({ staticHost: isStaticHost() }));
        }
        const groq = await askServerTutor(clipped, {
          endpoint, cleanMode, context, history, signal, preferredModel: preferred
        });
        saveTutorTurn(cleanMode, question, history, groq.answer);
        return groq;
      }

      if (isGrokModelId(preferred)) {
        if (isStaticHost() || !catalog.grokConfigured) {
          throw new Error(catalog.grokMessage || grokMissingMessage({ staticHost: isStaticHost() }));
        }
        const grok = await askServerTutor(clipped, {
          endpoint, cleanMode, context, history, signal, preferredModel: preferred
        });
        saveTutorTurn(cleanMode, question, history, grok.answer);
        return grok;
      }

      if (isChatGptModelId(preferred)) {
        if (isStaticHost() || !catalog.chatgptConfigured) {
          throw new Error(catalog.chatgptMessage || chatgptMissingMessage({ staticHost: isStaticHost() }));
        }
        const chatgpt = await askServerTutor(clipped, {
          endpoint, cleanMode, context, history, signal, preferredModel: preferred
        });
        saveTutorTurn(cleanMode, question, history, chatgpt.answer);
        return chatgpt;
      }

      if (isGeminiModelId(preferred)) {
        if (!catalog.geminiConfigured) {
          throw new Error(catalog.geminiMessage || geminiMissingMessage({ staticHost: isStaticHost() }));
        }
        const gemini = isStaticHost()
          ? hostedGeminiServer
            ? await hostedTutorRequest({ prompt: clipped, history, ground: true }, signal)
            : await askFirebaseGemini(clipped, { cleanMode, context, history, signal, onChunk })
          : await askServerTutor(clipped, { endpoint, cleanMode, context, history, signal, preferredModel: preferred });
        saveTutorTurn(cleanMode, question, history, gemini.answer);
        return gemini;
      }

      if (isTregModelId(preferred)) {
        if (!catalog.tregConfigured) {
          throw new Error(catalog.tregMessage || tregMissingMessage({ staticHost: isStaticHost() }));
        }
        const treg = isStaticHost()
          ? preferred === 'treg-search' ? await hostedTregSearch(clipped, signal) : await askHostedTreg(clipped, signal)
          : await askServerTutor(clipped, { endpoint, cleanMode, context, history, signal, preferredModel: preferred });
        saveTutorTurn(cleanMode, question, history, treg.answer);
        return treg;
      }

      if (preferred === AUTO_MODEL_ID && (catalog.geminiConfigured || catalog.groqConfigured || catalog.grokConfigured || catalog.chatgptConfigured || catalog.tregConfigured) && !isStaticHost()) {
        try {
          const keyedFirst = await askServerTutor(clipped, {
            endpoint, cleanMode, context, history, signal, preferredModel: AUTO_MODEL_ID
          });
          saveTutorTurn(cleanMode, question, history, keyedFirst.answer);
          return keyedFirst;
        } catch (error) {
          if (signal?.aborted) throw error;
        }
      }

      const tryFirebase = preferred === AUTO_MODEL_ID || preferred === 'firebase-ai';
      if (tryFirebase) {
        const firebase = await askFirebaseFirst(clipped, { cleanMode, context, history, signal, onChunk });
        if (firebase) {
          saveTutorTurn(cleanMode, question, history, firebase.answer);
          return firebase;
        }
      }

      if (isStaticHost()) {
        const direct = await askDirectFreeAi(clipped, {
          mode: cleanMode, context, history, signal, preferredModel: preferred
        });
        saveTutorTurn(cleanMode, question, history, direct.answer);
        return direct;
      }

      const serverModel = preferred === 'firebase-ai' || preferred === AUTO_MODEL_ID ? AUTO_MODEL_ID : preferred;
      const server = await askServerTutor(clipped, {
        endpoint, cleanMode, context, history, signal, preferredModel: serverModel
      });
      if (preferred === 'firebase-ai') server.fallbackUsed = true;
      saveTutorTurn(cleanMode, question, history, server.answer);
      return server;
    }
  };
}
