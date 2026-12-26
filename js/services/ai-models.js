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

export const BYO_PROVIDERS = Object.freeze({
  gemini: {
    label: 'Google Gemini (Free AI Studio key)',
    url: 'https://generativelanguage.googleapis.com/v1beta/openai/chat/completions',
    model: 'gemini-2.5-flash'
  },
  groq: {
    label: 'Groq Cloud (Free key)',
    url: 'https://api.groq.com/openai/v1/chat/completions',
    model: 'llama-3.3-70b-versatile'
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
