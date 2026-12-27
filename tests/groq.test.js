import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { startServer } from '../scripts/serve.mjs';
import { askLiveTutor, getTutorCatalog, resetTutorCooldowns } from '../server/tutor.mjs';
import { GROQ_AI_MODELS, groqMissingMessage } from '../js/services/ai-models.js';

function cookieFrom(response) {
  const header = response.headers.getSetCookie?.() || [];
  const raw = header[0] || response.headers.get('set-cookie') || '';
  return raw.split(';')[0];
}

test('browser tutor files never contain a Groq API key', () => {
  const files = [
    '../js/services/ai-service.js',
    '../js/services/ai-models.js',
    '../js/features/guided-tutor.js',
    '../js/services/tutor.js',
    '../index.html'
  ];
  for (const file of files) {
    const source = readFileSync(new URL(file, import.meta.url), 'utf8');
    assert.doesNotMatch(source, /gsk_[A-Za-z0-9]+/);
    assert.doesNotMatch(source, /GROQ_API_KEY\s*[:=]\s*['"][^'"]+['"]/);
  }
  const server = readFileSync(new URL('../server/tutor.mjs', import.meta.url), 'utf8');
  assert.match(server, /process\.env\.GROQ_API_KEY/);
});

test('tutor catalog reports Groq as unavailable when the server key is missing', async () => {
  const catalog = getTutorCatalog({ groqApiKey: '' });
  assert.equal(catalog.groqConfigured, false);
  assert.match(catalog.groqMessage, /GROQ_API_KEY/);
  assert.equal(catalog.models[0].id, 'auto');
  assert.equal(catalog.models.find(item => item.id === 'groq').available, false);
  assert.ok(catalog.models.some(item => item.id === 'ovh'));
});

test('choosing Groq without a server key fails clearly and Auto still uses the free models', async () => {
  resetTutorCooldowns();
  await assert.rejects(
    () => askLiveTutor({
      question: 'Explain photosynthesis',
      groqApiKey: '',
      openaiApiKey: '',
      xaiApiKey: '',
      preferredModel: 'groq',
      tutorFetch: async () => new Response('should not be called', { status: 500 })
    }),
    error => error.status === 503 && error.message === groqMissingMessage()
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
  assert.equal(auto.groqConfigured, false);
  assert.match(auto.answer, /glucose/);
});

test('configured Groq is tried first for Auto and stays on the server', async () => {
  resetTutorCooldowns();
  const calls = [];
  const result = await askLiveTutor({
    question: 'Explain inertia',
    preferredModel: 'auto',
    groqApiKey: 'test-groq-key',
    openaiApiKey: '',
    xaiApiKey: '',
    tutorFetch: async (url, init) => {
      calls.push({ url: String(url), auth: init.headers.Authorization || '', model: JSON.parse(init.body).model });
      if (String(url).includes('api.groq.com')) {
        return new Response(JSON.stringify({
          choices: [{ message: { content: 'Inertia resists a change in motion.' } }]
        }), { status: 200 });
      }
      return new Response('free model should wait', { status: 500 });
    }
  });
  assert.equal(result.provider, 'groq');
  assert.equal(result.modelId, GROQ_AI_MODELS[0].model);
  assert.equal(result.groqConfigured, true);
  assert.equal(calls[0].url.includes('api.groq.com'), true);
  assert.equal(calls[0].auth, 'Bearer test-groq-key');
  assert.equal(calls.length, 1);
});

test('server model list and Groq selection stay authenticated and never echo the key', async () => {
  const started = await startServer({
    port: 0,
    dbPath: ':memory:',
    groqApiKey: '',
    openaiApiKey: '',
    tutorFetch: async () => new Response(JSON.stringify({
      choices: [{ message: { content: 'A cell is the basic unit of life.' } }]
    }), { status: 200 })
  });
  const base = `http://127.0.0.1:${started.port}`;
  try {
    const blocked = await fetch(`${base}/api/tutor/models`);
    assert.equal(blocked.status, 401);

    const registered = await fetch(`${base}/api/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username: 'groq_user', password: 'study-pass', name: 'Amina', grade: '11' })
    });
    const cookie = cookieFrom(registered);
    const catalog = await fetch(`${base}/api/tutor/models`, { headers: { Cookie: cookie } });
    assert.equal(catalog.status, 200);
    const body = await catalog.json();
    assert.equal(body.groqConfigured, false);
    assert.equal(JSON.stringify(body).includes('test-groq-key'), false);
    assert.ok(body.models.some(item => item.id === 'auto'));
    assert.ok(body.models.some(item => item.id === 'groq' && item.available === false));

    const groq = await fetch(`${base}/api/tutor`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: cookie },
      body: JSON.stringify({ question: 'What is a cell?', model: 'groq' })
    });
    assert.equal(groq.status, 503);
    const groqBody = await groq.json();
    assert.match(groqBody.error, /GROQ_API_KEY/);
    assert.equal(JSON.stringify(groqBody).includes('Bearer'), false);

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
