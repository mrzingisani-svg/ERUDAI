import { readText, writeText } from '../core/storage.js';
import { isOffline } from './learner.js';

const KEY = 'erudaiLiteMode';

export function isLiteMode() {
  if (readText(KEY, '') === 'on') return true;
  if (readText(KEY, '') === 'off') return false;
  return isOffline() || (navigator.connection && navigator.connection.saveData);
}

export function setLiteMode(mode) {
  const next = mode === 'on' ? 'on' : 'off';
  writeText(KEY, next);
  document.documentElement.dataset.lite = next;
  return next;
}

export function applyLiteMode() {
  const on = isLiteMode();
  document.documentElement.dataset.lite = on ? 'on' : 'off';
  return on;
}

export function canUseNetwork() {
  return !isOffline() && !isLiteMode();
}
