import { hostedTregSearch } from '../services/tutor-web.js';
import { marketGateway } from '../services/market-gateway.js';

export function marketLearningMarkup() {
  return `
    <section class="dashboard-panel stack" aria-labelledby="market-learning-title">
      <p class="chip">Investing and trading education</p>
      <h2 id="market-learning-title">Learn market indicators</h2>
      <p>Use published prices to practise reading a market. Indicators describe past price movements and cannot predict returns.</p>
      <details><summary>Moving averages and EMA</summary><p>A moving average smooths prices over a chosen number of periods. An EMA gives more weight to recent prices. Crossings can be noisy and can lag price changes.</p></details>
      <details><summary>RSI</summary><p>The relative strength index measures recent gains and losses on a scale from 0 to 100. High or low readings can persist and do not guarantee a reversal.</p></details>
      <details><summary>MACD</summary><p>MACD compares two exponential moving averages. The signal line smooths MACD, and the histogram shows the difference between them.</p></details>
      <details><summary>Risk and position sizing</summary><p>Decide how much you could lose before a trade. For a simple unleveraged example, divide the amount at risk by the difference between entry and planned exit prices. Fees, gaps and slippage can increase losses.</p></details>
      <h3>Search market sources with Treg</h3>
      <form id="market-source-form" class="stack">
        <label>Research topic
          <select id="market-source-topic">
            <option value="South African Reserve Bank interest rates">South African interest rates</option>
            <option value="South Africa inflation statistics">South African inflation</option>
            <option value="JSE stock market news">JSE market news</option>
            <option value="ETF investing education risks">ETF investing and risk</option>
            <option value="cryptocurrency market news">Crypto market news</option>
          </select>
        </label>
        <button class="outline-button" type="submit">Search published sources</button>
      </form>
      <div id="market-source-results" role="status" class="muted">Search uses the shared Treg research allowance.</div>
      <h3>Explore a stock quote</h3>
      <form id="market-quote-form" class="stack">
        <label>US stock or fund
          <select id="market-quote-symbol">
            <option value="AAPL">Apple (AAPL)</option>
            <option value="MSFT">Microsoft (MSFT)</option>
            <option value="GOOGL">Alphabet (GOOGL)</option>
            <option value="NVDA">NVIDIA (NVDA)</option>
            <option value="SPY">S&P 500 ETF (SPY)</option>
          </select>
        </label>
        <button class="primary-button" type="submit">Get published quote</button>
      </form>
      <p id="market-quote-result" role="status" class="muted">Quotes may be delayed. For learning only.</p>
    </section>`;
}

export function bindMarketLearning(view) {
  const sourceForm = view.querySelector('#market-source-form');
  const sourceResults = view.querySelector('#market-source-results');
  sourceForm?.addEventListener('submit', async event => {
    event.preventDefault();
    const button = sourceForm.querySelector('button');
    if (button) button.disabled = true;
    if (sourceResults) sourceResults.textContent = 'Searching published sources…';
    try {
      const topic = view.querySelector('#market-source-topic')?.value || '';
      const data = await hostedTregSearch(topic);
      if (!sourceResults) return;
      sourceResults.replaceChildren();
      for (const source of data.sources || []) {
        let url;
        try { url = new URL(source.url); } catch { continue; }
        if (!['https:', 'http:'].includes(url.protocol)) continue;
        const row = document.createElement('p');
        const link = document.createElement('a');
        link.href = url.href;
        link.target = '_blank';
        link.rel = 'noopener noreferrer';
        link.textContent = source.title;
        row.append(link);
        if (source.snippet) row.append(document.createTextNode(' · ' + source.snippet));
        sourceResults.append(row);
      }
      if (!sourceResults.childElementCount) sourceResults.textContent = 'No published sources were returned.';
    } catch (error) {
      if (sourceResults) sourceResults.textContent = error.message || 'Search unavailable. Try again later.';
    } finally {
      if (button) button.disabled = false;
    }
  });
  const form = view.querySelector('#market-quote-form');
  const result = view.querySelector('#market-quote-result');
  if (!form || !result) return;
  form.addEventListener('submit', async event => {
    event.preventDefault();
    const symbol = view.querySelector('#market-quote-symbol')?.value;
    const button = form.querySelector('button');
    if (button) button.disabled = true;
    result.textContent = 'Loading published quote…';
    try {
      const quote = await marketGateway('quote', symbol);
      if (!Number.isFinite(quote.price)) throw new Error('No valid quote was returned.');
      result.textContent = quote.symbol + ' · USD ' + quote.price.toLocaleString('en-ZA', { maximumFractionDigits: 2 }) +
        ' · ' + quote.source + ' · retrieved ' + new Date(quote.fetchedAt).toLocaleString('en-ZA') +
        (quote.cached ? ' · cached' : '') + '. Quotes may be delayed.';
    } catch (error) {
      result.textContent = error.message || 'Quote unavailable. Try again later.';
    } finally {
      if (button) button.disabled = false;
    }
  });
}
