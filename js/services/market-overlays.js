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


// Draw the supplied EMA and Bollinger calculations over the published candles.
export function drawMarketOverlays(canvas, candles, options) {
  if (!canvas || !candles.length) return;
  const ctx = canvas.getContext('2d');
  const width = canvas.clientWidth || 720;
  const height = Math.max(240, Math.round(width * 0.42));
  const pad = 18;
  const max = Math.max(...candles.map(c => c.high));
  const min = Math.min(...candles.map(c => c.low));
  const span = max - min || 1;
  const slot = (width - pad * 2) / candles.length;
  const closes = candles.map(c => c.close);
  const line = (values, color, start = 0) => {
    ctx.beginPath();
    ctx.strokeStyle = color;
    ctx.lineWidth = 1.5;
    for (let i = start; i < values.length; i++) {
      const x = pad + i * slot + slot / 2;
      const y = pad + (max - values[i]) / span * (height - pad * 2);
      if (i === start) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.stroke();
  };
  ctx.save();
  ctx.beginPath();
  ctx.rect(pad, pad, width - pad * 2, height - pad * 2);
  ctx.clip();
  if (options.ema) {
    line(computeEMA(closes, 20), '#1677cf');
    line(computeEMA(closes, 50), '#dc8a16');
  }
  if (options.bands && closes.length >= 20) {
    const bands = computeBB(closes, 20, 2);
    line(bands.up, '#9165ce', 19);
    line(bands.lo, '#9165ce', 19);
  }
  ctx.restore();
}
