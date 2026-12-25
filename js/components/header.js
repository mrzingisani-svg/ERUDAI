export function renderBrandIdentity() {
  const mark = document.querySelector('.brand-mark');
  if (mark) mark.innerHTML = '<img src="./assets/branding/erudai-symbol.svg" width="42" height="42" alt="" aria-hidden="true">';
  const name = document.querySelector('.brand-name');
  if (name) name.innerHTML = '<span class="brand-word">Erud</span><span class="brand-ai">AI</span>';
  const strapline = document.querySelector('.brand-lockup small');
  if (strapline) strapline.textContent = 'WHERE INTELLIGENCE MEETS EDUCATION';
  document.querySelector('.brand')?.setAttribute('aria-label', 'ErudAI home');
}
