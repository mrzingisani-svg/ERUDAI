import test from 'node:test';
import assert from 'node:assert/strict';
import { normaliseRoute, readHashRoute } from '../js/core/router.js';
import { cleanLearnerText } from '../js/shared/validation.js';
import { escapeHtml } from '../js/shared/dom.js';
import { safeEval } from '../js/shared/safe-eval.js';
import { createAiService } from '../js/services/ai-service.js';
import { convertUnits, describeStats } from '../js/services/tutor.js';
import { opportunities } from '../js/data/opportunities.js';
import { assessments } from '../js/data/assessments.js';
import { practiceSets, normalisePracticeAnswer } from '../js/data/practice.js';

test('route normalisation prevents unknown pages', () => {
  assert.equal(normaliseRoute('unknown', ['overview']), 'overview');
  assert.equal(normaliseRoute('tutor', ['overview', 'tutor']), 'tutor');
});

test('learner text is trimmed and bounded', () => {
  assert.equal(cleanLearnerText('  learn  ', 5), 'learn');
});

test('HTML escaping blocks markup injection', () => {
  assert.equal(escapeHtml('<img src=x onerror=alert(1)>'), '&lt;img src=x onerror=alert(1)&gt;');
});

test('safeEval calculates arithmetic and rejects unsafe input', () => {
  assert.equal(safeEval('2 + 3 * 4'), 14);
  assert.equal(safeEval('sqrt(9)'), 3);
  assert.throws(() => safeEval('alert(1)'), /Unknown name|Unsupported/);
  assert.throws(() => safeEval('2 / 0'), /zero/);
});

test('unit conversion and stats helpers stay local', () => {
  assert.equal(convertUnits(2, 'km', 'm', 'length'), 2000);
  assert.equal(convertUnits(32, 'F', 'C', 'temperature'), 0);
  const stats = describeStats('4 8 8 10');
  assert.equal(stats.mean, 7.5);
  assert.equal(stats.median, 8);
});

test('AI service stays local when live mode is off', async () => {
  const result = await createAiService().ask('Explain photosynthesis', { live: false });
  assert.equal(result.mode, 'demo');
  assert.match(result.answer, /Lite mode/);
});

test('opportunity cards keep official https sources and dated windows', () => {
  assert.ok(opportunities.length >= 4);
  for (const item of opportunities) {
    assert.match(item.source, /^https:\/\//);
    assert.match(item.applyUrl, /^https:\/\//);
    assert.ok(item.opens);
    assert.ok(item.closes);
  }
  const nsfas = opportunities.find(item => item.id === 'nsfas-2027');
  assert.equal(nsfas.opens, '18 September 2026');
  assert.equal(nsfas.closes, '31 October 2026 at 23:59 SAST');
});

test('assessments include a picture for each question', () => {
  for (const assessment of assessments) {
    for (const question of assessment.questions) {
      assert.match(question.art, /<svg /);
    }
  }
});

test('practice sets include a worked solution and a checkable answer', () => {
  assert.ok(practiceSets.length >= 2);
  for (const set of practiceSets) {
    for (const question of set.questions) {
      assert.ok(question.hint);
      assert.ok(question.solution);
      assert.equal(normalisePracticeAnswer(` ${question.answer} `), normalisePracticeAnswer(question.answer));
    }
  }
});

test('hash reader falls back when location is missing a route', () => {
  globalThis.location = { hash: '#/not-a-page' };
  assert.equal(readHashRoute(['overview', 'tutor'], 'overview'), 'overview');
});

test('browser 4-model free AI fallback switches models on rate limit', async () => {
  const { askDirectFreeAi } = await import('../js/services/ai-service.js');
  const { createCooldownTracker, FREE_AI_MODELS } = await import('../js/services/ai-models.js');
  assert.equal(FREE_AI_MODELS.length, 4);
  const tracker = createCooldownTracker({ rateLimitMs: 60_000, errorMs: 25_000 });
  const tried = [];
  const res = await askDirectFreeAi('What is osmosis?', {
    mode: 'explain',
    tracker,
    fetchImpl: async (url, init) => {
      const model = init?.body ? JSON.parse(init.body).model : 'get';
      tried.push(model);
      if (tried.length < 4) return new Response('Too many requests', { status: 429 });
      return new Response(JSON.stringify({ choices: [{ message: { content: 'Osmosis is water moving across a membrane.' } }] }), { status: 200 });
    }
  });
  assert.equal(res.provider, 'pollinations');
  assert.equal(res.fallbackUsed, true);
  assert.equal(tried.length, 4);
  assert.match(res.answer, /Osmosis/);
});
