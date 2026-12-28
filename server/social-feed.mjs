import { createHash } from 'node:crypto';
import { curatedSocialPosts } from '../js/data/social-posts.js';
import { followCatalog, readFollows, sourceMatchesFollow } from './follows.mjs';
import { loadBulletins } from './public-feeds.mjs';

const KINDS = new Set(['like', 'bookmark', 'share']);

function postIdForHeadline(item) {
  return `live-${createHash('sha1').update(`${item.source}|${item.url}|${item.title}`).digest('hex').slice(0, 16)}`;
}

function roleForSource(sourceId, sources) {
  const source = sources.find(item => item.id === sourceId);
  if (source?.kind === 'educator') return 'educator';
  if (source?.kind === 'market') return 'trader';
  return 'creator';
}

function platformForSource(sourceId, sources) {
  const source = sources.find(item => item.id === sourceId);
  if (source?.kind === 'educator') return 'study';
  if (source?.kind === 'market') return 'markets';
  return 'news';
}

function counts(db, postId) {
  const rows = db.prepare('SELECT kind, COUNT(*) AS n FROM social_actions WHERE post_id = ? GROUP BY kind').all(postId);
  const next = { likes: 0, bookmarks: 0, shares: 0 };
  for (const row of rows) {
    if (row.kind === 'like') next.likes = Number(row.n);
    if (row.kind === 'bookmark') next.bookmarks = Number(row.n);
    if (row.kind === 'share') next.shares = Number(row.n);
  }
  return next;
}

function mine(db, learnerId, postId) {
  const rows = db.prepare('SELECT kind FROM social_actions WHERE learner_id = ? AND post_id = ?').all(learnerId, postId);
  return {
    liked: rows.some(row => row.kind === 'like'),
    bookmarked: rows.some(row => row.kind === 'bookmark'),
    shared: rows.some(row => row.kind === 'share')
  };
}

function decorate(db, learnerId, post) {
  return { ...post, ...counts(db, post.id), ...mine(db, learnerId, post.id) };
}

export async function buildSocialFeed(db, learnerId, { publicFetch = fetch, redis = null, geminiApiKey } = {}) {
  const sources = followCatalog();
  const follows = readFollows(db, learnerId);
  const bulletins = await loadBulletins(publicFetch, { redis, geminiApiKey });
  const live = (bulletins.items || []).filter(item => !item.sample).map(item => {
    const sourceId = item.sourceId || sources.find(entry => entry.name === item.source)?.id || '';
    return {
      id: postIdForHeadline(item),
      creatorId: sourceId,
      creator: item.source,
      role: roleForSource(sourceId, sources),
      platform: platformForSource(sourceId, sources),
      curated: false,
      live: true,
      text: item.title,
      url: item.url,
      linkLabel: 'Open publisher report',
      media: item.image || '',
      published: item.published || '',
      sourceUrl: item.sourceUrl || ''
    };
  });
  const curated = curatedSocialPosts.map(item => ({ ...item, live: false, published: '', sourceUrl: item.url }));
  const posts = [...live, ...curated].map(post => decorate(db, learnerId, post));
  return {
    live: Boolean(bulletins.live && live.length),
    notice: live.length
      ? 'Live cards are public publisher headlines. Curated cards are labelled study or source pointers. MANCI AI does not scrape private social accounts or claim official platform verification.'
      : 'Live publisher headlines are unavailable. Showing labelled curated study and source cards only. MANCI AI does not invent social posts.',
    follows,
    sources,
    posts
  };
}

export function toggleSocialAction(db, learnerId, postId, kind) {
  const id = String(postId || '').slice(0, 80);
  if (!id || !KINDS.has(kind)) {
    const error = new Error('Choose a post action.');
    error.status = 400;
    throw error;
  }
  const existing = db.prepare('SELECT 1 FROM social_actions WHERE learner_id = ? AND post_id = ? AND kind = ?').get(learnerId, id, kind);
  if (kind === 'share') {
    db.prepare('INSERT OR IGNORE INTO social_actions (learner_id, post_id, kind, created_at) VALUES (?, ?, ?, ?)').run(learnerId, id, kind, Date.now());
  } else if (existing) {
    db.prepare('DELETE FROM social_actions WHERE learner_id = ? AND post_id = ? AND kind = ?').run(learnerId, id, kind);
  } else {
    db.prepare('INSERT INTO social_actions (learner_id, post_id, kind, created_at) VALUES (?, ?, ?, ?)').run(learnerId, id, kind, Date.now());
  }
  return { id, ...counts(db, id), ...mine(db, learnerId, id) };
}

export function feedMatchesFollow(post, follows, sources) {
  if (!follows?.length) return false;
  if (post.creatorId && follows.includes(post.creatorId)) return true;
  return sourceMatchesFollow({ sourceId: post.creatorId, source: post.creator }, follows);
}
