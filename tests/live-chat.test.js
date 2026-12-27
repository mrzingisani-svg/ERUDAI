import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { startServer } from '../scripts/serve.mjs';
import { rsi, macd, mapBinanceKlines, mapCoinGeckoOhlc, summariseCandles } from '../server/indicators.mjs';
import { chatRedisKeys, marketRedisKeys, newsRedisKeys } from '../server/redis.mjs';
import { getTutorCatalog } from '../server/tutor.mjs';
import { geminiMissingMessage } from '../js/services/ai-models.js';

function cookieFrom(response) {
  const header = response.headers.getSetCookie?.() || [];
  const raw = header[0] || response.headers.get('set-cookie') || '';
  return raw.split(';')[0];
}

async function register(base, username, name) {
  const response = await fetch(`${base}/api/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username, password: 'study-pass', name, grade: '12' })
  });
  assert.equal(response.status, 201);
  return cookieFrom(response);
}

test('indicator maths uses real candle closes and Redis keys keep hash tags', () => {
  const closes = Array.from({ length: 40 }, (_, index) => 100 + Math.sin(index / 3) * 4 + index * 0.2);
  const rsiValue = rsi(closes, 14);
  const macdValue = macd(closes, 12, 26, 9);
  assert.equal(Number.isFinite(rsiValue), true);
  assert.equal(rsiValue >= 0 && rsiValue <= 100, true);
  assert.equal(Number.isFinite(macdValue.macd), true);
  assert.equal(Number.isFinite(macdValue.signal), true);
  const candles = mapBinanceKlines([[1, '10', '12', '9', '11', '100']]);
  assert.equal(candles[0].close, 11);
  const gecko = mapCoinGeckoOhlc([[2, 10, 12, 9, 11]]);
  assert.equal(gecko[0].open, 10);
  const summary = summariseCandles(candles, { symbol: 'BTCUSDT', name: 'Bitcoin', interval: '15m', source: 'Binance public klines', sourceUrl: 'https://www.binance.com/' });
  assert.match(summary.notice, /not trading advice/);
  assert.equal(chatRedisKeys('general').history, '{chat:general}:history');
  assert.equal(chatRedisKeys('general').seq, '{chat:general}:seq');
  assert.equal(marketRedisKeys().prices, '{market:prices}:snapshot');
  assert.equal(marketRedisKeys().candles('BTCUSDT'), '{market:candles}:BTCUSDT:15m');
  assert.equal(newsRedisKeys().headlines, '{news:rss}:headlines');
});

test('browser files never contain a Gemini, Groq, OpenAI or xAI API key', () => {
  const files = [
    '../js/features/social.js',
    '../js/features/bulletins.js',
    '../js/services/public-feeds.js',
    '../js/services/ai-service.js',
    '../js/services/ai-models.js',
    '../index.html'
  ];
  for (const file of files) {
    const source = readFileSync(new URL(file, import.meta.url), 'utf8');
    assert.doesNotMatch(source, /GEMINI_API_KEY\s*[:=]\s*['"][^'"]+['"]/);
    assert.doesNotMatch(source, /GROQ_API_KEY\s*[:=]\s*['"][^'"]+['"]/);
    assert.doesNotMatch(source, /OPENAI_API_KEY\s*[:=]\s*['"][^'"]+['"]/);
    assert.doesNotMatch(source, /XAI_API_KEY\s*[:=]\s*['"][^'"]+['"]/);
    assert.doesNotMatch(source, /gsk_[A-Za-z0-9]+/);
    assert.doesNotMatch(source, /xai-[A-Za-z0-9]{8,}/);
  }
  const gemini = readFileSync(new URL('../server/gemini.mjs', import.meta.url), 'utf8');
  assert.match(gemini, /process\.env\.GEMINI_API_KEY/);
});

test('tutor catalog reports Gemini as unavailable when the server key is missing', () => {
  const catalog = getTutorCatalog({ groqApiKey: '', openaiApiKey: '', xaiApiKey: '', geminiApiKey: '' });
  assert.equal(catalog.geminiConfigured, false);
  assert.match(catalog.geminiMessage, /GEMINI_API_KEY/);
  assert.equal(catalog.models.find(item => item.id === 'gemini').available, false);
  assert.equal(geminiMissingMessage().includes('GEMINI_API_KEY'), true);
});

test('live chat persists across two signed-in learners and candles stay unavailable without invented prices', async () => {
  const klines = Array.from({ length: 40 }, (_, index) => [
    1_700_000_000_000 + index * 900_000,
    String(100 + index),
    String(102 + index),
    String(99 + index),
    String(101 + index),
    '10'
  ]);
  const started = await startServer({
    port: 0,
    dbPath: ':memory:',
    groqApiKey: '',
    openaiApiKey: '',
    xaiApiKey: '',
    geminiApiKey: '',
    redisUrl: '',
    tutorFetch: async () => new Response('Photosynthesis makes glucose from light.', { status: 200 }),
    publicFetch: async url => {
      if (String(url).includes('binance')) return new Response(JSON.stringify(klines), { status: 200 });
      return new Response('missing', { status: 404 });
    }
  });
  const base = `http://127.0.0.1:${started.port}`;
  try {
    const cookieA = await register(base, 'chat_a', 'Amina Ndlovu');
    const cookieB = await register(base, 'chat_b', 'Lebo Mokoena');

    const blocked = await fetch(`${base}/api/chat/general`);
    assert.equal(blocked.status, 401);

    const sent = await fetch(`${base}/api/chat/general`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: cookieA },
      body: JSON.stringify({ text: 'Can someone explain photosynthesis?' })
    });
    assert.equal(sent.status, 201);
    const first = await sent.json();
    assert.equal(first.messages.at(-1).text, 'Can someone explain photosynthesis?');
    assert.equal(first.messages.at(-1).name, 'Amina');
    assert.ok(first.messages.at(-1).createdAt);

    const reply = await fetch(`${base}/api/chat/general`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: cookieB },
      body: JSON.stringify({ text: 'It makes glucose from light.', replyTo: first.messages.at(-1).id })
    });
    assert.equal(reply.status, 201);
    const second = await reply.json();
    assert.equal(second.messages.at(-1).replyTo.text, 'Can someone explain photosynthesis?');

    const seen = await fetch(`${base}/api/chat/general`, { headers: { Cookie: cookieA } });
    const history = await seen.json();
    assert.equal(history.messages.length >= 2, true);
    assert.equal(history.messages.some(item => item.name === 'Lebo'), true);

    const channels = await fetch(`${base}/api/chat/channels`, { headers: { Cookie: cookieA } });
    const unread = await channels.json();
    assert.ok(unread.channels.some(item => item.id === 'grade12'));

    const personal = await fetch(`${base}/api/chat/general`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: cookieA },
      body: JSON.stringify({ text: 'Call me on 0821234567' })
    });
    assert.equal(personal.status, 400);

    const ai = await fetch(`${base}/api/chat/general`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: cookieA },
      body: JSON.stringify({ text: '/ai What is photosynthesis?' })
    });
    assert.equal(ai.status, 201);
    const aiBody = await ai.json();
    assert.equal(aiBody.messages.some(item => item.kind === 'ai' && /Photosynthesis/.test(item.text)), true);

    const candles = await fetch(`${base}/api/markets/candles?symbol=BTCUSDT`);
    assert.equal(candles.status, 200);
    const chart = await candles.json();
    assert.equal(chart.available, true);
    assert.equal(chart.interval, '15m');
    assert.equal(chart.candles.length, 40);
    assert.equal(Number.isFinite(chart.rsi), true);
    assert.equal(Number.isFinite(chart.macd.macd), true);
    assert.match(chart.notice, /not trading advice/);

    const empty = await startServer({
      port: 0,
      dbPath: ':memory:',
      geminiApiKey: '',
      redisUrl: '',
      publicFetch: async () => new Response('nope', { status: 500 })
    });
    try {
      const missing = await fetch(`http://127.0.0.1:${empty.port}/api/markets/candles?symbol=ETHUSDT`);
      const payload = await missing.json();
      assert.equal(payload.available, false);
      assert.equal(payload.candles.length, 0);
      assert.match(payload.notice, /does not invent/);
    } finally {
      await new Promise(resolve => empty.server.close(resolve));
      empty.db.close();
    }
  } finally {
    await new Promise(resolve => started.server.close(resolve));
    started.db.close();
  }
});
