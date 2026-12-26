export function normaliseRoute(route, allowed, fallback = 'overview') {
  return allowed.includes(route) ? route : fallback;
}

export function isAppHash(hash = location.hash) {
  return hash === '' || hash === '#' || hash.startsWith('#/');
}

export function readHashRoute(allowed, fallback = 'overview') {
  if (!isAppHash()) return fallback;
  const raw = decodeURIComponent((location.hash || '').replace(/^#\/?/, '')).split(/[/?]/)[0];
  return normaliseRoute(raw || fallback, allowed, fallback);
}

export function writeHashRoute(route) {
  const next = `#/${route}`;
  if (location.hash.startsWith(`${next}?`)) return;
  if (location.hash !== next) history.replaceState(null, '', next);
}
