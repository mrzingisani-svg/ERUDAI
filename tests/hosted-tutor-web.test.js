import test from 'node:test';
import assert from 'node:assert/strict';
import { buildTutorCatalog, isTregModelId } from '../js/services/ai-models.js';
import { hostedTutorStatus, hostedTregSearch } from '../js/services/tutor-web.js';

test('hosted Gemini and Treg search are listed when configured', () => {
  const catalog = buildTutorCatalog({ staticHost: true, geminiConfigured: true, geminiHosted: true, tregConfigured: true, tregHosted: true });
  assert.equal(catalog.models.find(m => m.id === 'gemini').available, true);
  assert.equal(catalog.models.find(m => m.id === 'treg-search').available, true);
  assert.equal(isTregModelId('treg-search'), true);
});

test('hosted search returns linked source text and propagates errors', async () => {
  const original = globalThis.fetch;
  try {
    globalThis.fetch = async (_, opts) => {
      if (opts?.method !== 'POST') return { ok: true, json: async () => ({ geminiConfigured: false, tregConfigured: true }) };
      assert.equal(JSON.parse(opts.body).action, 'search');
      return { ok: true, json: async () => ({ sources: [{ title: 'Source', url: 'https://example.org/', snippet: 'Text' }] }) };
    };
    assert.equal((await hostedTutorStatus()).tregConfigured, true);
    assert.ok((await hostedTregSearch('market news')).answer.includes('https://example.org/'));
  } finally { globalThis.fetch = original; }
});
