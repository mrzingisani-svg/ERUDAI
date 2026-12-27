import test from 'node:test';
import assert from 'node:assert/strict';
import { startServer } from '../scripts/serve.mjs';
import { courses } from '../js/data/courses.js';

async function setup() {
  const started = await startServer({ port: 0, dbPath: ':memory:' });
  const base = `http://127.0.0.1:${started.port}`;
  const account = async (username, role = 'learner') => {
    const response = await fetch(`${base}/api/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username, password: 'study-pass', name: `${username} Surname`, grade: role === 'parent' ? '' : '11', role })
    });
    assert.equal(response.status, 201);
    const { learner } = await response.json();
    const cookie = response.headers.get('set-cookie').split(';')[0];
    return {
      id: learner.id,
      learner,
      async call(path, method = 'GET', body) {
        const res = await fetch(`${base}${path}`, {
          method,
          headers: { Cookie: cookie, ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}) },
          body: body !== undefined ? JSON.stringify(body) : undefined
        });
        return { status: res.status, data: await res.json() };
      }
    };
  };
  return {
    started, base, account,
    close: async () => {
      await new Promise(done => started.server.close(done));
      started.db.close();
    }
  };
}

test('parents only see shared progress while the learner keeps the link', async () => {
  const app = await setup();
  try {
    const learner = await app.account('learner_one');
    const parent = await app.account('parent_one', 'parent');
    const other = await app.account('parent_two', 'parent');
    assert.equal(parent.learner.role, 'parent');
    assert.equal((await fetch(`${app.base}/api/family`)).status, 401);

    await learner.call('/api/progress', 'PUT', {
      progress: {
        xp: 30,
        goals: [{ text: 'Finish algebra' }],
        events: [
          { at: new Date().toISOString(), ruleId: 'tutor-turn', detail: 'PRIVATE TUTOR QUESTION', points: 2 },
          { at: new Date().toISOString(), ruleId: 'module-complete', detail: 'linear-equations', points: 20 }
        ],
        learning: {
          savedTutor: [{ question: 'PRIVATE TUTOR QUESTION', answer: 'PRIVATE ANSWER' }],
          career: { cv: { contact: 'PRIVATE CV' } },
          decks: [{ id: 'd1', title: 'PRIVATE NOTES' }]
        }
      },
      engagement: { focusSessions: 1 }
    });

    assert.equal((await parent.call(`/api/family/${learner.id}`)).status, 404);
    assert.equal((await learner.call('/api/family/invite', 'POST', {})).status, 400);
    const invite = await learner.call('/api/family/invite', 'POST', { consent: true });
    assert.equal(invite.status, 201);
    assert.equal((await learner.call('/api/family/link', 'POST', { code: invite.data.code })).status, 403);
    assert.equal((await parent.call('/api/family/link', 'POST', { code: invite.data.code })).status, 200);
    assert.equal((await other.call('/api/family/link', 'POST', { code: invite.data.code })).status, 404);

    const summary = await parent.call(`/api/family/${learner.id}`);
    assert.equal(summary.status, 200);
    assert.equal(summary.data.xp, 30);
    assert.deepEqual(summary.data.goals, ['Finish algebra']);
    assert.equal(summary.data.recent.length, 2);
    assert.doesNotMatch(JSON.stringify(summary.data), /PRIVATE|password|study-pass/);
    assert.equal((await other.call(`/api/family/${learner.id}`)).status, 404);
    assert.equal((await parent.call(`/api/family/${learner.id}`, 'PUT', { xp: 100 })).status, 404);

    assert.equal((await learner.call(`/api/family/${parent.id}`, 'DELETE')).status, 200);
    assert.equal((await parent.call(`/api/family/${learner.id}`)).status, 404);
  } finally {
    await app.close();
  }
});

test('private study rooms enforce membership, moderation and message limits', async () => {
  const app = await setup();
  try {
    const owner = await app.account('room_owner');
    const friend = await app.account('room_friend');
    const outsider = await app.account('room_outsider');
    const created = await owner.call('/api/rooms', 'POST', { name: 'Maths revision', moduleId: 'linear-equations' });
    assert.equal(created.status, 201);
    const { id, code } = created.data.room;
    const path = `/api/rooms/${id}`;

    assert.equal((await outsider.call(path)).status, 404);
    assert.equal((await friend.call('/api/rooms/join', 'POST', { code })).status, 200);
    const detail = await owner.call(path);
    assert.deepEqual(detail.data.members.map(member => member.name), ['room_owner', 'room_friend']);
    assert.equal((await friend.call(path, 'PUT', { moduleId: 'dna-module' })).status, 403);
    assert.equal((await owner.call(path, 'PUT', { moduleId: 'dna-module', locked: true })).status, 200);
    assert.equal((await outsider.call('/api/rooms/join', 'POST', { code })).status, 403);

    assert.equal((await friend.call(`${path}/messages`, 'POST', { text: 'Call me on 082 123 4567' })).status, 400);
    assert.equal((await friend.call(`${path}/messages`, 'POST', { text: 'See https://example.com' })).status, 400);
    assert.equal((await friend.call(`${path}/messages`, 'POST', { text: 'x'.repeat(201) })).status, 400);
    const sent = await friend.call(`${path}/messages`, 'POST', { text: 'What does DNA stand for?' });
    assert.equal(sent.status, 201);
    const messageId = sent.data.messages[0].id;
    const reported = await owner.call(`${path}/report`, 'POST', { messageId, reason: 'other' });
    assert.equal(reported.data.messages.length, 0);
    assert.equal(app.started.db.prepare('SELECT COUNT(*) AS n FROM room_reports').get().n, 1);

    assert.equal((await friend.call(`${path}/messages`, 'POST', { preset: 'thanks' })).status, 201);
    assert.equal((await friend.call(`${path}/messages`, 'POST', { preset: 'hello' })).status, 201);
    assert.equal((await friend.call(`${path}/messages`, 'POST', { preset: 'hello' })).status, 429);

    assert.equal((await owner.call(`${path}/remove`, 'POST', { learnerId: friend.id })).status, 200);
    assert.equal((await friend.call(path)).status, 404);
    await owner.call(path, 'PUT', { locked: false });
    assert.equal((await friend.call('/api/rooms/join', 'POST', { code })).status, 403);
    assert.equal((await owner.call(path, 'DELETE')).status, 200);
    assert.equal((await owner.call('/api/rooms')).data.rooms.length, 0);
  } finally {
    await app.close();
  }
});

test('certificates require completed courses or paths and are issued once', async () => {
  const app = await setup();
  try {
    const learner = await app.account('certificate_learner');
    assert.equal((await learner.call('/api/certificates', 'POST', { programId: 'course-intro-ai' })).status, 409);
    const course = courses[0];
    const lessons = Object.fromEntries(course.lessons.map(lesson => [lesson.id, true]));
    await learner.call('/api/progress', 'PUT', {
      progress: {
        lessons,
        quizzes: { [course.id]: { passed: true, correct: 3, total: 3 } },
        learning: { modules: { 'newtons-laws': { completed: true }, 'electric-circuits': { completed: true }, 'momentum-impulse': { completed: true } } }
      }
    });
    const issued = await learner.call('/api/certificates', 'POST', { programId: 'course-intro-ai' });
    assert.equal(issued.status, 201);
    assert.match(issued.data.certificate.notice, /not an official school, exam or industry certificate/);
    const again = await learner.call('/api/certificates', 'POST', { programId: 'course-intro-ai' });
    assert.equal(again.data.certificate.id, issued.data.certificate.id);
    assert.equal((await learner.call('/api/certificates', 'POST', { programId: 'path-physical-sciences' })).status, 201);
    assert.equal((await learner.call('/api/certificates', 'POST', { programId: 'path-mathematics' })).status, 409);
    const verified = await learner.call('/api/certificates/verify', 'POST', { id: issued.data.certificate.id });
    assert.equal(verified.data.certificate.title, course.title);
    assert.equal((await learner.call('/api/plan')).data.checkoutLive, false);
  } finally {
    await app.close();
  }
});
