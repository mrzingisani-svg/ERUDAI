// Indicators math
export function computeEMA(vals, period) {
  const k = 2 / (period + 1);
  let prev = vals[0];
  return vals.map((v, i) => (prev = i === 0 ? v : v * k + prev * (1 - k)));
}

export function computeSMA(vals, period) {
  const out = [];
  let sum = 0;
  for (let i = 0; i < vals.length; i++) {
    sum += vals[i];
    if (i >= period) sum -= vals[i - period];
    out.push(sum / Math.min(i + 1, period));
  }
  return out;
}

export function computeBB(vals, period = 20, mult = 2) {
  const mid = computeSMA(vals, period);
  const up = [], lo = [];
  for (let i = 0; i < vals.length; i++) {
    const start = Math.max(0, i - period + 1);
    const slice = vals.slice(start, i + 1);
    const mean = mid[i];
    const variance = slice.reduce((s, x) => s + (x - mean) ** 2, 0) / slice.length;
    const sd = Math.sqrt(variance);
    up.push(mean + mult * sd);
    lo.push(mean - mult * sd);
  }
  return { mid, up, lo };
}

export function computeRSI(closes, period = 14) {
  if (closes.length < period + 1) return closes.map(() => 50);
  const rsi = new Array(closes.length).fill(50);
  let g = 0, l = 0;
  for (let i = 1; i <= period; i++) {
    const d = closes[i] - closes[i - 1];
    if (d >= 0) g += d; else l -= d;
  }
  let ag = g / period, al = l / period;
  rsi[period] = al === 0 ? 100 : 100 - 100 / (1 + ag / al);
  for (let i = period + 1; i < closes.length; i++) {
    const d = closes[i] - closes[i - 1];
    ag = (ag * (period - 1) + (d > 0 ? d : 0)) / period;
    al = (al * (period - 1) + (d < 0 ? -d : 0)) / period;
    rsi[i] = al === 0 ? 100 : 100 - 100 / (1 + ag / al);
  }
  return rsi;
}

export function computeMACD(closes) {
  const ema12 = computeEMA(closes, 12);
  const ema26 = computeEMA(closes, 26);
  const macd = closes.map((_, i) => ema12[i] - ema26[i]);
  const signal = computeEMA(macd, 9);
  const hist = macd.map((m, i) => m - signal[i]);
  return { macd, signal, hist };
}

function loadDrawings(sym) {
  try { return JSON.parse(localStorage.getItem(`nx_draw_${sym}`) || '[]'); } catch { return []; }
}
function saveDrawings(sym, list) {
  try { localStorage.setItem(`nx_draw_${sym}`, JSON.stringify(list)); } catch {}
}

export class ProChart {
  constructor(canvas, stage, ohlcEl, hintEl) {
    this.canvas = canvas;
    this.stage = stage;
    this.ohlcEl = ohlcEl;
    this.hintEl = hintEl;
    this.candles = [];
    this.symbol = 'BTCUSDT';
    this.style = 'candle'; // candle | hollow | line
    this.opts = { ema: true, bb: false, rsi: true, macd: false };
    this.viewCount = 80;
    this.offset = 0; // candles from right
    this.hoverIdx = -1;
    this.hoverY = -1;
    this.drawMode = null; // null | 'hline' | 'trend'
    this.pendingPt = null;
    this.drawings = loadDrawings(this.symbol);
    this.dragging = false;
    this.dragStartX = 0;
    this.dragStartOffset = 0;
    this.lastGeom = null;
    this.bind();
  }

  setData(symbol, candles) {
    if (symbol !== this.symbol) {
      this.symbol = symbol;
      this.drawings = loadDrawings(symbol);
      this.offset = 0;
      this.pendingPt = null;
    }
    this.candles = candles || [];
    this.render();
  }

  setDrawMode(mode) {
    this.drawMode = this.drawMode === mode ? null : mode;
    this.pendingPt = null;
    this.hintEl.textContent = this.drawMode === 'hline'
      ? 'Click anywhere on chart to place horizontal Support/Resistance line'
      : this.drawMode === 'trend'
      ? 'Click start point, then end point to draw Trendline'
      : 'Scroll to zoom · Drag to pan · Double-click to reset view';
    this.render();
  }

  clearDrawings() {
    this.drawings = [];
    saveDrawings(this.symbol, []);
    this.pendingPt = null;
    this.render();
  }

  getLatestIndicators() {
    if (!this.candles.length) return '';
    const closes = this.candles.map(c => c.c);
    const e20 = computeEMA(closes, 20).at(-1);
    const e50 = computeEMA(closes, 50).at(-1);
    const rsi = computeRSI(closes, 14).at(-1);
    const macd = computeMACD(closes);
    return `Active Chart ${this.symbol}: Close=${closes.at(-1).toFixed(4)}, EMA20=${e20.toFixed(4)}, EMA50=${e50.toFixed(4)}, RSI(14)=${rsi.toFixed(1)}, MACD Hist=${macd.hist.at(-1).toFixed(4)}`;
  }

  bind() {
    this.canvas.addEventListener('wheel', e => {
      e.preventDefault();
      const delta = e.deltaY > 0 ? 10 : -10;
      this.viewCount = Math.max(20, Math.min(this.candles.length || 120, this.viewCount + delta));
      this.render();
    }, { passive: false });

    this.canvas.addEventListener('mousedown', e => {
      if (this.drawMode && this.lastGeom) {
        const pt = this.xyToPoint(e);
        if (!pt) return;
        if (this.drawMode === 'hline') {
          this.drawings.push({ type: 'hline', price: pt.price, color: '#f59e0b' });
          saveDrawings(this.symbol, this.drawings);
          this.setDrawMode(null);
        } else if (this.drawMode === 'trend') {
          if (!this.pendingPt) { this.pendingPt = pt; }
          else {
            this.drawings.push({ type: 'trend', p1: this.pendingPt, p2: pt, color: '#38bdf8' });
            saveDrawings(this.symbol, this.drawings);
            this.setDrawMode(null);
          }
        }
        return;
      }
      this.dragging = true;
      this.dragStartX = e.clientX;
      this.dragStartOffset = this.offset;
    });

    window.addEventListener('mouseup', () => { this.dragging = false; });

    this.canvas.addEventListener('mousemove', e => {
      const r = this.canvas.getBoundingClientRect();
      this.hoverY = e.clientY - r.top;
      if (this.dragging && this.lastGeom) {
        const dx = e.clientX - this.dragStartX;
        const step = this.lastGeom.plotW / this.lastGeom.slice.length;
        const shift = Math.round(dx / step);
        const maxOff = Math.max(0, this.candles.length - 15);
        this.offset = Math.max(0, Math.min(maxOff, this.dragStartOffset + shift));
        this.render();
        return;
      }
      if (this.lastGeom) {
        const x = e.clientX - r.left - this.lastGeom.padL;
        const idx = Math.floor((x / this.lastGeom.plotW) * this.lastGeom.slice.length);
        this.hoverIdx = idx >= 0 && idx < this.lastGeom.slice.length ? idx : -1;
        this.render();
      }
    });

    this.canvas.addEventListener('mouseleave', () => { this.hoverIdx = -1; this.hoverY = -1; this.render(); });
    this.canvas.addEventListener('dblclick', () => { this.viewCount = 80; this.offset = 0; this.render(); });
  }

  xyToPoint(e) {
    const r = this.canvas.getBoundingClientRect();
    const g = this.lastGeom;
    if (!g) return null;
    const x = e.clientX - r.left, y = e.clientY - r.top;
    const localIdx = Math.max(0, Math.min(g.slice.length - 1, Math.floor(((x - g.padL) / g.plotW) * g.slice.length)));
    const price = g.padMax - ((y - g.padT) / g.mainH) * (g.padMax - g.padMin);
    return { t: g.slice[localIdx].t, price };
  }

  render() {
    if (!this.candles.length) return;
    const rect = this.stage.getBoundingClientRect();
    if (rect.width < 20 || rect.height < 20) return;

    const dpr = window.devicePixelRatio || 1;
    this.canvas.width = rect.width * dpr;
    this.canvas.height = rect.height * dpr;
    const ctx = this.canvas.getContext('2d');
    ctx.scale(dpr, dpr);

    const W = rect.width, H = rect.height;
    ctx.clearRect(0, 0, W, H);

    const total = this.candles.length;
    const end = Math.max(15, total - this.offset);
    const start = Math.max(0, end - this.viewCount);
    const slice = this.candles.slice(start, end);
    const allCloses = this.candles.map(c => c.c);
    const ema20All = computeEMA(allCloses, 20);
    const ema50All = computeEMA(allCloses, 50);
    const bbAll = computeBB(allCloses, 20, 2);
    const rsiAll = computeRSI(allCloses, 14);
    const macdAll = computeMACD(allCloses);

    const ema20 = ema20All.slice(start, end);
    const ema50 = ema50All.slice(start, end);
    const bbUp = bbAll.up.slice(start, end);
    const bbLo = bbAll.lo.slice(start, end);
    const rsi = rsiAll.slice(start, end);
    const mLine = macdAll.macd.slice(start, end);
    const mSig = macdAll.signal.slice(start, end);
    const mHist = macdAll.hist.slice(start, end);

    const padL = 8, padR = 72, padT = 36, padB = 22;
    const rsiH = this.opts.rsi ? 62 : 0;
    const macdH = this.opts.macd ? 62 : 0;
    const gaps = (rsiH ? 10 : 0) + (macdH ? 10 : 0);
    const mainH = Math.max(100, H - padT - padB - rsiH - macdH - gaps);
    const plotW = W - padL - padR;

    const highs = slice.map(c => c.h), lows = slice.map(c => c.l);
    if (this.opts.bb) { highs.push(...bbUp); lows.push(...bbLo); }
    const minP = Math.min(...lows), maxP = Math.max(...highs), rng = (maxP - minP) || 1;
    const padMin = minP - rng * 0.06, padMax = maxP + rng * 0.06;
    const fullRng = padMax - padMin;
    const maxV = Math.max(...slice.map(c => c.v), 1);

    const xOf = i => padL + (i + 0.5) * (plotW / slice.length);
    const yOf = p => padT + ((padMax - p) / fullRng) * mainH;
    const fmt = v => Math.abs(v) >= 100 ? v.toFixed(2) : v.toFixed(4);

    this.lastGeom = { padL, padR, padT, mainH, plotW, padMin, padMax, slice };

    // Grid & right axis
    ctx.strokeStyle = 'rgba(111,130,161,0.16)';
    ctx.lineWidth = 1;
    ctx.fillStyle = '#6f82a1';
    ctx.font = '10px ui-monospace, monospace';
    for (let g = 0; g <= 5; g++) {
      const y = padT + (g / 5) * mainH;
      const val = padMax - (g / 5) * fullRng;
      ctx.beginPath(); ctx.moveTo(padL, y); ctx.lineTo(W - padR, y); ctx.stroke();
      ctx.fillText(fmt(val), W - padR + 5, y + 3);
    }

    // Time axis ticks
    const stepT = Math.max(1, Math.floor(slice.length / 6));
    for (let i = 0; i < slice.length; i += stepT) {
      const d = new Date(slice[i].t);
      const lbl = d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
      ctx.fillText(lbl, xOf(i) - 16, H - 6);
    }

    // Bollinger Bands
    if (this.opts.bb) {
      ctx.beginPath();
      bbUp.forEach((v, i) => i === 0 ? ctx.moveTo(xOf(i), yOf(v)) : ctx.lineTo(xOf(i), yOf(v)));
      for (let i = bbLo.length - 1; i >= 0; i--) ctx.lineTo(xOf(i), yOf(bbLo[i]));
      ctx.closePath();
      ctx.fillStyle = 'rgba(56,189,248,0.07)';
      ctx.fill();
      const strokeSeries = (arr, col) => {
        ctx.beginPath(); ctx.strokeStyle = col; ctx.lineWidth = 1;
        arr.forEach((v, i) => i === 0 ? ctx.moveTo(xOf(i), yOf(v)) : ctx.lineTo(xOf(i), yOf(v)));
        ctx.stroke();
      };
      strokeSeries(bbUp, 'rgba(56,189,248,0.5)');
      strokeSeries(bbLo, 'rgba(56,189,248,0.5)');
    }

    // Volume histogram
    const cw = Math.max(2, (plotW / slice.length) * 0.65);
    slice.forEach((c, i) => {
      const vh = (c.v / maxV) * mainH * 0.17;
      ctx.fillStyle = c.c >= c.o ? 'rgba(0,214,143,0.18)' : 'rgba(255,77,109,0.18)';
      ctx.fillRect(xOf(i) - cw / 2, padT + mainH - vh, cw, vh);
    });

    // Series rendering
    if (this.style === 'line') {
      ctx.beginPath();
      slice.forEach((c, i) => i === 0 ? ctx.moveTo(xOf(i), yOf(c.c)) : ctx.lineTo(xOf(i), yOf(c.c)));
      ctx.strokeStyle = '#38bdf8'; ctx.lineWidth = 2; ctx.stroke();
      ctx.lineTo(xOf(slice.length - 1), padT + mainH);
      ctx.lineTo(xOf(0), padT + mainH);
      ctx.closePath();
      const gr = ctx.createLinearGradient(0, padT, 0, padT + mainH);
      gr.addColorStop(0, 'rgba(56,189,248,0.28)');
      gr.addColorStop(1, 'rgba(56,189,248,0.0)');
      ctx.fillStyle = gr; ctx.fill();
    } else {
      slice.forEach((c, i) => {
        const x = xOf(i), up = c.c >= c.o;
        const col = up ? '#00d68f' : '#ff4d6d';
        ctx.strokeStyle = col; ctx.fillStyle = col; ctx.lineWidth = 1.25;
        ctx.beginPath(); ctx.moveTo(x, yOf(c.h)); ctx.lineTo(x, yOf(c.l)); ctx.stroke();
        const top = yOf(Math.max(c.o, c.c)), bot = yOf(Math.min(c.o, c.c)), h = Math.max(1.5, bot - top);
        if (this.style === 'hollow' && up) {
          ctx.fillStyle = '#06090f';
          ctx.fillRect(x - cw / 2, top, cw, h);
          ctx.strokeRect(x - cw / 2, top, cw, h);
        } else {
          ctx.fillRect(x - cw / 2, top, cw, h);
        }
      });
    }

    // EMA 20 / 50
    if (this.opts.ema) {
      const line = (arr, col) => {
        ctx.beginPath(); ctx.strokeStyle = col; ctx.lineWidth = 1.4;
        arr.forEach((v, i) => i === 0 ? ctx.moveTo(xOf(i), yOf(v)) : ctx.lineTo(xOf(i), yOf(v)));
        ctx.stroke();
      };
      line(ema20, '#f59e0b');
      line(ema50, '#38bdf8');
    }

    // Persistent User Drawings
    const tToX = t => {
      const idx = slice.findIndex(c => c.t >= t);
      if (idx === -1) return xOf(slice.length - 1);
      return xOf(idx);
    };
    this.drawings.forEach(d => {
      if (d.type === 'hline') {
        const y = yOf(d.price);
        if (y < padT || y > padT + mainH) return;
        ctx.setLineDash([5, 4]); ctx.strokeStyle = d.color || '#f59e0b'; ctx.lineWidth = 1.4;
        ctx.beginPath(); ctx.moveTo(padL, y); ctx.lineTo(W - padR, y); ctx.stroke();
        ctx.setLineDash([]);
        ctx.fillStyle = d.color || '#f59e0b';
        ctx.fillRect(W - padR, y - 8, padR - 2, 16);
        ctx.fillStyle = '#05080d'; ctx.font = 'bold 9.5px ui-monospace, monospace';
        ctx.fillText(fmt(d.price), W - padR + 4, y + 3);
      } else if (d.type === 'trend') {
        ctx.strokeStyle = d.color || '#38bdf8'; ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.moveTo(tToX(d.p1.t), yOf(d.p1.price));
        ctx.lineTo(tToX(d.p2.t), yOf(d.p2.price));
        ctx.stroke();
      }
    });

    // Live Price Tag
    const lastC = slice[slice.length - 1].c;
    const ly = yOf(lastC);
    ctx.setLineDash([3, 3]); ctx.strokeStyle = '#38bdf8';
    ctx.beginPath(); ctx.moveTo(padL, ly); ctx.lineTo(W - padR, ly); ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = '#38bdf8'; ctx.fillRect(W - padR, ly - 9, padR - 2, 18);
    ctx.fillStyle = '#041019'; ctx.font = 'bold 10px ui-monospace, monospace';
    ctx.fillText(fmt(lastC), W - padR + 4, ly + 3);

    // Sub-pane Y cursor
    let subY = padT + mainH + 10;

    // RSI(14)
    if (this.opts.rsi) {
      ctx.strokeStyle = 'rgba(111,130,161,0.28)';
      ctx.strokeRect(padL, subY, plotW, rsiH);
      const yr = v => subY + ((100 - v) / 100) * rsiH;
      ctx.setLineDash([3, 3]);
      ctx.strokeStyle = 'rgba(255,77,109,0.45)'; ctx.beginPath(); ctx.moveTo(padL, yr(70)); ctx.lineTo(padL + plotW, yr(70)); ctx.stroke();
      ctx.strokeStyle = 'rgba(0,214,143,0.45)'; ctx.beginPath(); ctx.moveTo(padL, yr(30)); ctx.lineTo(padL + plotW, yr(30)); ctx.stroke();
      ctx.setLineDash([]);
      ctx.beginPath(); ctx.strokeStyle = '#a78bfa'; ctx.lineWidth = 1.4;
      rsi.forEach((v, i) => i === 0 ? ctx.moveTo(xOf(i), yr(v)) : ctx.lineTo(xOf(i), yr(v)));
      ctx.stroke();
      ctx.fillStyle = '#a78bfa'; ctx.font = 'bold 10px ui-monospace, monospace';
      ctx.fillText(`RSI(14): ${rsi[rsi.length - 1].toFixed(1)}`, padL + 6, subY + 12);
      subY += rsiH + 10;
    }

    // MACD(12,26,9)
    if (this.opts.macd) {
      ctx.strokeStyle = 'rgba(111,130,161,0.28)';
      ctx.strokeRect(padL, subY, plotW, macdH);
      const absMax = Math.max(...mLine.map(Math.abs), ...mSig.map(Math.abs), ...mHist.map(Math.abs), 0.0001);
      const ym = v => subY + macdH / 2 - (v / absMax) * (macdH * 0.42);
      mHist.forEach((v, i) => {
        ctx.fillStyle = v >= 0 ? 'rgba(0,214,143,0.55)' : 'rgba(255,77,109,0.55)';
        const top = Math.min(ym(0), ym(v));
        ctx.fillRect(xOf(i) - cw / 2, top, cw, Math.max(1, Math.abs(ym(v) - ym(0))));
      });
      const drawM = (arr, col) => {
        ctx.beginPath(); ctx.strokeStyle = col; ctx.lineWidth = 1.2;
        arr.forEach((v, i) => i === 0 ? ctx.moveTo(xOf(i), ym(v)) : ctx.lineTo(xOf(i), ym(v)));
        ctx.stroke();
      };
      drawM(mLine, '#38bdf8');
      drawM(mSig, '#f59e0b');
      ctx.fillStyle = '#38bdf8'; ctx.font = 'bold 10px ui-monospace, monospace';
      ctx.fillText(`MACD: ${mHist[mHist.length - 1].toFixed(3)}`, padL + 6, subY + 12);
    }

    // Hover Crosshair + OHLC readout
    if (this.hoverIdx >= 0 && this.hoverIdx < slice.length) {
      const c = slice[this.hoverIdx], hx = xOf(this.hoverIdx);
      const hy = this.hoverY >= padT && this.hoverY <= padT + mainH ? this.hoverY : yOf(c.c);
      ctx.setLineDash([3, 3]); ctx.strokeStyle = 'rgba(241,245,249,0.35)';
      ctx.beginPath(); ctx.moveTo(hx, padT); ctx.lineTo(hx, H - padB); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(padL, hy); ctx.lineTo(W - padR, hy); ctx.stroke();
      ctx.setLineDash([]);
      const dt = new Date(c.t).toLocaleString([], { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });
      this.ohlcEl.innerHTML = `<span class="muted">${dt}</span>
        <span>O:<strong>${fmt(c.o)}</strong></span>
        <span>H:<strong class="up">${fmt(c.h)}</strong></span>
        <span>L:<strong class="down">${fmt(c.l)}</strong></span>
        <span>C:<strong class="${c.c>=c.o?'up':'down'}">${fmt(c.c)}</strong></span>
        <span style="color:#a78bfa">RSI:${rsi[this.hoverIdx].toFixed(1)}</span>`;
    }
  }
}
