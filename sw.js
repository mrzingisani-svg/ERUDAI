const CACHE = 'erudai-shell-v2.6.0';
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
  './css/study.css',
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
  './js/data/modules.js',
  './js/services/learning.js',
  './js/services/generate.js',
  './js/services/files.js',
  './js/features/study.js',
  './js/features/study-ui.js',
  './js/features/guided-tutor.js'
];

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    await cache.addAll(SHELL.map(path => new Request(path, { cache: 'reload' })));
    // Keep previously downloaded optional tools, such as the PDF reader.
    for (const key of await caches.keys()) {
      if (key === CACHE) continue;
      const old = await caches.open(key);
      for (const request of await old.keys()) {
        if (new URL(request.url).pathname.includes('/assets/vendor/')) {
          const response = await old.match(request);
          if (response) await cache.put(request, response);
        }
      }
    }
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', event => {
  event.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(key => key !== CACHE).map(key => caches.delete(key)))).then(() => self.clients.claim()));
});

self.addEventListener('message', event => {
  if (event.data?.type !== 'SAVE_OFFLINE') return;
  const port = event.ports?.[0];
  event.waitUntil((async () => {
    try {
      const cache = await caches.open(CACHE);
      const optional = ['./assets/vendor/pdfjs/pdf.min.mjs', './assets/vendor/pdfjs/pdf.worker.min.mjs'];
      await cache.addAll([...SHELL, ...optional]);
      port?.postMessage({ ok: true });
    } catch {
      port?.postMessage({ ok: false });
    }
  })());
});

self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (url.origin !== location.origin) return;
  if (url.pathname.startsWith('/api/')) return;
  event.respondWith((async () => {
    const cache = await caches.open(CACHE);
    const cached = await cache.match(request, { ignoreSearch: true });
    const network = fetch(request).then(async fresh => {
      if (fresh.ok) await cache.put(request, fresh.clone());
      return fresh;
    });
    if (cached) {
      event.waitUntil(network.catch(() => {}));
      // Use saved files if a weak connection takes too long.
      return Promise.race([
        network.then(fresh => fresh.ok ? fresh : cached).catch(() => cached),
        new Promise(resolve => setTimeout(() => resolve(cached), 3500))
      ]);
    }
    try {
      return await network;
    } catch {
      if (request.mode === 'navigate') return cache.match('./index.html');
      return new Response('Offline', { status: 503, statusText: 'Offline' });
    }
  })());
});
