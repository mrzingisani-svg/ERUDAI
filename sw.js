const CACHE = 'erudai-shell-v2.5.0';
const SHELL = [
  './',
  './index.html',
  './manifest.webmanifest',
  './css/tokens.css',
  './css/reset.css',
  './css/layout.css',
  './css/components.css',
  './css/themes.css',
  './css/responsive.css',
  './css/legacy.css',
  './assets/branding/favicon.svg',
  './assets/branding/erudai-symbol.svg',
  './js/app.js',
  './js/legacy/app.js',
  './js/core/config.js',
  './js/core/error-handler.js',
  './js/core/router.js',
  './js/core/storage.js',
  './js/components/header.js',
  './js/components/logo.js',
  './js/components/navigation.js',
  './js/components/notifications.js',
  './js/shared/dom.js',
  './js/shared/safe-eval.js',
  './js/shared/validation.js',
  './js/services/ai-service.js',
  './js/services/api.js',
  './js/services/learner.js',
  './js/services/lite.js',
  './js/services/progress.js',
  './js/services/tutor.js',
  './js/services/wikipedia.js',
  './js/data/achievements.js',
  './js/data/assessments.js',
  './js/data/careers.js',
  './js/data/courses.js',
  './js/data/experiments.js',
  './js/data/knowledge.js',
  './js/data/opportunities.js',
  './js/data/practice.js',
  './js/data/quiz-art.js',
  './js/data/resources.js',
  './js/data/simulations.js',
  './js/data/subjects.js',
  './js/features/auth-gate.js',
  './js/features/pages.js',
  './js/features/sim-runtime.js',
  './assets/vendor/three.module.min.js'
];

self.addEventListener('install', event => {
  event.waitUntil(caches.open(CACHE).then(cache => cache.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', event => {
  event.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(key => key !== CACHE).map(key => caches.delete(key)))).then(() => self.clients.claim()));
});

self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (url.origin !== location.origin) return;
  if (url.pathname.startsWith('/api/')) return;
  event.respondWith((async () => {
    const cached = await caches.match(request);
    try {
      const fresh = await fetch(request);
      const cache = await caches.open(CACHE);
      cache.put(request, fresh.clone());
      return fresh;
    } catch {
      if (cached) return cached;
      if (request.mode === 'navigate') return caches.match('./index.html');
      throw new Error('Offline');
    }
  })());
});
