import { APP_CONFIG } from '../core/config.js';
import { readJson, writeJson, readText, writeText, hasLegacyLearnerData } from '../core/storage.js';
import { isPlainObject } from '../shared/validation.js';
import { achievementRules } from '../data/achievements.js';
import { api } from './api.js';
import { mergeProgress } from './merge-progress.js';
import { getLearner, isOfflineSession, restoreSession, markServerUnavailable } from './learner.js';
import { defaultLearning, normaliseLearning, recordDay, learningBadges, dayKey } from './learning.js';

const defaultProgress = () => ({
  version: 1,
  xp: 0,
  badges: [],
  events: [],
  lessons: {},
  quizzes: {},
  certificates: [],
  curriculum: {},
  flashcards: {},
  labs: [],
  careers: [],
  goals: [],
  plan: [],
  practice: {},
  learning: defaultLearning(),
  lastRoute: 'overview',
  lastCourseId: ''
});

const defaultEngagement = () => ({
  version: 1,
  focusSessions: 0,
  lastFocusAt: ''
});

function migrateLegacy() {
  if (!hasLegacyLearnerData()) return;
  if (localStorage.getItem(APP_CONFIG.storage.progress) === null) {
    const legacy = readJson('qondaProgress', null);
    if (legacy !== null) writeJson(APP_CONFIG.storage.progress, legacy);
  }
  if (localStorage.getItem(APP_CONFIG.storage.theme) === null) {
    const theme = readText('qondaTheme', '');
    if (theme) writeText(APP_CONFIG.storage.theme, theme);
  }
  if (localStorage.getItem(APP_CONFIG.storage.engagement) === null) {
    const engagement = readJson('qondaEngagement', null);
    if (engagement !== null) writeJson(APP_CONFIG.storage.engagement, engagement);
  }
}

function asProgress(value) {
  const base = defaultProgress();
  if (!isPlainObject(value)) return base;
  return {
    ...base,
    ...value,
    xp: Number.isFinite(Number(value.xp)) ? Math.max(0, Number(value.xp)) : 0,
    badges: Array.isArray(value.badges) ? value.badges : [],
    events: Array.isArray(value.events) ? value.events.slice(-80) : [],
    lessons: isPlainObject(value.lessons) ? value.lessons : {},
    quizzes: isPlainObject(value.quizzes) ? value.quizzes : {},
    certificates: Array.isArray(value.certificates) ? value.certificates : [],
    curriculum: isPlainObject(value.curriculum) ? value.curriculum : {},
    flashcards: isPlainObject(value.flashcards) ? value.flashcards : {},
    labs: Array.isArray(value.labs) ? value.labs : [],
    careers: Array.isArray(value.careers) ? value.careers : [],
    goals: Array.isArray(value.goals) ? value.goals : [],
    plan: Array.isArray(value.plan) ? value.plan : [],
    practice: isPlainObject(value.practice) ? value.practice : {},
    learning: normaliseLearning(value.learning ?? learningFromEvents(value.events))
  };
}

function learningFromEvents(events) {
  const learning = defaultLearning();
  if (!Array.isArray(events)) return learning;
  for (const event of events) {
    const date = new Date(event?.at);
    if (Number.isNaN(date.getTime())) continue;
    const key = dayKey(date);
    const day = learning.days[key] || { xp: 0, activities: 0 };
    day.xp += Number(event.points) || 0;
    day.activities += 1;
    learning.days[key] = day;
  }
  return learning;
}

function asEngagement(value) {
  const base = defaultEngagement();
  if (!isPlainObject(value)) return base;
  return {
    ...base,
    ...value,
    focusSessions: Number.isFinite(Number(value.focusSessions)) ? Math.max(0, Number(value.focusSessions)) : 0
  };
}

function badgeIds(progress, engagement) {
  const ids = new Set(progress.badges);
  if (progress.xp > 0) ids.add('starter');
  if (engagement.focusSessions > 0) ids.add('focused');
  if (Object.values(progress.quizzes).some(score => score?.passed)) ids.add('scholar');
  if (progress.labs.length) ids.add('lab-hand');
  if (progress.goals.length || progress.plan.length) ids.add('planner');
  for (const id of learningBadges(progress)) ids.add(id);
  return [...ids];
}

let progress = defaultProgress();
let engagement = defaultEngagement();
const listeners = new Set();
let hydrating = false;
let syncTimer = 0;

function progressKey() {
  const id = getLearner()?.id;
  return id ? `${APP_CONFIG.storage.progress}:${id}` : APP_CONFIG.storage.progress;
}

function engagementKey() {
  const id = getLearner()?.id;
  return id ? `${APP_CONFIG.storage.engagement}:${id}` : APP_CONFIG.storage.engagement;
}

function persistLocal() {
  progress.badges = badgeIds(progress, engagement);
  const saved = writeJson(progressKey(), progress);
  writeJson(engagementKey(), engagement);
  if (!saved && typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('erudai-storage-error'));
  }
  listeners.forEach(listener => listener(getSnapshot()));
}

let syncing = null;
let syncError = '';
let retryDelay = 0;
let retryAfter = 0;

function pendingKey(id = getLearner()?.id) {
  return `erudaiPending:${id}`;
}

function syncKey(id = getLearner()?.id) {
  return `erudaiSync:${id}`;
}

function syncMeta(id = getLearner()?.id) {
  const value = readJson(syncKey(id), null);
  return isPlainObject(value) ? value : { revision: '', unconfirmed: [], lastSynced: 0, conflicts: [] };
}

function saveSyncMeta(id, meta) {
  writeJson(syncKey(id), meta);
}

function markPending() {
  const id = getLearner()?.id;
  if (!id) return;
  const revision = `${Date.now()}-${Math.random().toString(36).slice(2)}`;
  writeText(pendingKey(id), revision);
}

export function getSyncStatus() {
  const id = getLearner()?.id;
  const meta = id ? syncMeta(id) : {};
  return {
    pending: Boolean(id && readText(pendingKey(id), '')),
    error: syncError,
    syncing: Boolean(syncing),
    lastSynced: meta.lastSynced || 0,
    conflicts: meta.conflicts || [],
    mergedAt: meta.mergedAt || 0
  };
}

function notifyListeners() {
  listeners.forEach(listener => listener(getSnapshot()));
}

async function uploadProgress(id) {
  const revision = readText(pendingKey(id), '');
  const meta = syncMeta(id);
  const sent = { progress: structuredClone(progress), engagement: structuredClone(engagement) };
  const mutationId = `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 12)}`;
  const unconfirmed = Array.isArray(meta.unconfirmed) ? meta.unconfirmed.slice(-10) : [];
  saveSyncMeta(id, { ...meta, unconfirmed: [...unconfirmed, mutationId] });

  const result = await api('/api/progress', {
    method: 'PUT',
    body: {
      ...sent,
      sync: {
        baseRevision: meta.revision || '',
        mutationId,
        unconfirmed,
        ...(!meta.revision && meta.base ? { base: meta.base } : {})
      }
    }
  });
  if (getLearner()?.id !== id) return false;

  if (result.merged && result.progress) {
    const changedDuringSync = readText(pendingKey(id), '') !== revision;
    let combined = { progress: result.progress, engagement: result.engagement };
    if (changedDuringSync) {
      combined = mergeProgress(sent, { progress, engagement }, combined);
    }
    progress = asProgress(combined.progress);
    engagement = asEngagement(combined.engagement);
    persistLocal();
  }

  saveSyncMeta(id, {
    revision: result.revision || '',
    unconfirmed: [],
    lastSynced: Date.now(),
    conflicts: result.merged ? (result.conflicts || []).slice(0, 20) : (meta.conflicts || []),
    mergedAt: result.merged ? Date.now() : (meta.mergedAt || 0)
  });
  if (readText(pendingKey(id), '') === revision) localStorage.removeItem(pendingKey(id));
  if (result.merged && typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('erudai-progress-merged'));
  }
  return true;
}

export function dismissSyncNotice() {
  const id = getLearner()?.id;
  if (!id) return;
  saveSyncMeta(id, { ...syncMeta(id), conflicts: [], mergedAt: 0 });
}

export async function syncProgress({ pull = false } = {}) {
  clearTimeout(syncTimer);
  if (syncing) {
    await syncing;
    if (!getSyncStatus().pending && !pull) return !syncError;
    if (syncing) return false;
  }
  if (hydrating || !getLearner()?.id || getLearner()?.localOnly || navigator.onLine === false) return false;
  const id = getLearner().id;
  syncing = (async () => {
    try {
      if (isOfflineSession()) {
        const learner = await restoreSession();
        if (!learner || learner.id !== id) return false;
      }
      if (pull && !getSyncStatus().pending) {
        const remote = await api('/api/progress');
        if (getLearner()?.id !== id) return false;
        if (!getSyncStatus().pending) {
          const meta = syncMeta(id);
          if (remote.progress) {
            if (remote.revision !== meta.revision) {
              progress = asProgress(remote.progress);
              engagement = asEngagement(remote.engagement);
              persistLocal();
              window.dispatchEvent(new CustomEvent('erudai-progress-merged'));
            }
            saveSyncMeta(id, { ...meta, revision: remote.revision || '', lastSynced: Date.now() });
            syncError = '';
            return true;
          }
        }
      }
      await uploadProgress(id);
      syncError = '';
      retryDelay = 0;
      retryAfter = 0;
      return true;
    } catch (error) {
      if (!error.status && (error instanceof TypeError || ['TimeoutError', 'AbortError'].includes(error.name))) {
        markServerUnavailable();
      } else if (error.status >= 500) {
        markServerUnavailable();
      }
      retryDelay = Math.min(retryDelay ? retryDelay * 2 : 5000, 60000);
      retryAfter = Date.now() + retryDelay;
      syncError = error.status === 401
        ? 'Sign in again to sync your saved progress.'
        : error.status === 413
          ? 'Your saved study sets are too large to sync. Delete a study set you no longer need.'
          : 'Progress is saved on this device and will sync when the connection returns.';
      return false;
    } finally {
      syncing = null;
      notifyListeners();
    }
  })();
  const result = await syncing;
  if (result && getLearner()?.id === id && getSyncStatus().pending) {
    syncTimer = setTimeout(() => { syncProgress(); }, 400);
  }
  return result;
}

export function retryPendingSync() {
  if ((getSyncStatus().pending || isOfflineSession()) && Date.now() >= retryAfter && navigator.onLine !== false) {
    return syncProgress({ pull: isOfflineSession() });
  }
  return Promise.resolve(false);
}

function scheduleSync() {
  if (hydrating || !getLearner()?.id || getLearner()?.localOnly) return;
  markPending();
  if (navigator.onLine === false) return;
  clearTimeout(syncTimer);
  syncTimer = setTimeout(() => { syncProgress(); }, 700);
}

function persist() {
  persistLocal();
  scheduleSync();
}

export function rememberRoute(route) {
  if (progress.lastRoute === route) return;
  progress.lastRoute = route;
  writeJson(progressKey(), progress);
}

export function loadLearnerState() {
  migrateLegacy();
  const storedProgress = readJson(progressKey(), null) ?? readJson(APP_CONFIG.storage.progress, defaultProgress());
  const storedEngagement = readJson(engagementKey(), null) ?? readJson(APP_CONFIG.storage.engagement, defaultEngagement());
  progress = asProgress(storedProgress);
  engagement = asEngagement(storedEngagement);
  persistLocal();
  return getSnapshot();
}

export async function hydrateProgressFromServer() {
  if (isOfflineSession() || !getLearner()?.id || getLearner()?.localOnly) return getSnapshot();
  const id = getLearner().id;
  hydrating = true;
  try {
    if (getSyncStatus().pending) {
      await uploadProgress(id);
      return getSnapshot();
    }
    const remote = await api('/api/progress', { timeout: 6000 });
    if (remote.progress) {
      progress = asProgress(remote.progress);
      engagement = asEngagement(remote.engagement);
      persistLocal();
      saveSyncMeta(id, { ...syncMeta(id), revision: remote.revision || '', unconfirmed: [], lastSynced: Date.now() });
    } else {
      await uploadProgress(id);
    }
  } catch {
    // Keep the local cache when the server cannot be reached.
  } finally {
    hydrating = false;
  }
  return getSnapshot();
}

export function getSnapshot() {
  return {
    progress: structuredClone(progress),
    engagement: structuredClone(engagement),
    theme: readText(APP_CONFIG.storage.theme, 'light'),
    eyeCare: readText(APP_CONFIG.storage.eyeCare, 'off')
  };
}

export function subscribe(listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function award(ruleId, detail = '') {
  const rule = achievementRules.find(item => item.id === ruleId);
  if (!rule) return getSnapshot();
  progress.xp += rule.points;
  progress.events.push({ at: new Date().toISOString(), ruleId, points: rule.points, detail });
  progress.events = progress.events.slice(-80);
  recordDay(progress, rule.points);
  persist();
  return getSnapshot();
}

export function recordActivity(points = 0, ruleId = 'study') {
  if (points > 0) {
    progress.xp += points;
    progress.events.push({ at: new Date().toISOString(), ruleId, points, detail: '' });
    progress.events = progress.events.slice(-80);
  }
  recordDay(progress, points);
  persist();
  return getSnapshot();
}

export function updateProgress(mutator) {
  mutator(progress);
  persist();
  return getSnapshot();
}

export function recordFocusSession() {
  engagement.focusSessions += 1;
  engagement.lastFocusAt = new Date().toISOString();
  persist();
  award('first-focus', 'Pomodoro');
  return getSnapshot();
}

export function setTheme(theme) {
  const next = theme === 'dark' ? 'dark' : 'light';
  writeText(APP_CONFIG.storage.theme, next);
  listeners.forEach(listener => listener(getSnapshot()));
  return next;
}

export function setEyeCare(mode) {
  const next = mode === 'on' ? 'on' : 'off';
  writeText(APP_CONFIG.storage.eyeCare, next);
  listeners.forEach(listener => listener(getSnapshot()));
  return next;
}

export function exportBackup() {
  return {
    exportedAt: new Date().toISOString(),
    app: APP_CONFIG.name,
    version: APP_CONFIG.version,
    progress,
    engagement,
    theme: readText(APP_CONFIG.storage.theme, 'light'),
    eyeCare: readText(APP_CONFIG.storage.eyeCare, 'off')
  };
}

export function importBackup(payload) {
  if (!isPlainObject(payload) || !isPlainObject(payload.progress)) {
    throw new Error('This file is not a MANCI AI backup.');
  }
  progress = asProgress(payload.progress);
  engagement = asEngagement(payload.engagement);
  if (payload.theme) setTheme(payload.theme);
  if (payload.eyeCare) setEyeCare(payload.eyeCare);
  persist();
  return getSnapshot();
}
