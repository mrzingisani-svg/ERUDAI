import { mkdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { fileURLToPath } from 'node:url';

const root = resolve(fileURLToPath(new URL('..', import.meta.url)));

export function openDatabase(dbPath = process.env.ERUDAI_DB || resolve(root, 'data', 'erudai.sqlite')) {
  if (dbPath !== ':memory:') mkdirSync(dirname(dbPath), { recursive: true });
  const db = new DatabaseSync(dbPath);
  db.exec(`
    PRAGMA foreign_keys = ON;
    CREATE TABLE IF NOT EXISTS learners (
      id INTEGER PRIMARY KEY,
      username TEXT NOT NULL UNIQUE,
      password_hash TEXT NOT NULL,
      name TEXT NOT NULL,
      grade TEXT NOT NULL,
      school TEXT NOT NULL DEFAULT '',
      province TEXT NOT NULL DEFAULT '',
      subjects TEXT NOT NULL DEFAULT '[]',
      created_at TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS sessions (
      token_hash TEXT PRIMARY KEY,
      learner_id INTEGER NOT NULL REFERENCES learners(id) ON DELETE CASCADE,
      expires_at INTEGER NOT NULL
    );
    CREATE TABLE IF NOT EXISTS progress (
      learner_id INTEGER PRIMARY KEY REFERENCES learners(id) ON DELETE CASCADE,
      payload TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS learner_plans (
      learner_id INTEGER PRIMARY KEY REFERENCES learners(id) ON DELETE CASCADE,
      plan TEXT NOT NULL DEFAULT 'free',
      updated_at TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS progress_history (
      learner_id INTEGER NOT NULL REFERENCES learners(id) ON DELETE CASCADE,
      revision TEXT NOT NULL,
      payload TEXT NOT NULL,
      PRIMARY KEY (learner_id, revision)
    );
    CREATE TABLE IF NOT EXISTS progress_mutations (
      learner_id INTEGER NOT NULL REFERENCES learners(id) ON DELETE CASCADE,
      mutation_id TEXT NOT NULL,
      payload TEXT NOT NULL,
      PRIMARY KEY (learner_id, mutation_id)
    );
    CREATE TABLE IF NOT EXISTS parent_invites (
      learner_id INTEGER PRIMARY KEY REFERENCES learners(id) ON DELETE CASCADE,
      code_hash TEXT NOT NULL UNIQUE,
      expires_at INTEGER NOT NULL
    );
    CREATE TABLE IF NOT EXISTS parent_links (
      parent_id INTEGER NOT NULL REFERENCES learners(id) ON DELETE CASCADE,
      learner_id INTEGER NOT NULL REFERENCES learners(id) ON DELETE CASCADE,
      created_at TEXT NOT NULL,
      PRIMARY KEY (parent_id, learner_id)
    );
    CREATE TABLE IF NOT EXISTS study_rooms (
      id INTEGER PRIMARY KEY,
      code TEXT NOT NULL UNIQUE,
      name TEXT NOT NULL,
      owner_id INTEGER NOT NULL REFERENCES learners(id) ON DELETE CASCADE,
      module_id TEXT NOT NULL,
      locked INTEGER NOT NULL DEFAULT 0,
      focus_ends_at INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS room_members (
      room_id INTEGER NOT NULL REFERENCES study_rooms(id) ON DELETE CASCADE,
      learner_id INTEGER NOT NULL REFERENCES learners(id) ON DELETE CASCADE,
      status TEXT NOT NULL DEFAULT 'reading',
      last_seen INTEGER NOT NULL DEFAULT 0,
      joined_at TEXT NOT NULL,
      PRIMARY KEY (room_id, learner_id)
    );
    CREATE TABLE IF NOT EXISTS room_bans (
      room_id INTEGER NOT NULL REFERENCES study_rooms(id) ON DELETE CASCADE,
      learner_id INTEGER NOT NULL REFERENCES learners(id) ON DELETE CASCADE,
      PRIMARY KEY (room_id, learner_id)
    );
    CREATE TABLE IF NOT EXISTS room_messages (
      id INTEGER PRIMARY KEY,
      room_id INTEGER NOT NULL REFERENCES study_rooms(id) ON DELETE CASCADE,
      learner_id INTEGER NOT NULL REFERENCES learners(id) ON DELETE CASCADE,
      body TEXT NOT NULL,
      hidden INTEGER NOT NULL DEFAULT 0,
      created_at INTEGER NOT NULL
    );
    CREATE TABLE IF NOT EXISTS room_reports (
      message_id INTEGER PRIMARY KEY REFERENCES room_messages(id) ON DELETE CASCADE,
      reporter_id INTEGER NOT NULL REFERENCES learners(id) ON DELETE CASCADE,
      reason TEXT NOT NULL,
      created_at INTEGER NOT NULL
    );
    CREATE TABLE IF NOT EXISTS issued_certificates (
      id TEXT PRIMARY KEY,
      learner_id INTEGER NOT NULL REFERENCES learners(id) ON DELETE CASCADE,
      program_id TEXT NOT NULL,
      learner_name TEXT NOT NULL,
      title TEXT NOT NULL,
      kind TEXT NOT NULL,
      issued_at TEXT NOT NULL,
      UNIQUE (learner_id, program_id)
    );
    CREATE TABLE IF NOT EXISTS ai_usage (
      learner_id INTEGER NOT NULL REFERENCES learners(id) ON DELETE CASCADE,
      day TEXT NOT NULL,
      count INTEGER NOT NULL DEFAULT 0,
      PRIMARY KEY (learner_id, day)
    );
    CREATE TABLE IF NOT EXISTS chat_messages (
      id INTEGER PRIMARY KEY,
      channel TEXT NOT NULL,
      learner_id INTEGER NOT NULL REFERENCES learners(id) ON DELETE CASCADE,
      display_name TEXT NOT NULL,
      body TEXT NOT NULL,
      reply_to_id INTEGER,
      reply_to_name TEXT,
      reply_to_text TEXT,
      kind TEXT NOT NULL DEFAULT 'user',
      created_at INTEGER NOT NULL
    );
    CREATE TABLE IF NOT EXISTS chat_reads (
      learner_id INTEGER NOT NULL REFERENCES learners(id) ON DELETE CASCADE,
      channel TEXT NOT NULL,
      last_read_id INTEGER NOT NULL DEFAULT 0,
      PRIMARY KEY (learner_id, channel)
    );
    CREATE TABLE IF NOT EXISTS chat_groups (
      id INTEGER PRIMARY KEY,
      name TEXT NOT NULL,
      owner_id INTEGER NOT NULL REFERENCES learners(id) ON DELETE CASCADE,
      created_at INTEGER NOT NULL
    );
    CREATE TABLE IF NOT EXISTS chat_group_members (
      group_id INTEGER NOT NULL REFERENCES chat_groups(id) ON DELETE CASCADE,
      learner_id INTEGER NOT NULL REFERENCES learners(id) ON DELETE CASCADE,
      joined_at INTEGER NOT NULL,
      PRIMARY KEY (group_id, learner_id)
    );
    CREATE TABLE IF NOT EXISTS chat_reactions (
      message_id INTEGER NOT NULL REFERENCES chat_messages(id) ON DELETE CASCADE,
      learner_id INTEGER NOT NULL REFERENCES learners(id) ON DELETE CASCADE,
      emoji TEXT NOT NULL,
      created_at INTEGER NOT NULL,
      PRIMARY KEY (message_id, learner_id, emoji)
    );
    CREATE TABLE IF NOT EXISTS chat_pins (
      channel TEXT NOT NULL,
      message_id INTEGER NOT NULL REFERENCES chat_messages(id) ON DELETE CASCADE,
      pinned_by INTEGER NOT NULL REFERENCES learners(id) ON DELETE CASCADE,
      created_at INTEGER NOT NULL,
      PRIMARY KEY (channel, message_id)
    );
    CREATE TABLE IF NOT EXISTS chat_files (
      id INTEGER PRIMARY KEY,
      message_id INTEGER NOT NULL REFERENCES chat_messages(id) ON DELETE CASCADE,
      learner_id INTEGER NOT NULL REFERENCES learners(id) ON DELETE CASCADE,
      filename TEXT NOT NULL,
      mime TEXT NOT NULL,
      size INTEGER NOT NULL,
      bytes BLOB NOT NULL,
      created_at INTEGER NOT NULL
    );
    CREATE TABLE IF NOT EXISTS market_follows (
      learner_id INTEGER NOT NULL REFERENCES learners(id) ON DELETE CASCADE,
      source_id TEXT NOT NULL,
      created_at INTEGER NOT NULL,
      PRIMARY KEY (learner_id, source_id)
    );
    CREATE TABLE IF NOT EXISTS social_actions (
      learner_id INTEGER NOT NULL REFERENCES learners(id) ON DELETE CASCADE,
      post_id TEXT NOT NULL,
      kind TEXT NOT NULL,
      created_at INTEGER NOT NULL,
      PRIMARY KEY (learner_id, post_id, kind)
    );
    CREATE TABLE IF NOT EXISTS tutor_chats (
      learner_id INTEGER NOT NULL REFERENCES learners(id) ON DELETE CASCADE,
      chat_id TEXT NOT NULL,
      title TEXT NOT NULL,
      payload TEXT NOT NULL,
      updated_at INTEGER NOT NULL,
      PRIMARY KEY (learner_id, chat_id)
    );
  `);
  const columns = db.prepare('PRAGMA table_info(learners)').all();
  if (!columns.some(column => column.name === 'role')) {
    db.exec("ALTER TABLE learners ADD COLUMN role TEXT NOT NULL DEFAULT 'learner'");
  }
  const latest = db.prepare('PRAGMA table_info(learners)').all();
  if (!latest.some(column => column.name === 'supabase_user_id')) {
    db.exec('ALTER TABLE learners ADD COLUMN supabase_user_id TEXT');
  }
  return db;
}
