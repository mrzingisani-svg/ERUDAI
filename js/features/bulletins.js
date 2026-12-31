import { researchMarkup, bindResearch } from './research-tools.js';
import { moneyLabMarkup, bindMoneyLab, budgetLabMarkup, bindBudgetLab } from './money-lab.js';
import { marketLearningMarkup, bindMarketLearning } from './market-learning.js';
import { drawMarketOverlays } from '../services/market-overlays.js';
const marketLayers = { ema: true, bands: false };
import { escapeHtml } from '../shared/dom.js';
import { loadBulletins, loadCandles, loadMarkets } from '../services/public-feeds.js';
import { api } from '../services/api.js';
import { readJson, writeJson } from '../core/storage.js';
import { getLearner } from '../services/learner.js';

function header(title, lede) {
  return `<header class="page-header"><h1>${escapeHtml(title)}</h1><p class="lede">${escapeHtml(lede)}</p></header>`;
}

function formatWhen(value) {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return escapeHtml(value);
  return escapeHtml(date.toLocaleString('en-ZA', { dateStyle: 'medium', timeStyle: 'short' }));
}

function safeImage(url) {
  return /^https:\/\//i.test(String(url || '')) ? String(url) : '';
}

function bulletinImage(item) {
  const src = safeImage(item.image);
  if (!src) return '';
  return `<img class="bulletin-image" src="${escapeHtml(src)}" alt="" referrerpolicy="no-referrer">`;
}

function bindBulletinImages(root) {
  root?.querySelectorAll('.bulletin-image').forEach(img => {
    const row = img.closest('.bulletin-item, .overview-bulletin');
    const show = () => row?.classList.add('has-image');
    const hide = () => {
      row?.classList.remove('has-image');
      row?.classList.add('no-image');
      img.remove();
    };
    img.addEventListener('load', show);
    img.addEventListener('error', hide);
    if (img.complete) {
      if (img.naturalWidth > 0) show();
      else hide();
    }
  });
}

function bulletinList(data) {
  const items = data.items || [];
  if (!items.length) {
    return `<p class="muted">No headlines are available yet.</p>`;
  }
  return `<ol class="bulletin-list">${items.map(item => `
    <li class="bulletin-item">
      ${bulletinImage(item)}
      <div>
        <p class="chip">${item.sample || data.sample ? 'Sample bulletin' : escapeHtml(item.source)}</p>
        <h2><a href="${escapeHtml(item.url)}" ${item.url.startsWith('#') ? '' : 'target="_blank" rel="noopener noreferrer"'}>${escapeHtml(item.title)}</a></h2>
        <p class="muted">${escapeHtml(item.source)}${item.published ? ` · ${formatWhen(item.published)}` : ''}${item.sentiment ? ` · Study label: ${escapeHtml(item.sentiment)}` : ''}${item.sourceUrl ? ` · <a href="${escapeHtml(item.sourceUrl)}" target="_blank" rel="noopener noreferrer">Publisher</a>` : ''}</p>
      </div>
    </li>`).join('')}</ol>`;
}

function sourceLine(data) {
  const sources = data.sources || [];
  if (!sources.length) return '';
  return `<p class="muted source-credit">Sources: ${sources.map(source => `<a href="${escapeHtml(source.url)}" target="_blank" rel="noopener noreferrer">${escapeHtml(source.name)}</a>`).join(' · ')}</p>`;
}

function directionLabel(direction) {
  if (direction === 'up') return 'Up';
  if (direction === 'down') return 'Down';
  if (direction === 'flat') return 'Unchanged';
  return 'Move not listed';
}

function liveLight(item) {
  const direction = item?.available === false ? 'unknown' : (item?.direction || 'unknown');
  return `<span class="live-light ${escapeHtml(direction)}" aria-hidden="true"></span><span class="visually-hidden">${escapeHtml(directionLabel(direction))}</span>`;
}

function liveStrip(data) {
  const items = (data.indicators || []).filter(item => item.available && Number.isFinite(Number(item.value)));
  if (!items.length) {
    return `<div class="live-strip"><span class="live-light unknown" aria-hidden="true"></span><p>Live indicator unavailable. MANCI AI does not invent prices.</p></div>`;
  }
  return `<div class="live-strip" aria-label="Live published market lights">
    <p class="chip">Live indicator</p>
    <div class="live-strip-lights">${items.map(item => `<span class="live-chip">${liveLight(item)}<span>${escapeHtml(item.name)}</span></span>`).join('')}</div>
    <p class="muted">Green light: published figure is up. Red light: published figure is down. These are published figures, not trading advice.</p>
  </div>`;
}

function formatMarketValue(item) {
  if (item?.available === false) return 'Unavailable';
  const value = Number(item.value);
  if (!Number.isFinite(value)) return 'Unavailable';
  if (/CPI|PPI|rate|yield|Sabor|Zaronia/i.test(item.name)) return `${value.toFixed(2)}%`;
  if (/Rand per/i.test(item.name)) return value.toFixed(4);
  if (item.group === 'crypto') return `$${value.toLocaleString('en-ZA', { maximumFractionDigits: value >= 1 ? 2 : 6 })}`;
  return value.toLocaleString('en-ZA', { maximumFractionDigits: 2 });
}

function formatChange(item) {
  if (item?.change == null || item.change === '') return '';
  const change = Number(item.change);
  if (!Number.isFinite(change)) return '';
  const sign = change > 0 ? '+' : '';
  return `${sign}${change.toFixed(2)}%`;
}

function marketCard(item) {
  const zar = item.zar == null ? NaN : Number(item.zar);
  return `<article class="feature-card stack market-card">
    <p class="chip">${escapeHtml(item.unit || 'Public figure')}</p>
    <div class="market-card-head">${liveLight(item)}<h2>${escapeHtml(item.name)}</h2></div>
    <p class="market-value">${escapeHtml(formatMarketValue(item))}</p>
    ${Number.isFinite(zar) ? `<p class="muted">R${escapeHtml(zar.toLocaleString('en-ZA', { maximumFractionDigits: 2 }))}</p>` : ''}
    ${formatChange(item) ? `<p class="market-change ${escapeHtml(item.direction || 'unknown')}">${escapeHtml(formatChange(item))}</p>` : ''}
    <p class="muted">${escapeHtml(item.date || 'Date not listed')} · <a href="${escapeHtml(item.sourceUrl || '#')}" target="_blank" rel="noopener noreferrer">${escapeHtml(item.source)}</a></p>
  </article>`;
}

function marketGroup(title, items) {
  if (!items.length) return '';
  return `<section class="stack"><h2>${escapeHtml(title)}</h2><div class="market-grid">${items.map(marketCard).join('')}</div></section>`;
}

function marketCards(data) {
  const indicators = data.indicators || [];
  if (!indicators.length) {
    return `<article class="tool-card stack"><p class="chip">Unavailable</p><h2>Market figures unavailable</h2><p>${escapeHtml(data.notice)}</p></article>`;
  }
  return `
    ${liveStrip(data)}
    ${marketGroup('South African figures', indicators.filter(item => item.group === 'south-africa' || !item.group))}
    ${marketGroup('Popular indicators', indicators.filter(item => item.group === 'popular'))}
    ${marketGroup('Crypto coins', indicators.filter(item => item.group === 'crypto'))}`;
}

function formatIndicator(value, digits = 2) {
  return Number.isFinite(Number(value)) ? Number(value).toFixed(digits) : 'Unavailable';
}

function candlePanel(data) {
  if (!data?.available || !data.candles?.length) {
    return `<article class="tool-card stack" id="candle-card"><p class="chip">Unavailable</p><h2>15-minute candles</h2><p>${escapeHtml(data?.notice || 'Candles are unavailable right now. MANCI AI does not invent prices or synthetic candles.')}</p></article>`;
  }
  const last = data.last || data.candles[data.candles.length - 1];
  return `<article class="tool-card stack" id="candle-card">
    <p class="chip">${escapeHtml(data.interval === '15m' ? '15-minute candles' : 'Published OHLC candles')}</p>
    <h2>${escapeHtml(data.name)} (${escapeHtml(data.symbol)})</h2>
    <p class="muted">${escapeHtml(data.notice)}</p>
    <div class="candle-toolbar">
      <label>Coin
        <select id="candle-symbol">
          <option value="BTCUSDT">Bitcoin</option>
          <option value="ETHUSDT">Ethereum</option>
          <option value="SOLUSDT">Solana</option>
          <option value="BNBUSDT">BNB</option>
          <option value="XRPUSDT">XRP</option>
        </select>
      </label>
      <p>Last published close: <strong>${escapeHtml(formatIndicator(last?.close, 2))}</strong></p>
    </div>
    <div class="candle-toolbar"><label><input type="checkbox" data-layer="ema" ${marketLayers.ema ? 'checked' : ''}> EMA 20/50</label><label><input type="checkbox" data-layer="bands" ${marketLayers.bands ? 'checked' : ''}> Bollinger Bands (20, 2)</label></div>
    <canvas id="candle-chart" class="candle-chart" width="720" height="280" aria-label="Candlestick chart of published prices"></canvas>
    <div class="indicator-grid">
      <p><span class="chip">RSI(14)</span> <strong>${escapeHtml(formatIndicator(data.rsi, 2))}</strong></p>
      <p><span class="chip">MACD(12,26,9)</span> <strong>${escapeHtml(formatIndicator(data.macd?.macd, 4))}</strong></p>
      <p><span class="chip">Signal</span> <strong>${escapeHtml(formatIndicator(data.macd?.signal, 4))}</strong></p>
      <p><span class="chip">Histogram</span> <strong>${escapeHtml(formatIndicator(data.macd?.histogram, 4))}</strong></p>
    </div>
    <p class="muted">Source: <a href="${escapeHtml(data.sourceUrl)}" target="_blank" rel="noopener noreferrer">${escapeHtml(data.source)}</a>. Published market data, not trading advice.</p>
  </article>`;
}

function drawCandles(canvas, candles) {
  if (!canvas || !candles?.length) return;
  const ratio = Math.max(1, window.devicePixelRatio || 1);
  const cssWidth = canvas.clientWidth || 720;
  const cssHeight = Math.max(240, Math.round(cssWidth * 0.42));
  canvas.width = Math.round(cssWidth * ratio);
  canvas.height = Math.round(cssHeight * ratio);
  canvas.style.height = `${cssHeight}px`;
  const ctx = canvas.getContext('2d');
  ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
  const width = cssWidth;
  const height = cssHeight;
  const pad = 18;
  const highs = candles.map(item => item.high);
  const lows = candles.map(item => item.low);
  const max = Math.max(...highs);
  const min = Math.min(...lows);
  const span = max - min || 1;
  ctx.clearRect(0, 0, width, height);
  ctx.fillStyle = getComputedStyle(document.documentElement).getPropertyValue('--erud-cloud') || '#ffffff';
  ctx.fillRect(0, 0, width, height);
  ctx.strokeStyle = getComputedStyle(document.documentElement).getPropertyValue('--erud-border') || 'rgba(0,0,0,.12)';
  ctx.lineWidth = 1;
  for (let i = 0; i < 4; i += 1) {
    const y = pad + ((height - pad * 2) * i) / 3;
    ctx.beginPath();
    ctx.moveTo(pad, y);
    ctx.lineTo(width - pad, y);
    ctx.stroke();
  }
  const slot = (width - pad * 2) / candles.length;
  candles.forEach((candle, index) => {
    const x = pad + index * slot + slot / 2;
    const yHigh = pad + ((max - candle.high) / span) * (height - pad * 2);
    const yLow = pad + ((max - candle.low) / span) * (height - pad * 2);
    const yOpen = pad + ((max - candle.open) / span) * (height - pad * 2);
    const yClose = pad + ((max - candle.close) / span) * (height - pad * 2);
    const up = candle.close >= candle.open;
    ctx.strokeStyle = up ? '#1f9d4a' : '#d7263d';
    ctx.fillStyle = up ? '#1f9d4a' : '#d7263d';
    ctx.beginPath();
    ctx.moveTo(x, yHigh);
    ctx.lineTo(x, yLow);
    ctx.stroke();
    const top = Math.min(yOpen, yClose);
    const body = Math.max(2, Math.abs(yClose - yOpen));
    ctx.fillRect(x - Math.max(2, slot * 0.28), top, Math.max(3, slot * 0.56), body);
  });
  drawMarketOverlays(canvas, candles, marketLayers);
}

const FOLLOW_KEY = 'erudaiMarketFollows';
const TOPICS = [
  ['all', 'All'],
  ['breaking', 'Breaking'],
  ['markets', 'Markets'],
  ['business', 'Business'],
  ['crypto', 'Crypto'],
  ['africa', 'Africa'],
  ['world', 'World'],
  ['tech', 'Tech'],
  ['following', 'Following']
];

function followStoreKey() {
  return `${FOLLOW_KEY}:${getLearner()?.id || 'local'}`;
}

function topicFor(item) {
  const blob = `${item.source || ''} ${item.sourceId || ''} ${item.title || ''}`.toLowerCase();
  if (/moneyweb|business|sarb|yahoo|jse|rand|market/.test(blob)) return 'markets';
  if (/bitcoin|crypto|coin|ethereum|binance/.test(blob)) return 'crypto';
  if (/bbc news business|guardian business|nyt.*business/.test(blob)) return 'business';
  if (/africa|sabc|maverick|groundup|south africa/.test(blob)) return 'africa';
  if (/tech|technology/.test(blob)) return 'tech';
  return 'world';
}

function matchesFollow(item, follows, sources) {
  if (!follows.length) return false;
  if (item.sourceId && follows.includes(item.sourceId)) return true;
  const source = String(item.source || '').toLowerCase();
  return (sources || []).some(entry => follows.includes(entry.id) && source.includes(String(entry.name || '').toLowerCase()));
}

function newsCards(items, data) {
  if (!items.length) return '<p class="muted">No headlines match this filter. Live news is shown only when a public feed supplies it.</p>';
  return `<div class="news-card-grid">${items.map(item => `
    <article class="news-card">
      ${bulletinImage(item)}
      <p class="chip">${item.sample || data.sample ? 'Sample bulletin' : escapeHtml(item.source)}</p>
      <h3><a href="${escapeHtml(item.url)}" ${String(item.url || '').startsWith('#') ? '' : 'target="_blank" rel="noopener noreferrer"'}>${escapeHtml(item.title)}</a></h3>
      <p class="muted">${escapeHtml(item.source)}${item.published ? ` · ${formatWhen(item.published)}` : ''}</p>
    </article>`).join('')}</div>`;
}

async function loadFollowState() {
  const local = readJson(followStoreKey(), []);
  try {
    const data = await api('/api/follows');
    const follows = Array.isArray(data.follows) ? data.follows : local;
    writeJson(followStoreKey(), follows);
    return { follows, sources: Array.isArray(data.sources) ? data.sources : [] };
  } catch {
    try {
      const catalog = await fetch('/api/follow-sources', { headers: { Accept: 'application/json' } }).then(response => response.json());
      return { follows: Array.isArray(local) ? local : [], sources: catalog.sources || [] };
    } catch {
      return { follows: Array.isArray(local) ? local : [], sources: [] };
    }
  }
}

async function saveFollows(follows) {
  writeJson(followStoreKey(), follows);
  try {
    const data = await api('/api/follows', { method: 'PUT', body: { follows } });
    return Array.isArray(data.follows) ? data.follows : follows;
  } catch {
    return follows;
  }
}

export function renderBulletins(view) {
  view.innerHTML = `
    ${header('News bulletins', 'Sourced headlines for study. Images appear only when the publisher feed supplies them. Open the publisher to read the full report. Sample bulletins are labelled when live news cannot be fetched.')}
    <section class="dashboard-panel stack feed-panel" id="bulletin-panel"><p>Loading headlines…</p></section>`;
  let cancelled = false;
  loadBulletins().then(data => {
    if (cancelled) return;
    const panel = view.querySelector('#bulletin-panel');
    if (!panel) return;
    panel.innerHTML = `
      <p class="chip">${data.live ? 'Published headlines' : 'Feed unavailable'}</p>
      <p>${escapeHtml(data.notice)}</p>
      ${sourceLine(data)}
      ${bulletinList(data)}`;
    bindBulletinImages(panel);
  });
  return () => { cancelled = true; };
}

export function renderMarkets(view) {
  view.innerHTML = `
    ${header('Markets', 'Published figures, a live candlestick chart, and a news bulletin. MANCI AI does not invent prices or headlines. Follows are personal study choices, not official verification. This is not trading advice.')}
    <section class="dashboard-panel stack" id="news-bulletin"><h2>Latest news</h2><p>Loading published headlines…</p></section>
    <section class="stack markets-page" id="market-panel"><p>Loading market figures…</p></section>
    <section class="dashboard-panel stack" aria-labelledby="nexus-terminal-title">
      <p class="chip">Market tools</p>
      <h2 id="nexus-terminal-title">Nexus Terminal Pro</h2>
      <p>Explore interactive charts, paper trades and risk calculators in the browser preview. Paper trades and settings stay in this browser.</p>
      <a class="primary-button" href="/nexus/">Open Nexus Terminal Pro</a>
    </section>
    ${moneyLabMarkup()}
    ${budgetLabMarkup()}
    ${researchMarkup()}
    ${marketLearningMarkup()}
`;
  bindMarketLearning(view);
  bindResearch(view);
  bindMoneyLab(view);
  bindBudgetLab(view);
  let cancelled = false;
  let symbol = 'BTCUSDT';
  let topic = 'all';
  let showAllNews=false;
  let lastCandles = null;
  let latestNews = null;
  let followState = { follows: [], sources: [] };
  const paintNews = (panel, bulletins) => {
    const items = (bulletins.items || []).filter(item => {
      if (topic === 'following') return matchesFollow(item, followState.follows, followState.sources);
      if (topic === 'all') return true;
      if (topic === 'breaking') return /\bbreaking\b/i.test(item.title || '');
      return topicFor(item) === topic || (topic === 'business' && topicFor(item) === 'markets');
    });
    const news = panel.querySelector('#news-bulletin');
    if (!news) return;
    news.innerHTML = `
      <div class="markets-section-head">
        <div>
          <p class="chip">${bulletins.live ? 'Updated headlines' : 'Feed unavailable'}</p>
          <h2>Latest news bulletin</h2>
        </div>
        <p class="muted">${escapeHtml(bulletins.notice || '')}</p>
      </div>
      <div class="news-filters" role="tablist" aria-label="News topics">
        ${TOPICS.map(([id, label]) => `<button class="news-filter${topic === id ? ' active' : ''}" type="button" data-topic="${id}">${label}</button>`).join('')}
      </div>
      ${sourceLine(bulletins)}
      ${newsCards(showAllNews ? items : items.slice(0,6), bulletins)}
      ${items.length>6 ? '<button class="outline-button" type="button" id="news-more">'+(showAllNews?'Show fewer':'Show all '+items.length+' headlines')+'</button>' : ''}`;
    bindBulletinImages(news);
    news.querySelector('#news-more')?.addEventListener('click',()=>{showAllNews=!showAllNews;paintNews(view,bulletins);});
    news.querySelectorAll('[data-topic]').forEach(button => {
      button.addEventListener('click', () => {
        topic = button.dataset.topic;
        showAllNews=false;
        if(latestNews)paintNews(view,latestNews);
      });
    });
  };
  const refreshNews = async () => {
    const data=await loadBulletins(); if(cancelled)return; latestNews=data;
    const panel=view.querySelector('#market-panel'); if(panel)panel._bulletins=data;
    paintNews(view,data);
  };
  const paintFollow = panel => {
    const box = panel.querySelector('#follow-panel');
    if (!box) return;
    const sources = followState.sources || [];
    box.innerHTML = `
      <div class="markets-section-head">
        <div>
          <p class="chip">Personal list</p>
          <h2>Choose Who to Follow</h2>
        </div>
        <p class="muted">Follow public news sources, market data publishers, or MANCI AI study desks. This is not official verification.</p>
      </div>
      <div class="follow-grid">${sources.map(source => {
        const on = followState.follows.includes(source.id);
        return `<article class="follow-card">
          <p class="chip">${escapeHtml(source.kind)} · ${escapeHtml(source.topic)}</p>
          <h3>${escapeHtml(source.name)}</h3>
          <p class="muted">${source.url.startsWith('#') ? 'Study source on MANCI AI' : `<a href="${escapeHtml(source.url)}" target="_blank" rel="noopener noreferrer">Open source</a>`}</p>
          <button class="${on ? 'outline-button' : 'primary-button'}" type="button" data-follow="${escapeHtml(source.id)}">${on ? 'Unfollow' : 'Follow'}</button>
        </article>`;
      }).join('')}</div>`;
    box.querySelectorAll('[data-follow]').forEach(button => {
      button.addEventListener('click', async () => {
        const id = button.dataset.follow;
        const next = followState.follows.includes(id)
          ? followState.follows.filter(item => item !== id)
          : [...followState.follows, id];
        followState.follows = await saveFollows(next);
        paintFollow(panel);
        const bulletins = panel._bulletins;
        if (bulletins) paintNews(view, bulletins);
      });
    });
  };
  const paint = async () => {
    const [data, candles, follows] = await Promise.all([
      loadMarkets(),
      loadCandles(symbol),
      followState.sources.length ? Promise.resolve(followState) : loadFollowState()
    ]);
    if (cancelled) return;
    followState = follows;
    if (candles?.available && candles.candles?.length) lastCandles = candles;
    const chart = candles?.available ? candles : (lastCandles ? { ...lastCandles, notice: `${lastCandles.notice} Showing the last published candles because a later fetch was unavailable.` } : candles);
    const panel = view.querySelector('#market-panel');
    if (!panel) return;
    panel._bulletins = latestNews;
    panel.innerHTML = `
      ${sourceLine(data) || `<p class="muted">Source: <a href="${escapeHtml(data.sourceUrl)}" target="_blank" rel="noopener noreferrer">${escapeHtml(data.source)}</a></p>`}
      ${marketCards(data)}
      ${candlePanel(chart)}
      <section class="dashboard-panel stack" id="follow-panel"></section>`;
    if(latestNews) paintNews(view,latestNews);
    paintFollow(panel);
    const select = panel.querySelector('#candle-symbol');
    if (select) {
      select.value = symbol;
      select.addEventListener('change', () => {
        symbol = select.value;
        paint();
      });
    }
    panel.querySelectorAll('[data-layer]').forEach(input => input.addEventListener('change', () => { marketLayers[input.dataset.layer] = input.checked; drawCandles(panel.querySelector('#candle-chart'), chart.candles); }));
    drawCandles(panel.querySelector('#candle-chart'), chart.candles);
  };
  refreshNews();
  paint();
  const newsTimer=window.setInterval(refreshNews,300_000);
  const timer = window.setInterval(paint, 60_000);
  const onResize = () => {
    const canvas = view.querySelector('#candle-chart');
    if (canvas && lastCandles?.candles) drawCandles(canvas, lastCandles.candles);
  };
  window.addEventListener('resize', onResize);
  return () => {
    cancelled = true;
    window.clearInterval(timer);
    window.clearInterval(newsTimer);
    window.removeEventListener('resize', onResize);
  };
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
      ${items.map(item => `<p class="overview-bulletin">${bulletinImage(item)}<span><a href="${escapeHtml(item.url)}" ${item.url.startsWith('#') ? '' : 'target="_blank" rel="noopener noreferrer"'}>${escapeHtml(item.title)}</a><br><span class="muted">${escapeHtml(item.source)}</span></span></p>`).join('')}
      <p><a href="#/bulletins">Open all bulletins</a></p>`;
    bindBulletinImages(panel);
  });
  loadMarkets().then(data => {
    if (cancelled) return;
    const panel = view.querySelector('#overview-markets');
    if (!panel) return;
    const first = (data.indicators || []).find(item => item.available && Number.isFinite(Number(item.value)));
    panel.innerHTML = `
      <h2>Market indicator</h2>
      ${first
        ? `${liveStrip(data)}<p class="market-value">${liveLight(first)} ${escapeHtml(first.name)}: ${escapeHtml(formatMarketValue(first))}</p>
           <p class="muted">${escapeHtml(first.date)} · ${escapeHtml(first.source)}. Published figures, not trading advice.</p>`
        : `<p class="chip">Unavailable</p><p>${escapeHtml(data.notice)}</p>`}
      <p><a href="#/markets">Open market indicator</a></p>`;
  });
  return () => { cancelled = true; };
}
