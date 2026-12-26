export function cleanLearnerText(value, maxLength = 280) {
  const text = String(value ?? '').replace(/\s+/g, ' ').trim();
  if (!Number.isFinite(maxLength) || maxLength < 1) return text;
  return text.slice(0, maxLength);
}

export function isPlainObject(value) {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value);
}

export function clampNumber(value, min, max, fallback = min) {
  const number = Number(value);
  if (!Number.isFinite(number)) return fallback;
  return Math.min(max, Math.max(min, number));
}
