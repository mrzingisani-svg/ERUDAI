export function escapeHtml(value) {
  return String(value ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

export function setText(node, value) {
  if (node) node.textContent = value == null ? '' : String(value);
}

export function clear(node) {
  if (node) node.replaceChildren();
}

export function qs(selector, root = document) {
  return root.querySelector(selector);
}
