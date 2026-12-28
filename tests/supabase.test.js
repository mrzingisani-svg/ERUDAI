import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { startServer } from '../scripts/serve.mjs';
import { learnerEmail, publicBackendStatus, supabaseConfig } from '../server/supabase.mjs';

function cookieFrom(response) {
  const header = response.headers.getSetCookie?.() || [];
  const raw = header[0] || response.headers.get('set-cookie') || '';
  return raw.split(';')[0];
}

test('supabase helpers stay in local mode when env vars are unset', () => {
  const config = supabaseConfig({});
  assert.equal(config.configured, false);
  const status = publicBackendStatus({});
  assert.equal(status.mode, 'local');
  assert.equal(status.anonKey, null);
  assert.equal(status.url, null);
  assert.equal('serviceRoleKey' in status, false);
  assert.equal(learnerEmail('Preview_A'), 'preview_a@learners.manciai.local');
});

test('supabase migration enables RLS for profiles, chats, follows, social and tutor history', () => {
  const sql = readFileSync(new URL('../supabase/migrations/202612280001_manciai_backend.sql', import.meta.url), 'utf8');
  for (const table of ['profiles', 'chat_messages', 'chat_reactions', 'chat_pins', 'chat_attachments', 'market_follows', 'social_actions', 'social_posts', 'tutor_conversations', 'tutor_messages']) {
    assert.match(sql, new RegExp(`alter table public\\.${table} enable row level security`));
  }
  assert.match(sql, /references auth\.users/);
  assert.doesNotMatch(sql, /SUPABASE_SERVICE_ROLE_KEY\s*=/);
});

test('browser supabase helper never includes the service role key', () => {
  const source = readFileSync(new URL('../js/services/supabase.js', import.meta.url), 'utf8');
  assert.doesNotMatch(source, /SERVICE_ROLE/);
  assert.match(source, /\/api\/backend/);
});

test('local fallback still signs in and stores tutor chats when Supabase is unset', async () => {
  const started = await startServer({
    port: 0,
    dbPath: ':memory:',
    groqApiKey: '',
    openaiApiKey: '',
    xaiApiKey: '',
    geminiApiKey: '',
    redisUrl: ''
  });
  const base = `http://127.0.0.1:${started.port}`;
  try {
    const backend = await fetch(`${base}/api/backend`).then(response => response.json());
    assert.equal(backend.mode, 'local');
    assert.equal(backend.supabase, false);
    assert.equal(backend.anonKey, null);

    const registered = await fetch(`${base}/api/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username: 'local_sb', password: 'study-pass', name: 'Amina Ndlovu', grade: '12' })
    });
    assert.equal(registered.status, 201);
    const cookie = cookieFrom(registered);

    const saved = await fetch(`${base}/api/tutor/chats`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', Cookie: cookie },
      body: JSON.stringify({
        chats: [{ id: 'c1', title: 'Inertia', updatedAt: 1, session: { question: 'Explain inertia', messages: [] } }]
      })
    });
    assert.equal(saved.status, 200);
    const loaded = await fetch(`${base}/api/tutor/chats`, { headers: { Cookie: cookie } }).then(response => response.json());
    assert.equal(loaded.chats[0].title, 'Inertia');
  } finally {
    await started.close();
  }
});
