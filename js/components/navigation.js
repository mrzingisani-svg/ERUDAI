export function closeNavigationOnEscape() { document.addEventListener('keydown', event => { if (event.key === 'Escape') document.getElementById('sidebar')?.classList.remove('open'); }); }
