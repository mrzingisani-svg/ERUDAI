export function logoMarkup(className = 'logo-svg') {
  return `<svg class="${className}" viewBox="0 0 80 80" aria-hidden="true" focusable="false">
    <circle class="logo-orbit" cx="40" cy="40" r="34" fill="none" stroke="var(--erud-teal-bright)" stroke-width="1.6" stroke-dasharray="4 6" opacity="0.72"/>
    <g class="logo-core">
      <path d="M40 12 63 25.5v29L40 68 17 54.5v-29Z" fill="var(--erud-accent-soft)" stroke="var(--erud-teal)" stroke-width="2.6" stroke-linejoin="round"/>
      <path d="M40 24 54 32 40 40 26 32Z" fill="var(--erud-teal-bright)" fill-opacity="0.34" stroke="var(--erud-teal-bright)" stroke-width="1.8" stroke-linejoin="round"/>
      <path d="M27.5 41.5 40 49 52.5 41.5" fill="none" stroke="var(--erud-gold)" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"/>
      <circle cx="40" cy="17.5" r="3.1" fill="var(--erud-gold)"/>
    </g>
    <circle class="logo-node" cx="40" cy="6" r="2.9" fill="var(--erud-indigo)"/>
  </svg>`;
}

export function mountLogo(target) {
  if (!target) return;
  target.innerHTML = logoMarkup();
}
