import { readJson, writeJson, readText, writeText } from '../core/storage.js';
import { cleanLearnerText, isPlainObject } from '../shared/validation.js';

const PROFILE_KEY = 'erudaiLearner';
const SESSION_KEY = 'erudaiLearnerSession';

function asProfile(value) {
  if (!isPlainObject(value)) return null;
  const name = cleanLearnerText(value.name, 80);
  const grade = ['10', '11', '12'].includes(String(value.grade)) ? String(value.grade) : '';
  if (!name || !grade) return null;
  return {
    name,
    grade,
    school: cleanLearnerText(value.school, 80),
    province: cleanLearnerText(value.province, 40),
    subjects: Array.isArray(value.subjects) ? value.subjects.map(item => cleanLearnerText(item, 40)).filter(Boolean).slice(0, 8) : [],
    pinHash: typeof value.pinHash === 'string' ? value.pinHash : ''
  };
}

async function hashPin(pin) {
  const data = new TextEncoder().encode(`erudai:${pin}`);
  const digest = await crypto.subtle.digest('SHA-256', data);
  return [...new Uint8Array(digest)].map(byte => byte.toString(16).padStart(2, '0')).join('');
}

export function getLearner() {
  return asProfile(readJson(PROFILE_KEY, null));
}

export function isLearnerUnlocked() {
  const learner = getLearner();
  if (!learner) return false;
  if (!learner.pinHash) return true;
  return readText(SESSION_KEY, '') === 'unlocked';
}

export async function saveLearner(input) {
  const pin = String(input.pin ?? '').trim();
  if (pin && !/^\d{4,8}$/.test(pin)) throw new Error('Use a PIN of 4 to 8 digits, or leave it blank.');
  const profile = asProfile({
    ...input,
    pinHash: pin ? await hashPin(pin) : (getLearner()?.pinHash || '')
  });
  if (!profile) throw new Error('Enter your name and choose Grade 10, 11 or 12.');
  writeJson(PROFILE_KEY, profile);
  writeText(SESSION_KEY, 'unlocked');
  return profile;
}

export async function unlockLearner(pin) {
  const learner = getLearner();
  if (!learner) throw new Error('No learner profile is saved on this device.');
  if (!learner.pinHash) {
    writeText(SESSION_KEY, 'unlocked');
    return learner;
  }
  if (await hashPin(String(pin ?? '').trim()) !== learner.pinHash) throw new Error('That PIN does not match.');
  writeText(SESSION_KEY, 'unlocked');
  return learner;
}

export function lockLearner() {
  writeText(SESSION_KEY, '');
}

export function clearLearner() {
  localStorage.removeItem(PROFILE_KEY);
  localStorage.removeItem(SESSION_KEY);
}
