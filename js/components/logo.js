export function logoMarkup(className = 'logo-svg') {
  return `<svg class="${className}" viewBox="0 0 80 80" aria-hidden="true" focusable="false">
    <circle class="logo-orbit" cx="40" cy="40" r="34" fill="none" stroke="currentColor" stroke-width="1.4" stroke-dasharray="3 7"/>
    <g class="logo-core">
      <path d="M40 12 62 25v30L40 68 18 55V25Z" fill="none" stroke="currentColor" stroke-width="2.4"/>
      <path d="M40 24 52 31v14L40 52 28 45V31Z" fill="currentColor"/>
      <circle cx="40" cy="38" r="4.2" fill="var(--erud-cloud)"/>
    </g>
    <circle class="logo-node" cx="40" cy="8" r="3.2" fill="currentColor"/>
  </svg>`;
}

export function mountLogo(target) {
  if (!target) return;
  target.innerHTML = logoMarkup();
}
