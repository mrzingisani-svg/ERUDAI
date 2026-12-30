import test from 'node:test';
import assert from 'node:assert/strict';
import { marketLearningMarkup, bindMarketLearning } from '../js/features/market-learning.js';
import { marketGateway, useHostedMarketGateway } from '../js/services/market-gateway.js';

test('market education includes a quote form and indicator explanations', () => {
  const html = marketLearningMarkup();
  for (const term of ['RSI', 'MACD', 'EMA', 'Risk and position sizing', 'market-quote-form', 'AAPL', 'SPY']) {
    assert.ok(html.includes(term), term);
  }
  assert.doesNotThrow(() => bindMarketLearning({ querySelector: () => null }));
});

test('market gateway sends only the requested kind and symbol', async () => {
  const original = globalThis.fetch;
  try {
    globalThis.fetch = async url => {
      assert.equal(url.searchParams.get('kind'), 'quote');
      assert.equal(url.searchParams.get('symbol'), 'AAPL');
      return { ok: true, json: async () => ({ symbol: 'AAPL', price: 123 }) };
    };
    assert.equal((await marketGateway('quote', 'AAPL')).price, 123);
    globalThis.fetch = async () => ({ ok: false, json: async () => ({ error: 'Limited' }) });
    await assert.rejects(marketGateway('quote', 'AAPL'), /Limited/);
    assert.equal(typeof useHostedMarketGateway(), 'boolean');
  } finally {
    globalThis.fetch = original;
  }
});
