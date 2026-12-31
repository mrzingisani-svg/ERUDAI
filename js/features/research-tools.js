import { escapeHtml } from '../shared/dom.js';
const url='https://eactzitcqdpthhzyzyec.supabase.co/functions/v1/learning-tools';
export async function researchRequest(body, signal) {
 const r=await fetch(url,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body),signal:signal||AbortSignal.timeout(35000)});
 const data=await r.json(); if(!r.ok) throw new Error(data.error||'Research unavailable.'); return data;
}
const fallback=[
 ['web','Web search','Research','financial literacy South Africa'],['news','Recent news','Research','South Africa economy'],
 ['extract','Read a public page','Research','https://www.resbank.co.za/'],['company','Company profile','Business','example.com'],
 ['stocks','Stock quote','Markets','AAPL'],['trends','Google interest trends','Markets','inflation'],
 ['linkedin','LinkedIn public posts','Social','financial education'],['reddit','Reddit public posts','Social','personal finance'],
 ['threads','Threads public posts','Social','economics education'],['instagram','Instagram hashtag posts','Social','financialliteracy'],
 ['tiktok','TikTok public videos','Social','financial literacy'],['x','X public posts','Social','South Africa economy'],['maps','Places and businesses','Business','libraries Johannesburg'],
 ['youtube','YouTube videos','Learning','compound interest explained']
].map(([key,label,group,example])=>({key,label,group,example}));
function safeUrl(v) {try {const u=new URL(v);return ['https:','http:'].includes(u.protocol)?u.href:'';}catch{return '';}}
function findRows(value,depth=0) {
 if(!value || depth>5) return [];
 if(Array.isArray(value)) return value.filter(x=>x && typeof x==='object').slice(0,12);
 if(typeof value==='object') {
  for(const k of ['results','items','posts','videos','data','output','body','articles','rows']) {
   const rows=findRows(value[k],depth+1);if(rows.length) return rows;
  }
 }
 return [];
}
function showResults(el,data) {
 const rows=findRows(data.result);
 el.replaceChildren();
 for(const row of rows) {
  const title=row.title||row.name||row.text||row.full_text||row.description;
  if(typeof title!=='string') continue;
  const card=document.createElement('article');card.className='research-result';
  const h=document.createElement('h4');h.textContent=title.slice(0,180);card.append(h);
  const sn=row.snippet||row.description||row.text;
  if(typeof sn==='string' && sn!==title){const p=document.createElement('p');p.textContent=sn.slice(0,350);card.append(p);}
  const link=safeUrl(row.url||row.link||row.permalink);
  if(link){const a=document.createElement('a');a.href=link;a.target='_blank';a.rel='noopener noreferrer';a.textContent='Read source';card.append(a);}
  el.append(card);
 }
 const details=document.createElement('details'),summary=document.createElement('summary'),pre=document.createElement('pre');
 summary.textContent='View returned data';pre.textContent=JSON.stringify(data.result,null,2).slice(0,30000);details.append(summary,pre);el.append(details);
}
export function researchMarkup() {
 return '<section class="dashboard-panel stack research-panel"><p class="chip">Research tools</p><h2>Explore published sources</h2><p>Search the web, public social posts, companies and market data. Each search uses the shared free allowance.</p>'+
 '<form id="research-form" class="stack"><label>Tool<select id="research-tool">'+fallback.map(t=>'<option value="'+t.key+'">'+escapeHtml(t.group+' · '+t.label)+'</option>').join('')+'</select></label>'+
 '<label>Search or input<input id="research-value" required maxlength="300" value="financial literacy South Africa"></label><button class="primary-button" type="submit">Search sources</button></form>'+
 '<div id="research-results" role="status" class="research-results"></div>'+
 '<details><summary>Browse the full Treg catalog</summary><p>Catalog entries include paid and account-specific tools. The tools above run with the free allowance only.</p>'+
 '<form id="catalog-form" class="stack"><label>Find a capability<input id="catalog-value" required maxlength="100" placeholder="e.g. web search"></label><button class="outline-button">Browse catalog</button></form><div id="catalog-results" role="status"></div></details></section>';
}
export function bindResearch(view) {
 const form=view.querySelector('#research-form');if(!form)return;
 const select=view.querySelector('#research-tool'),input=view.querySelector('#research-value'),out=view.querySelector('#research-results');
 select.addEventListener('change',()=>{input.value=fallback.find(t=>t.key===select.value)?.example||'';out.replaceChildren();});
 form.addEventListener('submit',async e=>{
  e.preventDefault();const button=form.querySelector('button');button.disabled=true;out.textContent='Searching published sources…';
  try {const data=await researchRequest({tool:select.value,value:input.value});showResults(out,data);}
  catch(err){out.textContent=err.message;}finally{button.disabled=false;}
 });
 view.querySelector('#catalog-form')?.addEventListener('submit',async e=>{
  e.preventDefault();const box=view.querySelector('#catalog-results');box.textContent='Searching catalog…';
  try {const data=await researchRequest({action:'catalog',value:view.querySelector('#catalog-value').value});box.replaceChildren();
   for(const item of data.results||[]){const p=document.createElement('p');p.textContent=item.name+' · '+item.id+(item.price!=null?' · listed rate $'+item.price:'');box.append(p);}
   if(!box.childElementCount)box.textContent='No matching tools.';
  }catch(err){box.textContent=err.message;}
 });
}