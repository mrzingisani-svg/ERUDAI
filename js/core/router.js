export function normaliseRoute(route, allowed, fallback = 'overview') { return allowed.includes(route) ? route : fallback; }
