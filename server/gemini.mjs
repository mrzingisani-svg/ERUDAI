export const GEMINI_FLASH_MODELS = ['gemini-3.5-flash-lite', 'gemini-flash-lite-latest', 'gemini-2.5-flash'];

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

export async function askGemini({
  prompt,
  system = '',
  geminiApiKey,
  geminiFetch = fetch,
  timeoutMs = 20_000
} = {}) {
  const key = readGeminiApiKey(geminiApiKey);
  if (!key) {
    const error = new Error(geminiMissingMessage());
    error.status = 503;
    throw error;
  }
  const body = {
    contents: [{ role: 'user', parts: [{ text: String(prompt || '').slice(0, 4000) }] }],
    generationConfig: { maxOutputTokens: 900, temperature: 0.4 }
  };
  if (system) body.systemInstruction = { parts: [{ text: system }] };

  let lastError = null;
  for (const model of GEMINI_FLASH_MODELS) {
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
        lastError = new Error(`Gemini HTTP ${response.status}`);
        continue;
      }
      const payload = await response.json();
      const answer = extractText(payload);
      if (answer) return { answer, model, provider: 'gemini' };
      lastError = new Error('Gemini returned an empty answer');
    } catch (error) {
      lastError = error;
    }
  }
  const error = new Error(lastError?.message || 'Gemini could not answer just now.');
  error.status = 502;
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
