import { createHash } from 'node:crypto';
import { mergeProgress } from '../js/services/merge-progress.js';

export function revisionOf(payload) {
  if (!payload) return 'empty';
  return createHash('sha256').update(payload).digest('base64url');
}

export function readProgress(db, learnerId) {
  const row = db.prepare('SELECT payload FROM progress WHERE learner_id = ?').get(learnerId);
  return {
    data: row ? JSON.parse(row.payload) : { progress: null, engagement: null },
    revision: revisionOf(row?.payload)
  };
}

function remember(db, learnerId, revision, payload) {
  db.prepare(`
    INSERT OR REPLACE INTO progress_history (learner_id, revision, payload) VALUES (?, ?, ?)
  `).run(learnerId, revision, payload);
  db.prepare(`
    DELETE FROM progress_history WHERE learner_id = ? AND rowid NOT IN (
      SELECT rowid FROM progress_history WHERE learner_id = ? ORDER BY rowid DESC LIMIT 40
    )
  `).run(learnerId, learnerId);
}

export function writeProgress(db, learnerId, body) {
  const incoming = {
    progress: body.progress && typeof body.progress === 'object' ? body.progress : null,
    engagement: body.engagement && typeof body.engagement === 'object' ? body.engagement : null
  };
  db.exec('BEGIN IMMEDIATE');
  try {
    const current = readProgress(db, learnerId);
    let result = incoming;
    let merged = false;
    let conflicts = [];
    const sync = body.sync && typeof body.sync === 'object' ? body.sync : null;

    if (sync && current.data.progress && incoming.progress && sync.baseRevision !== current.revision) {
      let base = null;
      const unconfirmed = Array.isArray(sync.unconfirmed) ? sync.unconfirmed.filter(id => typeof id === 'string').slice(-20) : [];
      for (const id of unconfirmed) {
        const row = db.prepare('SELECT payload FROM progress_mutations WHERE learner_id = ? AND mutation_id = ?').get(learnerId, id);
        if (row) base = JSON.parse(row.payload);
      }
      if (!base && typeof sync.baseRevision === 'string') {
        const row = db.prepare('SELECT payload FROM progress_history WHERE learner_id = ? AND revision = ?').get(learnerId, sync.baseRevision);
        if (row) base = JSON.parse(row.payload);
      }
      if (!base && sync.base && typeof sync.base === 'object' && sync.base.progress) base = sync.base;
      const output = mergeProgress(base, incoming, current.data);
      result = { progress: output.progress, engagement: output.engagement };
      conflicts = output.conflicts;
      merged = true;
    }

    const payload = JSON.stringify(result);
    if (Buffer.byteLength(payload) > 500_000) {
      throw Object.assign(new Error('Request is too large.'), { status: 413 });
    }
    if (current.data.progress) remember(db, learnerId, current.revision, JSON.stringify(current.data));
    db.prepare(`
      INSERT INTO progress (learner_id, payload, updated_at) VALUES (?, ?, ?)
      ON CONFLICT(learner_id) DO UPDATE SET payload = excluded.payload, updated_at = excluded.updated_at
    `).run(learnerId, payload, new Date().toISOString());
    const revision = revisionOf(payload);
    remember(db, learnerId, revision, payload);

    if (sync && typeof sync.mutationId === 'string') {
      db.prepare(`
        INSERT OR REPLACE INTO progress_mutations (learner_id, mutation_id, payload) VALUES (?, ?, ?)
      `).run(learnerId, sync.mutationId.slice(0, 100), JSON.stringify(incoming));
      db.prepare(`
        DELETE FROM progress_mutations WHERE learner_id = ? AND rowid NOT IN (
          SELECT rowid FROM progress_mutations WHERE learner_id = ? ORDER BY rowid DESC LIMIT 40
        )
      `).run(learnerId, learnerId);
    }
    db.exec('COMMIT');
    return { ok: true, revision, merged, conflicts, ...(merged ? result : {}) };
  } catch (error) {
    db.exec('ROLLBACK');
    throw error;
  }
}
