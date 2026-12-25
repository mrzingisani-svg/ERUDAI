#!/usr/bin/env node
/**
 * ErudAI foundation file-presence and entry-point check.
 * Does not start a browser; only verifies the project layout used by serve.mjs.
 */
import { existsSync, readFileSync, statSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const required = [
  'index.html',
  'package.json',
  'README.md',
  'scripts/serve.mjs',
  'scripts/check.mjs',
  'js/app.js',
  'js/legacy/app.js',
  'js/core/config.js',
  'js/core/storage.js',
  'js/services/ai-service.js',
  'css/tokens.css',
  'css/legacy.css',
  'assets/branding/favicon.svg',
  'docs/ARCHITECTURE.md',
  'docs/SECURITY.md',
  'tests/core.test.js',
];

let failed = 0;
for (const rel of required) {
  const full = resolve(root, rel);
  if (!existsSync(full)) {
    console.error(`MISSING  ${rel}`);
    failed++;
  } else {
    const n = statSync(full).size;
    if (n < 20) {
      console.error(`TOO SMALL (${n} B)  ${rel}`);
      failed++;
    } else {
      console.log(`OK  ${rel} (${n} B)`);
    }
  }
}

const index = readFileSync(resolve(root, 'index.html'), 'utf8');
const checks = [
  ['DOCTYPE', /<!DOCTYPE html>/i.test(index)],
  ['title ErudAI', /ErudAI/i.test(index)],
  ['askTutor present', /function askTutor/.test(index)],
  ['safeEval present', /function safeEval/.test(index)],
  ['3D lab mounts', /SIMS\s*=/.test(index)],
  ['local progress keys', /erudaiProgress/.test(index)],
];
for (const [label, ok] of checks) {
  if (!ok) {
    console.error(`ENTRY  fail: ${label}`);
    failed++;
  } else {
    console.log(`ENTRY  ${label}`);
  }
}

if (failed) {
  console.error(`\ncheck failed: ${failed} issue(s)`);
  process.exit(1);
}
console.log('\ncheck passed');
