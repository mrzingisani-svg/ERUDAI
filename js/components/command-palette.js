import { APP_CONFIG } from '../core/config.js';

export function mountCommandPalette() {
  if (document.getElementById('market-command-palette')) return;
  const dialog = document.createElement('dialog');
  dialog.id = 'market-command-palette';
  dialog.className = 'dashboard-panel';
  dialog.setAttribute('aria-label', 'Navigate MANCI AI');
  dialog.innerHTML = '<h2>Go to a page</h2><label>Search pages <input type="search" autocomplete="off"></label><div class="stack" data-results></div><button type="button" data-close>Close</button>';
  document.body.append(dialog);
  const input = dialog.querySelector('input');
  const results = dialog.querySelector('[data-results]');
  const render = () => {
    results.replaceChildren();
    const matches = APP_CONFIG.routes.filter(route => route.includes(input.value.trim().toLowerCase()));
    for (const route of matches) {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'outline-button';
      button.textContent = route === 'markets' ? 'Markets and calculators' : route.charAt(0).toUpperCase() + route.slice(1);
      button.addEventListener('click', () => { dialog.close(); location.hash = '#/' + route; });
      results.append(button);
    }
    if (!matches.length) results.textContent = 'No matching pages.';
  };
  const open = () => { input.value = ''; render(); if (!dialog.open) dialog.showModal(); input.focus(); };
  input.addEventListener('input', render);
  input.addEventListener('keydown', event => {
    if (event.key === 'Enter') { const first = results.querySelector('button'); if (first) { event.preventDefault(); first.click(); } }
  });
  dialog.querySelector('[data-close]').addEventListener('click', () => dialog.close());
  document.addEventListener('keydown', event => {
    if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') { event.preventDefault(); open(); }
  });
  const label = document.getElementById('route-label');
  if (label) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'outline-button';
    button.textContent = 'Search pages · Ctrl/⌘ K';
    button.addEventListener('click', open);
    label.insertAdjacentElement('afterend', button);
  }
}
