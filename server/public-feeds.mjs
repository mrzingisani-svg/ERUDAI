import { request as httpsRequest } from 'node:https';
import { scoreHeadlineSentiment } from './gemini.mjs';
import { marketRedisKeys, newsRedisKeys } from './redis.mjs';

const CACHE_MS = 10 * 60 * 1000;
const FETCH_MS = 8_000;
const cache = new Map();
const lastGood = new Map();

const SARB_URL = 'https://custom.resbank.co.za/SarbWebApi/WebIndicators/HomePageRates';
const FRANKFURTER_URL = 'https://api.frankfurter.app/latest?from=USD&to=ZAR,EUR,GBP';
const COINGECKO_URL = 'https://api.coingecko.com/api/v3/simple/price?ids=bitcoin,ethereum,tether,binancecoin,solana,ripple,usd-coin,cardano,dogecoin,tron&vs_currencies=usd,zar&include_24hr_change=true&include_last_updated_at=true';
const NEWS_FEEDS = [
  { id: 'sabc', name: 'SABC News', home: 'https://www.sabcnews.com/sabcnews/', url: 'https://www.sabcnews.com/sabcnews/feed/' },
  { id: 'bbc-africa', name: 'BBC News Africa', home: 'https://www.bbc.com/news/world/africa', url: 'https://feeds.bbci.co.uk/news/world/africa/rss.xml' },
  { id: 'bbc-world', name: 'BBC News World', home: 'https://www.bbc.com/news/world', url: 'https://feeds.bbci.co.uk/news/world/rss.xml' },
  { id: 'bbc-business', name: 'BBC News Business', home: 'https://www.bbc.com/news/business', url: 'https://feeds.bbci.co.uk/news/business/rss.xml' },
  { id: 'bbc-tech', name: 'BBC News Technology', home: 'https://www.bbc.com/news/technology', url: 'https://feeds.bbci.co.uk/news/technology/rss.xml' },
  { id: 'bbc-science', name: 'BBC News Science', home: 'https://www.bbc.com/news/science_and_environment', url: 'https://feeds.bbci.co.uk/news/science_and_environment/rss.xml' },
  { id: 'bbc-education', name: 'BBC News Education', home: 'https://www.bbc.com/news/education', url: 'https://feeds.bbci.co.uk/news/education/rss.xml' },
  { id: 'guardian-world', name: 'The Guardian World', home: 'https://www.theguardian.com/world', url: 'https://www.theguardian.com/world/rss' },
  { id: 'guardian-business', name: 'The Guardian Business', home: 'https://www.theguardian.com/business', url: 'https://www.theguardian.com/business/rss' },
  { id: 'nyt-world', name: 'The New York Times World', home: 'https://www.nytimes.com/section/world', url: 'https://rss.nytimes.com/services/xml/rss/nyt/World.xml' },
  { id: 'nyt-business', name: 'The New York Times Business', home: 'https://www.nytimes.com/section/business', url: 'https://rss.nytimes.com/services/xml/rss/nyt/Business.xml' },
  { id: 'daily-maverick', name: 'Daily Maverick', home: 'https://www.dailymaverick.co.za/', url: 'https://www.dailymaverick.co.za/dmrss/' },
  { id: 'groundup', name: 'GroundUp', home: 'https://groundup.org.za/', url: 'https://groundup.org.za/sitenews/rss/' },
  { id: 'moneyweb', name: 'Moneyweb', home: 'https://www.moneyweb.co.za/', url: 'https://www.moneyweb.co.za/feed/' },
  { id: 'techcentral', name: 'TechCentral', home: 'https://techcentral.co.za/', url: 'https://techcentral.co.za/feed/' }
];

const MARKET_NAMES = [
  'Rand per US Dollar',
  'Rand per Euro',
  'Rand per British Pound',
  'SARB Policy Rate',
  'Prime lending rate',
  'CPI'
];

const YAHOO_MARKETS = [
  { symbol: '^GSPC', name: 'S&P 500' },
  { symbol: '^IXIC', name: 'NASDAQ Composite' },
  { symbol: '^DJI', name: 'Dow Jones Industrial Average' },
  { symbol: '^J203.JO', name: 'JSE All Share' },
  { symbol: 'GC=F', name: 'Gold futures' },
  { symbol: 'CL=F', name: 'Crude oil futures' }
];

const CRYPTO_COINS = [
  { id: 'bitcoin', name: 'Bitcoin', symbol: 'BTC' },
  { id: 'ethereum', name: 'Ethereum', symbol: 'ETH' },
  { id: 'tether', name: 'Tether', symbol: 'USDT' },
  { id: 'binancecoin', name: 'BNB', symbol: 'BNB' },
  { id: 'solana', name: 'Solana', symbol: 'SOL' },
  { id: 'ripple', name: 'XRP', symbol: 'XRP' },
  { id: 'usd-coin', name: 'USD Coin', symbol: 'USDC' },
  { id: 'cardano', name: 'Cardano', symbol: 'ADA' },
  { id: 'dogecoin', name: 'Dogecoin', symbol: 'DOGE' },
  { id: 'tron', name: 'TRON', symbol: 'TRX' }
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

function attrUrl(block, pattern) {
  const match = block.match(pattern);
  if (!match) return '';
  const url = decodeXml(match[1]).replace(/&amp;/g, '&');
  return /^https:\/\//i.test(url) ? url : '';
}

export function imageFromRssItem(block) {
  return attrUrl(block, /<media:thumbnail[^>]*url=["']([^"']+)["']/i)
    || attrUrl(block, /<media:content[^>]*url=["']([^"']+)["'][^>]*(?:medium=["']image["']|type=["']image\/)/i)
    || attrUrl(block, /<media:content[^>]*(?:medium=["']image["']|type=["']image\/)[^>]*url=["']([^"']+)["']/i)
    || attrUrl(block, /<media:content[^>]*url=["']([^"']+\.(?:jpe?g|png|webp|gif)[^"']*)["']/i)
    || attrUrl(block, /<enclosure[^>]*url=["']([^"']+)["'][^>]*type=["']image\//i)
    || attrUrl(block, /<img[^>]*src=["']([^"']+)["']/i);
}

export function parseRssItems(xml, source, limit = 4) {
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
      sourceId: source.id,
      sourceUrl: source.home,
      image: imageFromRssItem(chunk)
    });
    if (items.length >= limit) break;
  }
  return items;
}

function directionFromChange(change) {
  if (!Number.isFinite(change) || change === 0) return change === 0 ? 'flat' : 'unknown';
  return change > 0 ? 'up' : 'down';
}

function directionFromSarb(upDown) {
  if (upDown === 1) return 'up';
  if (upDown === -1) return 'down';
  if (upDown === 0) return 'flat';
  return 'unknown';
}

export function mapSarbRates(rows) {
  const list = Array.isArray(rows) ? rows : [];
  return MARKET_NAMES.map(name => list.find(row => row?.Name === name)).filter(Boolean).map(row => ({
    name: row.Name,
    value: Number(row.Value),
    date: String(row.Date || '').slice(0, 10),
    unit: row.SectionName || '',
    group: 'south-africa',
    change: null,
    direction: directionFromSarb(Number(row.UpDown)),
    available: Number.isFinite(Number(row.Value)),
    source: 'South African Reserve Bank',
    sourceUrl: 'https://www.resbank.co.za/en/home/what-we-do/statistics'
  })).filter(item => item.available);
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
    group: 'south-africa',
    change: null,
    direction: 'unknown',
    available: true,
    source: 'Frankfurter (ECB reference rates)',
    sourceUrl: 'https://frankfurter.dev/'
  }));
}

export function mapYahooChart(payload, fallbackName) {
  const meta = payload?.chart?.result?.[0]?.meta;
  const value = Number(meta?.regularMarketPrice);
  if (!Number.isFinite(value)) return null;
  const previous = Number(meta?.chartPreviousClose ?? meta?.previousClose);
  const change = Number.isFinite(previous) && previous !== 0 ? ((value - previous) / previous) * 100 : null;
  const stamp = Number(meta?.regularMarketTime);
  return {
    name: meta?.shortName || fallbackName,
    value,
    date: Number.isFinite(stamp) ? new Date(stamp * 1000).toISOString().slice(0, 10) : '',
    unit: meta?.currency || 'Index',
    group: 'popular',
    change,
    direction: directionFromChange(change),
    available: true,
    source: 'Yahoo Finance',
    sourceUrl: 'https://finance.yahoo.com/'
  };
}

export function mapCoinGecko(payload) {
  return CRYPTO_COINS.map(coin => {
    const row = payload?.[coin.id];
    const value = Number(row?.usd);
    const zar = Number(row?.zar);
    const change = Number(row?.usd_24h_change);
    const stamp = Number(row?.last_updated_at);
    if (!Number.isFinite(value)) {
      return {
        name: `${coin.name} (${coin.symbol})`,
        value: null,
        zar: null,
        date: '',
        unit: 'USD',
        group: 'crypto',
        change: null,
        direction: 'unknown',
        available: false,
        source: 'CoinGecko',
        sourceUrl: 'https://www.coingecko.com/'
      };
    }
    return {
      name: `${coin.name} (${coin.symbol})`,
      value,
      zar: Number.isFinite(zar) ? zar : null,
      date: Number.isFinite(stamp) ? new Date(stamp * 1000).toISOString().slice(0, 10) : '',
      unit: 'USD',
      group: 'crypto',
      change: Number.isFinite(change) ? change : null,
      direction: directionFromChange(change),
      available: true,
      source: 'CoinGecko',
      sourceUrl: 'https://www.coingecko.com/'
    };
  });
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

async function fetchFeed(feed, fetchImpl) {
  if (feed.id !== 'sabc') return fetchText(feed.url, fetchImpl);
  try {
    return await fetchText(feed.url, fetchImpl);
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
  lastGood.set(key, value);
  return value;
}

function interleave(groups) {
  const items = [];
  const max = Math.max(0, ...groups.map(group => group.length));
  for (let index = 0; index < max; index += 1) {
    for (const group of groups) {
      if (group[index]) items.push(group[index]);
    }
  }
  return items;
}

export async function loadBulletins(fetchImpl = fetch, { redis = null, geminiApiKey, geminiFetch = fetch } = {}) {
  const hit = cached('bulletins');
  if (hit) return hit;
  if (redis?.configured) {
    const raw = await redis.read(['GET', newsRedisKeys().headlines]);
    if (raw) {
      try {
        const parsed = JSON.parse(raw);
        if (parsed?.live && Array.isArray(parsed.items) && parsed.items.length) return store('bulletins', parsed);
      } catch {
        // Fetch live headlines if the cache entry is unusable.
      }
    }
  }
  const results = await Promise.all(NEWS_FEEDS.map(async feed => {
    try {
      const xml = await fetchFeed(feed, fetchImpl);
      const items = parseRssItems(xml, feed, 3);
      return items.length ? { feed, items } : null;
    } catch {
      return null;
    }
  }));
  const ready = results.filter(Boolean);
  if (!ready.length) {
    return {
      live: false,
      sample: true,
      fetchedAt: new Date().toISOString(),
      notice: 'Live headlines could not be fetched. These labelled sample bulletins show the layout only. They are not news reports.',
      sources: NEWS_FEEDS.map(feed => ({ name: feed.name, url: feed.home })),
      items: []
    };
  }
  const seen = new Set();
  const items = [];
  for (const item of interleave(ready.map(entry => entry.items))) {
    const key = item.title.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
    if (!key || seen.has(key)) continue;
    seen.add(key);
    items.push(item);
    if (items.length >= 36) break;
  }
  const sentiments = await scoreHeadlineSentiment(items.map(item => item.title), { geminiApiKey, geminiFetch });
  if (sentiments) {
    for (const row of sentiments) {
      const item = items[row.index - 1];
      if (item) item.sentiment = row.sentiment;
    }
  }
  const payload = {
    live: true,
    sample: false,
    fetchedAt: new Date().toISOString(),
    notice: sentiments
      ? 'Live headlines from public RSS feeds. Images appear only when the source feed supplies them. Optional Gemini sentiment is a study label, not a news report. Open the publisher to read the full report.'
      : 'Live headlines from public RSS feeds. Images appear only when the source feed supplies them. Open the publisher to read the full report.',
    sources: ready.map(entry => ({ name: entry.feed.name, url: entry.feed.home })),
    items
  };
  if (redis?.configured) await redis.command(['SET', newsRedisKeys().headlines, JSON.stringify(payload), 'EX', '300']);
  return store('bulletins', payload);
}

async function loadSouthAfrica(fetchImpl) {
  try {
    const rows = JSON.parse(await fetchText(SARB_URL, fetchImpl));
    const indicators = mapSarbRates(rows);
    if (indicators.length) return indicators;
  } catch {
    // Fall through to Frankfurter.
  }
  try {
    const payload = JSON.parse(await fetchText(FRANKFURTER_URL, fetchImpl));
    return mapFrankfurter(payload);
  } catch {
    return MARKET_NAMES.map(name => ({
      name,
      value: null,
      date: '',
      unit: 'South Africa',
      group: 'south-africa',
      change: null,
      direction: 'unknown',
      available: false,
      source: 'South African Reserve Bank',
      sourceUrl: 'https://www.resbank.co.za/en/home/what-we-do/statistics'
    }));
  }
}

async function loadPopular(fetchImpl) {
  return Promise.all(YAHOO_MARKETS.map(async market => {
    try {
      const payload = JSON.parse(await fetchText(`https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(market.symbol)}?interval=1d&range=5d`, fetchImpl));
      const mapped = mapYahooChart(payload, market.name);
      if (mapped) return mapped;
    } catch {
      // Keep this published figure unavailable rather than inventing a price.
    }
    return {
      name: market.name,
      value: null,
      date: '',
      unit: 'Index',
      group: 'popular',
      change: null,
      direction: 'unknown',
      available: false,
      source: 'Yahoo Finance',
      sourceUrl: 'https://finance.yahoo.com/'
    };
  }));
}

async function loadCrypto(fetchImpl) {
  try {
    const payload = JSON.parse(await fetchText(COINGECKO_URL, fetchImpl));
    return mapCoinGecko(payload);
  } catch {
    return mapCoinGecko({});
  }
}

export async function loadMarkets(fetchImpl = fetch, { redis = null } = {}) {
  const hit = cached('markets');
  if (hit) return hit;
  if (redis?.configured) {
    const raw = await redis.read(['GET', marketRedisKeys().prices]);
    if (raw) {
      try {
        const parsed = JSON.parse(raw);
        if (parsed?.available && Array.isArray(parsed.indicators) && parsed.indicators.length) return store('markets', parsed);
      } catch {
        // Fetch live figures if the cache entry is unusable.
      }
    }
  }
  const [southAfrica, popular, crypto] = await Promise.all([
    loadSouthAfrica(fetchImpl),
    loadPopular(fetchImpl),
    loadCrypto(fetchImpl)
  ]);
  const indicators = [...southAfrica, ...popular, ...crypto];
  const available = indicators.some(item => item.available && Number.isFinite(Number(item.value)));
  const sources = [...new Map(indicators.map(item => [item.source, { name: item.source, url: item.sourceUrl }])).values()];
  const payload = {
    available,
    fetchedAt: new Date().toISOString(),
    notice: available
      ? 'Published figures from public sources. Green and red lights follow the published move. These figures are not trading advice. MANCI AI does not invent prices.'
      : 'Market figures are unavailable right now. MANCI AI does not invent prices.',
    source: sources[0]?.name || 'South African Reserve Bank',
    sourceUrl: sources[0]?.url || 'https://www.resbank.co.za/en/home/what-we-do/statistics',
    sources,
    indicators
  };
  if (available) {
    if (redis?.configured) await redis.command(['SET', marketRedisKeys().prices, JSON.stringify(payload), 'EX', '60']);
    return store('markets', payload);
  }
  const previous = lastGood.get('markets');
  if (previous?.available) {
    return {
      ...previous,
      stale: true,
      notice: 'Live fetch failed. Showing the last published figures. MANCI AI does not invent prices.'
    };
  }
  return payload;
}

export function clearPublicFeedCache() {
  cache.clear();
}
