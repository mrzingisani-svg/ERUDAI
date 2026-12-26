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
    CREATE TABLE IF NOT EXISTS ai_usage (
      learner_id INTEGER NOT NULL REFERENCES learners(id) ON DELETE CASCADE,
      day TEXT NOT NULL,
      count INTEGER NOT NULL DEFAULT 0,
      PRIMARY KEY (learner_id, day)
    );
  `);
  return db;
}
