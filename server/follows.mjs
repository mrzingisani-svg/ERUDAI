const SOURCES = [
  { id: 'sabc', name: 'SABC News', kind: 'news', topic: 'South Africa', url: 'https://www.sabcnews.com/sabcnews/' },
  { id: 'bbc-africa', name: 'BBC News Africa', kind: 'news', topic: 'Africa', url: 'https://www.bbc.com/news/world/africa' },
  { id: 'bbc-world', name: 'BBC News World', kind: 'news', topic: 'World', url: 'https://www.bbc.com/news/world' },
  { id: 'bbc-business', name: 'BBC News Business', kind: 'news', topic: 'Business', url: 'https://www.bbc.com/news/business' },
  { id: 'bbc-tech', name: 'BBC News Technology', kind: 'news', topic: 'Technology', url: 'https://www.bbc.com/news/technology' },
  { id: 'bbc-science', name: 'BBC News Science', kind: 'news', topic: 'Science', url: 'https://www.bbc.com/news/science_and_environment' },
  { id: 'bbc-education', name: 'BBC News Education', kind: 'news', topic: 'Education', url: 'https://www.bbc.com/news/education' },
  { id: 'guardian-world', name: 'The Guardian World', kind: 'news', topic: 'World', url: 'https://www.theguardian.com/world' },
  { id: 'guardian-business', name: 'The Guardian Business', kind: 'news', topic: 'Business', url: 'https://www.theguardian.com/business' },
  { id: 'nyt-world', name: 'The New York Times World', kind: 'news', topic: 'World', url: 'https://www.nytimes.com/section/world' },
  { id: 'nyt-business', name: 'The New York Times Business', kind: 'news', topic: 'Business', url: 'https://www.nytimes.com/section/business' },
  { id: 'daily-maverick', name: 'Daily Maverick', kind: 'news', topic: 'South Africa', url: 'https://www.dailymaverick.co.za/' },
  { id: 'groundup', name: 'GroundUp', kind: 'news', topic: 'South Africa', url: 'https://groundup.org.za/' },
  { id: 'moneyweb', name: 'Moneyweb', kind: 'news', topic: 'Markets', url: 'https://www.moneyweb.co.za/' },
  { id: 'techcentral', name: 'TechCentral', kind: 'news', topic: 'Technology', url: 'https://techcentral.co.za/' },
  { id: 'sarb', name: 'South African Reserve Bank', kind: 'market', topic: 'South Africa', url: 'https://www.resbank.co.za/en/home/what-we-do/statistics' },
  { id: 'yahoo-finance', name: 'Yahoo Finance', kind: 'market', topic: 'Markets', url: 'https://finance.yahoo.com/' },
  { id: 'coingecko', name: 'CoinGecko', kind: 'market', topic: 'Crypto', url: 'https://www.coingecko.com/' },
  { id: 'binance-klines', name: 'Binance public klines', kind: 'market', topic: 'Crypto', url: 'https://www.binance.com/' },
  { id: 'manci-study', name: 'MANCI AI study desk', kind: 'educator', topic: 'Study', url: '#/markets' },
  { id: 'grade12-markets', name: 'Grade 12 markets study notes', kind: 'educator', topic: 'Study', url: '#/skills' }
];

const ALLOWED = new Set(SOURCES.map(item => item.id));

export function followCatalog() {
  return SOURCES.map(item => ({ ...item, verified: false }));
}

export function readFollows(db, learnerId) {
  return db.prepare('SELECT source_id FROM market_follows WHERE learner_id = ? ORDER BY created_at').all(learnerId).map(row => row.source_id);
}

export function writeFollows(db, learnerId, ids) {
  const next = [...new Set((Array.isArray(ids) ? ids : []).map(id => String(id)).filter(id => ALLOWED.has(id)))].slice(0, 40);
  db.prepare('DELETE FROM market_follows WHERE learner_id = ?').run(learnerId);
  const insert = db.prepare('INSERT INTO market_follows (learner_id, source_id, created_at) VALUES (?, ?, ?)');
  const now = Date.now();
  for (const id of next) insert.run(learnerId, id, now);
  return next;
}

export function sourceMatchesFollow(item, follows) {
  if (!follows?.length) return false;
  if (item.sourceId && follows.includes(item.sourceId)) return true;
  const source = String(item.source || '').toLowerCase();
  return SOURCES.some(entry => follows.includes(entry.id) && source.includes(entry.name.toLowerCase()));
}
