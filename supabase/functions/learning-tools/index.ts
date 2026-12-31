const originSet = new Set(['https://erudai-learning-2cbfe.web.app','https://erudai-learning-2cbfe.firebaseapp.com','http://localhost:4173','http://127.0.0.1:4173']);
const tools: Record<string, {id:string; label:string; field:string; example:string; group:string}> = {
  web: {id:'treg.web.search',label:'Web search',field:'q',example:'financial literacy South Africa',group:'Research'},
  news: {id:'treg.web.search.news',label:'Recent news',field:'q',example:'South Africa economy',group:'Research'},
  extract: {id:'treg.web.extract',label:'Read a public page',field:'url',example:'https://www.resbank.co.za/',group:'Research'},
  company: {id:'treg.companies.enrich',label:'Company profile',field:'domain',example:'example.com',group:'Business'},
  stocks: {id:'treg.stocks.quote.live',label:'Stock quote',field:'symbol',example:'AAPL',group:'Markets'},
  trends: {id:'treg.google.keywords.trends',label:'Google interest trends',field:'keywords',example:'inflation',group:'Markets'},
  linkedin: {id:'treg.linkedin.search.posts',label:'LinkedIn public posts',field:'q',example:'financial education',group:'Social'},
  reddit: {id:'treg.reddit.search.posts',label:'Reddit public posts',field:'q',example:'personal finance',group:'Social'},
  threads: {id:'treg.threads.search.posts',label:'Threads public posts',field:'q',example:'economics education',group:'Social'},
  instagram: {id:'treg.instagram.hashtag.posts',label:'Instagram hashtag posts',field:'hashtag',example:'financialliteracy',group:'Social'},
  tiktok: {id:'treg.tiktok.search.videos',label:'TikTok public videos',field:'q',example:'financial literacy',group:'Social'},
  x: {id:'treg.x.search.posts',label:'X public posts',field:'q',example:'South Africa economy',group:'Social'},
  maps: {id:'treg.google.serp.maps',label:'Places and businesses',field:'q',example:'libraries Johannesburg',group:'Business'},
  youtube: {id:'treg.youtube.search.videos',label:'YouTube videos',field:'q',example:'compound interest explained',group:'Learning'}
};
Deno.serve(async (req:Request) => {
 const origin=req.headers.get('origin');
 const headers={'Access-Control-Allow-Origin':origin && originSet.has(origin)?origin:'https://erudai-learning-2cbfe.web.app','Access-Control-Allow-Methods':'GET, POST, OPTIONS','Access-Control-Allow-Headers':'content-type, apikey, authorization','Content-Type':'application/json','Cache-Control':'no-store','Vary':'Origin'};
 const reply=(status:number,data:unknown)=>new Response(JSON.stringify(data),{status,headers});
 if(origin && !originSet.has(origin)) return reply(403,{error:'Origin not allowed.'});
 if(req.method==='OPTIONS') return new Response(null,{status:204,headers});
 if(req.method==='GET') return reply(200,{tools:Object.entries(tools).map(([key,t])=>({key,...t})),limits:{monthly:10000,daily:350,perConnectionDaily:30}});
 if(req.method!=='POST') return reply(405,{error:'Method not allowed.'});
 try {
  const raw=await req.text(); if(raw.length>1500) return reply(413,{error:'Request too large.'});
  let input:any; try {input=JSON.parse(raw);} catch {return reply(400,{error:'Invalid JSON.'});}
  const base=Deno.env.get('SUPABASE_URL'), key=Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
  if(!base || !key) throw new Error('configuration');
  const rpc=async(name:string,args:unknown={})=>{
   const r=await fetch(base+'/rest/v1/rpc/'+name,{method:'POST',headers:{apikey:key,Authorization:'Bearer '+key,'Content-Type':'application/json'},body:JSON.stringify(args),signal:AbortSignal.timeout(8000)});
   if(!r.ok) throw new Error('database'); return await r.json();
  };
  const ip=(req.headers.get('x-forwarded-for')||req.headers.get('x-real-ip')||'unknown').split(',')[0].trim();
  const hash=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(ip+':'+key));
  const client=Array.from(new Uint8Array(hash)).map(b=>b.toString(16).padStart(2,'0')).join('');
  if(input.action==='catalog') {
   const q=typeof input.value==='string'?input.value.trim().slice(0,100):'';
   if(!q) return reply(400,{error:'Enter a catalog search.'});
   const r=await fetch('https://treg.to/catalog/search?q='+encodeURIComponent(q)+'&limit=15',{signal:AbortSignal.timeout(10000)});
   if(!r.ok) return reply(502,{error:'Catalog unavailable.'});
   const data=await r.json();
   return reply(200,{results:(data.results||[]).map((x:any)=>({id:x.id,name:x.name,summary:x.summary,domain:x.domain,price:x.cost?.usd,method:x.method}))});
  }
  const t=tools[String(input.tool||'')]; const value=typeof input.value==='string'?input.value.trim():'';
  if(!t || !value || value.length>300) return reply(400,{error:'Choose a tool and enter a short search.'});
  if(t.field==='symbol' && !/^[A-Z0-9.^-]{1,12}$/i.test(value)) return reply(400,{error:'Enter a valid ticker.'});
  if(t.field==='domain' && !/^(?:[a-z0-9-]+\.)+[a-z]{2,}$/i.test(value)) return reply(400,{error:'Enter a domain without a path.'});
  if(t.field==='url') {
   let u:URL; try {u=new URL(value);} catch {return reply(400,{error:'Enter a public HTTPS URL.'});}
   const hosts=['resbank.co.za','sars.gov.za','worldbank.org','imf.org','oecd.org','khanacademy.org','wikipedia.org','wikimedia.org','gov.za','statssa.gov.za','investor.gov','fsca.co.za'];
   if(u.protocol!=='https:' || u.username || u.password || u.port || !hosts.some(h=>u.hostname===h || u.hostname.endsWith('.'+h))) return reply(400,{error:'Use a public educational or official source such as resbank.co.za.'});
  }
  const token=await rpc('manci_treg_secret');
  if(!token) return reply(503,{error:'Treg is not configured.'});
  if(!await rpc('manci_claim_usage',{p_service:'treg',p_client:client,p_endpoint:t.id})) return reply(429,{error:'The shared or connection usage limit was reached. Try again later.'});
  const body:Record<string,unknown>={[t.field]:t.field==='keywords'?[value]:value};
  const r=await fetch('https://treg.to/call/'+t.id+':free',{method:'POST',headers:{'Content-Type':'application/json','X-Treg-Token':token,'X-Treg-Route-Max-Cost':'0.01'},body:JSON.stringify(body),signal:AbortSignal.timeout(25000)});
  if(!r.ok) return reply(r.status===402||r.status===429?429:502,{error:r.status===402||r.status===429?'Free capacity is exhausted. Try again later.':'This provider is temporarily unavailable.'});
  const result=await r.json();
  return reply(200,{tool:t.label,result:JSON.stringify(result).length>65000?null:result,notice:'Public source data may be incomplete or delayed.'});
 } catch {return reply(502,{error:'Research service is temporarily unavailable.'});}
});