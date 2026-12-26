import { APP_CONFIG } from '../core/config.js';
import { readHashRoute, writeHashRoute } from '../core/router.js';
import { loadLearnerState, getSnapshot, subscribe, setTheme, setEyeCare, updateProgress, syncProgress, getSyncStatus } from '../services/progress.js';
import { renderNav, renderPage } from '../features/pages.js';
import { toggleNavigation, closeNavigation, syncNavigationMode } from '../components/navigation.js';
import { notify } from '../components/notifications.js';
import { getLearner, saveLearner } from '../services/learner.js';
import { applyLiteMode, isLiteMode, setLiteMode } from '../services/lite.js';

function applyChrome(snapshot) {
  document.documentElement.dataset.theme = snapshot.theme === 'dark' ? 'dark' : 'light';
  document.documentElement.dataset.eyeCare = snapshot.eyeCare === 'on' ? 'on' : 'off';
  const themeColor = document.querySelector('meta[name="theme-color"]');
  if (themeColor) themeColor.setAttribute('content', snapshot.theme === 'dark' ? '#070707' : '#f4f4f4');
  const xp = document.getElementById('xp-chip');
  if (xp) xp.textContent = `${snapshot.progress.xp} XP`;
  const themeToggle = document.getElementById('theme-toggle');
  if (themeToggle) {
    themeToggle.textContent = snapshot.theme === 'dark' ? 'Light theme' : 'Dark theme';
    themeToggle.setAttribute('aria-pressed', snapshot.theme === 'dark' ? 'true' : 'false');
  }
  const eyeToggle = document.getElementById('eye-toggle');
  if (eyeToggle) {
    eyeToggle.textContent = snapshot.eyeCare === 'on' ? 'Eye care on' : 'Eye care';
    eyeToggle.setAttribute('aria-pressed', snapshot.eyeCare === 'on' ? 'true' : 'false');
  }
}

function currentRoute() {
  return readHashRoute(APP_CONFIG.routes, 'overview');
}

const ROUTE_LABELS = {
  overview: 'Overview', welcome: 'Get started', study: 'Short lessons', create: 'Create study set', review: 'Flashcard review', knowledge: 'Knowledge', academy: 'Academy', tutor: 'Tutor',
  practice: 'Practice', curriculum: 'Curriculum', assessments: 'Assessments', careers: 'Careers',
  simulations: 'Simulations', experiments: 'Labs', opportunities: 'Opportunities',
  resources: 'Free resources', xp: 'XP & badges', progress: 'Progress',
  goals: 'Goals', plan: 'Plan', profile: 'My profile'
};

function paintLite() {
  const on = applyLiteMode();
  const button = document.getElementById('lite-toggle');
  if (button) {
    button.textContent = on ? 'Lite mode on' : 'Lite mode';
    button.setAttribute('aria-pressed', on ? 'true' : 'false');
  }
  const chip = document.getElementById('learner-chip');
  const learner = getLearner();
  if (chip) chip.textContent = learner ? `${learner.name.split(' ')[0]} · Gr ${learner.grade}` : 'Learner';
  const banner = document.getElementById('connection-banner');
  if (!banner) return;
  if (navigator.onLine === false) {
    banner.hidden = false;
    banner.textContent = 'You are offline. Saved lessons, quizzes, checklists and lite labs still work on this device.';
  } else if (on) {
    banner.hidden = false;
    banner.textContent = 'Lite mode is on. Live tutor, Wikipedia and 3D labs stay paused so studying uses less data.';
  } else {
    banner.hidden = true;
    banner.textContent = '';
  }
}

function showRoute() {
  const route = currentRoute();
  writeHashRoute(route);
  const view = document.getElementById('view');
  const label = document.getElementById('route-label');
  if (label) label.textContent = ROUTE_LABELS[route] || 'Overview';
  renderNav(route);
  renderPage(route, view);
  window.scrollTo(0, 0);
  if (getSnapshot().progress.lastRoute !== route) updateProgress(progress => { progress.lastRoute = route; });
  closeNavigation();
  if (document.body.dataset.routed === 'true') document.getElementById('main')?.focus({ preventScroll: true });
  document.body.dataset.routed = 'true';
}

export function startApp() {
  if (!document.body.dataset.learnerState) {
    loadLearnerState();
    document.body.dataset.learnerState = 'ready';
  }
  applyChrome(getSnapshot());
  subscribe(applyChrome);

  document.getElementById('menu-toggle')?.addEventListener('click', toggleNavigation);
  document.getElementById('nav-backdrop')?.addEventListener('click', () => closeNavigation({ restoreFocus: true }));
  document.getElementById('theme-toggle')?.addEventListener('click', () => {
    const next = getSnapshot().theme === 'dark' ? 'light' : 'dark';
    setTheme(next);
    applyChrome(getSnapshot());
  });
  document.getElementById('eye-toggle')?.addEventListener('click', () => {
    const next = getSnapshot().eyeCare === 'on' ? 'off' : 'on';
    setEyeCare(next);
    applyChrome(getSnapshot());
    notify(next === 'on' ? 'Eye-care colours are on.' : 'Eye-care colours are off.');
  });
  window.addEventListener('resize', syncNavigationMode);
  syncNavigationMode();

  document.querySelector('.skip-link')?.addEventListener('click', event => {
    event.preventDefault();
    document.getElementById('main')?.focus();
  });

  window.addEventListener('hashchange', () => {
    if (!location.hash.startsWith('#/')) return;
    showRoute();
  });
  if (!location.hash.startsWith('#/')) writeHashRoute(getSnapshot().progress.lastRoute || 'overview');
  showRoute();
  paintLite();
  document.getElementById('lite-toggle')?.addEventListener('click', () => {
    setLiteMode(isLiteMode() ? 'off' : 'on');
    paintLite();
    notify(isLiteMode() ? 'Lite mode is on. Saved study tools stay available.' : 'Lite mode is off.');
    showRoute();
  });
  window.addEventListener('online', async () => {
    paintLite();
    const ok = getSyncStatus().pending ? await syncProgress() : true;
    const settings = getSnapshot().progress.learning.onboarding;
    const learner = getLearner();
    if (ok && learner && settings.pendingGrade) {
      try {
        await saveLearner({ ...learner, grade: settings.pendingGrade, subjects: settings.subjects });
        updateProgress(p => { delete p.learning.onboarding.pendingGrade; });
        paintLite();
      } catch {
        // Keep the pending grade for the next connection.
      }
    }
    notify(ok ? 'Connection restored. Progress synced.' : 'Connection restored.');
  });
  window.addEventListener('offline', () => { paintLite(); notify('You are offline. Saved lessons still work.'); });
  window.addEventListener('erudai-storage-error', () => notify('This device could not save your progress. Delete a study set to free up space.'));
  const retry = () => {
    if (navigator.onLine !== false && getSyncStatus().pending) syncProgress();
  };
  window.setInterval(retry, 30000);
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') retry();
  });
}
