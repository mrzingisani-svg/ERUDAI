import { escapeHtml } from '../shared/dom.js';
import { loadBulletins, loadMarkets } from '../services/public-feeds.js';

function header(title, lede) {
  return `<header class="page-header"><h1>${escapeHtml(title)}</h1><p class="lede">${escapeHtml(lede)}</p></header>`;
}

function formatWhen(value) {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return escapeHtml(value);
  return escapeHtml(date.toLocaleString('en-ZA', { dateStyle: 'medium', timeStyle: 'short' }));
}

function bulletinList(data) {
  const items = data.items || [];
  if (!items.length) {
    return `<p class="muted">No headlines are available yet.</p>`;
  }
  return `<ol class="bulletin-list">${items.map(item => `
    <li>
      <p class="chip">${item.sample || data.sample ? 'Sample bulletin' : escapeHtml(item.source)}</p>
      <h2><a href="${escapeHtml(item.url)}" ${item.url.startsWith('#') ? '' : 'target="_blank" rel="noopener noreferrer"'}>${escapeHtml(item.title)}</a></h2>
      <p class="muted">${escapeHtml(item.source)}${item.published ? ` · ${formatWhen(item.published)}` : ''}</p>
    </li>`).join('')}</ol>`;
}

function sourceLine(data) {
  const sources = data.sources || [];
  if (!sources.length) return '';
  return `<p class="muted">Sources: ${sources.map(source => `<a href="${escapeHtml(source.url)}" target="_blank" rel="noopener noreferrer">${escapeHtml(source.name)}</a>`).join(' · ')}</p>`;
}

function marketCards(data) {
  if (!data.available || !data.indicators?.length) {
    return `<article class="tool-card stack"><p class="chip">Unavailable</p><h2>Market figures unavailable</h2><p>${escapeHtml(data.notice)}</p><p><a href="${escapeHtml(data.sourceUrl)}" target="_blank" rel="noopener noreferrer">${escapeHtml(data.source)}</a></p></article>`;
  }
  return `<div class="market-grid">${data.indicators.map(item => `
    <article class="feature-card stack">
      <p class="chip">${escapeHtml(item.unit || 'Public figure')}</p>
      <h2>${escapeHtml(item.name)}</h2>
      <p class="market-value">${escapeHtml(formatMarketValue(item))}</p>
      <p class="muted">${escapeHtml(item.date || 'Date not listed')} · ${escapeHtml(item.source)}</p>
    </article>`).join('')}</div>`;
}

function formatMarketValue(item) {
  const value = Number(item.value);
  if (!Number.isFinite(value)) return 'Unavailable';
  if (/CPI|PPI|rate|yield|Sabor|Zaronia/i.test(item.name)) return `${value.toFixed(2)}%`;
  if (/Rand per/i.test(item.name)) return value.toFixed(4);
  return String(value);
}

export function renderBulletins(view) {
  view.innerHTML = `
    ${header('News bulletins', 'Sourced headlines for study. Open the publisher to read the full report. Sample bulletins are labelled when live news cannot be fetched.')}
    <section class="dashboard-panel stack" id="bulletin-panel"><p>Loading headlines…</p></section>`;
  let cancelled = false;
  loadBulletins().then(data => {
    if (cancelled) return;
    const panel = view.querySelector('#bulletin-panel');
    if (!panel) return;
    panel.innerHTML = `
      <p class="chip">${data.live ? 'Live headlines' : 'Sample bulletins'}</p>
      <p>${escapeHtml(data.notice)}</p>
      ${sourceLine(data)}
      ${bulletinList(data)}`;
  });
  return () => { cancelled = true; };
}

export function renderMarkets(view) {
  view.innerHTML = `
    ${header('Market indicator', 'Public South African figures. MANCI AI shows published rates only and does not invent prices.')}
    <section class="stack" id="market-panel"><p>Loading market figures…</p></section>`;
  let cancelled = false;
  loadMarkets().then(data => {
    if (cancelled) return;
    const panel = view.querySelector('#market-panel');
    if (!panel) return;
    panel.innerHTML = `
      <p>${escapeHtml(data.notice)}</p>
      <p class="muted">Source: <a href="${escapeHtml(data.sourceUrl)}" target="_blank" rel="noopener noreferrer">${escapeHtml(data.source)}</a></p>
      ${marketCards(data)}`;
  });
  return () => { cancelled = true; };
}

export function overviewFeedsMarkup() {
  return `
    <section class="dashboard-panel study-gap" id="overview-bulletins">
      <h2>News bulletins</h2>
      <p class="muted">Loading sourced headlines…</p>
    </section>
    <section class="dashboard-panel study-gap" id="overview-markets">
      <h2>Market indicator</h2>
      <p class="muted">Loading public figures…</p>
    </section>`;
}

export function bindOverviewFeeds(view) {
  let cancelled = false;
  loadBulletins().then(data => {
    if (cancelled) return;
    const panel = view.querySelector('#overview-bulletins');
    if (!panel) return;
    const items = (data.items || []).slice(0, 3);
    panel.innerHTML = `
      <h2>News bulletins</h2>
      <p class="chip">${data.live ? 'Live headlines' : 'Sample bulletins'}</p>
      <p class="muted">${escapeHtml(data.notice)}</p>
      ${items.map(item => `<p><a href="${escapeHtml(item.url)}" ${item.url.startsWith('#') ? '' : 'target="_blank" rel="noopener noreferrer"'}>${escapeHtml(item.title)}</a><br><span class="muted">${escapeHtml(item.source)}</span></p>`).join('')}
      <p><a href="#/bulletins">Open all bulletins</a></p>`;
  });
  loadMarkets().then(data => {
    if (cancelled) return;
    const panel = view.querySelector('#overview-markets');
    if (!panel) return;
    const first = data.indicators?.[0];
    panel.innerHTML = `
      <h2>Market indicator</h2>
      ${data.available && first
        ? `<p class="market-value">${escapeHtml(first.name)}: ${escapeHtml(formatMarketValue(first))}</p>
           <p class="muted">${escapeHtml(first.date)} · ${escapeHtml(first.source)}</p>`
        : `<p class="chip">Unavailable</p><p>${escapeHtml(data.notice)}</p>`}
      <p><a href="#/markets">Open market indicator</a></p>`;
  });
  return () => { cancelled = true; };
}
