export function logoMarkup(className = 'logo-svg') {
  return `<svg class="${className}" viewBox="0 0 80 80" aria-hidden="true" focusable="false">
    <rect class="logo-plate" x="3" y="3" width="74" height="74" rx="22"/>
    <path class="logo-m" d="M14 56V24h8.2L32 42.5 41.8 24H50v32h-7.2V36.8L34.6 50h-5.2L21.2 36.8V56z"/>
    <path class="logo-split" d="M54 18v44"/>
    <circle class="logo-ai-ring" cx="64.5" cy="40" r="9.2"/>
    <circle class="logo-spark" cx="64.5" cy="40" r="3.1"/>
    <path class="logo-ai-ray" d="M64.5 26.5v3.2M64.5 50.3v3.2M51.2 40h3.2M74.6 40h3.2"/>
  </svg>`;
}

export function mountLogo(target) {
  if (!target) return;
  target.innerHTML = logoMarkup();
}
