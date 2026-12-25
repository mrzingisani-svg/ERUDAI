import { APP_CONFIG } from './core/config.js';
import { installErrorHandler } from './core/error-handler.js';
import { hasLegacyLearnerData } from './core/storage.js';
import { renderBrandIdentity } from './components/header.js';
import { closeNavigationOnEscape } from './components/navigation.js';
import { notify } from './components/notifications.js';

document.documentElement.dataset.app = 'erudai';
document.documentElement.dataset.appVersion = APP_CONFIG.version;
renderBrandIdentity();
closeNavigationOnEscape();
installErrorHandler(notify);
if (hasLegacyLearnerData()) document.documentElement.dataset.legacyLearnerData = 'preserved';
await import('./legacy/app.js');
