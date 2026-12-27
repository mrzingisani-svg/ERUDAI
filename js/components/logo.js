export function logoMarkup(className = 'logo-svg') {
  return `<svg class="${className}" viewBox="0 0 80 80" aria-hidden="true" focusable="false">
    <path d="M16 20h18c8 0 12 5 12 12v32c-4-5-8-7-14-7H16z" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linejoin="round"/>
    <path d="M64 20H46c-8 0-12 5-12 12v32c4-5 8-7 14-7h16z" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linejoin="round"/>
  </svg>`;
}

export function mountLogo(target) {
  if (!target) return;
  target.innerHTML = logoMarkup();
}
