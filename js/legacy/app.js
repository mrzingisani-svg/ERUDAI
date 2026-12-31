import { mountCommandPalette } from '../components/command-palette.js';
import { mountMarketTools } from '../services/market-tools.js';
import { refreshPlan } from '../services/plans.js';
import { renderAd } from '../features/plans.js';
import { APP_CONFIG } from '../core/config.js';
import { readHashRoute, writeHashRoute } from '../core/router.js';
import { loadLearnerState, getSnapshot, subscribe, setTheme, setEyeCare, updateProgress, syncProgress, getSyncStatus, rememberRoute, retryPendingSync } from '../services/progress.js';
import { renderNav, renderPage } from '../features/pages.js';
import { toggleNavigation, closeNavigation, syncNavigationMode } from '../components/navigation.js';
import { notify } from '../components/notifications.js';
import { getLearner, saveLearner, isOffline } from '../services/learner.js';
import { applyLiteMode, isLiteMode, setLiteMode } from '../services/lite.js';
import { paintIconButton } from '../components/icons.js';

function applyChrome(snapshot) {
  document.documentElement.dataset.theme = snapshot.theme === 'dark' ? 'dark' : 'light';
  document.documentElement.dataset.eyeCare = snapshot.eyeCare === 'on' ? 'on' : 'off';
  const themeColor = document.querySelector('meta[name="theme-color"]');
  if (themeColor) themeColor.setAttribute('content', snapshot.theme === 'dark' ? '#000000' : '#ffffff');
  const xp = document.getElementById('xp-chip');
  if (xp) {
    xp.textContent = `${snapshot.progress.xp} XP`;
    xp.hidden = getLearner()?.role === 'parent';
  }
  const themeToggle = document.getElementById('theme-toggle');
  if (themeToggle) {
    paintIconButton(themeToggle, snapshot.theme === 'dark' ? 'sun' : 'moon', snapshot.theme === 'dark' ? 'Light theme' : 'Dark theme', {
      pressed: snapshot.theme === 'dark'
    });
  }
  const eyeToggle = document.getElementById('eye-toggle');
  if (eyeToggle) {
    paintIconButton(eyeToggle, snapshot.eyeCare === 'on' ? 'eye-off' : 'eye', snapshot.eyeCare === 'on' ? 'Eye care on' : 'Eye care', {
      pressed: snapshot.eyeCare === 'on'
    });
  }
}

function currentRoute() {
  return readHashRoute(APP_CONFIG.routes, 'overview');
}

const ROUTE_LABELS = {
  overview: 'Home', welcome: 'Get started', study: 'Grade 12 lessons', create: 'Create study set', review: 'Flashcard review', knowledge: 'Knowledge', academy: 'Academy', tutor: 'Tutor AI',
  practice: 'Practice', curriculum: 'School curriculum', assessments: 'Assessments', papers: 'Academic resources', skills: 'Modern skills', bulletins: 'News bulletins', markets: 'Markets', ainav: 'AI navigation', careers: 'CV and careers',
  simulations: 'Simulations', experiments: 'Labs', opportunities: 'Opportunities',
  chat: 'Chats', social: 'Social posts', comments: 'Comments', live: 'Live', posting: 'Posting', private: 'Private',
  resources: 'Free resources', xp: 'XP & badges', progress: 'Progress',
  goals: 'Goals', plan: 'Plan', profile: 'My profile', offline: 'Offline study', premium: 'Extra study tools', plans: 'Plans',
  family: 'Family sharing', rooms: 'Study rooms', certificates: 'Certificates'
};

function paintLite() {
  const on = applyLiteMode();
  const button = document.getElementById('lite-toggle');
  if (button) {
    paintIconButton(button, 'bolt', on ? 'Lite mode on' : 'Lite mode', { pressed: on, filled: on });
  }
  const chip = document.getElementById('learner-chip');
  const learner = getLearner();
  if (chip) chip.textContent = learner ? `${learner.name.split(' ')[0]} · ${learner.role === 'parent' ? 'Parent' : `Gr ${learner.grade}`}` : 'Learner';
  const lite = isLiteMode();
  navigator.serviceWorker?.controller?.postMessage({ type: 'SET_LOW_DATA', enabled: Boolean(lite && navigator.onLine !== false) });
  renderAd(currentRoute());
  const banner = document.getElementById('connection-banner');
  if (!banner) return;
  if (isOffline()) {
    banner.hidden = false;
    banner.innerHTML = 'You are offline. Your saved study tools still work. <a href="#/offline">Open offline study</a>';
  } else if (on) {
    banner.hidden = false;
    banner.textContent = 'Lite mode is on. Live Tutor AI, Wikipedia and 3D labs stay paused so studying uses less data.';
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
  if (label) {
    label.textContent = getLearner()?.role === 'parent' && ['overview', 'welcome', 'family'].includes(route)
      ? 'Parent dashboard' : ROUTE_LABELS[route] || 'Overview';
  }
  renderNav(route);
  renderPage(route, view);
  if (route === 'markets') mountMarketTools(view);
  window.scrollTo(0, 0);
  rememberRoute(route);
  closeNavigation();
  if (document.body.dataset.routed === 'true') document.getElementById('main')?.focus({ preventScroll: true });
  document.body.dataset.routed = 'true';
}

export function startApp() {
  mountCommandPalette();
  if (!document.body.dataset.learnerState) {
    loadLearnerState();
    document.body.dataset.learnerState = 'ready';
  }
  applyChrome(getSnapshot());
  subscribe(applyChrome);

  paintIconButton(document.getElementById('menu-toggle'), 'menu', 'Menu');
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
  const reconnect = async (announce = false) => {
    paintLite();
    const ok = await syncProgress({ pull: true });
    await refreshPlan();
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
    if (announce) notify(ok ? 'Connection restored. Progress synced.' : 'Connection restored. Progress will sync shortly.');
  };
  window.addEventListener('online', () => { reconnect(true); });
  window.addEventListener('offline', () => { paintLite(); notify('You are offline. Saved lessons still work.'); });
  window.addEventListener('erudai-connection-changed', () => {
    paintLite();
    if (currentRoute() === 'plans') showRoute();
  });
  for (const event of ['online', 'offline']) {
    window.addEventListener(event, () => {
      if (currentRoute() === 'plans') showRoute();
    });
  }
  window.addEventListener('erudai-storage-error', () => notify('This device could not save your progress. Delete a study set to free up space.'));
  window.addEventListener('erudai-lite-changed', paintLite);
  window.addEventListener('erudai-plan-changed', () => {
    renderAd(currentRoute());
    // The plans page updates itself after switching.
    if (currentRoute() !== 'plans') showRoute();
  });
  window.addEventListener('erudai-progress-merged', () => {
    // Refresh read-only summaries without interrupting an active lesson or form.
    if (['overview', 'progress', 'xp', 'plan'].includes(currentRoute())) {
      const active = document.activeElement;
      if (!active || !['INPUT', 'TEXTAREA', 'SELECT'].includes(active.tagName)) {
        const y = window.scrollY;
        showRoute();
        window.scrollTo(0, y);
      }
    }
  });
  window.setInterval(() => { retryPendingSync(); }, 15000);
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible' && navigator.onLine !== false) {
      if (getSyncStatus().pending) syncProgress();
      else if (!isLiteMode()) reconnect(false);
    }
  });
  window.addEventListener('pagehide', () => {
    if (getSyncStatus().pending && navigator.onLine !== false) syncProgress();
  });
  navigator.serviceWorker?.addEventListener('controllerchange', paintLite);
  refreshPlan();
}
