import { APP_CONFIG } from '../core/config.js';
import { readJson, writeJson, readText, writeText, hasLegacyLearnerData } from '../core/storage.js';
import { isPlainObject } from '../shared/validation.js';
import { achievementRules } from '../data/achievements.js';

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
    plan: Array.isArray(value.plan) ? value.plan : []
  };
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
  return [...ids];
}

let progress = defaultProgress();
let engagement = defaultEngagement();
const listeners = new Set();

function persist() {
  progress.badges = badgeIds(progress, engagement);
  writeJson(APP_CONFIG.storage.progress, progress);
  writeJson(APP_CONFIG.storage.engagement, engagement);
  listeners.forEach(listener => listener(getSnapshot()));
}

export function loadLearnerState() {
  migrateLegacy();
  progress = asProgress(readJson(APP_CONFIG.storage.progress, defaultProgress()));
  engagement = asEngagement(readJson(APP_CONFIG.storage.engagement, defaultEngagement()));
  persist();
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
    throw new Error('This file is not an ErudAI backup.');
  }
  progress = asProgress(payload.progress);
  engagement = asEngagement(payload.engagement);
  if (payload.theme) setTheme(payload.theme);
  if (payload.eyeCare) setEyeCare(payload.eyeCare);
  persist();
  return getSnapshot();
}
