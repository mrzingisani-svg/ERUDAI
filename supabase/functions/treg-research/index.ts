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
const allowedOrigins = new Set([
  'https://erudai-learning-2cbfe.web.app',
  'https://erudai-learning-2cbfe.firebaseapp.com',
  'http://localhost:4173', 'http://127.0.0.1:4173'
]);
function headers(origin: string | null) {
  return {
    'Access-Control-Allow-Origin': origin && allowedOrigins.has(origin) ? origin : 'https://erudai-learning-2cbfe.web.app',
    'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
    'Access-Control-Allow-Headers': 'content-type, apikey, authorization',
    'Vary': 'Origin', 'Cache-Control': 'no-store',
    'Content-Type': 'application/json; charset=utf-8', 'X-Content-Type-Options': 'nosniff'
  };
}
async function rpc(name: string) {
  const base = Deno.env.get('SUPABASE_URL');
  const key = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
  if (!base || !key) throw new Error('Configuration unavailable');
  const r = await fetch(base + '/rest/v1/rpc/' + name, {
    method: 'POST', headers: { apikey: key, Authorization: 'Bearer ' + key, 'Content-Type': 'application/json' },
    body: '{}', signal: AbortSignal.timeout(8000)
  });
  if (!r.ok) throw new Error('Configuration unavailable');
  const body = await r.text();
  return body ? JSON.parse(body) : null;
}
function sourcesFrom(rows: any) {
  if (!Array.isArray(rows)) return [];
  return rows.slice(0, 5).flatMap((row: any) => {
    try {
      const url = new URL(row?.url || row?.link || row?.source_url);
      if (!['https:', 'http:'].includes(url.protocol)) return [];
      return [{ title: String(row?.title || row?.name || url.hostname).slice(0, 140), url: url.href }];
    } catch { return []; }
  });
}
Deno.serve(async (request: Request) => {
  const origin = request.headers.get('origin');
  const h = headers(origin);
  const reply = (status: number, body: unknown) => new Response(JSON.stringify(body), { status, headers: h });
  if (origin && !allowedOrigins.has(origin)) return reply(403, { error: 'Origin not allowed.' });
  if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: h });
  if (!['GET', 'POST'].includes(request.method)) return reply(405, { error: 'Method not allowed.' });
  try {
    if (request.method === 'GET') return reply(200, { configured: Boolean(await rpc('manci_treg_secret')) });
    const raw = await request.text();
    if (raw.length > 6000) return reply(413, { error: 'Question is too long.' });
    let body;
    try { body = JSON.parse(raw); } catch { return reply(400, { error: 'Send a valid question.' }); }
    const question = typeof body?.question === 'string' ? body.question.trim().slice(0, 1200) : '';
    if (!question) return reply(400, { error: 'Enter a research question.' });
    const token = await rpc('manci_treg_secret');
    if (typeof token !== 'string' || !token) return reply(503, { error: 'Treg research is not configured.' });
    if (!await claimUsage(request,'treg','research'))
      return reply(429, { error: 'The shared Treg research limit has been reached. Try again later.' });
    const r = await fetch('https://treg.to/call/crawl4ai.web.answer:free?q=' + encodeURIComponent(question), {
      headers: { 'X-Treg-Token': token, 'X-Treg-Route-Max-Cost': '0.01', Accept: 'application/json' },
      signal: AbortSignal.timeout(25000)
    });
    if (r.status === 402 || r.status === 429) return reply(429, { error: 'Treg free research capacity is exhausted. Try again later.' });
    if (!r.ok) return reply(502, { error: 'Treg research could not be reached. Try again later.' });
    const payload = await r.json();
    const data = payload?.body || payload;
    const inner = data?.data || data;
    const rawAnswer = inner?.answer ?? data?.answer;
    const answer = typeof rawAnswer === 'string' ? rawAnswer : typeof rawAnswer?.text === 'string' ? rawAnswer.text : '';
    const sources = sourcesFrom(inner?.citations || inner?.sources || data?.citations || data?.sources || []);
    if (!answer.trim() || inner?.answered === false) return reply(404, { error: 'Treg found no answer for this question. Try a more specific question.' });
    const links = sources.map((s: any) => '- [' + s.title.replace(/[\[\]\r\n]/g, '') + '](' + s.url + ')').join('\n');
    return reply(200, {
      answer: (answer.trim() + (links ? '\n\nSources:\n' + links : '')).slice(0, 6000),
      sources, provider: 'treg', modelName: 'Treg Web Research (free)', fallbackUsed: false
    });
  } catch {
    return reply(502, { error: 'Treg research is temporarily unavailable. Try again later.' });
  }
});
