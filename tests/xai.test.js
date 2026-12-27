import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { startServer } from '../scripts/serve.mjs';
import { askLiveTutor, getTutorCatalog, resetTutorCooldowns } from '../server/tutor.mjs';
import { XAI_AI_MODELS, grokMissingMessage } from '../js/services/ai-models.js';

function cookieFrom(response) {
  const header = response.headers.getSetCookie?.() || [];
  const raw = header[0] || response.headers.get('set-cookie') || '';
  return raw.split(';')[0];
}

test('browser tutor files never contain an xAI API key', () => {
  const files = [
    '../js/services/ai-service.js',
    '../js/services/ai-models.js',
    '../js/features/guided-tutor.js',
    '../js/services/tutor.js',
    '../index.html'
  ];
  for (const file of files) {
    const source = readFileSync(new URL(file, import.meta.url), 'utf8');
    assert.doesNotMatch(source, /xai-[A-Za-z0-9]{8,}/);
    assert.doesNotMatch(source, /XAI_API_KEY\s*[:=]\s*['"][^'"]+['"]/);
  }
  const server = readFileSync(new URL('../server/tutor.mjs', import.meta.url), 'utf8');
  assert.match(server, /process\.env\.XAI_API_KEY/);
});

test('tutor catalog reports Grok as unavailable when the server key is missing', () => {
  const catalog = getTutorCatalog({ groqApiKey: '', openaiApiKey: '', xaiApiKey: '' });
  assert.equal(catalog.grokConfigured, false);
  assert.match(catalog.grokMessage, /XAI_API_KEY/);
  assert.equal(catalog.models.find(item => item.id === 'grok').available, false);
  assert.ok(catalog.models.some(item => item.id === 'auto'));
});

test('choosing Grok without a server key fails clearly and Auto still uses the free models', async () => {
  resetTutorCooldowns();
  await assert.rejects(
    () => askLiveTutor({
      question: 'Explain photosynthesis',
      groqApiKey: '',
      openaiApiKey: '',
      xaiApiKey: '',
      preferredModel: 'grok',
      tutorFetch: async () => new Response('should not be called', { status: 500 })
    }),
    error => error.status === 503 && error.message === grokMissingMessage()
  );

  const auto = await askLiveTutor({
    question: 'Explain photosynthesis',
    groqApiKey: '',
    openaiApiKey: '',
    xaiApiKey: '',
    preferredModel: 'auto',
    tutorFetch: async () => new Response(JSON.stringify({
      choices: [{ message: { content: 'Plants make glucose from light.' } }]
    }), { status: 200 })
  });
  assert.equal(auto.provider, 'ovh');
  assert.equal(auto.grokConfigured, false);
  assert.match(auto.answer, /glucose/);
});

test('configured Grok is used when Auto has no Groq key and stays on the server', async () => {
  resetTutorCooldowns();
  const calls = [];
  const result = await askLiveTutor({
    question: 'Explain inertia',
    preferredModel: 'auto',
    groqApiKey: '',
    openaiApiKey: '',
    xaiApiKey: 'test-xai-key',
    tutorFetch: async (url, init) => {
      calls.push({ url: String(url), auth: init.headers.Authorization || '', model: JSON.parse(init.body).model });
      if (String(url).includes('api.x.ai')) {
        return new Response(JSON.stringify({
          choices: [{ message: { content: 'Inertia resists a change in motion.' } }]
        }), { status: 200 });
      }
      return new Response('free model should wait', { status: 500 });
    }
  });
  assert.equal(result.provider, 'grok');
  assert.equal(result.modelId, XAI_AI_MODELS[0].model);
  assert.equal(result.grokConfigured, true);
  assert.equal(calls[0].url.includes('api.x.ai'), true);
  assert.equal(calls[0].auth, 'Bearer test-xai-key');
  assert.equal(calls.length, 1);
});

test('server model list and Grok selection stay authenticated and never echo the key', async () => {
  const started = await startServer({
    port: 0,
    dbPath: ':memory:',
    groqApiKey: '',
    openaiApiKey: '',
    xaiApiKey: '',
    tutorFetch: async () => new Response(JSON.stringify({
      choices: [{ message: { content: 'A cell is the basic unit of life.' } }]
    }), { status: 200 })
  });
  const base = `http://127.0.0.1:${started.port}`;
  try {
    const registered = await fetch(`${base}/api/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username: 'grok_user', password: 'study-pass', name: 'Amina', grade: '12' })
    });
    const cookie = cookieFrom(registered);
    const catalog = await fetch(`${base}/api/tutor/models`, { headers: { Cookie: cookie } });
    assert.equal(catalog.status, 200);
    const body = await catalog.json();
    assert.equal(body.grokConfigured, false);
    assert.equal(JSON.stringify(body).includes('test-xai-key'), false);
    assert.ok(body.models.some(item => item.id === 'grok' && item.available === false));

    const grok = await fetch(`${base}/api/tutor`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: cookie },
      body: JSON.stringify({ question: 'What is a cell?', model: 'grok' })
    });
    assert.equal(grok.status, 503);
    const grokBody = await grok.json();
    assert.match(grokBody.error, /XAI_API_KEY/);
    assert.equal(JSON.stringify(grokBody).includes('Bearer'), false);

    const auto = await fetch(`${base}/api/tutor`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: cookie },
      body: JSON.stringify({ question: 'What is a cell?', model: 'auto' })
    });
    assert.equal(auto.status, 200);
    const autoBody = await auto.json();
    assert.equal(autoBody.provider, 'ovh');
    assert.match(autoBody.answer, /cell/);
  } finally {
    await new Promise(resolve => started.server.close(resolve));
    started.db.close();
  }
});
