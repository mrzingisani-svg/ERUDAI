export const APP_CONFIG = Object.freeze({
  name: 'MANCI AI',
  version: '2.19.1',
  market: 'South Africa',
  locale: 'en-ZA',
  storage: Object.freeze({
    progress: 'erudaiProgress',
    engagement: 'erudaiEngagement',
    theme: 'erudaiTheme',
    eyeCare: 'erudaiEyeCare'
  }),
  legacyStorageKeys: Object.freeze(['qondaProgress', 'qondaTheme', 'qondaEngagement']),
  routes: Object.freeze([
    'overview', 'welcome', 'study', 'create', 'review', 'knowledge', 'academy', 'tutor', 'practice', 'curriculum', 'assessments', 'papers',
    'skills', 'careers', 'simulations', 'experiments', 'opportunities', 'resources',
    'bulletins', 'markets', 'ainav', 'social',
    'chat', 'comments', 'live', 'posting', 'private',
    'xp', 'progress', 'goals', 'plan', 'profile', 'offline', 'premium', 'plans', 'family', 'rooms', 'certificates'
  ])
});
