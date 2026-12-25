export function closeNavigationOnEscape() {
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape') closeNavigation({ restoreFocus: true });
  });
}

function isMobileNav() {
  return window.matchMedia('(max-width: 980px)').matches;
}

function syncSidebarInert() {
  const sidebar = document.getElementById('sidebar');
  if (!sidebar) return;
  const closedMobile = isMobileNav() && !sidebar.classList.contains('open');
  sidebar.toggleAttribute('inert', closedMobile);
  sidebar.setAttribute('aria-hidden', closedMobile ? 'true' : 'false');
}

export function closeNavigation({ restoreFocus = false } = {}) {
  const sidebar = document.getElementById('sidebar');
  const wasOpen = sidebar?.classList.contains('open');
  sidebar?.classList.remove('open');
  const toggle = document.getElementById('menu-toggle');
  toggle?.setAttribute('aria-expanded', 'false');
  const backdrop = document.getElementById('nav-backdrop');
  if (backdrop) {
    backdrop.classList.remove('show');
    backdrop.hidden = true;
  }
  syncSidebarInert();
  if (restoreFocus && wasOpen && isMobileNav()) toggle?.focus();
}

export function openNavigation() {
  document.getElementById('sidebar')?.classList.add('open');
  document.getElementById('menu-toggle')?.setAttribute('aria-expanded', 'true');
  const backdrop = document.getElementById('nav-backdrop');
  if (backdrop) {
    backdrop.hidden = false;
    backdrop.classList.add('show');
  }
  syncSidebarInert();
  document.querySelector('#sidebar a, #sidebar button')?.focus();
}

export function syncNavigationMode() {
  if (!isMobileNav()) {
    document.getElementById('sidebar')?.classList.remove('open');
    document.getElementById('menu-toggle')?.setAttribute('aria-expanded', 'false');
  }
  syncSidebarInert();
}

export function toggleNavigation() {
  const sidebar = document.getElementById('sidebar');
  if (sidebar?.classList.contains('open')) closeNavigation();
  else openNavigation();
}
