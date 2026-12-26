import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { resolve, dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { startServer } from '../scripts/serve.mjs';
import { openDatabase } from '../server/db.mjs';
import { readProgress, writeProgress } from '../server/progress-sync.mjs';
import { mergeProgress } from '../js/services/merge-progress.js';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');

test('plans are separate per learner and enforce AI access on the server', async () => {
  let fail = false;
  const started = await startServer({
    port: 0,
    dbPath: ':memory:',
    tutorFetch: async () => fail
      ? new Response('busy', { status: 429 })
      : new Response('Start with a specific example.', { status: 200 })
  });
  const base = `http://127.0.0.1:${started.port}`;
  const previous = process.env.ERUDAI_DEMO_PLANS;
  try {
    const request = async (path, cookie, method = 'GET', body) => {
      const response = await fetch(`${base}${path}`, {
        method,
        headers: { ...(cookie ? { Cookie: cookie } : {}), ...(body ? { 'Content-Type': 'application/json' } : {}) },
        body: body ? JSON.stringify(body) : undefined
      });
      return { status: response.status, data: await response.json() };
    };
    const register = async username => {
      const response = await fetch(`${base}/api/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, password: 'study-pass', name: 'Learner', grade: '11' })
      });
      assert.equal(response.status, 201);
      return response.headers.get('set-cookie').split(';')[0];
    };

    assert.equal((await request('/api/plan')).status, 401);
    const a = await register('plan_a');
    const b = await register('plan_b');
    const initial = await request('/api/plan', a);
    assert.equal(initial.data.plan, 'free');
    assert.equal(initial.data.checkoutLive, false);

    assert.equal((await request('/api/tutor', a, 'POST', { question: 'Review my CV', mode: 'career' })).status, 403);
    assert.equal((await request('/api/plan', a, 'PUT', { plan: 'unknown' })).status, 400);

    fail = true;
    assert.notEqual((await request('/api/tutor', a, 'POST', { question: 'What is a cell?' })).status, 200);
    assert.equal((await request('/api/plan', a)).data.usage.count, 0);
    fail = false;

    for (let i = 0; i < 10; i += 1) {
      assert.equal((await request('/api/tutor', a, 'POST', { question: 'What is a cell?' })).status, 200);
    }
    assert.equal((await request('/api/tutor', a, 'POST', { question: 'What is a cell?' })).status, 429);

    for (const plan of ['student', 'pro', 'career']) {
      const changed = await request('/api/plan', a, 'PUT', { plan });
      assert.equal(changed.status, 200);
      assert.equal(changed.data.plan, plan);
    }
    assert.equal((await request('/api/tutor', a, 'POST', { question: 'Review my CV', mode: 'career' })).status, 200);
    assert.equal((await request('/api/plan', b)).data.plan, 'free');

    process.env.ERUDAI_DEMO_PLANS = 'off';
    assert.equal((await request('/api/plan', a, 'PUT', { plan: 'free' })).status, 403);
    assert.equal((await request('/api/plan', a)).data.canSwitch, false);
  } finally {
    if (previous === undefined) delete process.env.ERUDAI_DEMO_PLANS;
    else process.env.ERUDAI_DEMO_PLANS = previous;
    await new Promise(done => started.server.close(done));
    started.db.close();
  }
});

test('offline progress merges concurrent devices and retries without duplicating XP', () => {
  const db = openDatabase(':memory:');
  try {
    db.prepare(`INSERT INTO learners (id, username, password_hash, name, grade, created_at)
      VALUES (1, 'sync_learner', 'unused', 'Learner', '11', ?)`).run(new Date().toISOString());
    const id = 1;
    const engagement = { focusSessions: 0 };
    const initial = {
      xp: 10,
      learning: {
        decks: [
          { id: 'one', title: 'Cells' },
          { id: 'two', title: 'Forces' }
        ],
        reviews: { card: { last: 100, reps: 1 } }
      }
    };
    const first = writeProgress(db, id, { progress: initial, engagement });

    const phone = structuredClone(initial);
    phone.xp += 5;
    phone.learning.decks = phone.learning.decks.filter(deck => deck.id !== 'one');
    phone.learning.decks[0].title = 'Forces and motion';
    phone.learning.reviews.card = { last: 300, reps: 3 };

    const laptop = structuredClone(initial);
    laptop.xp += 8;
    laptop.learning.decks = laptop.learning.decks.filter(deck => deck.id !== 'two');
    laptop.learning.decks.push({ id: 'three', title: 'Algebra' });
    laptop.learning.reviews.card = { last: 200, reps: 2 };

    writeProgress(db, id, {
      progress: laptop, engagement,
      sync: { baseRevision: first.revision, mutationId: 'laptop-1' }
    });
    const merged = writeProgress(db, id, {
      progress: phone, engagement,
      sync: { baseRevision: first.revision, mutationId: 'phone-1' }
    });
    assert.equal(merged.merged, true);
    assert.equal(merged.progress.xp, 23);
    assert.deepEqual(merged.progress.learning.decks.map(deck => deck.id).sort(), ['three', 'two']);
    assert.equal(merged.progress.learning.reviews.card.reps, 3);

    // The phone did not receive the response, earned more XP, and retried.
    const retry = structuredClone(phone);
    retry.xp += 4;
    writeProgress(db, id, {
      progress: retry, engagement,
      sync: { baseRevision: first.revision, mutationId: 'phone-2', unconfirmed: ['phone-1'] }
    });
    const final = readProgress(db, id).data.progress;
    assert.equal(final.xp, 27);
    assert.deepEqual(final.learning.decks.map(deck => deck.id).sort(), ['three', 'two']);
  } finally {
    db.close();
  }
});

test('concurrent exam answers keep their question positions', () => {
  const exam = {
    id: 'exam', deadline: 1000,
    questions: [{ q: 'A' }, { q: 'B' }, { q: 'C' }],
    answers: [null, null, null]
  };
  const wrap = learning => ({ progress: { learning }, engagement: {} });
  const base = wrap({ activeExam: exam, decks: [], exams: [] });
  const local = wrap({ activeExam: { ...exam, answers: [1, null, null] }, decks: [], exams: [] });
  const remote = wrap({ activeExam: { ...exam, answers: [null, 1, null] }, decks: [], exams: [] });
  assert.deepEqual(mergeProgress(base, local, remote).progress.learning.activeExam.answers, [1, 1, null]);

  const finished = wrap({ decks: [], exams: [{ id: 'exam', correct: 1 }] });
  assert.equal(mergeProgress(base, local, finished).progress.learning.activeExam, undefined);
});

test('browser modules resolve and are included in the offline cache', () => {
  const worker = readFileSync(join(root, 'sw.js'), 'utf8');
  const queue = [join(root, 'js/app.js')];
  const seen = new Set();
  while (queue.length) {
    const file = queue.shift();
    if (seen.has(file)) continue;
    seen.add(file);
    const relative = file.slice(root.length + 1).replaceAll('\\', '/');
    assert.ok(worker.includes(`'./${relative}'`), `${relative} is missing from the offline cache`);
    const source = readFileSync(file, 'utf8');
    for (const match of source.matchAll(/(?:from\s*|import\s*\()\s*['"](\.[^'"]+)['"]/g)) {
      const target = resolve(dirname(file), match[1]);
      assert.ok(existsSync(target), `${relative} imports missing file ${match[1]}`);
      if (target.startsWith(join(root, 'js') + '/')) queue.push(target);
    }
  }
  const index = readFileSync(join(root, 'index.html'), 'utf8');
  for (const match of index.matchAll(/<link[^>]+href="\.\/(css\/[^"]+)"/g)) {
    assert.ok(worker.includes(`'./${match[1]}'`), `${match[1]} is missing from the offline cache`);
  }
});
