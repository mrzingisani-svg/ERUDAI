import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { startServer } from '../scripts/serve.mjs';
import { generateLocal } from '../js/services/generate.js';
import {
  defaultLearning, scheduleReview, recordDay, streakInfo, levelInfo,
  recordTopic, masteryList, studyPath, dueCards, tutorContext, learningBadges
} from '../js/services/learning.js';

const notes = 'The nucleus contains the genetic material of a cell. Mitochondria release energy through cellular respiration. Ribosomes are structures that assemble proteins.';

test('local generation creates flashcards, quizzes, summaries and diagrams', () => {
  const result = generateLocal(notes);
  assert.equal(result.flashcards.length, 3);
  assert.equal(result.quiz.length, 3);
  assert.ok(result.summary.length > 0);
  assert.equal(result.diagram.length, 3);
  for (const question of result.quiz) {
    assert.ok(question.options[question.answer]);
    assert.equal(new Set(question.options).size, question.options.length);
  }
  assert.throws(() => generateLocal(''), /complete sentence/);
});

test('spaced repetition schedules failed and successful reviews differently', () => {
  const now = Date.UTC(2026, 11, 26, 8);
  const again = scheduleReview(null, 'again', now);
  const good = scheduleReview(null, 'good', now);
  const easy = scheduleReview(null, 'easy', now);
  assert.equal(again.due - now, 10 * 60 * 1000);
  assert.equal(good.interval, 1);
  assert.equal(easy.interval, 3);
  const second = scheduleReview(good, 'good', good.due);
  const third = scheduleReview(second, 'good', second.due);
  assert.ok(third.interval > second.interval);
  assert.throws(() => scheduleReview(null, 'unknown', now));
});

test('daily activity builds streaks, levels and badges', () => {
  const progress = { xp: 0, learning: defaultLearning(), practice: {} };
  recordDay(progress, 10, new Date(2026, 11, 24, 12));
  recordDay(progress, 10, new Date(2026, 11, 25, 12));
  recordDay(progress, 20, new Date(2026, 11, 26, 12));
  assert.deepEqual(streakInfo(progress, new Date(2026, 11, 26, 18)), { current: 3, longest: 3, today: true });
  assert.equal(streakInfo(progress, new Date(2026, 11, 28, 18)).current, 0);
  assert.equal(levelInfo(125).level, 2);
  assert.ok(learningBadges(progress).includes('daily-goal'));
  assert.ok(learningBadges(progress).includes('streak-three'));
});

test('study path and tutor adapt to weak topics and learner preferences', () => {
  const progress = { xp: 0, learning: defaultLearning(), practice: {} };
  progress.learning.onboarding.subjects = ['Physics / Science'];
  const learner = { grade: '12', subjects: [] };
  assert.match(studyPath(progress, learner)[0].href, /photosynthesis-module|dna-module|newtons-laws|momentum-impulse|electric-circuits/);
  recordTopic(progress, { id: 'module:dna-module', title: 'DNA and genetic information', subject: 'Physics / Science' }, false);
  assert.equal(masteryList(progress)[0].state, 'Needs practice');
  assert.equal(studyPath(progress, learner)[0].href, '#/study?module=dna-module');
  assert.equal(tutorContext(progress, 'Explain genetic information').level, 'foundation');

  const now = Date.now();
  progress.learning.reviews['starter:dna'] = scheduleReview(null, 'good', now);
  assert.ok(!dueCards(progress, now).some(card => card.id === 'starter:dna'));
  assert.ok(dueCards(progress, now + 2 * 86400000).some(card => card.id === 'starter:dna'));
});

test('tutor proxy supports Socratic conversation and structured generation', async () => {
  const requests = [];
  const started = await startServer({
    port: 0,
    dbPath: ':memory:',
    groqApiKey: '',
    openaiApiKey: '',
    tutorFetch: async (url, options) => {
      const body = JSON.parse(options.body);
      requests.push(body);
      if (body.messages[0].content.includes('Create study material')) {
        return new Response(JSON.stringify({
          choices: [{ message: { content: JSON.stringify(generateLocal(notes)) } }]
        }));
      }
      return new Response(JSON.stringify({ choices: [{ message: { content: 'What do you notice about the tilt of the Earth?' } }] }));
    }
  });
  const base = `http://127.0.0.1:${started.port}`;
  try {
    const registered = await fetch(`${base}/api/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username: 'phase_one', password: 'study-pass', name: 'Lebo', grade: '11' })
    });
    const cookie = registered.headers.getSetCookie()[0].split(';')[0];
    const ask = body => fetch(`${base}/api/tutor`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: cookie },
      body: JSON.stringify(body)
    });

    const socratic = await ask({ question: 'Why do seasons change?', mode: 'socratic', context: { level: 'foundation' } });
    assert.equal(socratic.status, 200);
    assert.match((await socratic.json()).answer, /\?$/);
    assert.match(requests.at(-1).messages[0].content, /Socratic/);
    assert.match(requests.at(-1).messages[0].content, /Grade 11/);

    const early = await ask({ question: 'Tell me the answer', mode: 'reveal' });
    assert.equal(early.status, 400);

    const generated = await ask({ question: notes, mode: 'generate' });
    assert.equal(generated.status, 200);
    assert.equal((await generated.json()).material.quiz.length, 3);

    const compressed = await fetch(`${base}/js/app.js`, { headers: { 'Accept-Encoding': 'gzip' } });
    assert.equal(compressed.headers.get('content-encoding'), 'gzip');
    const etag = compressed.headers.get('etag');
    const unchanged = await fetch(`${base}/js/app.js`, { headers: { 'If-None-Match': etag } });
    assert.equal(unchanged.status, 304);
  } finally {
    await new Promise(resolve => started.server.close(resolve));
    started.db.close();
  }
});

test('offline shell includes all application modules and excludes large optional libraries', () => {
  const worker = readFileSync(new URL('../sw.js', import.meta.url), 'utf8');
  const shell = worker.slice(worker.indexOf('const SHELL'), worker.indexOf("self.addEventListener('install'"));
  const paths = [...shell.matchAll(/'\.\/([^']*)'/g)].map(match => match[1]).filter(Boolean);
  for (const path of paths) assert.ok(existsSync(new URL(`../${path}`, import.meta.url)), path);
  assert.ok(!shell.includes('three.module'));
  assert.ok(!shell.includes('pdf.min'));
  for (const path of ['js/features/study.js', 'js/services/learning.js', 'js/services/files.js', 'css/study.css']) {
    assert.ok(paths.includes(path), path);
  }
});
