export function cleanLearnerText(value, maxLength = 280) {
  const text = String(value ?? '').replace(/\s+/g, ' ').trim();
  if (!Number.isFinite(maxLength) || maxLength < 1) return text;
  return text.slice(0, maxLength);
}

export function containsPersonalData(value) {
  const text = String(value ?? '');
  if (/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i.test(text)) return true;
  if (/(?:\+27|0)\s*\d(?:[\s-]?\d){8}/.test(text)) return true;
  if (/\b\d{13}\b/.test(text)) return true;
  if (/\b(?:whatsapp|call me|my number|id number|home address|bank pin|otp)\b/i.test(text)) return true;
  return false;
}

export function isPlainObject(value) {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value);
}

export function clampNumber(value, min, max, fallback = min) {
  const number = Number(value);
  if (!Number.isFinite(number)) return fallback;
  return Math.min(max, Math.max(min, number));
}
