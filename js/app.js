import { APP_CONFIG } from './core/config.js';
import { installErrorHandler } from './core/error-handler.js';
import { hasLegacyLearnerData } from './core/storage.js';
import { renderBrandIdentity } from './components/header.js';
import { closeNavigationOnEscape } from './components/navigation.js';
import { notify } from './components/notifications.js';
import { applyLiteMode } from './services/lite.js';
import { mountAuthGate } from './features/auth-gate.js';
import { readText } from './core/storage.js';
import { restoreSession, isStaticMode, startLocalLearner } from './services/learner.js';
import { hydrateProgressFromServer, loadLearnerState } from './services/progress.js';
import { mountStarfield } from './components/starfield.js';

document.documentElement.dataset.app = 'erudai';
if ((navigator.deviceMemory && navigator.deviceMemory <= 2) || (navigator.hardwareConcurrency && navigator.hardwareConcurrency <= 2)) {
  document.documentElement.dataset.device = 'low';
}
document.documentElement.dataset.appVersion = APP_CONFIG.version;
const savedTheme = readText(APP_CONFIG.storage.theme, 'light') === 'dark' ? 'dark' : 'light';
document.documentElement.dataset.theme = savedTheme;
const themeColor = document.querySelector('meta[name="theme-color"]');
if (themeColor) themeColor.setAttribute('content', savedTheme === 'dark' ? '#000000' : '#ffffff');
renderBrandIdentity();
mountStarfield();
closeNavigationOnEscape();
installErrorHandler(notify);
applyLiteMode();
if (hasLegacyLearnerData()) document.documentElement.dataset.legacyLearnerData = 'preserved';

const shell = document.getElementById('app-shell');
if (shell) shell.hidden = true;

async function startSignedInApp() {
  if (shell) shell.hidden = false;
  loadLearnerState();
  await hydrateProgressFromServer();
  const legacy = await import('./legacy/app.js');
  legacy.startApp();
}

try {
  const learner = await restoreSession();
  if (learner) {
    await startSignedInApp();
  } else if (isStaticMode()) {
    startLocalLearner();
    await startSignedInApp();
  } else {
    mountAuthGate(startSignedInApp);
  }
} catch {
  startLocalLearner();
  await startSignedInApp();
}

if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
  const registerWorker = () => navigator.serviceWorker.register('./sw.js').then(() => navigator.serviceWorker.ready).then(registration => registration.active?.postMessage({ type: 'PRELOAD_SHELL' })).catch(() => {});
  if (document.readyState === 'complete') registerWorker();
  else window.addEventListener('load', registerWorker);
}
