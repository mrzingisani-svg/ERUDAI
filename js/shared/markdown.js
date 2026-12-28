import { escapeHtml } from './dom.js';

function renderMath(expr) {
  return escapeHtml(expr)
    .replace(/\\frac\{([^{}]+)\}\{([^{}]+)\}/g, '<span class="math-frac"><span>$1</span><span>$2</span></span>')
    .replace(/\^\{([^{}]+)\}/g, '<sup>$1</sup>')
    .replace(/_\{([^{}]+)\}/g, '<sub>$1</sub>')
    .replace(/\^([A-Za-z0-9])/g, '<sup>$1</sup>')
    .replace(/_([A-Za-z0-9])/g, '<sub>$1</sub>')
    .replace(/\\times/g, '×')
    .replace(/\\cdot/g, '·')
    .replace(/\\pi/g, 'π')
    .replace(/\\sqrt\{([^{}]+)\}/g, '√($1)');
}

function inline(text) {
  let html = escapeHtml(text);
  html = html.replace(/`([^`]+)`/g, '<code>$1</code>');
  html = html.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
  html = html.replace(/(^|[^\*])\*([^*\n]+)\*/g, '$1<em>$2</em>');
  html = html.replace(/\$\$([^$]+)\$\$/g, (_, expr) => `<span class="math-block">${renderMath(expr)}</span>`);
  html = html.replace(/\$([^$]+)\$/g, (_, expr) => `<span class="math-inline">${renderMath(expr)}</span>`);
  return html;
}

export function renderMarkdown(value) {
  const source = String(value || '').replace(/\r\n/g, '\n');
  if (!source.trim()) return '';
  const blocks = [];
  const lines = source.split('\n');
  let i = 0;
  while (i < lines.length) {
    const line = lines[i];
    if (/^```/.test(line)) {
      const fence = [];
      i += 1;
      while (i < lines.length && !/^```/.test(lines[i])) {
        fence.push(lines[i]);
        i += 1;
      }
      blocks.push(`<pre><code>${escapeHtml(fence.join('\n'))}</code></pre>`);
      i += 1;
      continue;
    }
    if (/^#{1,3}\s+/.test(line)) {
      const level = line.match(/^#+/)[0].length;
      blocks.push(`<h${level}>${inline(line.replace(/^#{1,3}\s+/, ''))}</h${level}>`);
      i += 1;
      continue;
    }
    if (/^\s*[-*]\s+/.test(line)) {
      const items = [];
      while (i < lines.length && /^\s*[-*]\s+/.test(lines[i])) {
        items.push(`<li>${inline(lines[i].replace(/^\s*[-*]\s+/, ''))}</li>`);
        i += 1;
      }
      blocks.push(`<ul>${items.join('')}</ul>`);
      continue;
    }
    if (/^\s*\d+\.\s+/.test(line)) {
      const items = [];
      while (i < lines.length && /^\s*\d+\.\s+/.test(lines[i])) {
        items.push(`<li>${inline(lines[i].replace(/^\s*\d+\.\s+/, ''))}</li>`);
        i += 1;
      }
      blocks.push(`<ol>${items.join('')}</ol>`);
      continue;
    }
    if (/^\$\$/.test(line) || (line.includes('$$') && line.trim().startsWith('$$'))) {
      const chunk = [];
      chunk.push(line);
      if (!/\$\$\s*$/.test(line) || line.trim() === '$$') {
        i += 1;
        while (i < lines.length) {
          chunk.push(lines[i]);
          if (/\$\$/.test(lines[i])) break;
          i += 1;
        }
      }
      const expr = chunk.join('\n').replace(/^\$\$/, '').replace(/\$\$$/, '').trim();
      blocks.push(`<div class="math-block">${renderMath(expr)}</div>`);
      i += 1;
      continue;
    }
    if (!line.trim()) {
      i += 1;
      continue;
    }
    const para = [line];
    i += 1;
    while (i < lines.length && lines[i].trim() && !/^```|^#{1,3}\s+|^\s*[-*]\s+|^\s*\d+\.\s+/.test(lines[i])) {
      para.push(lines[i]);
      i += 1;
    }
    blocks.push(`<p>${inline(para.join(' '))}</p>`);
  }
  return blocks.join('');
}
