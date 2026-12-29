import { hashPassword, hashToken, createSessionToken, normaliseUsername, publicLearner, validPassword, validUsername, verifyPassword } from './auth.mjs';
import { askLiveTutor, cleanContext, cleanHistory, cleanPreferredModel, getTutorCatalog, TUTOR_MODES } from './tutor.mjs';
import { planStatus, setLearnerPlan, reserveAi } from './plans.mjs';
import { readProgress, writeProgress } from './progress-sync.mjs';
import { createCommunityApi } from './community.mjs';
import { loadBulletins, loadMarkets } from './public-feeds.mjs';
import { loadCandles } from './indicators.mjs';
import { followCatalog, readFollows, writeFollows } from './follows.mjs';
import { buildSocialFeed, toggleSocialAction } from './social-feed.mjs';
import { publicBackendStatus, replaceFollows, signInLearner, signUpLearner, supabaseConfig, writeSocialAction } from './supabase.mjs';

const COOKIE = 'erudai_session';
const SESSION_MS = 14 * 24 * 60 * 60 * 1000;
const loginAttempts = new Map();

function json(response, status, body, headers = {}) {
  response.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'X-Content-Type-Options': 'nosniff',
    'Referrer-Policy': 'strict-origin-when-cross-origin',
    'X-Frame-Options': 'DENY',
    'Cache-Control': 'no-store',
    ...headers
  });
  response.end(JSON.stringify(body));
}

function readCookie(request, name) {
  const raw = request.headers.cookie || '';
  for (const part of raw.split(';')) {
    const [key, ...rest] = part.trim().split('=');
    if (key === name) return decodeURIComponent(rest.join('='));
  }
  return '';
}

function cookieHeader(token, maxAge) {
  return `${COOKIE}=${encodeURIComponent(token)}; HttpOnly; SameSite=Lax; Path=/; Max-Age=${maxAge}`;
}

function cleanText(value, max) {
  return String(value ?? '').replace(/\s+/g, ' ').trim().slice(0, max);
}

function cleanSubjects(value) {
  const list = Array.isArray(value) ? value : String(value ?? '').split(',');
  return list.map(item => cleanText(item, 40)).filter(Boolean).slice(0, 8);
}

async function readBody(request, limit = 100_000) {
  const chunks = [];
  let size = 0;
  for await (const chunk of request) {
    size += chunk.length;
    if (size > limit) {
      const error = new Error('Request is too large.');
      error.status = 413;
      throw error;
    }
    chunks.push(chunk);
  }
  if (!chunks.length) return {};
  try {
    return JSON.parse(Buffer.concat(chunks).toString('utf8'));
  } catch {
    const error = new Error('Send JSON.');
    error.status = 400;
    throw error;
  }
}

function tooManyLogins(key) {
  const now = Date.now();
  const recent = (loginAttempts.get(key) || []).filter(time => now - time < 15 * 60 * 1000);
  loginAttempts.set(key, recent);
  return recent.length >= 8;
}

function noteLoginFailure(key) {
  const recent = loginAttempts.get(key) || [];
  recent.push(Date.now());
  loginAttempts.set(key, recent);
}

function currentLearner(db, request) {
  const token = readCookie(request, COOKIE);
  if (!token) return null;
  const session = db.prepare('SELECT learner_id, expires_at FROM sessions WHERE token_hash = ?').get(hashToken(token));
  if (!session || session.expires_at < Date.now()) {
    if (session) db.prepare('DELETE FROM sessions WHERE token_hash = ?').run(hashToken(token));
    return null;
  }
  return db.prepare('SELECT * FROM learners WHERE id = ?').get(session.learner_id) || null;
}

function startSession(db, learnerId) {
  const token = createSessionToken();
  db.prepare('INSERT INTO sessions (token_hash, learner_id, expires_at) VALUES (?, ?, ?)').run(hashToken(token), learnerId, Date.now() + SESSION_MS);
  return token;
}

function sameOrigin(request) {
  const origin = request.headers.origin;
  if (!origin) return true;
  try {
    return new URL(origin).host === request.headers.host;
  } catch {
    return false;
  }
}

export function createApi(db, {
  tutorFetch = fetch,
  groqApiKey,
  openaiApiKey,
  xaiApiKey,
  geminiApiKey,
  tregToken,
  tregOrg,
  tregFetch = tutorFetch,
  publicFetch = fetch,
  redis = null,
  chatHub = null
} = {}) {
  const handleCommunity = createCommunityApi(db, { json, readBody });
  return async function handleApi(request, response) {
    const url = new URL(request.url, 'http://localhost');
    if (!url.pathname.startsWith('/api/')) return false;
    if (!sameOrigin(request)) {
      json(response, 403, { error: 'This request was blocked.' });
      return true;
    }

    try {
      if (request.method === 'GET' && url.pathname === '/api/health') {
        json(response, 200, { ok: true, service: 'erudai', backend: publicBackendStatus().mode });
        return true;
      }

      if (request.method === 'GET' && url.pathname === '/api/backend') {
        json(response, 200, publicBackendStatus());
        return true;
      }

      if (request.method === 'GET' && url.pathname === '/api/bulletins') {
        json(response, 200, await loadBulletins(publicFetch, { redis, geminiApiKey }));
        return true;
      }

      if (request.method === 'GET' && url.pathname === '/api/markets') {
        json(response, 200, await loadMarkets(publicFetch, { redis }));
        return true;
      }

      if (request.method === 'GET' && url.pathname === '/api/markets/candles') {
        json(response, 200, await loadCandles(url.searchParams.get('symbol') || 'BTCUSDT', publicFetch, redis));
        return true;
      }

      if (request.method === 'GET' && url.pathname === '/api/follow-sources') {
        json(response, 200, { sources: followCatalog(), notice: 'These are public news and market sources. MANCI AI does not claim official verification.' });
        return true;
      }

      if (request.method === 'POST' && url.pathname === '/api/register') {
        const body = await readBody(request, 8_000);
        const username = normaliseUsername(body.username);
        const name = cleanText(body.name, 80);
        const isParent = body.role === 'parent';
        const grade = isParent ? '' : ['10', '11', '12'].includes(String(body.grade)) ? String(body.grade) : '';
        if (!validUsername(username)) throw Object.assign(new Error('Use a username of 3 to 32 letters, numbers or underscores.'), { status: 400 });
        if (!validPassword(body.password)) throw Object.assign(new Error('Use a password of at least 8 characters.'), { status: 400 });
        if (!name || (!grade && !isParent)) throw Object.assign(new Error(isParent ? 'Enter your name.' : 'Enter your name and choose Grade 10, 11 or 12.'), { status: 400 });
        const exists = db.prepare('SELECT id FROM learners WHERE username = ?').get(username);
        if (exists) throw Object.assign(new Error('That username is already taken.'), { status: 409 });
        let supabaseUserId = null;
        const remote = supabaseConfig();
        if (remote.configured) {
          try {
            const created = await signUpLearner(remote, {
              username,
              password: body.password,
              name,
              grade,
              role: isParent ? 'parent' : 'learner'
            });
            supabaseUserId = created.id;
          } catch {
            supabaseUserId = null;
          }
        }
        const result = db.prepare(`
          INSERT INTO learners (username, password_hash, name, grade, school, province, subjects, created_at, role, supabase_user_id)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        `).run(username, hashPassword(body.password), name, grade, cleanText(body.school, 80), cleanText(body.province, 40), JSON.stringify(cleanSubjects(body.subjects)), new Date().toISOString(), isParent ? 'parent' : 'learner', supabaseUserId);
        const learner = db.prepare('SELECT * FROM learners WHERE id = ?').get(result.lastInsertRowid);
        const token = startSession(db, learner.id);
        json(response, 201, { learner: publicLearner(learner) }, { 'Set-Cookie': cookieHeader(token, SESSION_MS / 1000) });
        return true;
      }

      if (request.method === 'POST' && url.pathname === '/api/login') {
        const body = await readBody(request, 4_000);
        const username = normaliseUsername(body.username);
        const key = `${request.socket.remoteAddress}:${username}`;
        if (tooManyLogins(key)) throw Object.assign(new Error('Too many sign-in attempts. Wait a few minutes.'), { status: 429 });
        let learner = db.prepare('SELECT * FROM learners WHERE username = ?').get(username);
        const remote = supabaseConfig();
        if (remote.configured) {
          try {
            const session = await signInLearner(remote, { username, password: body.password });
            const remoteId = session.user?.id || '';
            if (!learner) {
              const meta = session.user?.user_metadata || {};
              db.prepare(`
                INSERT INTO learners (username, password_hash, name, grade, school, province, subjects, created_at, role, supabase_user_id)
                VALUES (?, ?, ?, ?, '', '', '[]', ?, ?, ?)
              `).run(username, hashPassword(body.password), cleanText(meta.name, 80) || username, ['10', '11', '12'].includes(String(meta.grade)) ? String(meta.grade) : '12', new Date().toISOString(), meta.role === 'parent' ? 'parent' : 'learner', remoteId);
              learner = db.prepare('SELECT * FROM learners WHERE username = ?').get(username);
            } else if (remoteId && learner.supabase_user_id !== remoteId) {
              db.prepare('UPDATE learners SET supabase_user_id = ? WHERE id = ?').run(remoteId, learner.id);
              learner = db.prepare('SELECT * FROM learners WHERE id = ?').get(learner.id);
            }
          } catch {
            // Keep the local SQLite sign-in path if Supabase Auth is unavailable.
          }
        }
        if (!learner || !verifyPassword(body.password, learner.password_hash)) {
          noteLoginFailure(key);
          throw Object.assign(new Error('Username or password is incorrect.'), { status: 401 });
        }
        const token = startSession(db, learner.id);
        json(response, 200, { learner: publicLearner(learner) }, { 'Set-Cookie': cookieHeader(token, SESSION_MS / 1000) });
        return true;
      }

      if (request.method === 'POST' && url.pathname === '/api/logout') {
        const token = readCookie(request, COOKIE);
        if (token) db.prepare('DELETE FROM sessions WHERE token_hash = ?').run(hashToken(token));
        json(response, 200, { ok: true }, { 'Set-Cookie': cookieHeader('', 0) });
        return true;
      }

      const learner = currentLearner(db, request);
      if (!learner) {
        json(response, 401, { error: 'Sign in to continue.' });
        return true;
      }

      if (await handleCommunity(request, response, url, learner)) return true;
      if (chatHub && await chatHub.handleChat(request, response, url, learner, { json, readBody })) return true;

      if (request.method === 'GET' && url.pathname === '/api/follows') {
        json(response, 200, { follows: readFollows(db, learner.id), sources: followCatalog() });
        return true;
      }
      if (request.method === 'PUT' && url.pathname === '/api/follows') {
        const body = await readBody(request, 4_000);
        const follows = writeFollows(db, learner.id, body?.follows);
        if (learner.supabase_user_id) {
          replaceFollows(supabaseConfig(), learner.supabase_user_id, follows).catch(() => {});
        }
        json(response, 200, { follows, sources: followCatalog() });
        return true;
      }

      if (request.method === 'GET' && url.pathname === '/api/social/feed') {
        json(response, 200, await buildSocialFeed(db, learner.id, { publicFetch, redis, geminiApiKey }));
        return true;
      }
      if (request.method === 'POST' && url.pathname === '/api/social/action') {
        const body = await readBody(request, 2_000);
        const action = toggleSocialAction(db, learner.id, body?.postId, body?.kind);
        if (learner.supabase_user_id) {
          const enabled = body?.kind === 'share' || action.liked && body?.kind === 'like' || action.bookmarked && body?.kind === 'bookmark';
          writeSocialAction(supabaseConfig(), learner.supabase_user_id, action.id, body?.kind, enabled).catch(() => {});
        }
        json(response, 200, action);
        return true;
      }

      if (request.method === 'GET' && url.pathname === '/api/tutor/chats') {
        const rows = db.prepare('SELECT chat_id, title, payload, updated_at FROM tutor_chats WHERE learner_id = ? ORDER BY updated_at DESC LIMIT 20').all(learner.id);
        json(response, 200, {
          chats: rows.map(row => {
            let session = {};
            try { session = JSON.parse(row.payload); } catch { session = {}; }
            return { id: row.chat_id, title: row.title, updatedAt: row.updated_at, session };
          })
        });
        return true;
      }
      if (request.method === 'PUT' && url.pathname === '/api/tutor/chats') {
        const body = await readBody(request, 400_000);
        const chats = Array.isArray(body?.chats) ? body.chats.slice(0, 20) : [];
        db.prepare('DELETE FROM tutor_chats WHERE learner_id = ?').run(learner.id);
        const insert = db.prepare('INSERT INTO tutor_chats (learner_id, chat_id, title, payload, updated_at) VALUES (?, ?, ?, ?, ?)');
        for (const chat of chats) {
          const id = cleanText(chat?.id, 40);
          if (!id) continue;
          insert.run(learner.id, id, cleanText(chat?.title, 80) || 'New chat', JSON.stringify(chat?.session || {}), Number(chat?.updatedAt) || Date.now());
        }
        json(response, 200, { ok: true });
        return true;
      }

      if (request.method === 'GET' && url.pathname === '/api/me') {
        json(response, 200, { learner: publicLearner(learner) });
        return true;
      }

      if (request.method === 'PUT' && url.pathname === '/api/profile') {
        const body = await readBody(request, 8_000);
        const name = cleanText(body.name, 80);
        const isParent = learner.role === 'parent';
        const grade = isParent ? '' : ['10', '11', '12'].includes(String(body.grade)) ? String(body.grade) : '';
        if (!name || (!grade && !isParent)) throw Object.assign(new Error('Enter your name and choose Grade 10, 11 or 12.'), { status: 400 });
        db.prepare('UPDATE learners SET name = ?, grade = ?, school = ?, province = ?, subjects = ? WHERE id = ?')
          .run(name, grade, cleanText(body.school, 80), cleanText(body.province, 40), JSON.stringify(cleanSubjects(body.subjects)), learner.id);
        const updated = db.prepare('SELECT * FROM learners WHERE id = ?').get(learner.id);
        json(response, 200, { learner: publicLearner(updated) });
        return true;
      }

      if (request.method === 'GET' && url.pathname === '/api/plan') {
        json(response, 200, planStatus(db, learner.id));
        return true;
      }

      if (request.method === 'PUT' && url.pathname === '/api/plan') {
        const body = await readBody(request, 2_000);
        json(response, 200, setLearnerPlan(db, learner.id, body?.plan));
        return true;
      }

      if (request.method === 'GET' && url.pathname === '/api/progress') {
        const current = readProgress(db, learner.id);
        json(response, 200, { ...current.data, revision: current.revision });
        return true;
      }

      if (request.method === 'PUT' && url.pathname === '/api/progress') {
        const body = await readBody(request, 1_100_000);
        if (!body || typeof body !== 'object' || Array.isArray(body)) throw Object.assign(new Error('Send a progress object.'), { status: 400 });
        json(response, 200, writeProgress(db, learner.id, body));
        return true;
      }

      if (request.method === 'GET' && url.pathname === '/api/tutor/models') {
        json(response, 200, getTutorCatalog({ groqApiKey, openaiApiKey, xaiApiKey, geminiApiKey, tregToken }));
        return true;
      }

      if (request.method === 'POST' && url.pathname === '/api/tutor/search') {
        const body = await readBody(request, 8_000);
        const query = cleanText(body?.query || body?.q, 300);
        if (!query) throw Object.assign(new Error('Enter a search query.'), { status: 400 });
        const { callTregSearch } = await import('./treg.mjs');
        const searched = await callTregSearch({ query, limit: 5, tregToken, tregOrg, tregFetch });
        json(response, 200, {
          query,
          tool: searched.tool,
          costMicro: searched.costMicro,
          results: searched.results
        });
        return true;
      }

      if (request.method === 'POST' && url.pathname === '/api/tutor') {
        const body = await readBody(request, 32_000);
        if (!body || typeof body !== 'object' || Array.isArray(body)) throw Object.assign(new Error('Ask a question.'), { status: 400 });
        const mode = TUTOR_MODES.includes(body.mode) ? body.mode : 'explain';
        const question = cleanText(body.question, mode === 'generate' ? 6000 : 1200);
        if (!question) throw Object.assign(new Error('Ask a question.'), { status: 400 });
        const history = mode === 'generate' ? [] : cleanHistory(body.history);
        if (mode === 'reveal' && !history.some(item => item.role === 'assistant')) {
          throw Object.assign(new Error('Try a guided question before asking for the answer.'), { status: 400 });
        }
        const context = body.context || ['socratic', 'adaptive', 'reveal'].includes(mode)
          ? cleanContext(body.context, learner.grade)
          : null;
        const preferredModel = cleanPreferredModel(body.model);
        const refund = reserveAi(db, learner.id, mode);
        let result;
        try {
          result = await askLiveTutor({
            question,
            mode,
            tutorFetch,
            tregFetch,
            context,
            history,
            preferredModel,
            groqApiKey,
            openaiApiKey,
            xaiApiKey,
            geminiApiKey,
            tregToken,
            tregOrg
          });
        } catch (error) {
          refund();
          throw error;
        }
        json(response, 200, { ...result, usage: planStatus(db, learner.id).usage });
        return true;
      }

      json(response, 404, { error: 'Unknown API route.' });
      return true;
    } catch (error) {
      json(response, error.status || 500, { error: error.status ? error.message : 'The server could not complete that request.' });
      return true;
    }
  };
}
