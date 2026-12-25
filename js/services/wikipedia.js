import { cleanLearnerText } from '../shared/validation.js';

const SEARCH_URL = 'https://en.wikipedia.org/w/rest.php/v1/search/title';
const SUMMARY_URL = 'https://en.wikipedia.org/api/rest_v1/page/summary/';

function wikiUrl(title) {
  return `https://en.wikipedia.org/wiki/${encodeURIComponent(title.replaceAll(' ', '_'))}`;
}

export async function searchWikipedia(query, { signal } = {}) {
  const q = cleanLearnerText(query, 120);
  if (!q) return [];
  const url = `${SEARCH_URL}?q=${encodeURIComponent(q)}&limit=6`;
  const response = await fetch(url, { signal, headers: { Accept: 'application/json' } });
  if (!response.ok) throw new Error('Wikipedia search is unavailable right now.');
  const payload = await response.json();
  return (payload.pages || []).map(page => ({
    title: page.title,
    description: page.description || page.excerpt || '',
    url: wikiUrl(page.title)
  }));
}

export async function fetchWikipediaSummary(title, { signal } = {}) {
  const cleanTitle = cleanLearnerText(title, 180);
  if (!cleanTitle) throw new Error('Choose an article title.');
  const response = await fetch(`${SUMMARY_URL}${encodeURIComponent(cleanTitle)}`, {
    signal,
    headers: { Accept: 'application/json' }
  });
  if (response.status === 404) throw new Error('No Wikipedia summary was found for that title.');
  if (!response.ok) throw new Error('Wikipedia is unavailable right now.');
  const payload = await response.json();
  const thumb = payload.thumbnail?.source;
  const safeThumb = typeof thumb === 'string' && /^https:\/\/upload\.wikimedia\.org\//.test(thumb) ? thumb : '';
  return {
    title: payload.title || cleanTitle,
    extract: payload.extract || 'No summary text was returned.',
    url: payload.content_urls?.desktop?.page || wikiUrl(cleanTitle),
    thumbnail: safeThumb
  };
}
