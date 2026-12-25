import { APP_CONFIG } from '../core/config.js';
import { readHashRoute, writeHashRoute } from '../core/router.js';
import { loadLearnerState, getSnapshot, subscribe, setTheme, setEyeCare, updateProgress } from '../services/progress.js';
import { renderNav, renderPage } from '../features/pages.js';
import { toggleNavigation, closeNavigation, syncNavigationMode } from '../components/navigation.js';
import { notify } from '../components/notifications.js';

function applyChrome(snapshot) {
  document.documentElement.dataset.theme = snapshot.theme === 'dark' ? 'dark' : 'light';
  document.documentElement.dataset.eyeCare = snapshot.eyeCare === 'on' ? 'on' : 'off';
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
  overview: 'Overview', knowledge: 'Knowledge', academy: 'Academy', tutor: 'Tutor',
  curriculum: 'Curriculum', assessments: 'Assessments', careers: 'Careers',
  simulations: 'Simulations', experiments: 'Labs', xp: 'XP & badges',
  progress: 'Progress', goals: 'Goals', plan: 'Plan'
};

function showRoute() {
  const route = currentRoute();
  writeHashRoute(route);
  const view = document.getElementById('view');
  const label = document.getElementById('route-label');
  if (label) label.textContent = ROUTE_LABELS[route] || 'Overview';
  renderNav(route);
  renderPage(route, view);
  updateProgress(progress => { progress.lastRoute = route; });
  closeNavigation();
  if (document.body.dataset.routed === 'true') document.getElementById('main')?.focus({ preventScroll: true });
  document.body.dataset.routed = 'true';
}

export function startApp() {
  loadLearnerState();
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
}

startApp();
