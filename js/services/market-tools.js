// Adapted from the supplied Nexus Terminal Pro risk planner and ZAR calculator.
export function planRisk(balance, riskPercent, entry, stop, targets, leverage = 1) {
  const values = [balance, riskPercent, entry, stop, leverage, ...targets];
  if (!values.every(Number.isFinite) || balance <= 0 || riskPercent <= 0 || riskPercent > 100 || entry <= 0 || stop <= 0 || entry === stop || leverage < 1 || targets.some(t => t <= 0 || (t-entry)*(entry-stop) <= 0)) return null;
  const loss = balance * riskPercent / 100;
  const quantity = loss / Math.abs(entry-stop);
  return { loss, quantity, notional: quantity*entry, margin: quantity*entry/leverage, rewards: targets.map(t => ({ profit: quantity*Math.abs(t-entry), ratio: Math.abs(t-entry)/Math.abs(entry-stop) })) };
}
export function zarSpread(usdPrice, usdZar, localPrice, feePercent) {
  if (![usdPrice, usdZar, localPrice, feePercent].every(Number.isFinite) || usdPrice <= 0 || usdZar <= 0 || localPrice <= 0 || feePercent < 0) return null;
  const fair = usdPrice*usdZar;
  const gross = (localPrice-fair)/fair*100;
  return { fair, gross, net: gross-feePercent };
}
export function mountMarketTools(view) {
  const section = document.createElement('section');
  section.className = 'dashboard-panel stack';
  section.innerHTML = `<h2>Market calculators</h2><p>Educational estimates in a single currency. Fees and slippage can change outcomes.</p>
  <form><h3>Risk planner</h3>${[['Balance',10000],['Risk %',1],['Entry',100],['Stop',95],['Target 1',105],['Target 2',110],['Target 3',115],['Leverage',1]].map(([label,value]) => `<label>${label} <input type="number" step="any" min="0" required value="${value}"></label> `).join('')}<output aria-live="polite"></output></form>
  <form><h3>ZAR price spread</h3>${[['USD price',100],['USD/ZAR rate',18],['Local ZAR price',1850],['Estimated fees %',1]].map(([label,value]) => `<label>${label} <input type="number" step="any" min="0" required value="${value}"></label> `).join('')}<output aria-live="polite"></output></form>`;
  view.append(section);
  const [risk, spread] = section.querySelectorAll('form');
  const update = () => {
    const nums = form => [...form.querySelectorAll('input')].map(i => i.value === '' ? NaN : Number(i.value));
    const [b,p,e,s,...rest] = nums(risk);
    const r = planRisk(b,p,e,s,rest.slice(0,3),rest[3]);
    risk.querySelector('output').textContent = r ? ` Max loss ${r.loss.toFixed(2)} · Quantity ${r.quantity.toFixed(4)} · Margin ${r.margin.toFixed(2)} · ${r.rewards.map(x => x.ratio.toFixed(2)+'R').join(' / ')}` : ' Check entry, stop, targets and risk inputs.';
    const z = zarSpread(...nums(spread));
    spread.querySelector('output').textContent = z ? ` Fair R${z.fair.toFixed(2)} · Gross ${z.gross.toFixed(2)}% · After estimated fees ${z.net.toFixed(2)}%` : ' Check prices and fees.';
  };
  section.addEventListener('input',update);
  section.addEventListener('submit',e=>e.preventDefault());
  update();
}
