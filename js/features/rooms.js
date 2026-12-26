import { escapeHtml as e } from '../shared/dom.js';
import { api } from '../services/api.js';
import { isOffline } from '../services/learner.js';
import { studyModules } from '../data/modules.js';
import { roomPresets, roomStatuses, reportReasons } from '../data/rooms.js';
import { header, params, mountQuiz, initialDifficulty } from './study-ui.js';
import { updateProgress } from '../services/progress.js';
import { isLiteMode } from '../services/lite.js';
import { dateTime, errorText, copyCode } from './community-ui.js';

const moduleOptions = selected => studyModules.map(module =>
  `<option value="${e(module.id)}" ${module.id === selected ? 'selected' : ''}>${e(module.subject)} · ${e(module.title)}</option>`
).join('');

export function renderRooms(view) {
  const roomId = Number(params().get('room'));
  return Number.isInteger(roomId) && roomId > 0 ? renderRoom(view, roomId) : renderList(view);
}

function renderList(view) {
  let disposed = false;
  view.innerHTML = `
    ${header('Study rooms', 'Study the same lesson with learners you know. Rooms are private and only people with the room code can join.')}
    <div class="community">
      <div class="grid-2">
        <form class="tool-card stack" id="room-create">
          <h2>Create a room</h2>
          <label>Room name <input id="room-name" maxlength="50" required placeholder="Maths revision"></label>
          <label>Lesson <select id="room-new-module">${moduleOptions(studyModules[0].id)}</select></label>
          <div><button class="primary-button" type="submit">Create room</button></div>
        </form>
        <form class="tool-card stack" id="room-join">
          <h2>Join a room</h2>
          <label>Room code <input id="room-join-code" maxlength="20" required autocomplete="off" autocapitalize="characters"></label>
          <p class="muted">Join only rooms shared by people you know. Other members will see your first name.</p>
          <div><button class="outline-button" type="submit">Join room</button></div>
        </form>
      </div>
      <p id="rooms-status" role="status"></p>
      <section class="dashboard-panel stack study-gap">
        <h2>Your rooms</h2>
        <div id="rooms-list"><p class="muted">Loading…</p></div>
      </section>
    </div>`;
  const status = view.querySelector('#rooms-status');
  const list = view.querySelector('#rooms-list');

  const load = async () => {
    try {
      const { rooms } = await api('/api/rooms');
      if (disposed) return;
      list.innerHTML = rooms.length ? `<ul class="community-list">${rooms.map(room => `
        <li><div><strong>${e(room.name)}</strong><p class="muted">${e(studyModules.find(module => module.id === room.moduleId)?.title || '')} · ${e(room.members)} ${room.members === 1 ? 'learner' : 'learners'}</p></div>
        <a class="outline-button" href="#/rooms?room=${e(room.id)}">Open room</a></li>`).join('')}</ul>`
        : '<p class="muted">You have not joined a study room yet.</p>';
    } catch (error) {
      if (disposed) return;
      list.innerHTML = '<p class="muted">Connect to the internet to see your study rooms.</p>';
      status.textContent = errorText(error);
    }
  };

  const submit = (selector, action) => {
    const form = view.querySelector(selector);
    form.addEventListener('submit', async event => {
      event.preventDefault();
      const button = form.querySelector('button[type="submit"]');
      button.disabled = true;
      status.textContent = '';
      try {
        const result = await action();
        if (!disposed) location.hash = `#/rooms?room=${result.room.id}`;
      } catch (error) {
        if (!disposed) status.textContent = errorText(error);
      } finally {
        button.disabled = false;
      }
    });
  };
  submit('#room-create', () => api('/api/rooms', {
    method: 'POST',
    body: { name: view.querySelector('#room-name').value, moduleId: view.querySelector('#room-new-module').value }
  }));
  submit('#room-join', () => api('/api/rooms/join', {
    method: 'POST', body: { code: view.querySelector('#room-join-code').value }
  }));
  const reconnect = () => {
    if (!isOffline()) {
      status.textContent = '';
      load();
    }
  };
  load();
  window.addEventListener('online', reconnect);
  window.addEventListener('erudai-connection-changed', reconnect);
  return () => {
    disposed = true;
    window.removeEventListener('online', reconnect);
    window.removeEventListener('erudai-connection-changed', reconnect);
  };
}

function renderRoom(view, roomId) {
  let disposed = false;
  let current = null;
  let built = false;
  let loading = false;
  let version = 0;
  let ended = false;
  const base = `/api/rooms/${roomId}`;

  view.innerHTML = `<a class="back-link" href="#/rooms">← All study rooms</a><div class="community" id="room-content"><p role="status">Loading study room…</p></div><p id="room-status" role="status"></p>`;
  const content = view.querySelector('#room-content');
  const status = view.querySelector('#room-status');
  const $ = selector => content.querySelector(selector);

  function unavailable(error) {
    ended = true;
    content.innerHTML = `<section class="dashboard-panel stack"><h1>Study room unavailable</h1><p>${e(errorText(error))}</p><div><a class="outline-button" href="#/rooms">Back to study rooms</a></div></section>`;
  }

  function build(data) {
    built = true;
    const room = data.room;
    content.innerHTML = `
      ${header(room.name, 'Read the shared lesson, practise together and keep messages respectful.')}
      <div class="community-room">
        <div class="stack community-main">
          <section class="tool-card stack">
            <div class="row study-between"><h2>Shared lesson</h2><span class="chip" id="room-lock-state"></span></div>
            ${room.owner ? `<label>Choose a lesson for everyone <select id="room-module">${moduleOptions(room.moduleId)}</select></label>` : ''}
            <div id="room-lesson" class="stack"></div>
          </section>
          <section class="dashboard-panel stack">
            <h2>Room messages</h2>
            <p class="muted">Only members can read these messages. Do not share personal details. Messages are deleted after 7 days. Reporting a message hides it for everyone in the room.</p>
            <ul class="community-messages" id="room-messages" aria-live="polite"></ul>
            <form id="room-preset-form" class="community-inline">
              <label>Quick message <select id="room-preset">${roomPresets.map(item => `<option value="${e(item.id)}">${e(item.text)}</option>`).join('')}</select></label>
              <button class="outline-button" type="submit">Send quick message</button>
            </form>
            <form id="room-message-form" class="stack">
              <label>Write a study message <input id="room-message" maxlength="200" required autocomplete="off" placeholder="Up to 200 characters"></label>
              <div><button class="primary-button" type="submit">Send message</button></div>
            </form>
          </section>
        </div>
        <aside class="stack community-side">
          <section class="dashboard-panel stack">
            <h2>Room code</h2>
            <p class="community-code" id="room-code">${e(room.code)}</p>
            <div><button class="outline-button" type="button" id="room-copy">Copy code</button></div>
          </section>
          <section class="dashboard-panel stack">
            <h2>Learners in this room</h2>
            <ul class="community-list" id="room-members"></ul>
            <label>Your study status <select id="room-my-status">${roomStatuses.map(item => `<option value="${e(item.id)}">${e(item.text)}</option>`).join('')}</select></label>
          </section>
          <section class="dashboard-panel stack">
            <h2>Focus together</h2>
            <p id="room-focus" role="timer"></p>
            ${room.owner ? `<div class="row"><button class="outline-button" type="button" data-focus="10">Start 10 min</button><button class="outline-button" type="button" data-focus="25">Start 25 min</button><button class="ghost-button" type="button" data-focus="0">Stop timer</button></div>` : ''}
          </section>
          <section class="dashboard-panel stack">
            <h2>Room settings</h2>
            ${room.owner ? `<div><button class="outline-button" type="button" id="room-lock"></button></div><div><button class="ghost-button" type="button" id="room-close">Close room</button></div>`
              : '<div><button class="outline-button" type="button" id="room-leave">Leave room</button></div>'}
          </section>
        </aside>
      </div>`;

    $('#room-copy').addEventListener('click', () => copyCode(current.room.code, status));
    $('#room-module')?.addEventListener('change', event => act('', 'PUT', { moduleId: event.target.value }));
    $('#room-my-status').addEventListener('change', event => act('/status', 'PUT', { status: event.target.value }));
    $('#room-lock')?.addEventListener('click', () => act('', 'PUT', { locked: !current.room.locked }));
    content.querySelectorAll('[data-focus]').forEach(button => button.addEventListener('click', () => act('/focus', 'POST', { minutes: Number(button.dataset.focus) })));
    $('#room-close')?.addEventListener('click', () => {
      if (window.confirm('Close this room for everyone and delete its messages?')) exit('', 'DELETE');
    });
    $('#room-leave')?.addEventListener('click', () => exit('/leave', 'POST', {}));
    $('#room-preset-form').addEventListener('submit', event => {
      event.preventDefault();
      act('/messages', 'POST', { preset: $('#room-preset').value });
    });
    $('#room-message-form').addEventListener('submit', async event => {
      event.preventDefault();
      const input = $('#room-message');
      const text = input.value.trim();
      if (!text) return;
      const ok = await act('/messages', 'POST', { text });
      if (ok && !disposed) input.value = '';
    });
    $('#room-members').addEventListener('click', event => {
      const button = event.target.closest('[data-remove-member]');
      if (button && window.confirm('Remove this learner and prevent them from rejoining?')) {
        act('/remove', 'POST', { learnerId: Number(button.dataset.removeMember) });
      }
    });
    $('#room-messages').addEventListener('click', event => {
      const remove = event.target.closest('[data-remove-message]');
      if (remove) {
        act('/report', 'POST', { messageId: Number(remove.dataset.removeMessage), remove: true });
        return;
      }
      const report = event.target.closest('[data-report-message]');
      if (report) {
        const item = report.closest('li');
        const form = item.querySelector('form');
        form.hidden = !form.hidden;
      }
    });
    $('#room-messages').addEventListener('submit', event => {
      event.preventDefault();
      const form = event.target.closest('[data-report-form]');
      if (form) {
        form.hidden = true;
        act('/report', 'POST', {
          messageId: Number(form.dataset.reportForm),
          reason: form.querySelector('select').value
        });
      }
    });
  }

  function setHtml(node, html) {
    if (node.dataset.html === html) return;
    node.innerHTML = html;
    node.dataset.html = html;
  }

  function paintFocus() {
    if (!built || ended || !current) return;
    const remaining = Math.max(0, Math.ceil((current.room.focusEndsAt - Date.now()) / 1000));
    $('#room-focus').textContent = remaining
      ? `${Math.floor(remaining / 60)}:${String(remaining % 60).padStart(2, '0')} remaining`
      : current.room.focusEndsAt ? 'Focus session finished.' : 'No focus session is running.';
  }

  function paint(data) {
    if (disposed || ended) return;
    const previous = current;
    current = data;
    if (!built) build(data);
    const room = data.room;
    $('#room-lock-state').textContent = room.locked ? 'Locked to new learners' : 'Open with room code';
    if ($('#room-lock')) $('#room-lock').textContent = room.locked ? 'Unlock room' : 'Lock room';
    if ($('#room-module')) $('#room-module').value = room.moduleId;

    if (!previous || previous.room.moduleId !== room.moduleId) {
      const module = studyModules.find(item => item.id === room.moduleId) || studyModules[0];
      $('#room-lesson').innerHTML = `
        <p class="chip">${e(module.subject)}</p>
        <h3>${e(module.title)}</h3>
        <p>${e(module.text)}</p>
        <ul>${module.summary.map(item => `<li>${e(item)}</li>`).join('')}</ul>
        <div><button class="primary-button" type="button" id="room-quiz-start">Practise this lesson</button></div>
        <div id="room-quiz"></div>`;
      $('#room-quiz-start').addEventListener('click', () => {
        mountQuiz($('#room-quiz'), {
          questions: module.quiz,
          topic: { id: `module:${module.id}`, title: module.title, subject: module.subject },
          difficulty: initialDifficulty(),
          onFinish: result => {
            updateProgress(p => {
              const old = p.learning.modules[module.id] || {};
              const percent = Math.round(100 * result.correct / result.total);
              p.learning.modules[module.id] = {
                ...old, completed: Boolean(old.completed || result.passed),
                attempts: (old.attempts || 0) + 1,
                best: Math.max(old.best || 0, percent), updatedAt: Date.now()
              };
            });
          }
        });
      });
    }

    setHtml($('#room-members'), data.members.map(member => `
      <li><div><strong>${e(member.name)}${member.self ? ' (you)' : ''}</strong>
      <p class="muted">${member.active ? 'Active now' : 'Away'} · ${e(roomStatuses.find(item => item.id === member.status)?.text || 'Reading')}${member.owner ? ' · Room creator' : ''}</p></div>
      ${room.owner && !member.self ? `<button class="ghost-button" type="button" data-remove-member="${e(member.id)}">Remove</button>` : ''}</li>`).join(''));
    const self = data.members.find(member => member.self);
    if (self) $('#room-my-status').value = self.status;

    const messages = $('#room-messages');
    // Keep an open report form until the learner finishes or cancels it.
    const reporting = [...messages.querySelectorAll('form')].some(form => !form.hidden);
    if (!reporting) {
      setHtml(messages, data.messages.length ? data.messages.map(message => `
        <li><div class="row study-between"><strong>${e(message.name)}${message.self ? ' (you)' : ''}</strong><span class="muted">${e(dateTime(message.createdAt))}</span></div>
        <p>${e(message.body)}</p>
        <div class="row">
          ${!message.self ? `<button class="ghost-button" type="button" data-report-message="${e(message.id)}">Report</button>` : ''}
          ${message.self || room.owner ? `<button class="ghost-button" type="button" data-remove-message="${e(message.id)}">Delete</button>` : ''}
        </div>
        <form class="community-inline" data-report-form="${e(message.id)}" hidden>
          <label>Reason <select>${reportReasons.map(reason => `<option value="${e(reason.id)}">${e(reason.text)}</option>`).join('')}</select></label>
          <button class="outline-button" type="submit">Report and hide</button>
        </form></li>`).join('') : '<li class="muted">No messages yet.</li>');
    }
    paintFocus();
  }

  async function act(path, method, body) {
    version += 1;
    try {
      const data = await api(`${base}${path}`, { method, body });
      version += 1;
      if (!disposed) {
        status.textContent = '';
        paint(data);
      }
      return true;
    } catch (error) {
      if (!disposed) {
        if (error.status === 404) unavailable(error);
        else status.textContent = errorText(error);
      }
      return false;
    }
  }

  async function exit(path, method, body) {
    try {
      await api(`${base}${path}`, { method, body });
      if (!disposed) location.hash = '#/rooms';
    } catch (error) {
      if (!disposed) status.textContent = errorText(error);
    }
  }

  async function refresh() {
    if (disposed || ended || loading) return;
    if (navigator.onLine === false) {
      status.textContent = 'You are offline. The room will update when you reconnect.';
      return;
    }
    loading = true;
    const started = version;
    try {
      const data = await api(base);
      if (!disposed && started === version) {
        if (status.dataset.connection === 'lost') status.textContent = '';
        status.dataset.connection = '';
        paint(data);
      }
    } catch (error) {
      if (!disposed) {
        if (error.status === 404) unavailable(error);
        else {
          status.textContent = errorText(error);
          status.dataset.connection = 'lost';
        }
      }
    } finally {
      loading = false;
    }
  }

  refresh();
  const poll = setInterval(() => {
    if (document.visibilityState === 'visible') refresh();
  }, isLiteMode() ? 15000 : 5000);
  const clock = setInterval(paintFocus, 1000);
  window.addEventListener('online', refresh);
  return () => {
    disposed = true;
    clearInterval(poll);
    clearInterval(clock);
    window.removeEventListener('online', refresh);
  };
}
