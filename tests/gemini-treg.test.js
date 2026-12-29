import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { loadEnvFile, startServer } from '../scripts/serve.mjs';
import { GEMINI_FLASH_MODELS, askGemini } from '../server/gemini.mjs';
import {
  TREG_ANSWER_TOOL,
  TREG_EXA_ANSWER_TOOL,
  TREG_MAX_COST_USD,
  TREG_SEARCH_TOOL,
  askTregAnswer,
  callTregSearch,
  shouldGroundWithTreg
} from '../server/treg.mjs';
import { askLiveTutor, getTutorCatalog, resetTutorCooldowns } from '../server/tutor.mjs';
import { BYO_PROVIDERS, tregMissingMessage } from '../js/services/ai-models.js';

function cookieFrom(response) {
  const header = response.headers.getSetCookie?.() || [];
  const raw = header[0] || response.headers.get('set-cookie') || '';
  return raw.split(';')[0];
}

test('browser tutor files never contain Gemini or Treg secrets', () => {
  const files = [
    '../js/services/ai-service.js',
    '../js/services/ai-models.js',
    '../js/services/tutor.js',
    '../js/features/guided-tutor.js',
    '../index.html'
  ];
  for (const file of files) {
    const source = readFileSync(new URL(file, import.meta.url), 'utf8');
    assert.doesNotMatch(source, /GEMINI_API_KEY\s*[:=]\s*['"][^'"]+['"]/);
    assert.doesNotMatch(source, /TREG_TOKEN\s*[:=]\s*['"][^'"]+['"]/);
    assert.doesNotMatch(source, /eyJ1aWQiOj/);
  }
  assert.equal(BYO_PROVIDERS.gemini.model, 'gemini-helium');
});

test('Gemini uses current active models, sends history, and stops on invalid key without leaking it', async () => {
  assert.deepEqual(GEMINI_FLASH_MODELS, ['gemini-helium', 'gemini-3.5-flash-lite', 'gemini-3.1-flash-lite']);
  assert.equal(GEMINI_FLASH_MODELS.some(m => m.includes('2.5')), false);

  const seen = [];
  const ok = await askGemini({
    prompt: 'What is Newton second law?',
    system: 'Be concise.',
    history: [
      { role: 'user', content: 'Hi' },
      { role: 'assistant', content: 'Hello learner!' }
    ],
    geminiApiKey: 'secret-gem-key',
    geminiFetch: async (url, init) => {
      seen.push({ url: String(url), key: init.headers['x-goog-api-key'], body: JSON.parse(init.body) });
      if (String(url).includes('gemini-helium')) {
        return new Response(JSON.stringify({ error: { message: 'Temporary outage' } }), { status: 503 });
      }
      return new Response(JSON.stringify({
        candidates: [{ content: { parts: [{ text: 'F = ma.' }] } }]
      }), { status: 200 });
    }
  });
  assert.equal(ok.model, 'gemini-3.5-flash-lite');
  assert.equal(ok.answer, 'F = ma.');
  assert.equal(seen[0].key, 'secret-gem-key');
  assert.equal(seen[0].body.contents.length, 3);
  assert.equal(seen[0].body.contents[1].role, 'model');

  const authCalls = [];
  await assert.rejects(
    () => askGemini({
      prompt: 'Test',
      geminiApiKey: 'bad-secret-key',
      geminiFetch: async url => {
        authCalls.push(String(url));
        return new Response(JSON.stringify({
          error: { message: 'API key bad-secret-key not valid.' }
        }), { status: 401 });
      }
    }),
    error => !error.message.includes('bad-secret-key') && error.message.includes('[redacted]')
  );
  assert.equal(authCalls.length, 1);
});

test('Gemini remains the primary AI in Auto mode even when other keyed providers are configured', async () => {
  resetTutorCooldowns();
  const calls = [];
  const result = await askLiveTutor({
    question: 'Explain mitosis and meiosis',
    preferredModel: 'auto',
    geminiApiKey: 'test-gemini-key',
    groqApiKey: 'test-groq-key',
    openaiApiKey: 'test-openai-key',
    xaiApiKey: 'test-xai-key',
    tregToken: '',
    tutorFetch: async url => {
      calls.push(String(url));
      if (String(url).includes('generativelanguage.googleapis.com')) {
        return new Response(JSON.stringify({
          candidates: [{ content: { parts: [{ text: 'Mitosis produces identical cells; meiosis produces gametes.' }] } }]
        }), { status: 200 });
      }
      return new Response('should not run before Gemini', { status: 500 });
    }
  });
  assert.equal(result.provider, 'gemini');
  assert.equal(result.modelId, 'gemini-helium');
  assert.equal(result.geminiConfigured, true);
  assert.equal(calls.length, 1);
  assert.match(calls[0], /generativelanguage\.googleapis\.com/);
});

test('Treg uses :free daily routes with cost cap and metadata headers', async () => {
  assert.equal(shouldGroundWithTreg('Latest 2026 NSFAS bursary deadline', 'explain'), true);
  assert.equal(shouldGroundWithTreg('Latest 2026 NSFAS bursary deadline', 'socratic'), false);
  assert.equal(shouldGroundWithTreg('Factorise x^2 - 5x + 6', 'explain'), false);

  const calls = [];
  const search = await callTregSearch({
    query: 'Grade 12 CAPS past papers',
    tregToken: 'test-treg-token',
    tregOrg: 'mr-s-team-y045kd',
    tregFetch: async (url, init) => {
      calls.push({ url: String(url), headers: init.headers });
      return new Response(JSON.stringify({
        output: {
          results: [
            { title: 'DBE Past Papers', url: 'https://www.education.gov.za/papers', snippet: 'Official past exam papers.' },
            { title: 'Bad JS link', url: 'javascript:alert(1)', snippet: 'Must be filtered.' }
          ]
        }
      }), {
        status: 200,
        headers: { 'x-treg-cost-micro': '0', 'x-treg-call-id': 'call_123' }
      });
    }
  });
  assert.equal(calls[0].url, `https://treg.to/call/${TREG_SEARCH_TOOL}`);
  assert.equal(calls[0].headers['X-Treg-Token'], 'test-treg-token');
  assert.equal(calls[0].headers['X-Treg-Org'], 'mr-s-team-y045kd');
  assert.equal(calls[0].headers['X-Treg-Route-Max-Cost'], TREG_MAX_COST_USD);
  assert.equal('X-Treg-Meta' in calls[0].headers, false);
  assert.equal(search.costMicro, 0);
  assert.equal(search.results.length, 2);
  assert.equal(search.results[1].url, '');

  const answerCalls = [];
  const answer = await askTregAnswer({
    query: 'What is Newton second law?',
    tregToken: 'test-treg-token',
    tregOrg: 'mr-s-team-y045kd',
    tregFetch: async url => {
      answerCalls.push(String(url));
      if (String(url).includes(TREG_ANSWER_TOOL)) {
        return new Response(JSON.stringify({ answered: false }), { status: 200 });
      }
      if (String(url).includes(TREG_EXA_ANSWER_TOOL)) {
        return new Response(JSON.stringify({
          answer: 'Force equals mass times acceleration.',
          citations: [{ title: 'Physics Guide', url: 'https://example.org/newton' }]
        }), { status: 200, headers: { 'x-treg-cost-micro': '0' } });
      }
      return new Response('unexpected', { status: 500 });
    }
  });
  assert.match(answer.answer, /Force equals mass times acceleration/);
  assert.match(answer.answer, /Physics Guide/);
  assert.equal(answer.tool, TREG_EXA_ANSWER_TOOL);
  assert.equal(answerCalls.length, 2);

  // Stop without hitting paid routes if :free daily quota is exhausted.
  const limitCalls = [];
  await assert.rejects(
    () => askTregAnswer({
      query: 'Test limit',
      tregToken: 'test-treg-token',
      tregFetch: async url => {
        limitCalls.push(String(url));
        return new Response('limit reached', { status: 429 });
      }
    }),
    error => error.status === 429 && /daily free call limit/i.test(error.message)
  );
  assert.equal(limitCalls.length, 1);
});

test('Gemini synthesizes answers grounded by Treg free web search when both are configured', async () => {
  resetTutorCooldowns();
  let geminiSystem = '';
  const result = await askLiveTutor({
    question: 'Where can I find Grade 12 past papers for 2026?',
    mode: 'explain',
    preferredModel: 'auto',
    geminiApiKey: 'test-gemini-key',
    tregToken: 'test-treg-token',
    tregOrg: 'mr-s-team-y045kd',
    tregFetch: async () => new Response(JSON.stringify({
      output: {
        results: [
          { title: 'SA Papers', url: 'https://www.sapapers.co.za/grade-12', snippet: 'Free NSC Grade 12 past papers and memos.' }
        ]
      }
    }), { status: 200, headers: { 'x-treg-cost-micro': '0' } }),
    tutorFetch: async (_url, init) => {
      const payload = JSON.parse(init.body);
      geminiSystem = payload.systemInstruction?.parts?.[0]?.text || '';
      return new Response(JSON.stringify({
        candidates: [{ content: { parts: [{ text: 'You can practise using SA Papers (https://www.sapapers.co.za/grade-12).' }] } }]
      }), { status: 200 });
    }
  });
  assert.equal(result.provider, 'gemini');
  assert.equal(result.groundedBy, 'treg');
  assert.equal(result.sources.length, 1);
  assert.match(geminiSystem, /SA Papers/);
  assert.match(result.modelName, /Gemini.*Treg web/);
});

test('server tutor catalog, Treg selection, and /api/tutor/search stay authenticated and leak-free', async () => {
  const missingCatalog = getTutorCatalog({ geminiApiKey: '', tregToken: '' });
  assert.equal(missingCatalog.tregConfigured, false);
  assert.match(missingCatalog.tregMessage, /TREG_TOKEN/);
  assert.equal(missingCatalog.models.find(m => m.id === 'treg').available, false);
  assert.equal(tregMissingMessage().includes('TREG_TOKEN'), true);

  const started = await startServer({
    port: 0,
    dbPath: ':memory:',
    groqApiKey: '',
    openaiApiKey: '',
    xaiApiKey: '',
    geminiApiKey: '',
    tregToken: 'server-only-treg-token',
    tregOrg: 'mr-s-team-y045kd',
    tregFetch: async url => {
      if (String(url).includes(TREG_SEARCH_TOOL)) {
        return new Response(JSON.stringify({
          output: { results: [{ title: 'Test Paper Hub', url: 'https://example.org/papers', snippet: 'Grade 12 revision.' }] }
        }), { status: 200, headers: { 'x-treg-cost-micro': '0' } });
      }
      return new Response(JSON.stringify({
        answer: 'Grounded Treg study answer.',
        citations: [{ title: 'Test Paper Hub', url: 'https://example.org/papers' }]
      }), { status: 200, headers: { 'x-treg-cost-micro': '0' } });
    }
  });
  const base = `http://127.0.0.1:${started.port}`;
  try {
    const blocked = await fetch(`${base}/api/tutor/search`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ query: 'math' })
    });
    assert.equal(blocked.status, 401);

    const registered = await fetch(`${base}/api/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username: 'treg_user', password: 'study-pass', name: 'Zandi', grade: '12' })
    });
    const cookie = cookieFrom(registered);

    const catalog = await (await fetch(`${base}/api/tutor/models`, { headers: { Cookie: cookie } })).json();
    assert.equal(catalog.tregConfigured, true);
    assert.equal(JSON.stringify(catalog).includes('server-only-treg-token'), false);
    assert.equal(catalog.models.find(m => m.id === 'treg').available, true);

    const search = await fetch(`${base}/api/tutor/search`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: cookie },
      body: JSON.stringify({ query: 'Grade 12 Maths' })
    });
    assert.equal(search.status, 200);
    const searchBody = await search.json();
    assert.equal(searchBody.costMicro, 0);
    assert.equal(searchBody.results[0].title, 'Test Paper Hub');

    const treg = await fetch(`${base}/api/tutor`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: cookie },
      body: JSON.stringify({ question: 'Explain CAPS Grade 12', model: 'treg' })
    });
    assert.equal(treg.status, 200);
    const tregBody = await treg.json();
    assert.equal(tregBody.provider, 'treg');
    assert.match(tregBody.answer, /Grounded Treg study answer/);
    assert.equal(JSON.stringify(tregBody).includes('server-only-treg-token'), false);
  } finally {
    await started.close();
  }
});

test('loadEnvFile populates missing env vars without overwriting existing values', () => {
  const dir = mkdtempSync(join(tmpdir(), 'erudai-env-'));
  const file = join(dir, '.env');
  const existingKey = 'ERUDAI_TEST_EXISTING_VAR';
  const freshKey = 'ERUDAI_TEST_FRESH_VAR';
  process.env[existingKey] = 'keep-me';
  delete process.env[freshKey];
  try {
    writeFileSync(file, `# comment\n${existingKey}=overwrite\n${freshKey}="loaded-value"\n`);
    loadEnvFile(file);
    assert.equal(process.env[existingKey], 'keep-me');
    assert.equal(process.env[freshKey], 'loaded-value');
  } finally {
    delete process.env[existingKey];
    delete process.env[freshKey];
    rmSync(dir, { recursive: true, force: true });
  }
});
