export const GEMINI_FLASH_MODELS = ['gemini-helium', 'gemini-3.5-flash-lite', 'gemini-3.1-flash-lite'];

export function readGeminiApiKey(explicit) {
  const value = explicit == null ? process.env.GEMINI_API_KEY : explicit;
  return typeof value === 'string' ? value.trim() : '';
}

export function isGeminiConfigured(explicit) {
  return Boolean(readGeminiApiKey(explicit));
}

export function geminiMissingMessage({ staticHost = false } = {}) {
  return staticHost
    ? 'Gemini cannot answer on this host because Gemini runs only through the MANCI AI server with GEMINI_API_KEY.'
    : 'Gemini cannot answer because GEMINI_API_KEY is not set on the server.';
}

function extractText(payload) {
  const parts = payload?.candidates?.[0]?.content?.parts;
  if (Array.isArray(parts)) {
    const text = parts.map(part => part?.text || '').join('').trim();
    if (text) return text;
  }
  const openai = payload?.choices?.[0]?.message?.content;
  if (typeof openai === 'string' && openai.trim()) return openai.trim();
  return '';
}

function toGeminiContents(prompt, history = []) {
  const safeHistory = Array.isArray(history)
    ? history
      .slice(-8)
      .filter(item => item && (item.role === 'user' || item.role === 'assistant') && item.content)
      .map(item => ({
        role: item.role === 'assistant' ? 'model' : 'user',
        parts: [{ text: String(item.content).slice(0, 1200) }]
      }))
    : [];
  return [
    ...safeHistory,
    { role: 'user', parts: [{ text: String(prompt || '').slice(0, 8000) }] }
  ];
}

function safeUpstreamDetail(payload, key) {
  const raw = typeof payload?.error?.message === 'string' ? payload.error.message : '';
  if (!raw) return '';
  const cleaned = key ? raw.replaceAll(key, '[redacted]') : raw;
  return cleaned.replace(/\s+/g, ' ').trim().slice(0, 160);
}

export async function askGemini({
  prompt,
  system = '',
  history = [],
  maxOutputTokens = 900,
  temperature = 0.4,
  geminiApiKey,
  geminiFetch = fetch,
  timeoutMs = 20_000,
  models = GEMINI_FLASH_MODELS
} = {}) {
  const key = readGeminiApiKey(geminiApiKey);
  if (!key) {
    const error = new Error(geminiMissingMessage());
    error.status = 503;
    throw error;
  }
  const body = {
    contents: toGeminiContents(prompt, history),
    generationConfig: {
      maxOutputTokens: Math.max(64, Math.min(Number(maxOutputTokens) || 900, 4096)),
      temperature
    }
  };
  if (system) body.systemInstruction = { parts: [{ text: String(system) }] };

  const candidates = Array.isArray(models) && models.length ? models : GEMINI_FLASH_MODELS;
  let lastError = null;
  let lastStatus = 502;
  for (const model of candidates) {
    try {
      const response = await geminiFetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'x-goog-api-key': key
          },
          body: JSON.stringify(body),
          signal: AbortSignal.timeout(timeoutMs)
        }
      );
      if (!response.ok) {
        let detail = '';
        try { detail = safeUpstreamDetail(await response.json(), key); } catch { detail = ''; }
        lastStatus = response.status === 429 ? 429 : 502;
        lastError = new Error(detail ? `Gemini HTTP ${response.status}: ${detail}` : `Gemini HTTP ${response.status}`);
        // Stop immediately on auth / invalid key failures — retrying other models will not help.
        if (response.status === 401 || (response.status === 403 && /api.?key|permission|invalid/i.test(detail))) {
          break;
        }
        continue;
      }
      const payload = await response.json();
      const answer = extractText(payload);
      if (answer) return { answer, model, provider: 'gemini' };
      lastError = new Error('Gemini returned an empty answer');
    } catch (error) {
      const msg = key && error?.message ? String(error.message).replaceAll(key, '[redacted]') : (error?.message || 'Gemini request failed');
      lastError = new Error(msg);
    }
  }
  const error = new Error(lastError?.message || 'Gemini could not answer just now.');
  error.status = lastStatus;
  throw error;
}

export async function scoreHeadlineSentiment(titles, { geminiApiKey, geminiFetch } = {}) {
  if (!isGeminiConfigured(geminiApiKey) || !Array.isArray(titles) || !titles.length) return null;
  const clipped = titles.slice(0, 12).map((title, index) => `${index + 1}. ${String(title).slice(0, 180)}`);
  try {
    const result = await askGemini({
      geminiApiKey,
      geminiFetch,
      system: 'Classify each news headline as positive, neutral or negative for a school study bulletin. Return only JSON: {"items":[{"index":1,"sentiment":"neutral"}]}. Do not give financial advice.',
      prompt: clipped.join('\n')
    });
    const start = result.answer.indexOf('{');
    const end = result.answer.lastIndexOf('}');
    if (start < 0 || end <= start) return null;
    const parsed = JSON.parse(result.answer.slice(start, end + 1));
    const items = Array.isArray(parsed?.items) ? parsed.items : [];
    return items.map(item => ({
      index: Number(item.index),
      sentiment: ['positive', 'neutral', 'negative'].includes(item.sentiment) ? item.sentiment : 'neutral'
    }));
  } catch {
    return null;
  }
}
