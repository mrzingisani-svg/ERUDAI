export function readJson(key, fallback) { try { const value = localStorage.getItem(key); return value === null ? fallback : JSON.parse(value); } catch { return fallback; } }
export function writeJson(key, value) { try { localStorage.setItem(key, JSON.stringify(value)); return true; } catch { return false; } }
export function hasLegacyLearnerData() { return ['qondaProgress', 'qondaTheme', 'qondaEngagement'].some(key => localStorage.getItem(key) !== null); }
