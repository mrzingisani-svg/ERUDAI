export function futureValue(principal,monthly,annual,years) {
 const r=annual/100/12,n=Math.round(years*12);
 return r===0?principal+monthly*n:principal*Math.pow(1+r,n)+monthly*(Math.pow(1+r,n)-1)/r;
}
export function moneyLabMarkup() {
 return '<section class="dashboard-panel stack money-lab"><p class="chip">Interactive lab</p><h2>Money simulator</h2><p>Explore a hypothetical savings plan. Adjust the numbers to see how compounding and inflation affect purchasing power.</p>'+
 '<div class="lab-controls">'+
 [['principal','Starting amount (R)',0,100000,500,5000],['monthly','Monthly deposit (R)',0,10000,100,500],['rate','Annual interest (%)',0,20,0.5,6],['years','Years',1,40,1,10],['inflation','Annual inflation (%)',0,15,0.5,4]].map(([id,label,min,max,step,value])=>'<label>'+label+' <output data-value="'+id+'"></output><input type="range" data-lab="'+id+'" min="'+min+'" max="'+max+'" step="'+step+'" value="'+value+'"></label>').join('')+
 '</div><div class="lab-results" aria-live="polite"><p>Deposits <strong id="lab-deposits"></strong></p><p>Future balance <strong id="lab-balance"></strong></p><p>In today’s rand <strong id="lab-real"></strong></p></div>'+
 '<p class="muted">Assumes a constant nominal rate compounded monthly and deposits at month end. Inflation is constant. Taxes and fees are excluded. Actual returns can differ.</p>'+
 '<details><summary>DIY activity</summary><p>Set monthly deposits to zero. Compare 5 and 10 years at the same rate. Then raise inflation and explain why the balance in today’s rand changes.</p></details></section>';
}
export function bindMoneyLab(view) {
 const inputs=[...view.querySelectorAll('[data-lab]')];if(!inputs.length)return;
 const currency=n=>'R'+Math.round(n).toLocaleString('en-ZA');
 function update(){
  const v=Object.fromEntries(inputs.map(i=>[i.dataset.lab,Number(i.value)]));
  for(const i of inputs){const id=i.dataset.lab;view.querySelector('[data-value="'+id+'"]').textContent=['principal','monthly'].includes(id)?currency(v[id]):v[id]+(id==='years'?'':'%');}
  const balance=futureValue(v.principal,v.monthly,v.rate,v.years);
  view.querySelector('#lab-deposits').textContent=currency(v.principal+v.monthly*v.years*12);
  view.querySelector('#lab-balance').textContent=currency(balance);
  view.querySelector('#lab-real').textContent=currency(balance/Math.pow(1+v.inflation/100,v.years));
 }
 inputs.forEach(i=>i.addEventListener('input',update));update();
}
export function budgetLabMarkup() {
 return '<section class="dashboard-panel stack money-lab"><p class="chip">DIY exercise</p><h2>Monthly budget planner</h2><p>Enter example amounts in rand to see what remains after essential and flexible expenses.</p>'+
 '<div class="lab-controls">'+[['income','Income',6000],['needs','Essentials',3200],['wants','Extras',1200],['saving','Savings goal',800]].map(([id,label,n])=>'<label>'+label+' (R)<input type="number" min="0" max="100000000" step="1" data-budget="'+id+'" value="'+n+'"></label>').join('')+
 '</div><p aria-live="polite">Remaining after plan <strong id="budget-left"></strong></p><details><summary>Try this</summary><p>Reduce extras by R200. How does the remaining balance change? Try a month with lower income.</p></details></section>'+
 '<section class="dashboard-panel stack money-lab"><p class="chip">Hypothetical exercise</p><h2>Risk and loss calculator</h2><p>Explore how a fall in value affects a hypothetical amount. This is a learning example.</p>'+
 '<div class="lab-controls"><label>Starting value (R)<input type="number" min="0" max="100000000" value="10000" id="risk-start"></label><label>Fall in value (%)<input type="range" min="0" max="100" value="20" id="risk-fall"></label></div><p aria-live="polite" id="risk-result"></p>'+
 '<details><summary>Try this</summary><p>Compare a 10% fall and a 50% fall. Notice that recovering from a loss requires a larger percentage gain.</p></details></section>';
}
export function bindBudgetLab(view) {
 const inputs=[...view.querySelectorAll('[data-budget]')], result=view.querySelector('#budget-left');
 const currency=n=>'R'+Math.round(n).toLocaleString('en-ZA');
 const number=i=>Math.max(0,Math.min(100000000,Number(i?.value)||0));
 const update=()=>{const v=Object.fromEntries(inputs.map(i=>[i.dataset.budget,number(i)]));if(result)result.textContent=currency(v.income-v.needs-v.wants-v.saving);};
 inputs.forEach(i=>i.addEventListener('input',update));if(inputs.length)update();
 const start=view.querySelector('#risk-start'),fall=view.querySelector('#risk-fall'),out=view.querySelector('#risk-result');
 if(!start||!fall||!out)return;
 const risk=()=>{const amount=number(start),pct=number(fall);out.textContent=pct+'% fall · Loss '+currency(amount*pct/100)+' · Remaining '+currency(amount*(1-pct/100));};
 start.addEventListener('input',risk);fall.addEventListener('input',risk);risk();
}
