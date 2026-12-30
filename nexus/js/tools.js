import { computeRSI } from './charts.js';

export function calcRiskPlan() {
  const bal = +document.getElementById('rcBal').value || 0;
  const pct = +document.getElementById('rcPct').value || 1;
  const entry = +document.getElementById('rcEntry').value || 1;
  const sl = +document.getElementById('rcSL').value || 0;
  const tp = +document.getElementById('rcTP').value || 0;
  const lev = Math.max(1, +document.getElementById('rcLev').value || 1);

  const isLong = entry > sl;
  const stopDist = Math.abs(entry - sl) || 0.0001;
  const rewDist = Math.abs(tp - entry);
  const maxLoss = bal * (pct / 100);
  const qty = maxLoss / stopDist;
  const notional = qty * entry;
  const margin = notional / lev;
  const maxWin = qty * rewDist;
  const rr = rewDist / stopDist;
  const liq = isLong ? entry * (1 - 0.9 / lev) : entry * (1 + 0.9 / lev);

  document.getElementById('rcDir').textContent = isLong ? 'LONG ▲' : 'SHORT ▼';
  document.getElementById('rcDir').className = 'pill ' + (isLong ? 'green' : 'red');
  document.getElementById('rcLoss').textContent = '$' + maxLoss.toFixed(2);
  document.getElementById('rcWin').textContent = '$' + maxWin.toFixed(2);
  document.getElementById('rcSize').textContent = qty.toFixed(4);
  document.getElementById('rcNotional').textContent = `$${Math.round(notional).toLocaleString()} (Margin $${Math.round(margin).toLocaleString()})`;
  document.getElementById('rcRR').textContent = `1 : ${rr.toFixed(2)}`;
  document.getElementById('rcLiq').textContent = lev > 1 ? `Est Liq: $${liq.toFixed(2)}` : 'Spot (no liq)';

  const lW = (1 / (1 + rr)) * 100;
  document.getElementById('rcBar').innerHTML =
    `<div class="rr-loss" style="width:${lW.toFixed(1)}%">1R</div><div class="rr-gain" style="width:${(100 - lW).toFixed(1)}%">${rr.toFixed(1)}R</div>`;

  const dir = isLong ? 1 : -1;
  const tps = [1, 2, 3].map(r => {
    const p = entry + dir * stopDist * r;
    return `<div class="card" style="background:var(--bg-0);padding:7px;text-align:center">
      <div class="muted" style="font-size:10px">TP${r} (${r}R)</div>
      <div class="mono up" style="font-weight:800">$${p > 100 ? p.toFixed(1) : p.toFixed(4)}</div>
    </div>`;
  }).join('');
  document.getElementById('rcTargets').innerHTML = tps;
  document.getElementById('rcAdvice').textContent = margin > bal
    ? `⚠ Margin ($${Math.round(margin)}) exceeds equity — widen risk budget or stop distance.`
    : `Break-even win rate needed at final target: ${(100 / (1 + rr)).toFixed(1)}%. Scale out 33% at TP1/TP2/TP3 to lock profits.`;
}

export function calcDCA() {
  const start = +document.getElementById('dcaStart').value || 0;
  const mo = +document.getElementById('dcaMonthly').value || 0;
  const apy = (+document.getElementById('dcaRate').value || 0) / 100;
  const inf = (+document.getElementById('dcaInf').value || 0) / 100;
  const yrs = Math.max(1, Math.min(40, +document.getElementById('dcaYears').value || 12));

  const rMo = apy / 12;
  const nom = [start], real = [start], inv = [start];
  let b = start, contrib = start;
  for (let y = 1; y <= yrs; y++) {
    for (let m = 0; m < 12; m++) { b = b * (1 + rMo) + mo; contrib += mo; }
    nom.push(b);
    real.push(b / Math.pow(1 + inf, y));
    inv.push(contrib);
  }
  document.getElementById('dcaInv').textContent = '$' + Math.round(contrib).toLocaleString();
  document.getElementById('dcaNom').textContent = '$' + Math.round(b).toLocaleString();
  document.getElementById('dcaReal').textContent = '$' + Math.round(real.at(-1)).toLocaleString();

  const W = 640, H = 245, pL = 56, pR = 18, pT = 18, pB = 26;
  const maxV = Math.max(...nom, 1);
  const x = i => pL + (i / yrs) * (W - pL - pR);
  const y = v => H - pB - (v / maxV) * (H - pT - pB);
  const line = arr => arr.map((v, i) => `${i === 0 ? 'M' : 'L'}${x(i).toFixed(1)},${y(v).toFixed(1)}`).join(' ');
  let grid = '';
  for (let g = 0; g <= 4; g++) {
    const gv = (maxV * g) / 4, gy = y(gv);
    grid += `<line x1="${pL}" y1="${gy}" x2="${W - pR}" y2="${gy}" stroke="rgba(111,130,161,0.2)"/>
             <text x="${pL - 6}" y="${gy + 4}" text-anchor="end" fill="#6f82a1" font-size="10" font-family="monospace">$${Math.round(gv / 1000)}k</text>`;
  }
  document.getElementById('dcaSvg').innerHTML = `
    ${grid}
    <path d="${line(nom)} L${x(yrs)},${H - pB} L${pL},${H - pB} Z" fill="rgba(56,189,248,0.16)"/>
    <path d="${line(nom)}" fill="none" stroke="#38bdf8" stroke-width="2.4"/>
    <path d="${line(real)}" fill="none" stroke="#00d68f" stroke-width="2"/>
    <path d="${line(inv)}" fill="none" stroke="#f59e0b" stroke-width="1.6" stroke-dasharray="5,4"/>
    <text x="${pL + 10}" y="${pT + 10}" fill="#38bdf8" font-size="10.5" font-weight="700">● Nominal</text>
    <text x="${pL + 82}" y="${pT + 10}" fill="#00d68f" font-size="10.5" font-weight="700">● Inflation-Adjusted</text>
    <text x="${pL + 218}" y="${pT + 10}" fill="#f59e0b" font-size="10.5" font-weight="700">-- Contributed</text>`;
}

export function calcZarArb(usdZarRate, btcUsd) {
  const globalUsd = +document.getElementById('arbGlobal').value || btcUsd;
  const localZar = +document.getElementById('arbLocal').value || 0;
  const feePct = +document.getElementById('arbFee').value || 0;
  const out = document.getElementById('arbOut');
  if (!localZar) {
    out.innerHTML = `<span class="muted">Implied fair ZAR price: <strong class="mono">R${Math.round(globalUsd * usdZarRate).toLocaleString()}</strong> (at R${usdZarRate.toFixed(4)}/USD). Enter a local exchange ask/bid above.</span>`;
    return;
  }
  const fairZar = globalUsd * usdZarRate;
  const grossPct = ((localZar - fairZar) / fairZar) * 100;
  const netPct = grossPct - feePct;
  out.innerHTML = `
    <div class="flex between"><span>Global Fair ZAR:</span><strong class="mono">R${Math.round(fairZar).toLocaleString()}</strong></div>
    <div class="flex between"><span>Gross Premium:</span><strong class="mono ${grossPct >= 0 ? 'up' : 'down'}">${grossPct >= 0 ? '+' : ''}${grossPct.toFixed(2)}%</strong></div>
    <div class="flex between" style="margin-top:4px;padding-top:4px;border-top:1px solid var(--border)">
      <span>Net After ${feePct}% Fees:</span>
      <strong class="mono ${netPct > 0 ? 'up' : 'down'}" style="font-size:15px">${netPct >= 0 ? '+' : ''}${netPct.toFixed(2)}%</strong>
    </div>
    <div class="muted" style="font-size:11px;margin-top:5px">${netPct > 0.25 ? '✅ Positive net arbitrage window detected (verify transfer time & liquidity).' : 'ℹ️ Spread does not clear estimated wire/FX fees.'}</div>`;
}

export function renderEquityCurve(svgEl, curve) {
  if (!svgEl || !curve?.length) return;
  const pts = curve.length === 1 ? [curve[0], curve[0]] : curve;
  const vals = pts.map(p => p.v);
  const min = Math.min(...vals) * 0.995, max = Math.max(...vals) * 1.005, rng = max - min || 1;
  const W = 600, H = 130, pL = 52, pR = 14, pT = 12, pB = 18;
  const x = i => pL + (i / (pts.length - 1)) * (W - pL - pR);
  const y = v => H - pB - ((v - min) / rng) * (H - pT - pB);
  const d = pts.map((p, i) => `${i === 0 ? 'M' : 'L'}${x(i).toFixed(1)},${y(p.v).toFixed(1)}`).join(' ');
  const up = vals.at(-1) >= vals[0];
  const col = up ? '#00d68f' : '#ff4d6d';
  svgEl.innerHTML = `
    <path d="${d} L${x(pts.length - 1)},${H - pB} L${pL},${H - pB} Z" fill="${up ? 'rgba(0,214,143,0.16)' : 'rgba(255,77,109,0.16)'}"/>
    <path d="${d}" fill="none" stroke="${col}" stroke-width="2.2"/>
    <text x="${pL - 6}" y="${pT + 8}" text-anchor="end" fill="#6f82a1" font-size="9.5" font-family="monospace">$${Math.round(max).toLocaleString()}</text>
    <text x="${pL - 6}" y="${H - pB}" text-anchor="end" fill="#6f82a1" font-size="9.5" font-family="monospace">$${Math.round(min).toLocaleString()}</text>`;
}

export function renderDonut(svgEl, legendEl, slices) {
  const total = slices.reduce((s, x) => s + x.val, 0) || 1;
  let acc = 0; const r = 74, circ = 2 * Math.PI * r;
  svgEl.innerHTML = slices.map(s => {
    const len = (s.val / total) * circ, off = -acc * circ;
    acc += s.val / total;
    return `<circle cx="110" cy="110" r="${r}" fill="none" stroke="${s.col}" stroke-width="26" stroke-dasharray="${len} ${circ}" stroke-dashoffset="${off}" transform="rotate(-90 110 110)"/>`;
  }).join('') + `<text x="110" y="106" text-anchor="middle" fill="#6f82a1" font-size="11">EQUITY</text>
    <text x="110" y="126" text-anchor="middle" fill="var(--text-0)" font-size="16" font-weight="800" font-family="monospace">$${Math.round(total).toLocaleString()}</text>`;
  legendEl.innerHTML = slices.map(s =>
    `<div class="flex between" style="padding:2px 0"><span class="flex gap-2"><span style="width:9px;height:9px;border-radius:2px;background:${s.col}"></span>${s.label}</span><span class="mono">${((s.val / total) * 100).toFixed(1)}%</span></div>`
  ).join('');
}

export function exportJournalCSV(history) {
  const headers = ['Time','Action','Symbol','Side','Qty','Price','PnL'];
  const rows = history.map(h => [h.time, h.action, h.sym, h.side, h.qty.toFixed(6), h.price.toFixed(4), (h.pnl || 0).toFixed(2)]);
  const csv = [headers, ...rows].map(r => r.join(',')).join('\n');
  const blob = new Blob([csv], { type: 'text/csv' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = `nexus-trade-journal-${new Date().toISOString().slice(0, 10)}.csv`;
  a.click(); URL.revokeObjectURL(url);
}

export function renderScreener(tbody, assets, fmtAssetPrice, onTrade) {
  tbody.innerHTML = assets.map(a => {
    const rsi = a.spark?.length > 15 ? computeRSI(a.spark, 14).at(-1) : 50;
    const vol = (Math.abs(a.chg) * 1.3 + 0.7).toFixed(2);
    const bias = rsi > 68 ? ['Overbought','red'] : rsi < 32 ? ['Oversold','green'] : a.chg > 2 ? ['Strong Buy','green'] : a.chg > 0 ? ['Bullish','green'] : a.chg < -1.5 ? ['Bearish','red'] : ['Neutral','amber'];
    return `<tr>
      <td><strong>${a.sym}</strong> <span class="muted">${a.name}</span></td>
      <td><span class="pill">${a.cat.toUpperCase()}</span></td>
      <td class="mono">${fmtAssetPrice(a)}</td>
      <td class="mono ${a.chg >= 0 ? 'up' : 'down'}">${a.chg >= 0 ? '+' : ''}${a.chg.toFixed(2)}%</td>
      <td class="mono" style="font-weight:700;color:${rsi > 65 ? 'var(--red)' : rsi < 35 ? 'var(--green)' : 'var(--text-0)'}">${rsi.toFixed(1)}</td>
      <td class="mono muted">${vol}%</td>
      <td><span class="pill ${bias[1]}">${bias[0]}</span></td>
      <td><button class="btn sm ghost" data-tr="${a.sym}">Chart</button></td>
    </tr>`;
  }).join('');
  tbody.querySelectorAll('[data-tr]').forEach(b => b.addEventListener('click', () => onTrade(b.dataset.tr)));
}
