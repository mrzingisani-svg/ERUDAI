import { escapeHtml } from '../shared/dom.js';
const url='https://eactzitcqdpthhzyzyec.supabase.co/functions/v1/learning-tools';
export async function researchRequest(body, signal) {
 const r=await fetch(url,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body),signal:signal||AbortSignal.timeout(35000)});
 const data=await r.json(); if(!r.ok) throw new Error(data.error||'Research unavailable.'); return data;
}
const fallback=[ ['seo','Google search results','Research','freelance design services South Africa'],
 ['jobs','Job listings','Careers','data analyst South Africa'],['remote','Remote job categories','Careers','programming'],
 ['shopping','Product research','Business','wireless headphones'],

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
function catalogRunner(item, container) {
 const form=document.createElement('form');form.className='stack';
 const controls={};
 for(const [name,field] of Object.entries(item.fields)) {
  const label=document.createElement('label');label.textContent=name+(field.required?' (required)':' (optional)');
  const input=document.createElement('input');input.required=field.required;input.maxLength=500;input.placeholder=field.example||field.type;
  label.append(input);form.append(label);controls[name]=input;
 }
 const button=document.createElement('button');button.type='submit';button.className='primary-button';button.textContent='Run free query';
 const output=document.createElement('div');output.className='research-results';output.setAttribute('role','status');
 form.append(button);container.append(form,output);
 form.addEventListener('submit',async event=>{
  event.preventDefault();button.disabled=true;output.textContent='Searching…';
  const params=Object.fromEntries(Object.entries(controls).filter(([,input])=>input.value.trim()).map(([name,input])=>[name,input.value.trim()]));
  try {showResults(output,await researchRequest({action:'execute_catalog',id:item.id,params}));}
  catch(error){output.textContent=error.message;}finally{button.disabled=false;}
 });
}
export function researchMarkup() {
 return '<section class="dashboard-panel stack research-panel"><p class="chip">Research tools</p><h2>Explore published sources</h2><p>Search the web, public social posts, jobs, products, companies and market data. Searches use the shared free allowance and may be unavailable when it runs out.</p>'+
 '<form id="research-form" class="stack"><label>Tool<select id="research-tool">'+fallback.map(t=>'<option value="'+t.key+'">'+escapeHtml(t.group+' · '+t.label)+'</option>').join('')+'</select></label>'+
 '<label>Search or input<input id="research-value" required maxlength="300" value="financial literacy South Africa"></label><button class="primary-button" type="submit">Search sources</button></form>'+
 '<div id="research-results" role="status" class="research-results"></div>'+
 '<details><summary>Browse the full Treg catalog</summary><p>Catalog entries include paid and account-specific tools. Eligible read-only tools can run with the free allowance. Other tools may require a separate integration.</p>'+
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
   for(const item of data.results||[]){
    const card=document.createElement('article');card.className='research-result';
    const title=document.createElement('h4');title.textContent=item.name||item.id;card.append(title);
    const description=document.createElement('p');description.textContent=item.id+(item.price!=null?' · listed rate $'+item.price:'')+(item.summary?' · '+item.summary.slice(0,240):'');card.append(description);
    if(item.fields){const details=document.createElement('details'),summary=document.createElement('summary');summary.textContent='Run read-only free query';details.append(summary);catalogRunner(item,details);card.append(details);}
    else {const note=document.createElement('p');note.className='muted';note.textContent='Available for catalog reference. This tool needs a different integration.';card.append(note);}
    box.append(card);
   }
   if(!box.childElementCount)box.textContent='No matching tools.';
  }catch(err){box.textContent=err.message;}
 });
}
