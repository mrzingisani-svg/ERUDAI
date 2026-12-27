import test from 'node:test';
import assert from 'node:assert/strict';
import { startServer } from '../scripts/serve.mjs';
import { hashPassword, verifyPassword } from '../server/auth.mjs';
import { clearPublicFeedCache } from '../server/public-feeds.mjs';

function cookieFrom(response) {
  const header = response.headers.getSetCookie?.() || [];
  const raw = header[0] || response.headers.get('set-cookie') || '';
  return raw.split(';')[0];
}

test('password hashes verify and reject a wrong password', () => {
  const stored = hashPassword('correct-horse');
  assert.equal(verifyPassword('correct-horse', stored), true);
  assert.equal(verifyPassword('wrong-password', stored), false);
});

test('account, progress and tutor proxy work on the local server', async () => {
  const started = await startServer({
    port: 0,
    dbPath: ':memory:',
    groqApiKey: '',
    openaiApiKey: '',
    xaiApiKey: '',
    tutorFetch: async () => new Response('Photosynthesis makes glucose from light.', { status: 200 })
  });
  const base = `http://127.0.0.1:${started.port}`;
  try {
    const health = await fetch(`${base}/api/health`);
    assert.equal(health.status, 200);
    assert.equal((await health.json()).ok, true);

    const blocked = await fetch(`${base}/api/me`);
    assert.equal(blocked.status, 401);

    const registered = await fetch(`${base}/api/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        username: 'thandi_10',
        password: 'study-pass',
        name: 'Thandi Mokoena',
        grade: '10',
        school: 'Example High',
        province: 'Gauteng'
      })
    });
    assert.equal(registered.status, 201);
    const cookie = cookieFrom(registered);
    assert.match(cookie, /^erudai_session=/);
    const created = await registered.json();
    assert.equal(created.learner.username, 'thandi_10');
    assert.equal(created.learner.name, 'Thandi Mokoena');
    assert.equal('password' in created.learner, false);

    const saved = await fetch(`${base}/api/progress`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', Cookie: cookie },
      body: JSON.stringify({ progress: { xp: 40, badges: ['starter'] }, engagement: { focusSessions: 1 } })
    });
    assert.equal(saved.status, 200);

    const loaded = await fetch(`${base}/api/progress`, { headers: { Cookie: cookie } });
    const progress = await loaded.json();
    assert.equal(progress.progress.xp, 40);

    const tutor = await fetch(`${base}/api/tutor`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: cookie },
      body: JSON.stringify({ question: 'What is photosynthesis?' })
    });
    assert.equal(tutor.status, 200);
    const tutorBody = await tutor.json();
    assert.match(tutorBody.answer, /Photosynthesis/);
    assert.equal(tutorBody.provider, 'ovh');

    const hidden = await fetch(`${base}/server/db.mjs`);
    assert.equal(hidden.status, 404);

    await fetch(`${base}/api/logout`, { method: 'POST', headers: { Cookie: cookie } });
    const after = await fetch(`${base}/api/me`, { headers: { Cookie: cookie } });
    assert.equal(after.status, 401);

    const login = await fetch(`${base}/api/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username: 'thandi_10', password: 'study-pass' })
    });
    assert.equal(login.status, 200);
  } finally {
    await new Promise(resolve => started.server.close(resolve));
    started.db.close();
  }
});

test('live tutor falls back when the first free API is busy', async () => {
  const started = await startServer({
    port: 0,
    dbPath: ':memory:',
    groqApiKey: '',
    openaiApiKey: '',
    xaiApiKey: '',
    tutorFetch: async url => {
      if (String(url).includes('ovh.net') || String(url).includes('llm7.io')) {
        return new Response('busy', { status: 429 });
      }
      return new Response(JSON.stringify({ choices: [{ message: { content: 'Start by naming the inputs.' } }] }), { status: 200 });
    }
  });
  const base = `http://127.0.0.1:${started.port}`;
  try {
    const registered = await fetch(`${base}/api/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username: 'fallback_1', password: 'study-pass', name: 'Lebo', grade: '12' })
    });
    const cookie = cookieFrom(registered);
    const tutor = await fetch(`${base}/api/tutor`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: cookie },
      body: JSON.stringify({ question: 'Help me start a photosynthesis answer', mode: 'hint' })
    });
    assert.equal(tutor.status, 200);
    const body = await tutor.json();
    assert.equal(body.provider, 'pollinations');
    assert.equal(body.fallbackUsed, true);
    assert.equal(body.models.length, 4);
    assert.equal(body.groqConfigured, false);
    assert.match(body.answer, /inputs/);
  } finally {
    await new Promise(resolve => started.server.close(resolve));
    started.db.close();
  }
});

test('server tutor rotates across all 4 models and skips cooling-down models on 429', async () => {
  const { askLiveTutor, resetTutorCooldowns } = await import('../server/tutor.mjs');
  const { createCooldownTracker } = await import('../js/services/ai-models.js');
  resetTutorCooldowns();
  const calls = [];
  const tracker = createCooldownTracker({ rateLimitMs: 60_000, errorMs: 25_000 });
  const result = await askLiveTutor({
    question: 'Explain Newton first law',
    mode: 'explain',
    groqApiKey: '',
    openaiApiKey: '',
    xaiApiKey: '',
    tracker,
    tutorFetch: async (url, init) => {
      const model = JSON.parse(init.body).model;
      calls.push(model);
      if (model === 'Meta-Llama-3_3-70B-Instruct') return new Response('rate limit', { status: 429 });
      if (model === 'Mistral-Small-3.2-24B-Instruct-2506') return new Response('rate limit', { status: 429 });
      return new Response(JSON.stringify({ choices: [{ message: { content: 'An object stays at rest or in uniform motion.' } }] }), { status: 200 });
    }
  });
  assert.equal(result.provider, 'llm7');
  assert.equal(result.fallbackUsed, true);
  assert.deepEqual(calls, ['Meta-Llama-3_3-70B-Instruct', 'Mistral-Small-3.2-24B-Instruct-2506', 'default']);

  // Second request should skip the two rate-limited models immediately!
  calls.length = 0;
  const second = await askLiveTutor({
    question: 'Explain inertia',
    mode: 'explain',
    groqApiKey: '',
    openaiApiKey: '',
    xaiApiKey: '',
    tracker,
    tutorFetch: async (url, init) => {
      const model = JSON.parse(init.body).model;
      calls.push(model);
      return new Response(JSON.stringify({ choices: [{ message: { content: 'Inertia resists changes in motion.' } }] }), { status: 200 });
    }
  });
  assert.equal(second.provider, 'llm7');
  assert.deepEqual(calls, ['default']);
});

test('public bulletin and market feeds work without sign-in', async () => {
  clearPublicFeedCache();
  const rss = `<?xml version="1.0"?><rss><channel><item><title>Public campus headline</title><link>https://www.bbc.com/news/world-africa-1</link><pubDate>Sun, 27 Dec 2026 08:00:00 GMT</pubDate></item></channel></rss>`;
  const started = await startServer({
    port: 0,
    dbPath: ':memory:',
    groqApiKey: '',
    openaiApiKey: '',
    xaiApiKey: '',
    publicFetch: async url => {
      if (String(url).includes('rss') || String(url).includes('feed')) return new Response(rss, { status: 200 });
      if (String(url).includes('HomePageRates')) {
        return new Response(JSON.stringify([{ Name: 'Rand per US Dollar', Value: 17.7528, Date: '2026-12-24', SectionName: 'Exchange rates' }]), { status: 200 });
      }
      return new Response('missing', { status: 404 });
    }
  });
  const base = `http://127.0.0.1:${started.port}`;
  try {
    const bulletins = await fetch(`${base}/api/bulletins`);
    assert.equal(bulletins.status, 200);
    const news = await bulletins.json();
    assert.equal(news.live, true);
    assert.equal(news.items[0].title, 'Public campus headline');
    assert.equal(news.items[0].source, 'SABC News');

    const markets = await fetch(`${base}/api/markets`);
    assert.equal(markets.status, 200);
    const figures = await markets.json();
    assert.equal(figures.available, true);
    assert.equal(figures.indicators[0].value, 17.7528);
    assert.match(figures.source, /Reserve Bank/);
  } finally {
    clearPublicFeedCache();
    await new Promise(resolve => started.server.close(resolve));
    started.db.close();
  }
});
