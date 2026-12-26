import { readJson, writeJson } from '../core/storage.js';
import { cleanLearnerText, isPlainObject } from '../shared/validation.js';
import { api } from './api.js';

const CACHE_KEY = 'erudaiLearnerCache';
let current = null;
let offline = false;

function asProfile(value) {
  if (!isPlainObject(value)) return null;
  const name = cleanLearnerText(value.name, 80);
  const isParent = value.role === 'parent';
  const grade = ['10', '11', '12'].includes(String(value.grade)) ? String(value.grade) : '';
  if (!name || (!grade && !isParent)) return null;
  return {
    id: value.id ?? null,
    username: cleanLearnerText(value.username, 32),
    name,
    grade,
    school: cleanLearnerText(value.school, 80),
    province: cleanLearnerText(value.province, 40),
      subjects: Array.isArray(value.subjects) ? value.subjects.map(item => cleanLearnerText(item, 40)).filter(Boolean).slice(0, 8) : [],
      ...(isParent ? { role: 'parent' } : {})
  };
}

function remember(learner) {
  current = asProfile(learner);
  if (current) writeJson(CACHE_KEY, current);
  return current;
}

export function getLearner() {
  return current;
}

export function isOfflineSession() {
  return offline;
}

export function isOffline() {
  return (typeof navigator !== 'undefined' && navigator.onLine === false) || offline;
}

export function markServerUnavailable() {
  if (!current || offline) return;
  offline = true;
  if (typeof window !== 'undefined') window.dispatchEvent(new CustomEvent('erudai-connection-changed'));
}

export async function restoreSession() {
  if (navigator.onLine === false) {
    const cached = asProfile(readJson(CACHE_KEY, null));
    if (cached) {
      current = cached;
      offline = true;
      return cached;
    }
  }
  try {
    const data = await api('/api/me', { timeout: 6000 });
    const wasOffline = offline;
    offline = false;
    const learner = remember(data.learner);
    if (wasOffline && typeof window !== 'undefined') window.dispatchEvent(new CustomEvent('erudai-connection-changed'));
    return learner;
  } catch (error) {
    if (error.status === 401) {
      current = null;
      return null;
    }
    const cached = asProfile(readJson(CACHE_KEY, null));
    if (cached && (!error.status || error.status >= 500)) {
      current = cached;
      offline = true;
      return cached;
    }
    throw error;
  }
}

export async function registerLearner(input) {
  const data = await api('/api/register', {
    method: 'POST',
    body: {
      username: input.username,
      password: input.password,
      name: input.name,
      grade: input.grade,
      school: input.school,
      province: input.province,
      subjects: input.subjects,
      ...(input.role === 'parent' ? { role: 'parent' } : {})
    }
  });
  offline = false;
  return remember(data.learner);
}

export async function loginLearner(input) {
  const data = await api('/api/login', {
    method: 'POST',
    body: { username: input.username, password: input.password }
  });
  offline = false;
  return remember(data.learner);
}

export async function saveLearner(input) {
  const data = await api('/api/profile', {
    method: 'PUT',
    body: {
      name: input.name,
      grade: input.grade,
      school: input.school,
      province: input.province,
      subjects: input.subjects
    }
  });
  return remember(data.learner);
}

export async function signOutLearner() {
  try { await api('/api/logout', { method: 'POST', body: {} }); } catch { /* Cookie may already be gone. */ }
  current = null;
  offline = false;
  localStorage.removeItem(CACHE_KEY);
}
