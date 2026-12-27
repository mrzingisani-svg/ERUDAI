import { escapeHtml as e } from '../shared/dom.js';
import { header } from './study-ui.js';
import { readJson, writeJson } from '../core/storage.js';
import { getLearner } from '../services/learner.js';
import { cleanLearnerText, containsPersonalData } from '../shared/validation.js';
import { notify } from '../components/notifications.js';

const KEY = 'erudaiSocial';

function learnerKey() {
  return getLearner()?.id || 'local';
}

function emptyState() {
  return { chat: [], posts: [], comments: {}, notes: [], liveJoined: false };
}

function loadSocial() {
  const all = readJson(KEY, {});
  const current = all[learnerKey()];
  return {
    ...emptyState(),
    ...(current && typeof current === 'object' ? current : {}),
    chat: Array.isArray(current?.chat) ? current.chat : [],
    posts: Array.isArray(current?.posts) ? current.posts : [],
    comments: current?.comments && typeof current.comments === 'object' ? current.comments : {},
    notes: Array.isArray(current?.notes) ? current.notes : []
  };
}

function saveSocial(state) {
  const all = readJson(KEY, {});
  all[learnerKey()] = state;
  writeJson(KEY, all);
}

function rejectPersonal(text, status) {
  if (!containsPersonalData(text)) return false;
  status.textContent = 'Remove personal details such as phone numbers, emails, ID numbers or addresses before posting.';
  return true;
}

function stamp() {
  return new Date().toLocaleString('en-ZA', { timeZone: 'Africa/Johannesburg', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
}

export function renderChat(view) {
  const state = loadSocial();
  view.innerHTML = `
    ${header('Chat', 'A study chat on this device. Ask about Grade 12 work or modern skills. Do not share personal details.')}
    <div class="study-shortcuts study-gap">
      <a class="study-shortcut" href="#/tutor"><strong>Tutor AI chat</strong><span>Ask a study question</span></a>
      <a class="study-shortcut" href="#/rooms"><strong>Private room chat</strong><span>Study rooms stay private</span></a>
    </div>
    <section class="dashboard-panel stack">
      <h2>Study chat</h2>
      <ul class="community-messages" id="chat-list">${state.chat.length ? state.chat.map(item => `<li><p>${e(item.text)}</p><p class="muted">${e(item.at)}</p></li>`).join('') : '<li class="muted">No messages yet.</li>'}</ul>
      <form id="chat-form" class="stack">
        <label>Message <input id="chat-input" maxlength="200" required autocomplete="off" placeholder="Study question or note"></label>
        <button class="primary-button" type="submit">Send</button>
        <p id="chat-status" role="status"></p>
      </form>
    </section>`;
  view.querySelector('#chat-form').addEventListener('submit', event => {
    event.preventDefault();
    const status = view.querySelector('#chat-status');
    const text = cleanLearnerText(view.querySelector('#chat-input').value, 200);
    if (!text) return;
    if (rejectPersonal(text, status)) return;
    const next = loadSocial();
    next.chat = [...next.chat, { text, at: stamp() }].slice(-40);
    saveSocial(next);
    renderChat(view);
  });
}

export function renderPosting(view) {
  const state = loadSocial();
  view.innerHTML = `
    ${header('Posting', 'Share a study post on this device. Posts must not include personal data. Private notes stay on the Private page.')}
    <form id="post-form" class="tool-card stack">
      <label>Study post <textarea id="post-input" rows="3" maxlength="280" required placeholder="A Grade 12 tip, skill note or question"></textarea></label>
      <button class="primary-button" type="submit">Post</button>
      <p id="post-status" role="status"></p>
    </form>
    <section class="dashboard-panel stack study-gap">
      <h2>Your posts</h2>
      <div id="post-list">${state.posts.length ? state.posts.map(post => `
        <article class="feature-card stack">
          <p>${e(post.text)}</p>
          <p class="muted">${e(post.at)}</p>
          <a class="outline-button" href="#/comments?post=${e(post.id)}">Open comments</a>
        </article>`).join('') : '<p class="muted">No posts yet.</p>'}</div>
    </section>`;
  view.querySelector('#post-form').addEventListener('submit', event => {
    event.preventDefault();
    const status = view.querySelector('#post-status');
    const text = cleanLearnerText(view.querySelector('#post-input').value, 280);
    if (!text) return;
    if (rejectPersonal(text, status)) return;
    const next = loadSocial();
    next.posts = [{ id: `p${Date.now()}`, text, at: stamp() }, ...next.posts].slice(0, 30);
    saveSocial(next);
    notify('Study post saved on this device.');
    renderPosting(view);
  });
}

export function renderComments(view) {
  const state = loadSocial();
  const requested = new URLSearchParams(location.hash.split('?')[1] || '').get('post');
  const post = state.posts.find(item => item.id === requested) || state.posts[0];
  if (!post) {
    view.innerHTML = `
      ${header('Comments', 'Comments sit under a study post. Write a post first. Do not include personal data.')}
      <p><a class="primary-button" href="#/posting">Write a post</a></p>`;
    return;
  }
  const comments = Array.isArray(state.comments[post.id]) ? state.comments[post.id] : [];
  view.innerHTML = `
    ${header('Comments', 'Add a comment to a study post. Keep comments useful and free of personal details.')}
    <article class="tool-card stack">
      <p class="chip">Post</p>
      <p>${e(post.text)}</p>
      <p class="muted">${e(post.at)}</p>
    </article>
    <ul class="community-messages study-gap" id="comment-list">${comments.length ? comments.map(item => `<li><p>${e(item.text)}</p><p class="muted">${e(item.at)}</p></li>`).join('') : '<li class="muted">No comments yet.</li>'}</ul>
    <form id="comment-form" class="tool-card stack">
      <label>Comment <input id="comment-input" maxlength="200" required autocomplete="off"></label>
      <button class="primary-button" type="submit">Add comment</button>
      <p id="comment-status" role="status"></p>
    </form>
    ${state.posts.length > 1 ? `<p class="study-gap"><a href="#/posting">Choose another post</a></p>` : ''}`;
  view.querySelector('#comment-form').addEventListener('submit', event => {
    event.preventDefault();
    const status = view.querySelector('#comment-status');
    const text = cleanLearnerText(view.querySelector('#comment-input').value, 200);
    if (!text) return;
    if (rejectPersonal(text, status)) return;
    const next = loadSocial();
    const list = Array.isArray(next.comments[post.id]) ? next.comments[post.id] : [];
    next.comments[post.id] = [...list, { text, at: stamp() }].slice(-40);
    saveSocial(next);
    location.hash = `#/comments?post=${post.id}`;
    renderComments(view);
  });
}

export function renderLive(view) {
  const state = loadSocial();
  view.innerHTML = `
    ${header('Live', 'Join a live study block. This is a timed study session on this device, with links to Tutor AI and private study rooms.')}
    <section class="hero-panel">
      <p class="hero-kicker">${state.liveJoined ? 'Live now' : 'Ready to start'}</p>
      <h1>${state.liveJoined ? 'You are in a live study block' : 'Start a live study block'}</h1>
      <p>Use 25 minutes for Grade 12 revision or a modern skill. Live here means a current study session, not a public video stream.</p>
      <div class="row">
        <button class="primary-button" id="live-join" type="button">${state.liveJoined ? 'Leave live block' : 'Join live'}</button>
        <a class="outline-button" href="#/tutor">Open Tutor AI</a>
        <a class="outline-button" href="#/rooms">Open private rooms</a>
      </div>
    </section>
    <div class="card-grid study-gap">
      <article class="feature-card"><h2>Grade 12 live revision</h2><p>Maths, Mathematical Literacy, Physics / Science, English and Afrikaans FAL.</p><a class="outline-button" href="#/papers">Open past papers</a></article>
      <article class="feature-card"><h2>Skills live practice</h2><p>Work through one modern skill while the live block is on.</p><a class="outline-button" href="#/skills">Open modern skills</a></article>
    </div>`;
  view.querySelector('#live-join').addEventListener('click', () => {
    const next = loadSocial();
    next.liveJoined = !next.liveJoined;
    saveSocial(next);
    notify(next.liveJoined ? 'Live study block started.' : 'Live study block ended.');
    renderLive(view);
  });
}

export function renderPrivate(view) {
  const state = loadSocial();
  view.innerHTML = `
    ${header('Private', 'Private notes stay on this device and do not appear in posting, comments or chat. Study rooms and family sharing also stay private.')}
    <div class="study-shortcuts study-gap">
      <a class="study-shortcut" href="#/rooms"><strong>Private study rooms</strong><span>Only people with the code can join</span></a>
      <a class="study-shortcut" href="#/family"><strong>Private family share</strong><span>You choose who sees progress</span></a>
      <a class="study-shortcut" href="#/profile"><strong>Private profile</strong><span>Account details stay with you</span></a>
    </div>
    <form id="private-form" class="tool-card stack">
      <label>Private note <textarea id="private-input" rows="3" maxlength="400" required placeholder="A note only you can see on this device"></textarea></label>
      <button class="primary-button" type="submit">Save private note</button>
      <p id="private-status" role="status"></p>
    </form>
    <section class="dashboard-panel stack study-gap">
      <h2>Your private notes</h2>
      <div>${state.notes.length ? state.notes.map(note => `<article class="feature-card"><p>${e(note.text)}</p><p class="muted">${e(note.at)}</p></article>`).join('') : '<p class="muted">No private notes yet.</p>'}</div>
    </section>`;
  view.querySelector('#private-form').addEventListener('submit', event => {
    event.preventDefault();
    const text = cleanLearnerText(view.querySelector('#private-input').value, 400);
    if (!text) return;
    const next = loadSocial();
    next.notes = [{ text, at: stamp() }, ...next.notes].slice(0, 40);
    saveSocial(next);
    notify('Private note saved on this device.');
    renderPrivate(view);
  });
}
