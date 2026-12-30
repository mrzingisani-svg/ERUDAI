import test from 'node:test';
import assert from 'node:assert/strict';
import { buildTutorCatalog } from '../js/services/ai-models.js';
import { hostedTregConfigured, askHostedTreg } from '../js/services/treg-hosted.js';

test('hosted Treg is available on static sites only when configured', () => {
  const catalog = buildTutorCatalog({ staticHost: true, tregConfigured: true, tregHosted: true });
  assert.equal(catalog.tregConfigured, true);
  assert.equal(catalog.models.find(m => m.id === 'treg').available, true);
  assert.equal(buildTutorCatalog({ staticHost: true, tregConfigured: true }).tregConfigured, false);
  assert.equal(buildTutorCatalog({ staticHost: true, tregHosted: true }).tregConfigured, false);
});

test('hosted Treg checks status and posts the research question', async () => {
  const original = globalThis.fetch;
  try {
    globalThis.fetch = async () => ({ ok: true, json: async () => ({ configured: true }) });
    assert.equal(await hostedTregConfigured(), true);
    globalThis.fetch = async (_, options) => {
      assert.equal(options.method, 'POST');
      assert.equal(JSON.parse(options.body).question, 'Explain an index fund');
      return { ok: true, json: async () => ({ answer: 'Research result', provider: 'treg' }) };
    };
    assert.equal((await askHostedTreg('Explain an index fund')).provider, 'treg');
    globalThis.fetch = async () => ({ ok: false, json: async () => ({ error: 'Limit reached' }) });
    await assert.rejects(askHostedTreg('Question'), /Limit reached/);
    assert.equal(await hostedTregConfigured(), false);
  } finally { globalThis.fetch = original; }
});
