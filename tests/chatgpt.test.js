import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { startServer } from '../scripts/serve.mjs';
import { askLiveTutor, getTutorCatalog, resetTutorCooldowns } from '../server/tutor.mjs';
import { OPENAI_AI_MODELS, chatgptMissingMessage } from '../js/services/ai-models.js';
import { findTutorVisual } from '../js/services/tutor-visuals.js';
import { quoteForDay, studyQuotes } from '../js/data/study-quotes.js';

function cookieFrom(response) {
  const header = response.headers.getSetCookie?.() || [];
  const raw = header[0] || response.headers.get('set-cookie') || '';
  return raw.split(';')[0];
}

test('browser tutor files never contain an OpenAI API key', () => {
  const files = [
    '../js/services/ai-service.js',
    '../js/services/ai-models.js',
    '../js/features/guided-tutor.js',
    '../js/services/tutor.js',
    '../index.html'
  ];
  for (const file of files) {
    const source = readFileSync(new URL(file, import.meta.url), 'utf8');
    assert.doesNotMatch(source, /sk-[A-Za-z0-9]+/);
    assert.doesNotMatch(source, /OPENAI_API_KEY\s*[:=]\s*['"][^'"]+['"]/);
  }
  const server = readFileSync(new URL('../server/tutor.mjs', import.meta.url), 'utf8');
  assert.match(server, /process\.env\.OPENAI_API_KEY/);
});

test('tutor catalog reports ChatGPT as unavailable when the server key is missing', () => {
  const catalog = getTutorCatalog({ groqApiKey: '', openaiApiKey: '' });
  assert.equal(catalog.chatgptConfigured, false);
  assert.match(catalog.chatgptMessage, /OPENAI_API_KEY/);
  assert.equal(catalog.models.find(item => item.id === 'chatgpt').available, false);
  assert.ok(catalog.models.some(item => item.id === 'auto'));
});

test('choosing ChatGPT without a server key fails clearly and Auto still uses the free models', async () => {
  resetTutorCooldowns();
  await assert.rejects(
    () => askLiveTutor({
      question: 'Explain photosynthesis',
      groqApiKey: '',
      openaiApiKey: '',
      xaiApiKey: '',
      preferredModel: 'chatgpt',
      tutorFetch: async () => new Response('should not be called', { status: 500 })
    }),
    error => error.status === 503 && error.message === chatgptMissingMessage()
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
  assert.equal(auto.chatgptConfigured, false);
  assert.match(auto.answer, /glucose/);
});

test('configured ChatGPT is used when Auto has no Groq key and stays on the server', async () => {
  resetTutorCooldowns();
  const calls = [];
  const result = await askLiveTutor({
    question: 'Explain inertia',
    preferredModel: 'auto',
    groqApiKey: '',
    openaiApiKey: 'test-openai-key',
    xaiApiKey: '',
    tutorFetch: async (url, init) => {
      calls.push({ url: String(url), auth: init.headers.Authorization || '', model: JSON.parse(init.body).model });
      if (String(url).includes('api.openai.com')) {
        return new Response(JSON.stringify({
          choices: [{ message: { content: 'Inertia resists a change in motion.' } }]
        }), { status: 200 });
      }
      return new Response('free model should wait', { status: 500 });
    }
  });
  assert.equal(result.provider, 'chatgpt');
  assert.equal(result.modelId, OPENAI_AI_MODELS[0].model);
  assert.equal(result.chatgptConfigured, true);
  assert.equal(calls[0].url.includes('api.openai.com'), true);
  assert.equal(calls[0].auth, 'Bearer test-openai-key');
  assert.equal(calls.length, 1);
});

test('server model list and ChatGPT selection stay authenticated and never echo the key', async () => {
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
    const registered = await fetch(`${base}/api/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username: 'chatgpt_user', password: 'study-pass', name: 'Amina', grade: '11' })
    });
    const cookie = cookieFrom(registered);
    const catalog = await fetch(`${base}/api/tutor/models`, { headers: { Cookie: cookie } });
    assert.equal(catalog.status, 200);
    const body = await catalog.json();
    assert.equal(body.chatgptConfigured, false);
    assert.equal(JSON.stringify(body).includes('test-openai-key'), false);
    assert.ok(body.models.some(item => item.id === 'chatgpt' && item.available === false));

    const chatgpt = await fetch(`${base}/api/tutor`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: cookie },
      body: JSON.stringify({ question: 'What is a cell?', model: 'chatgpt' })
    });
    assert.equal(chatgpt.status, 503);
    const chatgptBody = await chatgpt.json();
    assert.match(chatgptBody.error, /OPENAI_API_KEY/);
    assert.equal(JSON.stringify(chatgptBody).includes('Bearer'), false);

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

test('tutor visuals match lesson pictures and study quotes stay short', () => {
  const photo = findTutorVisual('Explain photosynthesis', 'Plants make glucose.');
  assert.equal(photo.kind, 'svg');
  assert.match(photo.svg, /leaf/i);
  assert.match(photo.note, /not been independently verified/);
  const solver = findTutorVisual('2x+3=11', 'x = 4');
  assert.ok(solver);
  assert.ok(studyQuotes.every(quote => quote.text && quote.author && quote.source && quote.url));
  assert.ok(studyQuotes.some(quote => quote.author === 'Nelson Mandela' && quote.text === 'Education is the most powerful weapon we can use to change the world.'));
  const daily = quoteForDay(new Date('2026-12-27'));
  assert.equal(typeof daily.text, 'string');
  assert.ok(daily.author);
});


test('tutor diagrams never trigger from unrelated answer text', () => {
  assert.equal(findTutorVisual('How do I start freelancing?', 'Use a function to calculate revenue with an equation.'), null);
  assert.equal(findTutorVisual('How do I budget my income?', 'Assets and liabilities can affect your finances.'), null);
  assert.equal(findTutorVisual('What is an AI agent?', 'A function can help automate tasks.'), null);
});
