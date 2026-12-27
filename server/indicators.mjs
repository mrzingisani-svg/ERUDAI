const FETCH_MS = 8_000;
const CANDLE_CACHE_MS = 60_000;
const lastGood = new Map();
const cache = new Map();

export const CANDLE_MARKETS = [
  { id: 'BTCUSDT', name: 'Bitcoin', gecko: 'bitcoin' },
  { id: 'ETHUSDT', name: 'Ethereum', gecko: 'ethereum' },
  { id: 'SOLUSDT', name: 'Solana', gecko: 'solana' },
  { id: 'BNBUSDT', name: 'BNB', gecko: 'binancecoin' },
  { id: 'XRPUSDT', name: 'XRP', gecko: 'ripple' }
];

function finite(value) {
  const number = Number(value);
  return Number.isFinite(number) ? number : null;
}

export function ema(values, period) {
  if (!Array.isArray(values) || values.length < period) return [];
  const k = 2 / (period + 1);
  const out = Array(values.length).fill(null);
  let sum = 0;
  for (let i = 0; i < period; i += 1) sum += values[i];
  out[period - 1] = sum / period;
  for (let i = period; i < values.length; i += 1) {
    out[i] = values[i] * k + out[i - 1] * (1 - k);
  }
  return out;
}

export function rsi(closes, period = 14) {
  if (!Array.isArray(closes) || closes.length <= period) return null;
  let gain = 0;
  let loss = 0;
  for (let i = 1; i <= period; i += 1) {
    const delta = closes[i] - closes[i - 1];
    if (delta >= 0) gain += delta;
    else loss -= delta;
  }
  let avgGain = gain / period;
  let avgLoss = loss / period;
  for (let i = period + 1; i < closes.length; i += 1) {
    const delta = closes[i] - closes[i - 1];
    avgGain = (avgGain * (period - 1) + Math.max(delta, 0)) / period;
    avgLoss = (avgLoss * (period - 1) + Math.max(-delta, 0)) / period;
  }
  if (avgLoss === 0) return 100;
  const rs = avgGain / avgLoss;
  return 100 - (100 / (1 + rs));
}

export function macd(closes, fast = 12, slow = 26, signalPeriod = 9) {
  if (!Array.isArray(closes) || closes.length < slow + signalPeriod) {
    return { macd: null, signal: null, histogram: null };
  }
  const fastEma = ema(closes, fast);
  const slowEma = ema(closes, slow);
  const line = closes.map((_, index) => (
    fastEma[index] == null || slowEma[index] == null ? null : fastEma[index] - slowEma[index]
  ));
  const usable = line.filter(value => value != null);
  const signalSeries = ema(usable, signalPeriod);
  const signal = signalSeries[signalSeries.length - 1];
  const macdValue = usable[usable.length - 1];
  if (!Number.isFinite(macdValue) || !Number.isFinite(signal)) {
    return { macd: null, signal: null, histogram: null };
  }
  return { macd: macdValue, signal, histogram: macdValue - signal };
}

export function mapBinanceKlines(rows) {
  if (!Array.isArray(rows)) return [];
  return rows.map(row => {
    const time = finite(row?.[0]);
    const open = finite(row?.[1]);
    const high = finite(row?.[2]);
    const low = finite(row?.[3]);
    const close = finite(row?.[4]);
    if (![time, open, high, low, close].every(Number.isFinite)) return null;
    return { time, open, high, low, close };
  }).filter(Boolean);
}

export function mapCoinGeckoOhlc(rows) {
  if (!Array.isArray(rows)) return [];
  return rows.map(row => {
    const time = finite(row?.[0]);
    const open = finite(row?.[1]);
    const high = finite(row?.[2]);
    const low = finite(row?.[3]);
    const close = finite(row?.[4]);
    if (![time, open, high, low, close].every(Number.isFinite)) return null;
    return { time, open, high, low, close };
  }).filter(Boolean);
}

export function summariseCandles(candles, meta) {
  const closes = candles.map(item => item.close);
  const last = candles[candles.length - 1] || null;
  const rsiValue = rsi(closes, 14);
  const macdValue = macd(closes, 12, 26, 9);
  return {
    available: candles.length > 0,
    symbol: meta.symbol,
    name: meta.name,
    interval: meta.interval,
    source: meta.source,
    sourceUrl: meta.sourceUrl,
    fetchedAt: new Date().toISOString(),
    notice: candles.length
      ? 'Published 15-minute candles from a public market feed. RSI(14) and MACD(12,26,9) are computed from those real candles. These figures are not trading advice. MANCI AI does not invent prices or synthetic candles.'
      : 'Candles are unavailable right now. MANCI AI does not invent prices or synthetic candles.',
    candles,
    last,
    rsi: Number.isFinite(rsiValue) ? rsiValue : null,
    macd: macdValue
  };
}

async function fetchJson(url, fetchImpl) {
  const response = await fetchImpl(url, {
    headers: { Accept: 'application/json', 'User-Agent': 'MANCI-AI/1.0 (educational study app)' },
    signal: AbortSignal.timeout(FETCH_MS)
  });
  if (!response.ok) throw new Error(`Fetch failed: ${response.status}`);
  return response.json();
}

function cached(key) {
  const hit = cache.get(key);
  if (hit && Date.now() - hit.at < CANDLE_CACHE_MS) return hit.value;
  return null;
}

function store(key, value) {
  cache.set(key, { at: Date.now(), value });
  lastGood.set(key, value);
  return value;
}

export async function loadCandles(symbol = 'BTCUSDT', fetchImpl = fetch, redis = null) {
  const market = CANDLE_MARKETS.find(item => item.id === String(symbol || '').toUpperCase()) || CANDLE_MARKETS[0];
  const key = market.id;
  const hit = cached(key);
  if (hit) return hit;
  if (redis?.configured) {
    const raw = await redis.read(['GET', `{market:candles}:${market.id}:15m`]);
    if (raw) {
      try {
        const parsed = JSON.parse(raw);
        if (parsed?.available && Array.isArray(parsed.candles) && parsed.candles.length) {
          cache.set(key, { at: Date.now(), value: parsed });
          return parsed;
        }
      } catch {
        // Ignore a bad cache entry and fetch live candles.
      }
    }
  }

  const binanceHosts = [
    'https://data-api.binance.vision/api/v3/klines',
    'https://api.binance.com/api/v3/klines'
  ];
  for (const host of binanceHosts) {
    try {
      const rows = await fetchJson(`${host}?symbol=${encodeURIComponent(market.id)}&interval=15m&limit=100`, fetchImpl);
      const candles = mapBinanceKlines(rows);
      if (candles.length) {
        const payload = summariseCandles(candles, {
          symbol: market.id,
          name: market.name,
          interval: '15m',
          source: 'Binance public klines',
          sourceUrl: 'https://www.binance.com/'
        });
        if (redis?.configured) {
          await redis.command(['SET', `{market:candles}:${market.id}:15m`, JSON.stringify(payload), 'EX', '60']);
        }
        return store(key, payload);
      }
    } catch {
      // Try the next public Binance host, then CoinGecko OHLC.
    }
  }

  try {
    const rows = await fetchJson(`https://api.coingecko.com/api/v3/coins/${encodeURIComponent(market.gecko)}/ohlc?vs_currency=usd&days=1`, fetchImpl);
    const candles = mapCoinGeckoOhlc(rows);
    if (candles.length) {
      const payload = summariseCandles(candles, {
        symbol: market.id,
        name: market.name,
        interval: 'coingecko-ohlc',
        source: 'CoinGecko OHLC',
        sourceUrl: 'https://www.coingecko.com/'
      });
      payload.notice = 'Published CoinGecko OHLC candles, used because 15-minute Binance klines were unavailable. RSI(14) and MACD(12,26,9) are computed from those real candles. These figures are not trading advice.';
      if (redis?.configured) {
        await redis.command(['SET', `{market:candles}:${market.id}:15m`, JSON.stringify(payload), 'EX', '60']);
      }
      return store(key, payload);
    }
  } catch {
    // Keep the last real candles or report unavailable.
  }

  const previous = lastGood.get(key);
  if (previous?.available) {
    return {
      ...previous,
      stale: true,
      notice: 'Live candle fetch failed. Showing the last real published candles. MANCI AI does not invent prices or synthetic candles.'
    };
  }
  return summariseCandles([], {
    symbol: market.id,
    name: market.name,
    interval: '15m',
    source: 'Binance public klines',
    sourceUrl: 'https://www.binance.com/'
  });
}

export function clearIndicatorCache() {
  cache.clear();
}
