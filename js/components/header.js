import { mountLogo } from './logo.js';

export function renderBrandIdentity() {
  mountLogo(document.querySelector('.brand-mark'));
  const name = document.querySelector('.brand-name');
  if (name && !name.querySelector('.brand-word')) {
    name.innerHTML = '<span class="brand-word">MANCI</span><span class="brand-split" aria-hidden="true"></span><span class="brand-ai">AI</span>';
  }
  const strapline = document.querySelector('.brand-lockup small');
  if (strapline) strapline.textContent = 'Built for work, learning, and life.';
}
