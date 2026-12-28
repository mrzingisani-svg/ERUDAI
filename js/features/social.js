import { escapeHtml as e } from '../shared/dom.js';
import { header } from './study-ui.js';
import { readJson, writeJson } from '../core/storage.js';
import { getLearner } from '../services/learner.js';
import { cleanLearnerText, containsPersonalData } from '../shared/validation.js';
import { notify } from '../components/notifications.js';
import { api } from '../services/api.js';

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

function stamp(value) {
  const date = value ? new Date(value) : new Date();
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleString('en-ZA', { timeZone: 'Africa/Johannesburg', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
}

const EMOJI = ['👍', '❤️', '😂', '😮', '😢', '🔥', '👏', '✅'];

function statusLabel(status) {
  if (status === 'read') return 'Read';
  if (status === 'delivered') return 'Delivered';
  if (status === 'sent') return 'Sent';
  return '';
}

function attachmentMarkup(item) {
  const file = item.attachment;
  if (!file?.url) return '';
  if (String(file.mime || '').startsWith('image/')) {
    return `<a class="chat-attach-image" href="${e(file.url)}" target="_blank" rel="noopener noreferrer"><img src="${e(file.url)}" alt="${e(file.name || 'Attachment')}"></a>`;
  }
  return `<a class="chat-attach-file" href="${e(file.url)}" target="_blank" rel="noopener noreferrer">${e(file.name || 'File')}</a>`;
}

function reactionMarkup(item) {
  const reactions = Array.isArray(item.reactions) ? item.reactions : [];
  const chips = reactions.map(entry => `<button class="chat-react${entry.mine ? ' mine' : ''}" type="button" data-react="${e(item.id)}" data-emoji="${e(entry.emoji)}">${e(entry.emoji)} ${e(String(entry.count))}</button>`).join('');
  return `<div class="chat-reactions">${chips}<button class="ghost-button chat-react-open" type="button" data-react-open="${e(item.id)}" aria-label="Add reaction">☺</button></div>`;
}

function chatBubble(item) {
  const reply = item.replyTo
    ? `<button class="chat-reply-quote" type="button" data-jump="${e(item.replyTo.id)}"><strong>${e(item.replyTo.name || 'Reply')}</strong><span>${e(item.replyTo.text)}</span></button>`
    : '';
  const mine = item.self ? ' mine' : '';
  const ai = item.kind === 'ai' ? ' ai' : '';
  const pinned = item.pinned ? ' pinned' : '';
  return `<li class="chat-bubble${mine}${ai}${pinned}" id="chat-${e(item.id || '')}" data-id="${e(item.id || '')}">
    <p class="chat-author">${e(item.name || 'Learner')}${item.pinned ? ' · Pinned' : ''}</p>
    ${reply}
    ${item.text ? `<p>${e(item.text)}</p>` : ''}
    ${attachmentMarkup(item)}
    ${reactionMarkup(item)}
    <div class="chat-meta">
      <time datetime="${e(item.createdAt || '')}">${e(stamp(item.createdAt || item.at))}${item.self && item.status ? ` · ${e(statusLabel(item.status))}` : ''}</time>
      <span class="chat-actions">
        <button class="ghost-button chat-reply" type="button" data-reply="${e(item.id || '')}">Reply</button>
        <button class="ghost-button chat-pin" type="button" data-pin="${e(item.id || '')}">${item.pinned ? 'Unpin' : 'Pin'}</button>
      </span>
    </div>
  </li>`;
}

function channelButtons(channels, active) {
  const groups = [
    ['channel', 'Channels'],
    ['group', 'Groups'],
    ['dm', 'Direct']
  ];
  return groups.map(([kind, label]) => {
    const items = (channels || []).filter(channel => (channel.kind || 'channel') === kind);
    if (!items.length) return '';
    return `<p class="chat-group-label">${label}</p>${items.map(channel => `
    <button class="chat-channel${channel.id === active ? ' active' : ''}" type="button" data-channel="${e(channel.id)}">
      <strong>${e(channel.name)}</strong>
      <span>${e(channel.topic || '')}</span>
      ${channel.unread ? `<em class="chat-unread">${e(String(channel.unread))}</em>` : ''}
    </button>`).join('')}`;
  }).join('');
}

export function renderChat(view) {
  const learner = getLearner();
  view.innerHTML = `
    ${header('Chat', 'Live study chat for signed-in learners. Use channels, group rooms and direct messages. Reply, react, pin, search and attach a study file. Do not share personal details.')}
    <div class="chat-layout">
      <aside class="chat-sidebar">
        <div class="chat-sidebar-tools">
          <label class="visually-hidden" for="chat-search">Search messages</label>
          <input id="chat-search" type="search" maxlength="80" placeholder="Search messages">
          <button class="outline-button" id="chat-new-group" type="button">New group</button>
          <button class="outline-button" id="chat-new-dm" type="button">New message</button>
        </div>
        <div class="chat-channels" id="chat-channels" aria-label="Chat channels"></div>
        <div class="chat-search-results" id="chat-search-results" hidden></div>
        <form class="chat-create" id="chat-group-form" hidden>
          <label>Group name <input id="chat-group-name" maxlength="40" required></label>
          <label>Add usernames <input id="chat-group-members" placeholder="username, username"></label>
          <button class="primary-button" type="submit">Create group</button>
        </form>
        <form class="chat-create" id="chat-dm-form" hidden>
          <label>Learner username <input id="chat-dm-user" maxlength="32" required></label>
          <button class="primary-button" type="submit">Open direct message</button>
        </form>
      </aside>
      <section class="chat-shell">
        <div class="chat-live-bar">
          <div>
            <p id="chat-channel-title">Study hall</p>
            <p class="muted" id="chat-channel-topic">Grade 12 work and modern skills</p>
          </div>
          <p class="muted" id="chat-connection">Connecting…</p>
        </div>
        <div class="chat-pins" id="chat-pins" hidden></div>
        <div class="chat-thread" id="chat-list"><p class="muted chat-empty">Loading messages…</p></div>
        <form id="chat-form" class="chat-composer">
          <div class="chat-reply-bar" id="chat-reply-bar" hidden>
            <div>
              <strong>Replying</strong>
              <p id="chat-reply-text"></p>
            </div>
            <button class="ghost-button" id="chat-reply-cancel" type="button">Cancel</button>
          </div>
          <p class="muted" id="chat-file-name" hidden></p>
          <div class="chat-send-box">
            <label class="chat-attach" title="Attach a file">
              <span class="visually-hidden">Attach a file</span>
              <input id="chat-file" type="file" accept="image/jpeg,image/png,image/webp,image/gif,application/pdf,text/plain,text/markdown">
              +
            </label>
            <label class="visually-hidden" for="chat-input">Message</label>
            <textarea id="chat-input" rows="1" maxlength="280" autocomplete="off" placeholder="Write a study message or /ai question"></textarea>
            <button class="primary-button" type="submit">Send</button>
          </div>
          <p id="chat-status" role="status"></p>
        </form>
      </section>
    </div>`;

  let channel = 'general';
  let messages = [];
  let channels = [];
  let pinned = [];
  let replyTo = null;
  let pendingFile = null;
  let socket = null;
  let pollTimer = 0;
  let reconnectTimer = 0;
  let closed = false;
  let retryMs = 1000;
  const input = view.querySelector('#chat-input');
  const replyBar = view.querySelector('#chat-reply-bar');
  const replyText = view.querySelector('#chat-reply-text');
  const thread = view.querySelector('#chat-list');
  const status = view.querySelector('#chat-status');
  const connection = view.querySelector('#chat-connection');
  const fileName = view.querySelector('#chat-file-name');

  const paintChannels = () => {
    const box = view.querySelector('#chat-channels');
    if (box) box.innerHTML = channelButtons(channels, channel);
    const current = channels.find(item => item.id === channel);
    const title = view.querySelector('#chat-channel-title');
    const topic = view.querySelector('#chat-channel-topic');
    if (title) title.textContent = current?.name || 'Study hall';
    if (topic) topic.textContent = current?.topic || '';
  };

  const paintPins = () => {
    const box = view.querySelector('#chat-pins');
    if (!box) return;
    if (!pinned.length) {
      box.hidden = true;
      box.innerHTML = '';
      return;
    }
    box.hidden = false;
    box.innerHTML = pinned.map(item => `<button class="chat-pin-chip" type="button" data-jump="${e(item.id)}"><strong>Pinned</strong> ${e(item.text || item.attachment?.name || 'Message')}</button>`).join('');
    box.querySelectorAll('[data-jump]').forEach(button => {
      button.addEventListener('click', () => {
        view.querySelector(`#chat-${CSS.escape(button.dataset.jump)}`)?.scrollIntoView({ block: 'center' });
      });
    });
  };

  const paintMessages = () => {
    if (!thread) return;
    thread.innerHTML = messages.length
      ? `<ol class="chat-bubbles">${messages.map(chatBubble).join('')}</ol>`
      : '<p class="muted chat-empty">No messages yet. Send a study note to start.</p>';
    thread.scrollTo?.(0, thread.scrollHeight);
    bindMessageActions();
    paintPins();
  };

  const setReply = item => {
    replyTo = item;
    if (!replyBar || !replyText) return;
    replyBar.hidden = !item;
    replyText.textContent = item ? item.text : '';
    input?.focus();
  };

  const upsertMessage = item => {
    const index = messages.findIndex(entry => String(entry.id) === String(item.id));
    const next = { ...item, self: item.kind !== 'ai' && (item.self || item.name === (learner?.name || '').split(' ')[0]) };
    if (index >= 0) messages[index] = { ...messages[index], ...next };
    else messages.push(next);
    messages.sort((a, b) => Number(a.id) - Number(b.id));
  };

  const bindMessageActions = () => {
    view.querySelectorAll('[data-reply]').forEach(button => {
      button.addEventListener('click', () => {
        const item = messages.find(entry => String(entry.id) === String(button.dataset.reply));
        if (item) setReply({ id: item.id, text: item.text || item.attachment?.name || 'Attachment', name: item.name });
      });
    });
    view.querySelectorAll('[data-jump]').forEach(button => {
      button.addEventListener('click', () => {
        view.querySelector(`#chat-${CSS.escape(button.dataset.jump)}`)?.scrollIntoView({ block: 'center' });
      });
    });
    view.querySelectorAll('[data-react]').forEach(button => {
      button.addEventListener('click', () => react(button.dataset.react, button.dataset.emoji));
    });
    view.querySelectorAll('[data-react-open]').forEach(button => {
      button.addEventListener('click', () => {
        const existing = button.parentElement.querySelector('.chat-emoji-row');
        if (existing) {
          existing.remove();
          return;
        }
        const row = document.createElement('div');
        row.className = 'chat-emoji-row';
        row.innerHTML = EMOJI.map(emoji => `<button type="button" data-react="${e(button.dataset.reactOpen)}" data-emoji="${emoji}">${emoji}</button>`).join('');
        button.parentElement.append(row);
        row.querySelectorAll('[data-react]').forEach(choice => {
          choice.addEventListener('click', () => react(choice.dataset.react, choice.dataset.emoji));
        });
      });
    });
    view.querySelectorAll('[data-pin]').forEach(button => {
      button.addEventListener('click', () => pinMessage(button.dataset.pin));
    });
  };

  const mergeMessages = incoming => {
    for (const item of incoming || []) upsertMessage(item);
    paintMessages();
  };

  const applyPayload = data => {
    if (Array.isArray(data.messages)) messages = data.messages;
    if (Array.isArray(data.channels)) channels = data.channels;
    if (Array.isArray(data.pins)) pinned = data.pins;
    paintChannels();
    paintMessages();
  };

  const loadChannel = async () => {
    const data = await api(`/api/chat/${channel}`);
    applyPayload(data);
  };

  const react = async (messageId, emoji) => {
    try {
      if (socket?.readyState === WebSocket.OPEN) socket.send(JSON.stringify({ type: 'react', channel, messageId, emoji }));
      else {
        const data = await api(`/api/chat/${channel}/react`, { method: 'POST', body: { messageId, emoji } });
        if (data.message) upsertMessage(data.message);
        paintMessages();
      }
    } catch (error) {
      status.textContent = error.message;
    }
  };

  const pinMessage = async messageId => {
    const item = messages.find(entry => String(entry.id) === String(messageId));
    const action = item?.pinned ? 'unpin' : 'pin';
    try {
      if (socket?.readyState === WebSocket.OPEN) socket.send(JSON.stringify({ type: action, channel, messageId }));
      else {
        const data = await api(`/api/chat/${channel}/${action}`, { method: 'POST', body: { messageId } });
        applyPayload({ ...data, messages });
        if (data.message) upsertMessage(data.message);
        if (Array.isArray(data.pins)) pinned = data.pins;
        paintMessages();
      }
    } catch (error) {
      status.textContent = error.message;
    }
  };

  const connect = () => {
    if (closed) return;
    const protocol = location.protocol === 'https:' ? 'wss' : 'ws';
    try {
      socket = new WebSocket(`${protocol}://${location.host}/api/chat/ws`);
    } catch {
      socket = null;
    }
    if (!socket) {
      connection.textContent = 'Live socket unavailable. Refreshing messages.';
      return;
    }
    socket.addEventListener('open', () => {
      retryMs = 1000;
      connection.textContent = 'Live';
      socket.send(JSON.stringify({ type: 'join', channel }));
    });
    socket.addEventListener('message', event => {
      let payload;
      try { payload = JSON.parse(event.data); } catch { return; }
      if (payload.channels) {
        channels = payload.channels;
        paintChannels();
      }
      if (payload.type === 'channels') return;
      if (payload.type === 'history' && payload.channel === channel) {
        messages = Array.isArray(payload.messages) ? payload.messages : [];
        if (Array.isArray(payload.pins)) pinned = payload.pins;
        paintMessages();
      }
      if ((payload.type === 'message' || payload.type === 'update') && payload.message?.channel === channel) {
        mergeMessages([payload.message]);
      }
      if (payload.type === 'pin' && payload.channel === channel) {
        if (payload.message) upsertMessage(payload.message);
        if (Array.isArray(payload.pins)) pinned = payload.pins;
        paintMessages();
      }
      if (payload.type === 'error') status.textContent = payload.error || 'Chat could not send that message.';
    });
    socket.addEventListener('close', () => {
      if (closed) return;
      connection.textContent = 'Reconnecting…';
      reconnectTimer = window.setTimeout(connect, retryMs);
      retryMs = Math.min(retryMs * 2, 15_000);
    });
  };

  view.querySelector('#chat-channels')?.addEventListener('click', async event => {
    const button = event.target.closest('[data-channel]');
    if (!button) return;
    channel = button.dataset.channel;
    messages = [];
    setReply(null);
    paintChannels();
    try {
      await loadChannel();
      if (socket?.readyState === WebSocket.OPEN) socket.send(JSON.stringify({ type: 'join', channel }));
    } catch (error) {
      status.textContent = error.message;
    }
  });

  view.querySelector('#chat-reply-cancel')?.addEventListener('click', () => setReply(null));

  view.querySelector('#chat-file')?.addEventListener('change', async event => {
    const file = event.target.files?.[0];
    pendingFile = null;
    if (fileName) {
      fileName.hidden = true;
      fileName.textContent = '';
    }
    if (!file) return;
    if (file.size > 512_000) {
      status.textContent = 'Use a file of 512 KB or smaller.';
      event.target.value = '';
      return;
    }
    const data = await new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result || ''));
      reader.onerror = () => reject(new Error('That file could not be read.'));
      reader.readAsDataURL(file);
    });
    pendingFile = { name: file.name, mime: file.type || 'text/plain', data };
    if (fileName) {
      fileName.hidden = false;
      fileName.textContent = `Attached: ${file.name}`;
    }
  });

  view.querySelector('#chat-search')?.addEventListener('input', async event => {
    const box = view.querySelector('#chat-search-results');
    const q = event.target.value.trim();
    if (!box) return;
    if (q.length < 2) {
      box.hidden = true;
      box.innerHTML = '';
      return;
    }
    try {
      const data = await api(`/api/chat/search?q=${encodeURIComponent(q)}&channel=${encodeURIComponent(channel)}`);
      const hits = Array.isArray(data.messages) ? data.messages : [];
      box.hidden = false;
      box.innerHTML = hits.length
        ? hits.map(item => `<button class="chat-search-hit" type="button" data-channel="${e(item.channel)}" data-jump="${e(item.id)}"><strong>${e(item.name)}</strong> ${e(item.text)}</button>`).join('')
        : '<p class="muted">No matching messages.</p>';
      box.querySelectorAll('[data-jump]').forEach(button => {
        button.addEventListener('click', async () => {
          if (button.dataset.channel && button.dataset.channel !== channel) {
            channel = button.dataset.channel;
            await loadChannel();
            if (socket?.readyState === WebSocket.OPEN) socket.send(JSON.stringify({ type: 'join', channel }));
          }
          view.querySelector(`#chat-${CSS.escape(button.dataset.jump)}`)?.scrollIntoView({ block: 'center' });
        });
      });
    } catch (error) {
      box.hidden = false;
      box.innerHTML = `<p class="muted">${e(error.message)}</p>`;
    }
  });

  view.querySelector('#chat-new-group')?.addEventListener('click', () => {
    const form = view.querySelector('#chat-group-form');
    if (form) form.hidden = !form.hidden;
  });
  view.querySelector('#chat-new-dm')?.addEventListener('click', () => {
    const form = view.querySelector('#chat-dm-form');
    if (form) form.hidden = !form.hidden;
  });
  view.querySelector('#chat-group-form')?.addEventListener('submit', async event => {
    event.preventDefault();
    const name = cleanLearnerText(view.querySelector('#chat-group-name').value, 40);
    const members = view.querySelector('#chat-group-members').value.split(',').map(item => item.trim()).filter(Boolean);
    if (!name) return;
    try {
      const data = await api('/api/chat/groups', { method: 'POST', body: { name, members } });
      channels = Array.isArray(data.channels) ? data.channels : channels;
      channel = data.channel?.id || channel;
      paintChannels();
      await loadChannel();
      if (socket?.readyState === WebSocket.OPEN) socket.send(JSON.stringify({ type: 'join', channel }));
      event.target.hidden = true;
      event.target.reset();
    } catch (error) {
      status.textContent = error.message;
    }
  });
  view.querySelector('#chat-dm-form')?.addEventListener('submit', async event => {
    event.preventDefault();
    const username = view.querySelector('#chat-dm-user').value.trim();
    if (!username) return;
    try {
      const data = await api('/api/chat/dms', { method: 'POST', body: { username } });
      channels = Array.isArray(data.channels) ? data.channels : channels;
      channel = data.channel?.id || channel;
      paintChannels();
      await loadChannel();
      if (socket?.readyState === WebSocket.OPEN) socket.send(JSON.stringify({ type: 'join', channel }));
      event.target.hidden = true;
      event.target.reset();
    } catch (error) {
      status.textContent = error.message;
    }
  });

  view.querySelector('#chat-form').addEventListener('submit', async event => {
    event.preventDefault();
    const text = cleanLearnerText(input.value, 280);
    if (!text && !pendingFile) return;
    if (text && rejectPersonal(text, status)) return;
    status.textContent = '';
    const body = { text, replyTo: replyTo?.id || null, attachment: pendingFile };
    try {
      if (socket?.readyState === WebSocket.OPEN && !pendingFile) {
        socket.send(JSON.stringify({ type: 'send', channel, ...body }));
      } else {
        const data = await api(`/api/chat/${channel}`, { method: 'POST', body, timeout: 20000 });
        applyPayload(data);
      }
      input.value = '';
      pendingFile = null;
      const fileInput = view.querySelector('#chat-file');
      if (fileInput) fileInput.value = '';
      if (fileName) {
        fileName.hidden = true;
        fileName.textContent = '';
      }
      setReply(null);
    } catch (error) {
      status.textContent = error.message;
    }
  });

  loadChannel().catch(error => {
    status.textContent = error.message;
    thread.innerHTML = '<p class="muted chat-empty">Chat could not load. Sign in and try again.</p>';
  });
  connect();
  pollTimer = window.setInterval(() => {
    if (closed || socket?.readyState === WebSocket.OPEN) return;
    loadChannel().catch(() => {});
  }, 4000);

  return () => {
    closed = true;
    window.clearInterval(pollTimer);
    window.clearTimeout(reconnectTimer);
    socket?.close();
  };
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
          <p class="muted">${e(stamp(post.at) || post.at)}</p>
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
