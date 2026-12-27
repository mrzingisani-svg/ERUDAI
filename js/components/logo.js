export function logoMarkup(className = 'logo-svg') {
  return `<svg class="${className}" viewBox="0 0 80 80" aria-hidden="true" focusable="false">
    <rect class="logo-plate" x="4" y="4" width="72" height="72" rx="20"/>
    <path class="logo-page logo-page-left" d="M16 22h16c7 0 12 4.5 12 12v28c-3.5-4.5-7.5-6.5-13-6.5H16z"/>
    <path class="logo-page logo-page-right" d="M64 22H48c-7 0-12 4.5-12 12v28c3.5-4.5 7.5-6.5 13-6.5h15z"/>
    <path class="logo-spine" d="M40 34v28"/>
    <path class="logo-line logo-line-left" d="M22 32h12"/>
    <path class="logo-line logo-line-left" d="M22 38h10"/>
    <path class="logo-line logo-line-right" d="M46 32h12"/>
    <path class="logo-line logo-line-right" d="M48 38h10"/>
    <circle class="logo-spark" cx="58" cy="18" r="2.2"/>
  </svg>`;
}

export function mountLogo(target) {
  if (!target) return;
  target.innerHTML = logoMarkup();
}
