const feeds = [
  { id:'bbc-world', name:'BBC World', home:'https://www.bbc.com/news/world', url:'https://feeds.bbci.co.uk/news/world/rss.xml' },
  { id:'guardian-world', name:'The Guardian World', home:'https://www.theguardian.com/world', url:'https://www.theguardian.com/world/rss' },
  { id:'guardian-tech', name:'The Guardian Technology', home:'https://www.theguardian.com/technology', url:'https://www.theguardian.com/technology/rss' },
  { id: 'bbc-africa', name: 'BBC Africa', home: 'https://www.bbc.com/news/world/africa', url: 'https://feeds.bbci.co.uk/news/world/africa/rss.xml' },
  { id: 'bbc-business', name: 'BBC Business', home: 'https://www.bbc.com/news/business', url: 'https://feeds.bbci.co.uk/news/business/rss.xml' },
  { id: 'guardian-business', name: 'The Guardian Business', home: 'https://www.theguardian.com/business', url: 'https://www.theguardian.com/business/rss' },
  { id: 'moneyweb', name: 'Moneyweb', home: 'https://www.moneyweb.co.za/', url: 'https://www.moneyweb.co.za/feed/' },
  { id: 'groundup', name: 'GroundUp', home: 'https://groundup.org.za/', url: 'https://groundup.org.za/sitenews/rss/' }
];
function decode(value: string) {
  return value.replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
    .replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCodePoint(Math.min(parseInt(n, 16), 0x10ffff)))
    .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Math.min(Number(n), 0x10ffff)))
    .replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&apos;/g, "'")
    .replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();
}
function tag(block: string, name: string) {
  const match = block.match(new RegExp('<' + name + '[^>]*>([\\s\\S]*?)</' + name + '>', 'i'));
  return match ? decode(match[1]) : '';
}
function httpsUrl(value: string) {
  try { const u = new URL(value); return u.protocol === 'https:' ? u.href : ''; } catch { return ''; }
}
function parse(xml: string, feed: typeof feeds[number]) {
  return xml.split(/<item[\s>]/i).slice(1, 11).flatMap(block => {
    const title = tag(block, 'title').slice(0, 240);
    const url = httpsUrl(tag(block, 'link') || tag(block, 'guid'));
    const published = tag(block, 'pubDate') || tag(block, 'dc:date');
    if (!title || !url || !Number.isFinite(Date.parse(published))) return [];
    const image = block.match(/<(?:media:thumbnail|media:content|enclosure)[^>]*\burl=["']([^"']+)["']/i);
    return [{ title, url, published, source: feed.name, sourceId: feed.id, sourceUrl: feed.home,
      image: image ? httpsUrl(decode(image[1])) : '' }];
  });
}
let cached: { at: number; payload: any } | null = null;
export async function loadNews() {
  if (cached && Date.now() - cached.at < 300000) return cached.payload;
  const results = await Promise.allSettled(feeds.map(async feed => {
    const r = await fetch(feed.url, { signal: AbortSignal.timeout(9000), headers: { Accept: 'application/rss+xml, application/xml, text/xml' } });
    if (!r.ok) throw new Error('Feed unavailable');
    return parse((await r.text()).slice(0, 1500000), feed);
  }));
  const items = results.flatMap(r => r.status === 'fulfilled' ? r.value : [])
    .sort((a, b) => Date.parse(b.published) - Date.parse(a.published));
  const seen = new Set<string>();
  const unique = items.filter(item => { const key = item.title.toLowerCase(); if (seen.has(key)) return false; seen.add(key); return true; }).slice(0, 25);
  if (!unique.length && cached) return { ...cached.payload, stale: true, notice: 'Live feeds are unavailable. Showing the last published headlines.' };
  const payload = {
    live: unique.length > 0, sample: false, fetchedAt: new Date().toISOString(), items: unique,
    sources: feeds.map(f => ({ name: f.name, url: f.home })),
    notice: unique.length ? 'Published headlines from the sources shown. Refreshes every five minutes.' : 'Live news feeds are temporarily unavailable.'
  };
  if (unique.length) cached = { at: Date.now(), payload };
  return payload;
}
