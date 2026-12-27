import { randomBytes, randomInt } from 'node:crypto';
import { hashToken } from './auth.mjs';
import { readProgress } from './progress-sync.mjs';
import { studyModules } from '../js/data/modules.js';
import { courses } from '../js/data/courses.js';
import { achievementRules } from '../js/data/achievements.js';
import { certificatePrograms, programProgress, CERTIFICATE_NOTICE } from '../js/data/certificates.js';
import { roomPresets, roomStatuses, reportReasons } from '../js/data/rooms.js';

const DAY = 24 * 60 * 60 * 1000;
const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const obj = value => value && typeof value === 'object' && !Array.isArray(value) ? value : {};
const arr = value => Array.isArray(value) ? value : [];
const str = (value, max = 120) => typeof value === 'string' || typeof value === 'number'
  ? String(value).replace(/\s+/g, ' ').trim().slice(0, max) : '';
const num = value => Number.isFinite(Number(value)) ? Math.max(0, Number(value)) : 0;
const fail = (status, message) => { throw Object.assign(new Error(message), { status }); };
const normaliseCode = value => str(value, 40).toUpperCase().replace(/[\s-]/g, '');
const firstName = value => str(value, 80).split(' ')[0] || 'Learner';

function code(length = 8) {
  return Array.from({ length }, () => ALPHABET[randomInt(ALPHABET.length)]).join('');
}

function saDay(date = new Date()) {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Africa/Johannesburg' }).format(date);
}

function safeText(value, max, label) {
  if (typeof value !== 'string') fail(400, `Enter ${label}.`);
  const text = value.normalize('NFKC').replace(/[\u0000-\u001f\u007f\u200b-\u200f\u202a-\u202e\u2060-\u206f]/g, ' ').replace(/\s+/g, ' ').trim();
  if (!text) fail(400, `Enter ${label}.`);
  if (text.length > max) fail(400, `Use ${max} characters or fewer for ${label}.`);
  const lower = text.toLowerCase();
  const digits = text.replace(/[\s().+-]/g, '');
  if (/https?:|www\.|@|\b[\w-]+\.(?:com|net|org|co|za|io|me|app|xyz|link)\b/i.test(lower)
      || /\d{7,}/.test(digits)
      || /\b(?:whatsapp|telegram|snapchat|instagram|tiktok)\b/i.test(lower)) {
    fail(400, 'Keep contact details, social media accounts and links out of study rooms.');
  }
  const words = lower.replace(/0/g, 'o').replace(/1/g, 'i').replace(/3/g, 'e').replace(/4/g, 'a').replace(/\$/g, 's');
  if (/\b(?:f+u+c+k+\w*|shit\w*|bitch\w*|bastard\w*|asshole\w*|cunt\w*|porn\w*|nudes?|sex|sexy|kill yourself|kys|suicide|retard\w*|slut\w*|whore\w*)\b/i.test(words)) {
    fail(400, 'This message was not sent. Use respectful language and keep the room focused on studying.');
  }
  return text;
}

function certificate(row) {
  return {
    id: row.id, programId: row.program_id, learnerName: row.learner_name,
    title: row.title, kind: row.kind, issuedAt: row.issued_at, notice: CERTIFICATE_NOTICE
  };
}

export function learnerSummary(db, learnerId, now = new Date()) {
  const learner = db.prepare('SELECT id, name, grade FROM learners WHERE id = ?').get(learnerId);
  if (!learner) fail(404, 'Learner not found.');
  const p = obj(readProgress(db, learnerId).data.progress);
  const learning = obj(p.learning);
  const days = obj(learning.days);
  const onboarding = obj(learning.onboarding);
  const active = key => num(obj(days[key]).activities) > 0;
  const dayOffset = offset => saDay(new Date(now.getTime() + offset * DAY));
  let current = 0;
  let offset = active(dayOffset(0)) ? 0 : -1;
  while (active(dayOffset(offset)) && current < 1000) {
    current += 1;
    offset -= 1;
  }
  let longest = 0;
  let run = 0;
  let previous = null;
  for (const key of Object.keys(days).filter(key => /^\d{4}-\d{2}-\d{2}$/.test(key) && active(key)).sort()) {
    const time = Date.parse(`${key}T00:00:00Z`);
    run = previous !== null && time - previous === DAY ? run + 1 : 1;
    longest = Math.max(longest, run);
    previous = time;
  }

  const lessons = obj(p.lessons);
  const quizzes = obj(p.quizzes);
  const modules = obj(learning.modules);
  const labels = new Map(achievementRules.map(rule => [rule.id, rule.action]));
  labels.set('lesson-complete', 'Completed a course lesson');
  labels.set('practice-exam', 'Completed a practice exam');
  labels.set('study', 'Studied');
  labels.set('tutor-turn', 'Used the tutor');

  const recent = arr(p.events).filter(event => event && typeof event === 'object').map(event => {
    const at = new Date(event.at);
    if (Number.isNaN(at.getTime())) return null;
    let title = labels.get(event.ruleId) || 'Studied';
    // Only include details that match built-in learning material.
    if (event.ruleId === 'module-complete') {
      const module = studyModules.find(item => item.id === event.detail);
      if (module) title = `Completed: ${module.title}`;
    } else if (event.ruleId === 'course-complete') {
      const course = courses.find(item => item.id === event.detail);
      if (course) title = `Passed: ${course.title}`;
    }
    return { title, at: at.toISOString(), points: num(event.points) };
  }).filter(Boolean).sort((a, b) => b.at.localeCompare(a.at)).slice(0, 12);

  const topics = Object.entries(obj(learning.topics)).flatMap(([id, topic]) => {
    const module = id.startsWith('module:') && studyModules.find(item => `module:${item.id}` === id);
    if (!module) return [];
    const t = obj(topic);
    return [{ title: module.title, subject: module.subject, attempts: num(t.attempts), correct: num(t.correct) }];
  });

  const updated = db.prepare('SELECT updated_at FROM progress WHERE learner_id = ?').get(learnerId)?.updated_at || null;
  return {
    learner: { id: learner.id, name: learner.name, grade: learner.grade },
    xp: num(p.xp),
    streak: { current, longest },
    dailyGoal: {
      target: num(onboarding.dailyGoal) || 20,
      today: num(obj(days[dayOffset(0)]).xp)
    },
    goals: arr(p.goals).map(goal => str(typeof goal === 'string' ? goal : obj(goal).text, 120)).filter(Boolean).slice(-30),
    weeklyPlan: arr(p.plan).slice(0, 30).map(item => ({
      day: str(obj(item).day, 20), subject: str(obj(item).subject, 60), session: str(obj(item).session, 80)
    })),
    week: Array.from({ length: 7 }, (_, index) => {
      const day = dayOffset(index - 6);
      return { day, xp: num(obj(days[day]).xp), activities: num(obj(days[day]).activities) };
    }),
    completedModules: studyModules.filter(module => obj(modules[module.id]).completed === true).map(module => module.title),
    totalModules: studyModules.length,
    courses: courses.map(course => {
      const quiz = obj(quizzes[course.id]);
      return {
        title: course.title,
        completed: course.lessons.filter(lesson => lessons[lesson.id]).length,
        total: course.lessons.length,
        passed: quiz.passed === true,
        score: Number.isFinite(quiz.correct) ? `${num(quiz.correct)}/${num(quiz.total)}` : ''
      };
    }),
    topics,
    recent,
    focusSessions: num(obj(readProgress(db, learnerId).data.engagement).focusSessions),
    certificates: db.prepare('SELECT * FROM issued_certificates WHERE learner_id = ? ORDER BY issued_at DESC').all(learnerId).map(certificate),
    updatedAt: updated
  };
}

export function createCommunityApi(db, { json, readBody }) {
  const attempts = new Map();

  function transaction(fn) {
    db.exec('BEGIN IMMEDIATE');
    try {
      const result = fn();
      db.exec('COMMIT');
      return result;
    } catch (error) {
      db.exec('ROLLBACK');
      throw error;
    }
  }

  function limit(learnerId, action, max, windowMs) {
    const key = `${learnerId}:${action}`;
    const now = Date.now();
    const recent = (attempts.get(key) || []).filter(time => now - time < windowMs);
    if (recent.length >= max) fail(429, 'Too many attempts. Wait a little and try again.');
    recent.push(now);
    attempts.set(key, recent);
    if (attempts.size > 5000) {
      for (const [k, times] of attempts) {
        if (!times.length || now - times[times.length - 1] > 15 * 60 * 1000) attempts.delete(k);
      }
    }
  }

  const count = (sql, ...args) => Number(db.prepare(sql).get(...args).n);

  function uniqueRoomCode() {
    for (;;) {
      const value = code();
      if (!db.prepare('SELECT 1 FROM study_rooms WHERE code = ?').get(value)) return value;
    }
  }

  function getRoom(roomId, learnerId, ownerOnly = false) {
    const room = db.prepare(`
      SELECT r.* FROM study_rooms r
      JOIN room_members m ON m.room_id = r.id
      WHERE r.id = ? AND m.learner_id = ?
    `).get(roomId, learnerId);
    if (!room) fail(404, 'This study room is unavailable, or you are no longer a member.');
    if (ownerOnly && room.owner_id !== learnerId) fail(403, 'Only the room creator can do this.');
    return room;
  }

  function cleanMessages() {
    db.prepare('DELETE FROM room_messages WHERE created_at < ?').run(Date.now() - 7 * DAY);
  }

  function roomDetail(roomId, learnerId) {
    const room = getRoom(roomId, learnerId);
    const now = Date.now();
    db.prepare('UPDATE room_members SET last_seen = ? WHERE room_id = ? AND learner_id = ?').run(now, roomId, learnerId);
    const members = db.prepare(`
      SELECT m.learner_id, m.status, m.last_seen, l.name
      FROM room_members m JOIN learners l ON l.id = m.learner_id
      WHERE m.room_id = ? ORDER BY m.joined_at, m.learner_id
    `).all(roomId).map(member => ({
      id: member.learner_id,
      name: firstName(member.name),
      owner: member.learner_id === room.owner_id,
      self: member.learner_id === learnerId,
      active: now - member.last_seen < 60_000,
      status: member.status
    }));
    const messages = db.prepare(`
      SELECT m.id, m.learner_id, m.body, m.created_at, l.name
      FROM room_messages m JOIN learners l ON l.id = m.learner_id
      WHERE m.room_id = ? AND m.hidden = 0 AND m.created_at >= ?
      ORDER BY m.id DESC LIMIT 50
    `).all(roomId, now - 7 * DAY).reverse().map(message => ({
      id: message.id, name: firstName(message.name), body: message.body,
      self: message.learner_id === learnerId, createdAt: new Date(message.created_at).toISOString()
    }));
    return {
      room: {
        id: room.id, code: room.code, name: room.name, moduleId: room.module_id,
        locked: Boolean(room.locked), owner: room.owner_id === learnerId,
        focusEndsAt: room.focus_ends_at
      },
      members, messages
    };
  }

  function checkRoomLimit(learnerId) {
    if (count('SELECT COUNT(*) AS n FROM room_members WHERE learner_id = ?', learnerId) >= 10) {
      fail(409, 'You can belong to 10 study rooms. Leave a room before joining or creating another.');
    }
  }

  return async function handleCommunity(request, response, url, learner) {
    const path = url.pathname;
    const method = request.method;
    if (!/^\/api\/(?:family|rooms|certificates)(?:\/|$)/.test(path)) return false;
    let body = {};
    if (['POST', 'PUT', 'PATCH', 'DELETE'].includes(method)) {
      body = await readBody(request, 4_000);
      if (!body || typeof body !== 'object' || Array.isArray(body)) fail(400, 'Send a JSON object.');
    }
    const send = (data, status = 200) => { json(response, status, data); return true; };
    const isParent = learner.role === 'parent';

    if (path === '/api/family' && method === 'GET') {
      if (isParent) {
        const learners = db.prepare(`
          SELECT l.id, l.name, l.grade FROM parent_links p
          JOIN learners l ON l.id = p.learner_id WHERE p.parent_id = ? ORDER BY l.name
        `).all(learner.id);
        return send({ role: 'parent', learners });
      }
      const parents = db.prepare(`
        SELECT l.id, l.name, l.username, p.created_at AS linkedAt FROM parent_links p
        JOIN learners l ON l.id = p.parent_id WHERE p.learner_id = ? ORDER BY p.created_at
      `).all(learner.id);
      const invite = db.prepare('SELECT expires_at FROM parent_invites WHERE learner_id = ? AND expires_at > ?').get(learner.id, Date.now());
      return send({ role: 'learner', parents, inviteExpiresAt: invite?.expires_at || null });
    }

    if (path === '/api/family/invite' && method === 'POST') {
      if (isParent) fail(403, 'Only a learner can create an invitation for a parent.');
      if (body.consent !== true) fail(400, 'Confirm that you want to share your study progress.');
      limit(learner.id, 'invite', 10, 15 * 60 * 1000);
      if (count('SELECT COUNT(*) AS n FROM parent_links WHERE learner_id = ?', learner.id) >= 3) {
        fail(409, 'You can link up to 3 parents. Remove one before inviting another.');
      }
      const value = code(10);
      const expiresAt = Date.now() + DAY;
      db.prepare(`
        INSERT INTO parent_invites (learner_id, code_hash, expires_at) VALUES (?, ?, ?)
        ON CONFLICT(learner_id) DO UPDATE SET code_hash = excluded.code_hash, expires_at = excluded.expires_at
      `).run(learner.id, hashToken(value), expiresAt);
      return send({ code: value, expiresAt }, 201);
    }

    if (path === '/api/family/invite' && method === 'DELETE') {
      db.prepare('DELETE FROM parent_invites WHERE learner_id = ?').run(learner.id);
      return send({ ok: true });
    }

    if (path === '/api/family/link' && method === 'POST') {
      if (!isParent) fail(403, 'Sign in with a parent account to link a learner.');
      limit(learner.id, 'link', 10, 15 * 60 * 1000);
      const value = normaliseCode(body.code);
      const learnerId = transaction(() => {
        const invite = db.prepare('SELECT * FROM parent_invites WHERE code_hash = ? AND expires_at > ?').get(hashToken(value), Date.now());
        if (!invite) fail(404, 'This invitation code is invalid or has expired.');
        if (invite.learner_id === learner.id) fail(400, 'You cannot link your own account.');
        const existing = db.prepare('SELECT 1 FROM parent_links WHERE parent_id = ? AND learner_id = ?').get(learner.id, invite.learner_id);
        if (!existing) {
          if (count('SELECT COUNT(*) AS n FROM parent_links WHERE learner_id = ?', invite.learner_id) >= 3) fail(409, 'This learner already has 3 linked parents.');
          if (count('SELECT COUNT(*) AS n FROM parent_links WHERE parent_id = ?', learner.id) >= 10) fail(409, 'You can link up to 10 learners.');
          db.prepare('INSERT INTO parent_links (parent_id, learner_id, created_at) VALUES (?, ?, ?)').run(learner.id, invite.learner_id, new Date().toISOString());
        }
        db.prepare('DELETE FROM parent_invites WHERE learner_id = ?').run(invite.learner_id);
        return invite.learner_id;
      });
      return send({ ok: true, learnerId });
    }

    const family = path.match(/^\/api\/family\/(\d+)$/);
    if (family) {
      const other = Number(family[1]);
      const parentId = isParent ? learner.id : other;
      const learnerId = isParent ? other : learner.id;
      const linked = db.prepare('SELECT 1 FROM parent_links WHERE parent_id = ? AND learner_id = ?').get(parentId, learnerId);
      if (!linked) fail(404, 'No linked account was found.');
      if (method === 'GET' && isParent) return send(learnerSummary(db, learnerId));
      if (method === 'DELETE') {
        db.prepare('DELETE FROM parent_links WHERE parent_id = ? AND learner_id = ?').run(parentId, learnerId);
        return send({ ok: true });
      }
    }

    if (path.startsWith('/api/rooms')) {
      if (isParent) fail(403, 'Study rooms are for learner accounts.');
      cleanMessages();

      if (path === '/api/rooms' && method === 'GET') {
        const rooms = db.prepare(`
          SELECT r.id, r.name, r.module_id AS moduleId, r.owner_id AS ownerId,
            (SELECT COUNT(*) FROM room_members x WHERE x.room_id = r.id) AS members
          FROM study_rooms r JOIN room_members m ON m.room_id = r.id
          WHERE m.learner_id = ? ORDER BY r.created_at DESC
        `).all(learner.id);
        return send({ rooms });
      }

      if (path === '/api/rooms' && method === 'POST') {
        limit(learner.id, 'create-room', 10, 15 * 60 * 1000);
        const name = safeText(body.name, 50, 'a room name');
        const moduleId = body.moduleId || studyModules[0].id;
        if (!studyModules.some(module => module.id === moduleId)) fail(400, 'Choose a lesson.');
        const id = transaction(() => {
          checkRoomLimit(learner.id);
          const now = new Date().toISOString();
          const result = db.prepare('INSERT INTO study_rooms (code, name, owner_id, module_id, created_at) VALUES (?, ?, ?, ?, ?)')
            .run(uniqueRoomCode(), name, learner.id, moduleId, now);
          const roomId = Number(result.lastInsertRowid);
          db.prepare('INSERT INTO room_members (room_id, learner_id, last_seen, joined_at) VALUES (?, ?, ?, ?)')
            .run(roomId, learner.id, Date.now(), now);
          return roomId;
        });
        return send(roomDetail(id, learner.id), 201);
      }

      if (path === '/api/rooms/join' && method === 'POST') {
        limit(learner.id, 'join-room', 15, 15 * 60 * 1000);
        const id = transaction(() => {
          const room = db.prepare('SELECT * FROM study_rooms WHERE code = ?').get(normaliseCode(body.code));
          if (!room) fail(404, 'No study room was found with this code.');
          if (db.prepare('SELECT 1 FROM room_bans WHERE room_id = ? AND learner_id = ?').get(room.id, learner.id)) {
            fail(403, 'You cannot join this study room.');
          }
          if (db.prepare('SELECT 1 FROM room_members WHERE room_id = ? AND learner_id = ?').get(room.id, learner.id)) return room.id;
          if (room.locked) fail(403, 'This study room is locked.');
          if (count('SELECT COUNT(*) AS n FROM room_members WHERE room_id = ?', room.id) >= 8) fail(409, 'This study room is full. Rooms can have up to 8 learners.');
          checkRoomLimit(learner.id);
          db.prepare('INSERT INTO room_members (room_id, learner_id, last_seen, joined_at) VALUES (?, ?, ?, ?)')
            .run(room.id, learner.id, Date.now(), new Date().toISOString());
          return room.id;
        });
        return send(roomDetail(id, learner.id));
      }

      const match = path.match(/^\/api\/rooms\/(\d+)(?:\/(messages|status|leave|remove|report|focus))?$/);
      if (match) {
        const roomId = Number(match[1]);
        const action = match[2] || '';
        const room = getRoom(roomId, learner.id);

        if (!action && method === 'GET') return send(roomDetail(roomId, learner.id));

        if (!action && method === 'PUT') {
          getRoom(roomId, learner.id, true);
          const moduleId = body.moduleId ?? room.module_id;
          if (!studyModules.some(module => module.id === moduleId)) fail(400, 'Choose a lesson.');
          const locked = typeof body.locked === 'boolean' ? Number(body.locked) : room.locked;
          db.prepare('UPDATE study_rooms SET module_id = ?, locked = ? WHERE id = ?').run(moduleId, locked, roomId);
          return send(roomDetail(roomId, learner.id));
        }

        if (!action && method === 'DELETE') {
          getRoom(roomId, learner.id, true);
          db.prepare('DELETE FROM study_rooms WHERE id = ?').run(roomId);
          return send({ ok: true });
        }

        if (action === 'leave' && method === 'POST') {
          if (room.owner_id === learner.id) fail(409, 'Close the room if you no longer need it.');
          db.prepare('DELETE FROM room_members WHERE room_id = ? AND learner_id = ?').run(roomId, learner.id);
          return send({ ok: true });
        }

        if (action === 'remove' && method === 'POST') {
          getRoom(roomId, learner.id, true);
          const memberId = Number(body.learnerId);
          if (memberId === learner.id) fail(400, 'You cannot remove yourself.');
          transaction(() => {
            const removed = db.prepare('DELETE FROM room_members WHERE room_id = ? AND learner_id = ?').run(roomId, memberId);
            if (!removed.changes) fail(404, 'This learner is not in the room.');
            db.prepare('INSERT OR IGNORE INTO room_bans (room_id, learner_id) VALUES (?, ?)').run(roomId, memberId);
          });
          return send(roomDetail(roomId, learner.id));
        }

        if (action === 'status' && method === 'PUT') {
          if (!roomStatuses.some(status => status.id === body.status)) fail(400, 'Choose a study status.');
          db.prepare('UPDATE room_members SET status = ? WHERE room_id = ? AND learner_id = ?').run(body.status, roomId, learner.id);
          return send(roomDetail(roomId, learner.id));
        }

        if (action === 'focus' && method === 'POST') {
          getRoom(roomId, learner.id, true);
          const minutes = Number(body.minutes);
          if (![0, 10, 25].includes(minutes)) fail(400, 'Choose a 10 or 25 minute session.');
          db.prepare('UPDATE study_rooms SET focus_ends_at = ? WHERE id = ?').run(minutes ? Date.now() + minutes * 60_000 : 0, roomId);
          return send(roomDetail(roomId, learner.id));
        }

        if (action === 'messages' && method === 'POST') {
          limit(learner.id, 'message', 6, 60_000);
          const preset = roomPresets.find(item => item.id === body.preset);
          if (body.preset !== undefined && !preset) fail(400, 'Choose an available message.');
          const text = preset ? preset.text : safeText(body.text, 200, 'a message');
          transaction(() => {
            db.prepare('INSERT INTO room_messages (room_id, learner_id, body, created_at) VALUES (?, ?, ?, ?)')
              .run(roomId, learner.id, text, Date.now());
            db.prepare(`
              DELETE FROM room_messages WHERE room_id = ? AND id NOT IN (
                SELECT id FROM room_messages WHERE room_id = ? ORDER BY id DESC LIMIT 100
              )
            `).run(roomId, roomId);
          });
          return send(roomDetail(roomId, learner.id), 201);
        }

        if (action === 'report' && method === 'POST') {
          const message = db.prepare('SELECT * FROM room_messages WHERE id = ? AND room_id = ?').get(Number(body.messageId), roomId);
          if (!message) fail(404, 'This message is no longer available.');
          if (body.remove === true) {
            if (message.learner_id !== learner.id && room.owner_id !== learner.id) fail(403, 'You cannot remove this message.');
            db.prepare('UPDATE room_messages SET hidden = 1 WHERE id = ?').run(message.id);
          } else {
            if (!reportReasons.some(reason => reason.id === body.reason)) fail(400, 'Choose a reason for reporting this message.');
            db.prepare('INSERT OR IGNORE INTO room_reports (message_id, reporter_id, reason, created_at) VALUES (?, ?, ?, ?)')
              .run(message.id, learner.id, body.reason, Date.now());
            db.prepare('UPDATE room_messages SET hidden = 1 WHERE id = ?').run(message.id);
          }
          return send(roomDetail(roomId, learner.id));
        }
      }
      fail(404, 'Unknown study room request.');
    }

    if (path === '/api/certificates' && method === 'GET') {
      const certificates = db.prepare('SELECT * FROM issued_certificates WHERE learner_id = ? ORDER BY issued_at DESC').all(learner.id).map(certificate);
      return send({ certificates });
    }

    if (path === '/api/certificates' && method === 'POST') {
      if (isParent) fail(403, 'Certificates are issued to learner accounts.');
      const program = certificatePrograms.find(item => item.id === body.programId);
      if (!program) fail(404, 'Choose an available course or learning path.');
      const existing = db.prepare('SELECT * FROM issued_certificates WHERE learner_id = ? AND program_id = ?').get(learner.id, program.id);
      if (existing) return send({ certificate: certificate(existing) });
      const progress = readProgress(db, learner.id).data.progress;
      if (!programProgress(program, progress).eligible) {
        fail(409, 'Complete every lesson and pass the required quizzes before getting this certificate.');
      }
      const id = `ERU-${randomBytes(8).toString('hex').toUpperCase()}`;
      db.prepare(`
        INSERT INTO issued_certificates (id, learner_id, program_id, learner_name, title, kind, issued_at)
        VALUES (?, ?, ?, ?, ?, ?, ?)
      `).run(id, learner.id, program.id, learner.name, program.title, program.kind, new Date().toISOString());
      const created = db.prepare('SELECT * FROM issued_certificates WHERE id = ?').get(id);
      return send({ certificate: certificate(created) }, 201);
    }

    if (path === '/api/certificates/verify' && method === 'POST') {
      limit(learner.id, 'verify-certificate', 30, 15 * 60 * 1000);
      const id = str(body.id, 60).toUpperCase();
      const row = db.prepare('SELECT * FROM issued_certificates WHERE id = ?').get(id);
      if (!row) fail(404, 'No MANCI AI certificate was found with this ID.');
      return send({ certificate: certificate(row) });
    }

    fail(404, 'Unknown API route.');
  };
}
