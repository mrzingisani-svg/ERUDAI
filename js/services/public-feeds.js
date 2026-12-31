import { marketGateway, useHostedMarketGateway } from './market-gateway.js';
import { readJson, writeJson } from '../core/storage.js';
import { canUseNetwork } from './lite.js';
import { sampleBulletins } from '../data/sample-bulletins.js';

const BULLETIN_KEY = 'erudaiBulletins';
const MARKET_KEY = 'erudaiMarkets';

const SAMPLE_SOURCES = [
  { name: 'SABC News', url: 'https://www.sabcnews.com/sabcnews/' },
  { name: 'BBC News Africa', url: 'https://www.bbc.com/news/world/africa' },
  { name: 'BBC News World', url: 'https://www.bbc.com/news/world' },
  { name: 'The Guardian World', url: 'https://www.theguardian.com/world' },
  { name: 'Daily Maverick', url: 'https://www.dailymaverick.co.za/' },
  { name: 'GroundUp', url: 'https://groundup.org.za/' }
];

function sampleBulletinState(notice) {
  return {
    live: false,
    sample: true,
    fetchedAt: new Date().toISOString(),
    notice: notice || 'Live headlines could not be fetched. These labelled sample bulletins show the layout only. They are not news reports.',
    sources: SAMPLE_SOURCES,
    items: sampleBulletins
  };
}

function unavailableMarkets(notice) {
  return {
    available: false,
    fetchedAt: new Date().toISOString(),
    notice: notice || 'Market figures are unavailable right now. MANCI AI does not invent prices.',
    source: 'South African Reserve Bank',
    sourceUrl: 'https://www.resbank.co.za/en/home/what-we-do/statistics',
    sources: [
      { name: 'South African Reserve Bank', url: 'https://www.resbank.co.za/en/home/what-we-do/statistics' },
      { name: 'Yahoo Finance', url: 'https://finance.yahoo.com/' },
      { name: 'CoinGecko', url: 'https://www.coingecko.com/' }
    ],
    indicators: []
  };
}

async function readApi(path) {
  const response = await fetch(path, { headers: { Accept: 'application/json' } });
  if (!response.ok) throw new Error('Feed unavailable');
  return response.json();
}

export async function loadBulletins() {
  if (!canUseNetwork()) {
    const saved = readJson(BULLETIN_KEY, null);
    if (saved?.items?.length) {
      return { ...saved, notice: `${saved.notice} Showing the last saved copy because the network is paused.` };
    }
    return sampleBulletinState('Lite mode or offline study is on, so live headlines are paused. These labelled sample bulletins are not news reports.');
  }
  try {
    const data = useHostedMarketGateway() ? await marketGateway('news') : await readApi('/api/bulletins');
    if (data?.live && Array.isArray(data.items) && data.items.length) {
      writeJson(BULLETIN_KEY, data);
      return data;
    }
    return { live:false, sample:false, items:[], sources:data?.sources||[], notice:data?.notice||'News feeds are temporarily unavailable.' };
  } catch {
    const saved = readJson(BULLETIN_KEY, null);
    if (saved?.live && saved.items?.length) {
      return { ...saved, notice: 'Live fetch failed. Showing the last saved sourced headlines.' };
    }
    return {live:false,sample:false,items:[],sources:[],notice:'News feeds are temporarily unavailable. Please try again later.'};
  }
}

export async function loadCandles(symbol = 'BTCUSDT') {
  if (!canUseNetwork()) {
    return {
      available: false,
      candles: [],
      notice: 'Lite mode or offline study is on, so live candles are paused. MANCI AI does not invent prices or synthetic candles.'
    };
  }
  try {
    const data = useHostedMarketGateway() ? await marketGateway('candles', symbol) : await readApi(`/api/markets/candles?symbol=${encodeURIComponent(symbol)}`);
    if (data?.available && Array.isArray(data.candles) && data.candles.length) return data;
    return {
      available: false,
      candles: [],
      notice: data?.notice || 'Candles are unavailable right now. MANCI AI does not invent prices or synthetic candles.'
    };
  } catch {
    return {
      available: false,
      candles: [],
      notice: 'Candles are unavailable right now. MANCI AI does not invent prices or synthetic candles.'
    };
  }
}

export async function loadMarkets() {
  if (!canUseNetwork()) {
    const saved = readJson(MARKET_KEY, null);
    if (saved?.available && saved.indicators?.length) {
      return { ...saved, notice: `${saved.notice} Showing the last saved figures because the network is paused.` };
    }
    return unavailableMarkets('Lite mode or offline study is on, so live market figures are paused. MANCI AI does not invent prices.');
  }
  try {
    const data = useHostedMarketGateway() ? await marketGateway('overview') : await readApi('/api/markets');
    if (data?.available && Array.isArray(data.indicators) && data.indicators.length) {
      writeJson(MARKET_KEY, data);
      return data;
    }
    return unavailableMarkets(data?.notice);
  } catch {
    const saved = readJson(MARKET_KEY, null);
    if (saved?.available && saved.indicators?.length) {
      return { ...saved, notice: 'Live fetch failed. Showing the last saved public figures.' };
    }
    return unavailableMarkets();
  }
}
