import { request as httpsRequest } from 'node:https';

const CACHE_MS = 10 * 60 * 1000;
const FETCH_MS = 8_000;
const cache = new Map();

const SARB_URL = 'https://custom.resbank.co.za/SarbWebApi/WebIndicators/HomePageRates';
const FRANKFURTER_URL = 'https://api.frankfurter.app/latest?from=USD&to=ZAR,EUR,GBP';
const NEWS_FEEDS = [
  {
    id: 'sabc',
    name: 'SABC News',
    home: 'https://www.sabcnews.com/sabcnews/',
    url: 'https://www.sabcnews.com/sabcnews/feed/'
  },
  {
    id: 'bbc-africa',
    name: 'BBC News Africa',
    home: 'https://www.bbc.com/news/world/africa',
    url: 'https://feeds.bbci.co.uk/news/world/africa/rss.xml'
  }
];

const MARKET_NAMES = [
  'Rand per US Dollar',
  'Rand per Euro',
  'Rand per British Pound',
  'SARB Policy Rate',
  'Prime lending rate',
  'CPI'
];

function decodeXml(value) {
  return String(value || '')
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
    .replace(/&#(\d+);/g, (_, code) => String.fromCharCode(Number(code)))
    .replace(/&#x([0-9a-f]+);/gi, (_, code) => String.fromCharCode(parseInt(code, 16)))
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function tagValue(block, tag) {
  const match = block.match(new RegExp(`<${tag}[^>]*>([\\s\\S]*?)</${tag}>`, 'i'));
  return match ? decodeXml(match[1]) : '';
}

export function parseRssItems(xml, source) {
  const items = [];
  for (const chunk of String(xml || '').split(/<item[\s>]/i).slice(1)) {
    const title = tagValue(chunk, 'title');
    const link = tagValue(chunk, 'link') || tagValue(chunk, 'guid');
    if (!title || !/^https?:\/\//i.test(link)) continue;
    items.push({
      title,
      url: link,
      published: tagValue(chunk, 'pubDate') || tagValue(chunk, 'dc:date'),
      source: source.name,
      sourceUrl: source.home
    });
    if (items.length >= 8) break;
  }
  return items;
}

export function mapSarbRates(rows) {
  const list = Array.isArray(rows) ? rows : [];
  return MARKET_NAMES.map(name => list.find(row => row?.Name === name)).filter(Boolean).map(row => ({
    name: row.Name,
    value: Number(row.Value),
    date: String(row.Date || '').slice(0, 10),
    unit: row.SectionName || '',
    source: 'South African Reserve Bank',
    sourceUrl: 'https://www.resbank.co.za/en/home/what-we-do/statistics'
  })).filter(item => Number.isFinite(item.value));
}

export function mapFrankfurter(payload) {
  const rates = payload?.rates || {};
  const date = String(payload?.date || '');
  const pairs = [
    ['Rand per US Dollar', rates.ZAR],
    ['US dollars per euro (Frankfurter)', rates.EUR ? 1 / Number(rates.EUR) : NaN],
    ['US dollars per pound (Frankfurter)', rates.GBP ? 1 / Number(rates.GBP) : NaN]
  ];
  return pairs.filter(([, value]) => Number.isFinite(Number(value))).map(([name, value]) => ({
    name,
    value: Number(value),
    date,
    unit: name.startsWith('Rand') ? 'Exchange rates' : 'Cross rates from USD',
    source: 'Frankfurter (ECB reference rates)',
    sourceUrl: 'https://frankfurter.dev/'
  }));
}

async function fetchText(url, fetchImpl) {
  const response = await fetchImpl(url, {
    headers: { Accept: 'application/rss+xml, application/xml, text/xml, application/json, text/plain;q=0.8', 'User-Agent': 'MANCI-AI/1.0 (educational study app)' },
    redirect: 'follow',
    signal: AbortSignal.timeout(FETCH_MS)
  });
  if (!response.ok) throw new Error(`Fetch failed: ${response.status}`);
  return response.text();
}

function fetchSabNewsInsecure() {
  return new Promise((resolve, reject) => {
    const req = httpsRequest(NEWS_FEEDS[0].url, {
      method: 'GET',
      rejectUnauthorized: false,
      headers: { Accept: 'application/rss+xml, application/xml, text/xml', 'User-Agent': 'MANCI-AI/1.0 (educational study app)' }
    }, response => {
      if (response.statusCode && response.statusCode >= 400) {
        reject(new Error(`Fetch failed: ${response.statusCode}`));
        response.resume();
        return;
      }
      const chunks = [];
      response.on('data', chunk => chunks.push(chunk));
      response.on('end', () => resolve(Buffer.concat(chunks).toString('utf8')));
    });
    req.setTimeout(FETCH_MS, () => {
      req.destroy(new Error('SABC fetch timed out'));
    });
    req.on('error', reject);
    req.end();
  });
}

async function fetchSabNews(fetchImpl) {
  try {
    return await fetchText(NEWS_FEEDS[0].url, fetchImpl);
  } catch (error) {
    if (fetchImpl !== fetch) throw error;
    return fetchSabNewsInsecure();
  }
}

function cached(key) {
  const hit = cache.get(key);
  if (hit && Date.now() - hit.at < CACHE_MS) return hit.value;
  return null;
}

function store(key, value) {
  cache.set(key, { at: Date.now(), value });
  return value;
}

export async function loadBulletins(fetchImpl = fetch) {
  const hit = cached('bulletins');
  if (hit) return hit;
  const collected = [];
  const sources = [];
  for (const feed of NEWS_FEEDS) {
    try {
      const xml = feed.id === 'sabc' ? await fetchSabNews(fetchImpl) : await fetchText(feed.url, fetchImpl);
      const items = parseRssItems(xml, feed);
      if (items.length) {
        collected.push(...items);
        sources.push({ name: feed.name, url: feed.home });
      }
    } catch {
      // Try the next public feed.
    }
  }
  if (!collected.length) {
    return {
      live: false,
      sample: true,
      fetchedAt: new Date().toISOString(),
      notice: 'Live headlines could not be fetched. These labelled sample bulletins show the layout only. They are not news reports.',
      sources: NEWS_FEEDS.map(feed => ({ name: feed.name, url: feed.home })),
      items: []
    };
  }
  return store('bulletins', {
    live: true,
    sample: false,
    fetchedAt: new Date().toISOString(),
    notice: 'Live headlines from public RSS feeds. Open the source to read the full report.',
    sources,
    items: collected.slice(0, 12)
  });
}

export async function loadMarkets(fetchImpl = fetch) {
  const hit = cached('markets');
  if (hit) return hit;
  try {
    const rows = JSON.parse(await fetchText(SARB_URL, fetchImpl));
    const indicators = mapSarbRates(rows);
    if (indicators.length) {
      return store('markets', {
        available: true,
        fetchedAt: new Date().toISOString(),
        notice: 'Public figures from the South African Reserve Bank. These are published rates, not trading advice.',
        source: 'South African Reserve Bank',
        sourceUrl: 'https://www.resbank.co.za/en/home/what-we-do/statistics',
        indicators
      });
    }
  } catch {
    // Fall through to Frankfurter.
  }
  try {
    const payload = JSON.parse(await fetchText(FRANKFURTER_URL, fetchImpl));
    const indicators = mapFrankfurter(payload);
    if (indicators.length) {
      return store('markets', {
        available: true,
        fetchedAt: new Date().toISOString(),
        notice: 'SARB figures were unavailable. These public reference rates come from Frankfurter, which republishes ECB rates. They are not trading advice.',
        source: 'Frankfurter (ECB reference rates)',
        sourceUrl: 'https://frankfurter.dev/',
        indicators
      });
    }
  } catch {
    // Fall through to the unavailable state.
  }
  return {
    available: false,
    fetchedAt: new Date().toISOString(),
    notice: 'Market figures are unavailable right now. MANCI AI does not invent prices.',
    source: 'South African Reserve Bank',
    sourceUrl: 'https://www.resbank.co.za/en/home/what-we-do/statistics',
    indicators: []
  };
}

export function clearPublicFeedCache() {
  cache.clear();
}
