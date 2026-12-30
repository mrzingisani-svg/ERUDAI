export const TUTOR_WEB_URL = 'https://eactzitcqdpthhzyzyec.supabase.co/functions/v1/tutor-web';

export async function hostedTutorStatus() {
  try {
    const r = await fetch(TUTOR_WEB_URL, { signal: AbortSignal.timeout(6000) });
    return r.ok ? await r.json() : {};
  } catch { return {}; }
}

export async function hostedTutorRequest(input, signal) {
  const timeout = AbortSignal.timeout(65000);
  const combined = signal && typeof AbortSignal.any === 'function' ? AbortSignal.any([signal, timeout]) : signal || timeout;
  const r = await fetch(TUTOR_WEB_URL, { method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(input), signal: combined });
  const data = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(data.error || 'Tutor service is temporarily unavailable.');
  return data;
}

export async function hostedTregSearch(question, signal) {
  const data = await hostedTutorRequest({ action: 'search', prompt: question }, signal);
  const lines = (data.sources || []).map(s => '- [' + s.title.replace(/[\[\]\r\n]/g, '') + '](' + s.url + ')' +
    (s.snippet ? ': ' + s.snippet : ''));
  return { answer: 'Web sources\n\n' + lines.join('\n'), sources: data.sources, provider: 'treg', modelName: 'Treg Web Search (free)' };
}
