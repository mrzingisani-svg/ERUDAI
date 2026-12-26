import { createHash, randomBytes, scryptSync, timingSafeEqual } from 'node:crypto';

const USERNAME = /^[a-z0-9_]{3,32}$/;

export function normaliseUsername(value) {
  return String(value ?? '').trim().toLowerCase();
}

export function validUsername(value) {
  return USERNAME.test(normaliseUsername(value));
}

export function validPassword(value) {
  const password = String(value ?? '');
  return password.length >= 8 && password.length <= 72;
}

export function hashPassword(password) {
  const salt = randomBytes(16).toString('hex');
  const hash = scryptSync(password, salt, 32).toString('hex');
  return `${salt}:${hash}`;
}

export function verifyPassword(password, stored) {
  const [salt, hash] = String(stored ?? '').split(':');
  if (!salt || !hash) return false;
  const next = scryptSync(String(password ?? ''), salt, 32);
  const prev = Buffer.from(hash, 'hex');
  return prev.length === next.length && timingSafeEqual(prev, next);
}

export function createSessionToken() {
  return randomBytes(32).toString('hex');
}

export function hashToken(token) {
  return createHash('sha256').update(String(token)).digest('hex');
}

export function publicLearner(row) {
  let subjects = [];
  try { subjects = JSON.parse(row.subjects || '[]'); } catch { subjects = []; }
  return {
    id: row.id,
    username: row.username,
    name: row.name,
    grade: row.grade,
    school: row.school,
    province: row.province,
    subjects: Array.isArray(subjects) ? subjects : [],
    ...(row.role === 'parent' ? { role: 'parent' } : {})
  };
}
