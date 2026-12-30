export const TREG_RESEARCH_URL = 'https://eactzitcqdpthhzyzyec.supabase.co/functions/v1/treg-research';

export async function hostedTregConfigured() {
  try {
    const response = await fetch(TREG_RESEARCH_URL, { signal: AbortSignal.timeout(6000) });
    return response.ok && (await response.json()).configured === true;
  } catch {
    return false;
  }
}

export async function askHostedTreg(question, signal) {
  const timeout = AbortSignal.timeout(35000);
  const combined = signal && typeof AbortSignal.any === 'function' ? AbortSignal.any([signal, timeout]) : signal || timeout;
  const response = await fetch(TREG_RESEARCH_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
    body: JSON.stringify({ question: String(question || '').slice(0, 1200) }),
    signal: combined
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok || !data.answer) throw new Error(data.error || 'Treg research is temporarily unavailable.');
  return data;
}
