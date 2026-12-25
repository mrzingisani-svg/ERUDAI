import { APP_CONFIG } from './core/config.js';
import { installErrorHandler } from './core/error-handler.js';
import { hasLegacyLearnerData } from './core/storage.js';
import { renderBrandIdentity } from './components/header.js';
import { closeNavigationOnEscape } from './components/navigation.js';
import { notify } from './components/notifications.js';
import { applyLiteMode } from './services/lite.js';
import { mountAuthGate } from './features/auth-gate.js';
import { readText } from './core/storage.js';

document.documentElement.dataset.app = 'erudai';
document.documentElement.dataset.appVersion = APP_CONFIG.version;
const savedTheme = readText(APP_CONFIG.storage.theme, 'light') === 'dark' ? 'dark' : 'light';
document.documentElement.dataset.theme = savedTheme;
const themeColor = document.querySelector('meta[name="theme-color"]');
if (themeColor) themeColor.setAttribute('content', savedTheme === 'dark' ? '#070707' : '#f4f4f4');
renderBrandIdentity();
closeNavigationOnEscape();
installErrorHandler(notify);
applyLiteMode();
if (hasLegacyLearnerData()) document.documentElement.dataset.legacyLearnerData = 'preserved';

const shell = document.getElementById('app-shell');
if (shell) shell.hidden = true;
mountAuthGate(async () => {
  if (shell) shell.hidden = false;
  const legacy = await import('./legacy/app.js');
  legacy.startApp();
});

if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js').catch(() => {});
  });
}
