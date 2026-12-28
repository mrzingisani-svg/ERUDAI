import { escapeHtml as e } from '../shared/dom.js';
import { header } from './study-ui.js';
import { api } from '../services/api.js';
import { notify } from '../components/notifications.js';

const PLATFORMS = [
  ['all', 'All'],
  ['news', 'News'],
  ['markets', 'Markets'],
  ['study', 'Study'],
  ['following', 'Following'],
  ['saved', 'Bookmarks']
];

const ROLES = [
  ['all', 'Everyone'],
  ['creator', 'Creators'],
  ['educator', 'Educators'],
  ['trader', 'Market sources']
];

function safeMedia(url) {
  return /^https:\/\//i.test(String(url || '')) ? String(url) : '';
}

function postCard(post) {
  const media = safeMedia(post.media);
  const external = /^https?:\/\//i.test(post.url || '');
  return `<article class="social-card" data-post="${e(post.id)}">
    <div class="social-card-head">
      <div>
        <strong>${e(post.creator)}</strong>
        <p class="muted">${e(post.role)} · ${post.live ? 'Live public headline' : 'Curated card'}</p>
      </div>
      <span class="platform-badge">${e(post.platform)}</span>
    </div>
    ${media ? `<img class="social-media" src="${e(media)}" alt="" referrerpolicy="no-referrer">` : ''}
    <p>${e(post.text)}</p>
    <p><a href="${e(post.url)}" ${external ? 'target="_blank" rel="noopener noreferrer"' : ''}>${e(post.linkLabel || 'Open link')}</a></p>
    <div class="social-actions">
      <button class="ghost-button${post.liked ? ' active' : ''}" type="button" data-action="like" data-id="${e(post.id)}">${post.liked ? 'Liked' : 'Like'} · ${e(String(post.likes || 0))}</button>
      <button class="ghost-button${post.bookmarked ? ' active' : ''}" type="button" data-action="bookmark" data-id="${e(post.id)}">${post.bookmarked ? 'Saved' : 'Bookmark'}</button>
      <button class="ghost-button" type="button" data-action="share" data-id="${e(post.id)}" data-url="${e(post.url)}">Share · ${e(String(post.shares || 0))}</button>
    </div>
  </article>`;
}

export function renderSocialFeed(view) {
  view.innerHTML = `
    ${header('Social posts', 'Browse public publisher headlines and labelled curated study cards from creators, educators and market sources. Follows use your Markets Following list. MANCI AI does not scrape private accounts, invent live posts, or claim official platform verification.')}
    <div class="social-toolbar">
      <div class="news-filters" id="social-platforms"></div>
      <div class="news-filters" id="social-roles"></div>
    </div>
    <p class="muted" id="social-notice">Loading posts…</p>
    <section class="social-feed" id="social-feed"></section>`;

  let cancelled = false;
  let platform = 'all';
  let role = 'all';
  let feed = { posts: [], follows: [], notice: '' };

  const visible = () => (feed.posts || []).filter(post => {
    if (platform === 'following' && !(feed.follows || []).includes(post.creatorId)) return false;
    if (platform === 'saved' && !post.bookmarked) return false;
    if (platform !== 'all' && platform !== 'following' && platform !== 'saved' && post.platform !== platform) return false;
    if (role !== 'all' && post.role !== role) return false;
    return true;
  });

  const paintFilters = () => {
    const platforms = view.querySelector('#social-platforms');
    const roles = view.querySelector('#social-roles');
    if (platforms) {
      platforms.innerHTML = PLATFORMS.map(([id, label]) => `<button class="news-filter${platform === id ? ' active' : ''}" type="button" data-platform="${id}">${label}</button>`).join('');
    }
    if (roles) {
      roles.innerHTML = ROLES.map(([id, label]) => `<button class="news-filter${role === id ? ' active' : ''}" type="button" data-role="${id}">${label}</button>`).join('');
    }
  };

  const paint = () => {
    paintFilters();
    const notice = view.querySelector('#social-notice');
    const box = view.querySelector('#social-feed');
    if (notice) notice.textContent = feed.notice || '';
    if (!box) return;
    const posts = visible();
    box.innerHTML = posts.length ? posts.map(postCard).join('') : '<p class="muted">No posts match this filter. Follow a source on Markets, or choose All.</p>';
    box.querySelectorAll('.social-media').forEach(img => {
      img.addEventListener('error', () => img.remove());
    });
  };

  const load = async () => {
    feed = await api('/api/social/feed');
    if (!cancelled) paint();
  };

  view.addEventListener('click', async event => {
    const platformButton = event.target.closest('[data-platform]');
    if (platformButton) {
      platform = platformButton.dataset.platform;
      paint();
      return;
    }
    const roleButton = event.target.closest('[data-role]');
    if (roleButton) {
      role = roleButton.dataset.role;
      paint();
      return;
    }
    const action = event.target.closest('[data-action]');
    if (!action) return;
    try {
      if (action.dataset.action === 'share') {
        const url = action.dataset.url || location.href;
        try {
          if (navigator.share) await navigator.share({ title: 'MANCI AI post', url });
          else if (navigator.clipboard?.writeText) {
            await navigator.clipboard.writeText(url);
            notify('Link copied.');
          } else {
            notify('Share this link from the post.');
          }
        } catch {
          notify('Share this link from the post.');
        }
      }
      const result = await api('/api/social/action', { method: 'POST', body: { postId: action.dataset.id, kind: action.dataset.action } });
      feed.posts = (feed.posts || []).map(post => post.id === result.id ? { ...post, ...result } : post);
      paint();
    } catch (error) {
      notify(error.message);
    }
  });

  load().catch(error => {
    const notice = view.querySelector('#social-notice');
    if (notice) notice.textContent = error.message;
  });

  return () => { cancelled = true; };
}
