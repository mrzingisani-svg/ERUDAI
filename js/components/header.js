export function renderBrandIdentity() {
  const mark = document.querySelector('.brand-mark');
  if (mark && !mark.querySelector('img')) {
    const image = document.createElement('img');
    image.src = './assets/branding/erudai-symbol.svg';
    image.width = 42;
    image.height = 42;
    image.alt = '';
    image.setAttribute('aria-hidden', 'true');
    mark.replaceChildren(image);
  }
  const name = document.querySelector('.brand-name');
  if (name && !name.querySelector('.brand-word')) {
    name.innerHTML = '<span class="brand-word">Erud</span><span class="brand-ai">AI</span>';
  }
  const strapline = document.querySelector('.brand-lockup small');
  if (strapline) strapline.textContent = 'WHERE INTELLIGENCE MEETS EDUCATION';
}
