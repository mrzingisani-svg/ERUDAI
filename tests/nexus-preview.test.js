import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile, access } from 'node:fs/promises';
const root = new URL('../nexus/', import.meta.url);
test('Nexus has its own branding and relative assets', async () => {
  const html = await readFile(new URL('index.html', root), 'utf8');
  assert.match(html, /NEXUS/);
  for (const m of html.matchAll(/(?:src|href)="(\.\/(?:js|css)\/[^"]+)"/g)) await access(new URL(m[1], root));
  assert.match(html, /Browser Preview/);
});
test('Nexus chart and risk helpers are available', async () => {
  const chart = await import('../nexus/js/charts.js');
  assert.deepEqual(chart.computeEMA([5,5,5],20),[5,5,5]);
  assert.equal(typeof chart.ProChart,'function');
});
