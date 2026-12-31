async function serviceRpc(name:string,args:unknown={}) {
 const base=Deno.env.get('SUPABASE_URL'), key=Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
 if(!base||!key) throw new Error('Configuration unavailable');
 const r=await fetch(base+'/rest/v1/rpc/'+name,{method:'POST',headers:{apikey:key,Authorization:'Bearer '+key,'Content-Type':'application/json'},body:JSON.stringify(args),signal:AbortSignal.timeout(8000)});
 if(!r.ok)throw new Error('Configuration unavailable');return await r.json();
}
async function claimUsage(req:Request,service:string,endpoint:string) {
 const ip=(req.headers.get('x-forwarded-for')||req.headers.get('x-real-ip')||'unknown').split(',')[0].trim();
 const hash=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(ip+':'+(Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')||'')));
 const client=Array.from(new Uint8Array(hash)).map(b=>b.toString(16).padStart(2,'0')).join('');
 return serviceRpc('manci_claim_usage',{p_service:service,p_client:client,p_endpoint:endpoint});
}
import { loadNews } from './news.ts';
import { loadCandles } from './indicators.mjs';

const headers = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, OPTIONS',
  'Access-Control-Allow-Headers': 'content-type, apikey, authorization',
  'Cache-Control': 'no-store',
  'Content-Type': 'application/json; charset=utf-8',
  'X-Content-Type-Options': 'nosniff'
};
const symbols = new Set(['AAPL', 'MSFT', 'GOOGL', 'NVDA', 'SPY']);
const coins = [
  ['bitcoin','Bitcoin','BTC'], ['ethereum','Ethereum','ETH'],
  ['solana','Solana','SOL'], ['binancecoin','BNB','BNB'], ['ripple','XRP','XRP']
];
function reply(status: number, body: unknown) {
  return new Response(JSON.stringify(body), { status, headers });
}
async function getJson(url: string) {
  const r = await fetch(url, { headers: { Accept: 'application/json' }, signal: AbortSignal.timeout(8000) });
  if (!r.ok) throw new Error('Upstream unavailable');
  return r.json();
}
async function rpc(name: string, body: unknown = {}) {
  const base = Deno.env.get('SUPABASE_URL');
  const key = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
  if (!base || !key) throw new Error('Service configuration unavailable');
  const r = await fetch(base + '/rest/v1/rpc/' + name, {
    method: 'POST', headers: { apikey: key, Authorization: 'Bearer ' + key, 'Content-Type': 'application/json' },
    body: JSON.stringify(body), signal: AbortSignal.timeout(8000)
  });
  if (!r.ok) throw new Error('Service database unavailable');
  const text = await r.text();
  return text ? JSON.parse(text) : null;
}
async function overview() {
  const indicators: Record<string, unknown>[] = [];
  const tasks = await Promise.allSettled([
    getJson('https://api.frankfurter.app/latest?from=USD&to=ZAR,EUR,GBP'),
    getJson('https://api.coingecko.com/api/v3/simple/price?ids=' + coins.map(c => c[0]).join(',') + '&vs_currencies=usd,zar&include_24hr_change=true&include_last_updated_at=true'),
    getJson('https://custom.resbank.co.za/SarbWebApi/WebIndicators/HomePageRates')
  ]);
  const fx = tasks[0].status === 'fulfilled' ? tasks[0].value : null;
  if (Number.isFinite(fx?.rates?.ZAR)) indicators.push({
    name: 'Rand per US Dollar', value: fx.rates.ZAR, date: fx.date || '', unit: 'Exchange rates',
    group: 'south-africa', change: null, direction: 'unknown', available: true,
    source: 'Frankfurter (ECB reference rates)', sourceUrl: 'https://frankfurter.dev/'
  });
  const crypto = tasks[1].status === 'fulfilled' ? tasks[1].value : {};
  for (const [id, name, symbol] of coins) {
    const row = crypto?.[id];
    if (!Number.isFinite(row?.usd)) continue;
    const change = Number.isFinite(row.usd_24h_change) ? row.usd_24h_change : null;
    indicators.push({
      name: name + ' (' + symbol + ')', value: row.usd,
      zar: Number.isFinite(row.zar) ? row.zar : null,
      date: Number.isFinite(row.last_updated_at) ? new Date(row.last_updated_at * 1000).toISOString().slice(0,10) : '',
      unit: 'USD', group: 'crypto', change,
      direction: change == null ? 'unknown' : change > 0 ? 'up' : change < 0 ? 'down' : 'flat',
      available: true, source: 'CoinGecko', sourceUrl: 'https://www.coingecko.com/'
    });
  }
  const sarb = tasks[2].status === 'fulfilled' && Array.isArray(tasks[2].value) ? tasks[2].value : [];
  for (const name of ['SARB Policy Rate', 'Prime lending rate', 'CPI']) {
    const row = sarb.find((r: any) => r?.Name === name);
    if (!row || row.Value == null || !Number.isFinite(Number(row.Value))) continue;
    indicators.push({
      name, value: Number(row.Value), date: String(row.Date || '').slice(0,10),
      unit: row.SectionName || 'Published figure', group: 'south-africa', change: null,
      direction: Number(row.UpDown) > 0 ? 'up' : Number(row.UpDown) < 0 ? 'down' : 'flat',
      available: true, source: 'South African Reserve Bank',
      sourceUrl: 'https://www.resbank.co.za/en/home/what-we-do/statistics'
    });
  }
  return {
    available: indicators.length > 0, indicators, fetchedAt: new Date().toISOString(),
    notice: indicators.length ? 'Published figures from the sources shown. Values can be delayed. These figures are for learning and are not trading advice.' : 'Market sources are currently unavailable.',
    sources: Array.from(new Map(indicators.map((r: any) => [r.source, { name: r.source, url: r.sourceUrl }])).values())
  };
}
async function quote(symbol: string, request: Request) {
  const key = 'quote:' + symbol;
  const claim = await rpc('manci_market_claim', { p_key: key });
  if (claim.state === 'cached') return reply(200, { ...claim.payload, cached: true });
  if (claim.state !== 'claimed') return reply(429, { error: 'Quote capacity is temporarily limited. Try again later.' });
  const token = await rpc('manci_treg_secret');
  if (typeof token !== 'string' || !token) return reply(503, { error: 'Treg is not configured.' });
  if(!await claimUsage(request,'treg','stock-quote')) return reply(429,{error:'Usage limit reached.'});
  const r = await fetch('https://treg.to/call/treg.stocks.quote.live:free', {
    method: 'POST', headers: {
      'Content-Type': 'application/json', 'X-Treg-Token': token,
      'X-Treg-Route-Max-Cost': '0.01'
    },
    body: JSON.stringify({ symbol }), signal: AbortSignal.timeout(12000)
  });
  if (!r.ok) return reply(r.status === 402 || r.status === 429 ? 429 : 502, { error: 'Treg quote is unavailable. Try again later.' });
  const data = await r.json();
  const output = data?.output || data?.body?.output;
  if (typeof output?.price !== 'number' || !Number.isFinite(output.price) || output.price <= 0)
    return reply(502, { error: 'No valid quote was returned.' });
  const payload = {
    symbol, price: output.price, currency: 'USD', source: 'Treg stock quote',
    fetchedAt: new Date().toISOString(), notice: 'Quote may be delayed. For education only.'
  };
  await rpc('manci_market_finish', { p_key: key, p_payload: payload });
  return reply(200, payload);
}
Deno.serve(async (request: Request) => {
  if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers });
  if (request.method !== 'GET') return reply(405, { error: 'Method not allowed.' });
  const url = new URL(request.url);
  const kind = url.searchParams.get('kind') || 'overview';
  try {
    if (kind === 'news') return reply(200, await loadNews());
    if (kind === 'overview') return reply(200, await overview());
    if (kind === 'candles') {
      const symbol = url.searchParams.get('symbol') || 'BTCUSDT';
      if (!['BTCUSDT','ETHUSDT','SOLUSDT','BNBUSDT','XRPUSDT'].includes(symbol))
        return reply(400, { error: 'Unsupported symbol.' });
      return reply(200, await loadCandles(symbol));
    }
    if (kind === 'quote') {
      const symbol = (url.searchParams.get('symbol') || '').toUpperCase();
      if (!symbols.has(symbol)) return reply(400, { error: 'Unsupported symbol.' });
      return await quote(symbol,request);
    }
    return reply(400, { error: 'Unsupported request.' });
  } catch {
    return reply(502, { error: 'Market service is temporarily unavailable.' });
  }
});
