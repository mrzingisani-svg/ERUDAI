export const FREE_AI_MODELS = Object.freeze([
  Object.freeze({
    id: 'ovh',
    name: 'Llama 3.3 70B',
    provider: 'OVHcloud AI',
    model: 'Meta-Llama-3_3-70B-Instruct',
    url: 'https://oai.endpoints.kepler.ai.cloud.ovh.net/v1/chat/completions',
    format: 'openai',
    maxTokensChat: 700,
    maxTokensGenerate: 1800,
    tier: 'free-keyless'
  }),
  Object.freeze({
    id: 'ovh-mistral',
    name: 'Mistral Small 3.2',
    provider: 'OVHcloud AI',
    model: 'Mistral-Small-3.2-24B-Instruct-2506',
    url: 'https://oai.endpoints.kepler.ai.cloud.ovh.net/v1/chat/completions',
    format: 'openai',
    maxTokensChat: 700,
    maxTokensGenerate: 1800,
    tier: 'free-keyless'
  }),
  Object.freeze({
    id: 'llm7',
    name: 'LLM7 Free Router',
    provider: 'LLM7.io',
    model: 'default',
    url: 'https://api.llm7.io/v1/chat/completions',
    format: 'openai',
    maxTokensChat: 700,
    maxTokensGenerate: 1800,
    tier: 'free-keyless'
  }),
  Object.freeze({
    id: 'pollinations',
    name: 'Pollinations Fast',
    provider: 'Pollinations.ai',
    model: 'openai-fast',
    url: 'https://text.pollinations.ai/openai',
    format: 'openai',
    maxTokensChat: 700,
    maxTokensGenerate: 1800,
    tier: 'free-keyless'
  })
]);

export const GROQ_API_URL = 'https://api.groq.com/openai/v1/chat/completions';

export const GROQ_AI_MODELS = Object.freeze([
  Object.freeze({
    id: 'groq',
    name: 'Groq GPT-OSS 120B',
    provider: 'Groq',
    model: 'openai/gpt-oss-120b',
    url: GROQ_API_URL,
    format: 'openai',
    maxTokensChat: 900,
    maxTokensGenerate: 1800,
    tier: 'server-key'
  }),
  Object.freeze({
    id: 'groq-fast',
    name: 'Groq GPT-OSS 20B',
    provider: 'Groq',
    model: 'openai/gpt-oss-20b',
    url: GROQ_API_URL,
    format: 'openai',
    maxTokensChat: 900,
    maxTokensGenerate: 1800,
    tier: 'server-key'
  })
]);

export const OPENAI_API_URL = 'https://api.openai.com/v1/chat/completions';

export const OPENAI_AI_MODELS = Object.freeze([
  Object.freeze({
    id: 'chatgpt',
    name: 'ChatGPT',
    provider: 'OpenAI',
    model: 'gpt-4o-mini',
    url: OPENAI_API_URL,
    format: 'openai',
    maxTokensChat: 900,
    maxTokensGenerate: 1800,
    tier: 'server-key'
  })
]);

export const XAI_API_URL = 'https://api.x.ai/v1/chat/completions';

export const XAI_AI_MODELS = Object.freeze([
  Object.freeze({
    id: 'grok',
    name: 'Grok',
    provider: 'xAI',
    model: 'grok-4.7',
    url: XAI_API_URL,
    format: 'openai',
    maxTokensChat: 900,
    maxTokensGenerate: 1800,
    tier: 'server-key'
  })
]);

export const GEMINI_API_URL = 'https://generativelanguage.googleapis.com/v1beta/openai/chat/completions';

export const GEMINI_AI_MODELS = Object.freeze([
  Object.freeze({
    id: 'gemini',
    name: 'Gemini (Primary AI)',
    provider: 'Google Gemini',
    model: 'gemini-helium',
    url: GEMINI_API_URL,
    format: 'gemini',
    maxTokensChat: 900,
    maxTokensGenerate: 1800,
    tier: 'server-key'
  })
]);

export const TREG_AI_MODELS = Object.freeze([
  Object.freeze({
    id: 'treg',
    name: 'Treg Web Research (free)',
    provider: 'Treg',
    model: 'crawl4ai.web.answer:free',
    url: 'https://treg.to/call/crawl4ai.web.answer:free',
    format: 'treg',
    maxTokensChat: 900,
    maxTokensGenerate: 1800,
    tier: 'server-key'
  })
]);

export const FIREBASE_PICKER_MODEL = Object.freeze({
  id: 'firebase-ai',
  name: 'Tutor AI · Gemini',
  provider: 'Firebase AI Logic',
  model: 'gemini-helium',
  tier: 'browser'
});

export const AUTO_MODEL_ID = 'auto';

export function groqMissingMessage({ staticHost = false } = {}) {
  return staticHost
    ? 'Groq cannot answer on this host because Groq runs only through the MANCI AI server with GROQ_API_KEY.'
    : 'Groq cannot answer because GROQ_API_KEY is not set on the server.';
}

export function chatgptMissingMessage({ staticHost = false } = {}) {
  return staticHost
    ? 'ChatGPT cannot answer on this host because ChatGPT runs only through the MANCI AI server with OPENAI_API_KEY.'
    : 'ChatGPT cannot answer because OPENAI_API_KEY is not set on the server.';
}

export function grokMissingMessage({ staticHost = false } = {}) {
  return staticHost
    ? 'Grok cannot answer on this host because Grok runs only through the MANCI AI server with XAI_API_KEY.'
    : 'Grok cannot answer because XAI_API_KEY is not set on the server.';
}

export function geminiMissingMessage({ staticHost = false } = {}) {
  return staticHost
    ? 'Gemini cannot answer on this host because Gemini runs only through the MANCI AI server with GEMINI_API_KEY.'
    : 'Gemini cannot answer because GEMINI_API_KEY is not set on the server.';
}

export function tregMissingMessage({ staticHost = false } = {}) {
  return staticHost
    ? 'Treg Web Research cannot answer on this host because Treg runs only through the MANCI AI server with TREG_TOKEN.'
    : 'Treg Web Research cannot answer because TREG_TOKEN is not set on the server.';
}

export function isGroqModelId(id) {
  return GROQ_AI_MODELS.some(model => model.id === id);
}

export function isChatGptModelId(id) {
  return OPENAI_AI_MODELS.some(model => model.id === id);
}

export function isGrokModelId(id) {
  return XAI_AI_MODELS.some(model => model.id === id);
}

export function isGeminiModelId(id) {
  return GEMINI_AI_MODELS.some(model => model.id === id);
}

export function isTregModelId(id) {
  return TREG_AI_MODELS.some(model => model.id === id);
}

export function isKeyedServerModelId(id) {
  return isGroqModelId(id) || isChatGptModelId(id) || isGrokModelId(id) || isGeminiModelId(id) || isTregModelId(id);
}

export function isServerModelId(id) {
  return id === AUTO_MODEL_ID || isKeyedServerModelId(id) || FREE_AI_MODELS.some(model => model.id === id);
}

export function buildTutorCatalog({
  groqConfigured = false,
  chatgptConfigured = false,
  grokConfigured = false,
  geminiConfigured = false,
  tregConfigured = false,
  tregHosted = false,
  staticHost = false
} = {}) {
  const groqReason = groqConfigured ? '' : groqMissingMessage({ staticHost });
  const chatgptReason = chatgptConfigured ? '' : chatgptMissingMessage({ staticHost });
  const grokReason = grokConfigured ? '' : grokMissingMessage({ staticHost });
  const geminiReason = geminiConfigured ? '' : geminiMissingMessage({ staticHost });
  const tregAvailable = Boolean(tregConfigured) && (!staticHost || tregHosted);
  const tregReason = tregAvailable ? '' : tregMissingMessage({ staticHost });
  return {
    groqConfigured: Boolean(groqConfigured) && !staticHost,
    groqMessage: groqConfigured && !staticHost ? '' : groqReason,
    chatgptConfigured: Boolean(chatgptConfigured) && !staticHost,
    chatgptMessage: chatgptConfigured && !staticHost ? '' : chatgptReason,
    grokConfigured: Boolean(grokConfigured) && !staticHost,
    grokMessage: grokConfigured && !staticHost ? '' : grokReason,
    geminiConfigured: Boolean(geminiConfigured) && !staticHost,
    geminiMessage: geminiConfigured && !staticHost ? '' : geminiReason,
    tregConfigured: tregAvailable,
    tregMessage: tregAvailable ? '' : tregReason,
    models: [
      { id: AUTO_MODEL_ID, name: 'Auto', provider: 'MANCI AI', available: true, reason: '' },
      ...GEMINI_AI_MODELS.map(model => ({
        id: model.id,
        name: model.name,
        provider: model.provider,
        model: model.model,
        available: Boolean(geminiConfigured) && !staticHost,
        reason: geminiConfigured && !staticHost ? '' : geminiReason
      })),
      ...TREG_AI_MODELS.map(model => ({
        id: model.id,
        name: model.name,
        provider: model.provider,
        model: model.model,
        available: tregAvailable,
        reason: tregAvailable ? '' : tregReason
      })),
      ...GROQ_AI_MODELS.map(model => ({
        id: model.id,
        name: model.name,
        provider: model.provider,
        model: model.model,
        available: Boolean(groqConfigured) && !staticHost,
        reason: groqConfigured && !staticHost ? '' : groqReason
      })),
      ...XAI_AI_MODELS.map(model => ({
        id: model.id,
        name: model.name,
        provider: model.provider,
        model: model.model,
        available: Boolean(grokConfigured) && !staticHost,
        reason: grokConfigured && !staticHost ? '' : grokReason
      })),
      ...OPENAI_AI_MODELS.map(model => ({
        id: model.id,
        name: model.name,
        provider: model.provider,
        model: model.model,
        available: Boolean(chatgptConfigured) && !staticHost,
        reason: chatgptConfigured && !staticHost ? '' : chatgptReason
      })),
      {
        id: FIREBASE_PICKER_MODEL.id,
        name: FIREBASE_PICKER_MODEL.name,
        provider: FIREBASE_PICKER_MODEL.provider,
        model: FIREBASE_PICKER_MODEL.model,
        available: true,
        reason: ''
      },
      ...FREE_AI_MODELS.map(model => ({
        id: model.id,
        name: model.name,
        provider: model.provider,
        model: model.model,
        available: true,
        reason: ''
      }))
    ]
  };
}

export const BYO_PROVIDERS = Object.freeze({
  gemini: {
    label: 'Google Gemini (Free AI Studio key)',
    url: 'https://generativelanguage.googleapis.com/v1beta/openai/chat/completions',
    model: 'gemini-helium'
  },
  groq: {
    label: 'Groq Cloud (Free key)',
    url: 'https://api.groq.com/openai/v1/chat/completions',
    model: 'openai/gpt-oss-120b'
  },
  openrouter: {
    label: 'OpenRouter (:free models)',
    url: 'https://openrouter.ai/api/v1/chat/completions',
    model: 'meta-llama/llama-3.3-70b-instruct:free'
  }
});

export function createCooldownTracker({ rateLimitMs = 60_000, errorMs = 25_000 } = {}) {
  const states = new Map();

  function ensure(id) {
    if (!states.has(id)) {
      states.set(id, {
        status: 'ready',
        cooldownUntil: 0,
        lastError: '',
        lastLatencyMs: null,
        lastUsedAt: 0,
        hits: 0,
        failures: 0
      });
    }
    return states.get(id);
  }

  function parseRetryAfter(response) {
    const raw = response?.headers?.get?.('retry-after');
    if (!raw) return 0;
    const secs = Number(raw);
    if (Number.isFinite(secs) && secs > 0) return Math.min(secs * 1000, 180_000);
    const ts = Date.parse(raw);
    if (Number.isFinite(ts)) return Math.min(Math.max(ts - Date.now(), 5_000), 180_000);
    return 0;
  }

  return {
    isCoolingDown(id, now = Date.now()) {
      const entry = ensure(id);
      if (entry.cooldownUntil > now) return true;
      if (entry.cooldownUntil > 0 && entry.cooldownUntil <= now) {
        entry.cooldownUntil = 0;
        entry.status = 'ready';
      }
      return false;
    },
    markRateLimited(id, response = null, now = Date.now()) {
      const entry = ensure(id);
      const wait = parseRetryAfter(response) || rateLimitMs;
      entry.status = 'cooldown';
      entry.cooldownUntil = now + wait;
      entry.lastError = 'Rate limit reached';
      entry.failures += 1;
      return wait;
    },
    markFailed(id, message = 'Unavailable', now = Date.now()) {
      const entry = ensure(id);
      entry.status = 'cooldown';
      entry.cooldownUntil = now + errorMs;
      entry.lastError = String(message).slice(0, 80);
      entry.failures += 1;
    },
    markSuccess(id, latencyMs = null, now = Date.now()) {
      const entry = ensure(id);
      entry.status = 'ready';
      entry.cooldownUntil = 0;
      entry.lastError = '';
      entry.lastLatencyMs = latencyMs;
      entry.lastUsedAt = now;
      entry.hits += 1;
    },
    reset() {
      states.clear();
    },
    snapshot(models = FREE_AI_MODELS, now = Date.now()) {
      return models.map(model => {
        const entry = ensure(model.id);
        const cooling = entry.cooldownUntil > now;
        return {
          id: model.id,
          name: model.name,
          provider: model.provider,
          model: model.model,
          status: cooling ? 'cooldown' : entry.status,
          retryInSec: cooling ? Math.ceil((entry.cooldownUntil - now) / 1000) : 0,
          lastError: cooling ? entry.lastError : '',
          lastLatencyMs: entry.lastLatencyMs,
          hits: entry.hits,
          lastUsedAt: entry.lastUsedAt
        };
      });
    },
    orderModels(models = FREE_AI_MODELS, now = Date.now()) {
      const ready = [];
      const cooling = [];
      for (const model of models) {
        if (this.isCoolingDown(model.id, now)) cooling.push(model);
        else ready.push(model);
      }
      cooling.sort((a, b) => ensure(a.id).cooldownUntil - ensure(b.id).cooldownUntil);
      return { ready, cooling };
    }
  };
}
