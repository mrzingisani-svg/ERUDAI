const CACHE = 'erudai-shell-v2.19.0';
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
  './css/plans.css',
  './css/community.css',
  './css/sky.css',
  './css/academy-modern.css',
  './assets/branding/favicon.svg',
  './assets/branding/erudai-symbol.svg',
  './js/app.js',
  './js/legacy/app.js',
  './js/core/config.js',
  './js/core/firebase-config.js',
  './js/core/error-handler.js',
  './js/core/router.js',
  './js/core/storage.js',
  './js/components/command-palette.js',
  './js/components/header.js',
  './js/components/icons.js',
  './js/components/logo.js',
  './js/components/starfield.js',
  './js/components/navigation.js',
  './js/components/notifications.js',
  './js/shared/dom.js',
  './js/shared/safe-eval.js',
  './js/shared/validation.js',
  './js/shared/markdown.js',
  './js/services/market-gateway.js',
  './js/features/market-learning.js',
  './js/services/market-overlays.js',
  './js/services/market-tools.js',
  './js/services/tutor-web.js',
  './js/services/treg-hosted.js',
  './js/services/ai-models.js',
  './js/services/ai-service.js',
  './js/services/supabase.js',
  './js/services/firebase-ai.js',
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
  './js/data/money-courses.js',
  './js/data/experiments.js',
  './js/data/knowledge.js',
  './js/data/opportunities.js',
  './js/data/practice.js',
  './js/data/quiz-art.js',
  './js/data/study-quotes.js',
  './js/services/tutor-visuals.js',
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
  './js/features/guided-tutor.js',
  './js/data/plans.js',
  './js/services/plans.js',
  './js/services/merge-progress.js',
  './js/features/plans.js',
  './js/features/premium.js',
  './js/features/offline.js',
  './js/data/certificates.js',
  './js/data/rooms.js',
  './js/features/community-ui.js',
  './js/features/family.js',
  './js/features/rooms.js',
  './js/features/certificates.js',
  './js/data/skills.js',
  './js/data/skill-courses.js',
  './js/data/papers.js',
  './js/data/paper-links.js',
  './js/data/sample-bulletins.js',
  './js/services/public-feeds.js',
  './js/features/skills.js',
  './js/features/bulletins.js',
  './js/features/research-tools.js',
  './js/features/money-lab.js',
  './js/features/usage-settings.js',
  './js/features/ai-nav.js',
  './js/features/social.js',
  './js/features/social-feed.js',
  './js/data/social-posts.js'
];

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    // Versioned network requests prevent a previous CDN response from entering the new cache.
    for (let i = 0; i < SHELL.length; i += 12) {
      await Promise.all(SHELL.slice(i, i + 12).map(async path => {
        const response = await fetch(path + '?release=2190', { cache: 'reload' });
        if (!response.ok) throw new Error('Unable to update ' + path);
        await cache.put(path, response);
      }));
    }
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

const PDF_FILES = ['./assets/vendor/pdfjs/pdf.min.mjs', './assets/vendor/pdfjs/pdf.worker.min.mjs'];
let lowData = false;
let unavailableUntil = 0;
const lowEndDevice = Boolean(
  (self.navigator.deviceMemory && self.navigator.deviceMemory <= 2)
  || (self.navigator.hardwareConcurrency && self.navigator.hardwareConcurrency <= 2)
);

self.addEventListener('message', event => {
  const type = event.data?.type;
  const port = event.ports?.[0];
  if (type === 'SET_LOW_DATA') {
    lowData = Boolean(event.data.enabled);
    event.waitUntil(caches.open(CACHE).then(cache => cache.put('./__offline-settings', new Response(JSON.stringify({ lowData })))));
    return;
  }
  if (type === 'OFFLINE_STATUS') {
    event.waitUntil((async () => {
      const cache = await caches.open(CACHE);
      const results = await Promise.all(SHELL.map(path => cache.match(path)));
      const pdf = await Promise.all(PDF_FILES.map(path => cache.match(path)));
      port?.postMessage({
        total: SHELL.length,
        missing: results.filter(result => !result).length,
        pdf: pdf.every(Boolean)
      });
    })());
    return;
  }
  if (type !== 'SAVE_OFFLINE') return;
  event.waitUntil((async () => {
    try {
      const cache = await caches.open(CACHE);
      const files = [...SHELL, ...(event.data.pdf === false ? [] : PDF_FILES)];
      const missing = [];
      for (const path of files) {
        if (!await cache.match(path)) missing.push(path);
      }
      if (missing.length) await cache.addAll(missing);
      port?.postMessage({ ok: true, downloaded: missing.length });
    } catch {
      port?.postMessage({ ok: false });
    }
  })());
});

let settingsLoaded = null;
function loadSettings() {
  if (!settingsLoaded) {
    settingsLoaded = caches.open(CACHE).then(cache => cache.match('./__offline-settings'))
      .then(response => response ? response.json() : null)
      .then(data => { if (data) lowData = Boolean(data.lowData); })
      .catch(() => {});
  }
  return settingsLoaded;
}

self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (url.origin !== location.origin) return;
  if (url.pathname.startsWith('/nexus/')) return;
  if (url.pathname.startsWith('/api/')) return;
  event.respondWith((async () => {
    const cache = await caches.open(CACHE);
    const cached = await cache.match(request, { ignoreSearch: true });
    if (cached && self.navigator.onLine === false) return cached;
    await loadSettings();
    if (cached && (lowData || lowEndDevice || Date.now() < unavailableUntil)) return cached;

    const network = fetch(request).then(async fresh => {
      unavailableUntil = 0;
      if (fresh.ok) await cache.put(request, fresh.clone());
      return fresh;
    }).catch(error => {
      unavailableUntil = Date.now() + 5000;
      throw error;
    });
    if (cached) {
      event.waitUntil(network.catch(() => {}));
      // Use saved files if a weak connection takes too long.
      let timer;
      return Promise.race([
        network.then(fresh => fresh.ok ? fresh : cached).catch(() => cached),
        new Promise(resolve => {
          timer = setTimeout(() => {
            unavailableUntil = Date.now() + 5000;
            resolve(cached);
          }, 2000);
        })
      ]).finally(() => clearTimeout(timer));
    }
    try {
      return await network;
    } catch {
      if (request.mode === 'navigate') return cache.match('./index.html');
      return new Response('Offline', { status: 503, statusText: 'Offline' });
    }
  })());
});
