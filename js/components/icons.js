const STROKE = 'fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"';

const PATHS = {
  overview: '<path d="M4 10.5 12 4l8 6.5V20a1 1 0 0 1-1 1h-5v-6H10v6H5a1 1 0 0 1-1-1z"/>',
  study: '<path d="M5 5.5A2.5 2.5 0 0 1 7.5 3H19v16H7.5A2.5 2.5 0 0 0 5 21.5z"/><path d="M5 5.5v16"/>',
  create: '<rect x="4" y="4" width="16" height="16" rx="3"/><path d="M12 8v8M8 12h8"/>',
  review: '<rect x="6" y="4" width="13" height="16" rx="2"/><path d="M5 7v12a2 2 0 0 0 2 2h10"/>',
  knowledge: '<path d="M9 18h6"/><path d="M10 21h4"/><path d="M12 3a6 6 0 0 1 3.5 10.8c-.6.5-1 1.2-1 2.2h-5c0-1-.4-1.7-1-2.2A6 6 0 0 1 12 3z"/>',
  academy: '<path d="M3 10 12 5l9 5-9 5z"/><path d="M7 12.2V17c0 .8 2.2 2 5 2s5-1.2 5-2v-4.8"/><path d="M21 10v6"/>',
  tutor: '<path d="M5 6.5A2.5 2.5 0 0 1 7.5 4h9A2.5 2.5 0 0 1 19 6.5v6A2.5 2.5 0 0 1 16.5 15H10l-4 4v-4H7.5A2.5 2.5 0 0 1 5 12.5z"/>',
  practice: '<path d="M4 20h4l10.5-10.5a2.1 2.1 0 0 0-3-3L5 17z"/><path d="M13.5 6.5l3 3"/>',
  curriculum: '<path d="M8 7h12M8 12h12M8 17h12"/><path d="M4 7h.01M4 12h.01M4 17h.01"/>',
  assessments: '<rect x="6" y="4" width="12" height="17" rx="2"/><path d="M9 4.5V4a3 3 0 0 1 6 0v.5"/><path d="M9 11h6M9 15h4"/>',
  careers: '<rect x="3" y="8" width="18" height="12" rx="2"/><path d="M8 8V6.5A1.5 1.5 0 0 1 9.5 5h5A1.5 1.5 0 0 1 16 6.5V8"/><path d="M3 13h18"/>',
  simulations: '<path d="M12 3 20 7.5v9L12 21 4 16.5v-9z"/><path d="M12 12 20 7.5M12 12v9M12 12 4 7.5"/>',
  experiments: '<path d="M9 3h6"/><path d="M10 3v6.2L5.4 18.1A2 2 0 0 0 7.2 21h9.6a2 2 0 0 0 1.8-2.9L14 9.2V3"/><path d="M8.2 14h7.6"/>',
  opportunities: '<path d="m12 3 2.4 5.4L20 9.2l-4 4.1.9 5.7L12 16.8 7.1 19l.9-5.7-4-4.1 5.6-.8z"/>',
  resources: '<path d="M4 8.5A2.5 2.5 0 0 1 6.5 6H10l2 2h5.5A2.5 2.5 0 0 1 20 10.5v7A2.5 2.5 0 0 1 17.5 20h-11A2.5 2.5 0 0 1 4 17.5z"/>',
  xp: '<path d="M8 4h8v3a4 4 0 0 1-8 0z"/><path d="M8 5H5.5A2.5 2.5 0 0 0 8 8.5"/><path d="M16 5h2.5A2.5 2.5 0 0 1 16 8.5"/><path d="M12 11v3"/><path d="M9 20h6"/><path d="M10 17h4v3h-4z"/>',
  progress: '<path d="M4 19V9"/><path d="M10 19V5"/><path d="M16 19v-7"/><path d="M22 19H2"/>',
  goals: '<path d="M5 21V4"/><path d="M5 4h11l-1.6 3.5L16 11H5"/>',
  plan: '<rect x="4" y="5" width="16" height="15" rx="2"/><path d="M8 3v4M16 3v4M4 10h16"/>',
  rooms: '<circle cx="9" cy="8" r="3"/><path d="M3.5 19a5.5 5.5 0 0 1 11 0"/><circle cx="17" cy="9" r="2.4"/><path d="M16 19a4.6 4.6 0 0 1 5-4.4"/>',
  certificates: '<circle cx="12" cy="9" r="5"/><path d="m9.2 13.2-1.4 7 4.2-2.2 4.2 2.2-1.4-7"/>',
  family: '<circle cx="12" cy="8" r="3.2"/><path d="M5 20a7 7 0 0 1 14 0"/>',
  offline: '<path d="M12 4v10"/><path d="m8 10 4 4 4-4"/><path d="M5 19h14"/>',
  premium: '<path d="M12 3v3M12 18v3M4.9 6.5l2.1 2.1M17 15.4l2.1 2.1M3 12h3M18 12h3M4.9 17.5l2.1-2.1M17 8.6l2.1-2.1"/><circle cx="12" cy="12" r="3"/>',
  plans: '<rect x="3" y="6" width="18" height="13" rx="2"/><path d="M3 10h18"/><path d="M7 15h4"/>',
  profile: '<circle cx="12" cy="8" r="3.2"/><path d="M5 20a7 7 0 0 1 14 0"/>',
  papers: '<path d="M7 4h8l4 4v12H7z"/><path d="M15 4v4h4"/><path d="M9 12h6M9 16h4"/>',
  skills: '<path d="M12 3v4M12 17v4M4.5 12h4M15.5 12h4"/><path d="m7 7 2.2 2.2M14.8 14.8 17 17M17 7l-2.2 2.2M9.2 14.8 7 17"/>',
  chat: '<path d="M5 6.5A2.5 2.5 0 0 1 7.5 4h9A2.5 2.5 0 0 1 19 6.5v6A2.5 2.5 0 0 1 16.5 15H10l-4 4v-4H7.5A2.5 2.5 0 0 1 5 12.5z"/>',
  comments: '<path d="M6 5h12v9H9l-3 3z"/>',
  live: '<circle cx="12" cy="12" r="3"/><path d="M5 12a7 7 0 0 1 14 0"/><path d="M2.5 12a9.5 9.5 0 0 1 19 0"/>',
  posting: '<path d="M12 5v14M5 12h14"/>',
  social: '<rect x="4" y="5" width="16" height="14" rx="3"/><path d="M8 10h8M8 14h5"/>',
  bulletins: '<path d="M5 6h14v9H8l-3 3z"/><path d="M8 10h8M8 13h5"/>',
  markets: '<path d="M4 19V9"/><path d="M10 19V5"/><path d="M16 19v-7"/><path d="M22 19H2"/>',
  ainav: '<circle cx="12" cy="12" r="3"/><path d="M12 3v2.5M12 18.5V21M3 12h2.5M18.5 12H21"/><path d="m6.2 6.2 1.8 1.8M16 16l1.8 1.8M17.8 6.2 16 8M8 16l-1.8 1.8"/>',
  private: '<rect x="6" y="11" width="12" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>',
  menu: '<path d="M4 7h16M4 12h16M4 17h16"/>',
  moon: '<path d="M16.5 13.2A6.5 6.5 0 0 1 10.8 4 7 7 0 1 0 20 13.8a6.4 6.4 0 0 1-3.5-.6z"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 3v2M12 19v2M4.2 4.2l1.4 1.4M18.4 18.4l1.4 1.4M3 12h2M19 12h2M4.2 19.8l1.4-1.4M18.4 5.6l1.4-1.4"/>',
  eye: '<path d="M2.5 12S6 6.5 12 6.5 21.5 12 21.5 12 18 17.5 12 17.5 2.5 12 2.5 12z"/><circle cx="12" cy="12" r="2.6"/>',
  'eye-off': '<path d="M3 3l18 18"/><path d="M10.6 6.7A8.7 8.7 0 0 1 12 6.5c6 0 9.5 5.5 9.5 5.5a16 16 0 0 1-3.1 3.5"/><path d="M6.2 6.8A16 16 0 0 0 2.5 12S6 17.5 12 17.5a8.8 8.8 0 0 0 4.2-1"/><path d="M9.9 9.9a2.6 2.6 0 0 0 3.7 3.7"/>',
  bolt: '<path d="M13 3 5.5 13.5H12L11 21l7.5-10.5H12z"/>',
  send: '<path d="M12 19V6"/><path d="m7 10 5-5 5 5"/>',
  listen: '<path d="M4 10v4h3l4 3V7L7 10z"/><path d="M16 9.5a3.5 3.5 0 0 1 0 5"/><path d="M18.2 7.2a6.5 6.5 0 0 1 0 9.6"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  help: '<circle cx="12" cy="12" r="9"/><path d="M9.6 9.4a2.5 2.5 0 1 1 3.3 2.4c-.7.3-1.4.9-1.4 1.7V14"/><path d="M12 17h.01"/>',
  check: '<path d="m5 12 5 5 9-10"/>',
  spark: '<path d="M12 3v4M12 17v4M4.5 12h4M15.5 12h4"/><path d="m7 7 2.2 2.2M14.8 14.8 17 17M17 7l-2.2 2.2M9.2 14.8 7 17"/>'
};

const FILLED = {
  overview: '<path fill="currentColor" d="M11.3 3.4a1 1 0 0 1 1.4 0l8 6.4A1 1 0 0 1 20 11.5V20a2 2 0 0 1-2 2h-4v-6h-4v6H6a2 2 0 0 1-2-2v-8.5a1 1 0 0 1-.3-1.7z"/>',
  study: '<path fill="currentColor" d="M7.5 2A3.5 3.5 0 0 0 4 5.5v16A1 1 0 0 0 5.6 22 3.5 3.5 0 0 1 7.5 21H20V2z"/>',
  tutor: '<path fill="currentColor" d="M7.5 3A3.5 3.5 0 0 0 4 6.5v6A3.5 3.5 0 0 0 7.5 16H8v3.3a1 1 0 0 0 1.6.8L13.2 16h3.3A3.5 3.5 0 0 0 20 12.5v-6A3.5 3.5 0 0 0 16.5 3z"/>',
  review: '<path fill="currentColor" d="M8 3h11a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2zm-3 4v12a3 3 0 0 0 3 3h9v-2H8a1 1 0 0 1-1-1z"/>',
  progress: '<path fill="currentColor" d="M4 10h3v9H4zm6-5h3v14h-3zm6 6h3v8h-3zM3 20h18v1.5H3z"/>',
  family: '<path fill="currentColor" d="M12 4.2A3.8 3.8 0 1 1 8.2 8 3.8 3.8 0 0 1 12 4.2zM5 20.2A7 7 0 0 1 19 20.2a.8.8 0 0 1-.8.8H5.8a.8.8 0 0 1-.8-.8z"/>',
  plans: '<path fill="currentColor" d="M5 5h14a3 3 0 0 1 3 3v9a3 3 0 0 1-3 3H5a3 3 0 0 1-3-3V8a3 3 0 0 1 3-3zm-1 5v2h16v-2z"/>',
  profile: '<path fill="currentColor" d="M12 4.2A3.8 3.8 0 1 1 8.2 8 3.8 3.8 0 0 1 12 4.2zM5 20.2A7 7 0 0 1 19 20.2a.8.8 0 0 1-.8.8H5.8a.8.8 0 0 1-.8-.8z"/>'
};

export const NAV_ICONS = {
  overview: 'overview',
  study: 'study',
  create: 'create',
  review: 'review',
  knowledge: 'knowledge',
  academy: 'academy',
  tutor: 'tutor',
  practice: 'practice',
  curriculum: 'curriculum',
  assessments: 'assessments',
  careers: 'careers',
  simulations: 'simulations',
  experiments: 'experiments',
  opportunities: 'opportunities',
  resources: 'resources',
  xp: 'xp',
  progress: 'progress',
  goals: 'goals',
  plan: 'plan',
  rooms: 'rooms',
  certificates: 'certificates',
  family: 'family',
  offline: 'offline',
  premium: 'premium',
  plans: 'plans',
  profile: 'profile',
  papers: 'papers',
  skills: 'skills',
  bulletins: 'bulletins',
  markets: 'markets',
  ainav: 'ainav',
  chat: 'chat',
  comments: 'comments',
  live: 'live',
  posting: 'posting',
  social: 'social',
  private: 'private'
};

export function icon(name, { filled = false, className = 'icon' } = {}) {
  const filledMarkup = filled ? FILLED[name] : '';
  const inner = filledMarkup || PATHS[name] || PATHS.spark;
  const attrs = filledMarkup ? 'fill="currentColor"' : STROKE;
  return `<svg class="${className}" viewBox="0 0 24 24" aria-hidden="true" focusable="false" ${attrs}>${inner}</svg>`;
}

export function navIcon(id, current = false) {
  const name = NAV_ICONS[id] || 'spark';
  if (current && FILLED[name]) {
    return `${icon(name, { className: 'icon icon-outline' })}${icon(name, { filled: true, className: 'icon icon-filled' })}`;
  }
  return icon(name);
}

export function paintIconButton(button, name, label, { pressed, filled = false } = {}) {
  if (!button) return;
  button.classList.add('icon-button');
  button.innerHTML = `${icon(name, { filled })}<span class="visually-hidden">${label}</span>`;
  button.setAttribute('aria-label', label);
  button.setAttribute('title', label);
  if (pressed != null) button.setAttribute('aria-pressed', pressed ? 'true' : 'false');
}

export function labeledIcon(name, label) {
  return `${icon(name)}<span>${label}</span>`;
}
