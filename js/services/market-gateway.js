export const MARKET_GATEWAY = 'https://eactzitcqdpthhzyzyec.supabase.co/functions/v1/market-data';

export function useHostedMarketGateway() {
  return typeof location !== 'undefined' && !['localhost', '127.0.0.1', '[::1]'].includes(location.hostname);
}

export async function marketGateway(kind, symbol = '') {
  const url = new URL(MARKET_GATEWAY);
  url.searchParams.set('kind', kind);
  if (symbol) url.searchParams.set('symbol', symbol);
  const response = await fetch(url, { signal: AbortSignal.timeout(25000), headers: { Accept: 'application/json' } });
  const data = await response.json();
  if (!response.ok) throw new Error(data.error || 'Market service is unavailable.');
  return data;
}
