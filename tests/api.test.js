import test from 'node:test';
import assert from 'node:assert/strict';
import { startServer } from '../scripts/serve.mjs';
import { hashPassword, verifyPassword } from '../server/auth.mjs';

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
    tutorFetch: async url => {
      if (String(url).includes('ovh.net')) return new Response('busy', { status: 429 });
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
    assert.match(body.answer, /inputs/);
  } finally {
    await new Promise(resolve => started.server.close(resolve));
    started.db.close();
  }
});
