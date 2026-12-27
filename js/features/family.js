import { escapeHtml as e } from '../shared/dom.js';
import { api } from '../services/api.js';
import { getLearner } from '../services/learner.js';
import { header } from './study-ui.js';
import { dateTime, errorText, copyCode } from './community-ui.js';

function summaryMarkup(data) {
  return `
    <section class="stack study-gap" id="parent-summary">
      <div class="row study-between">
        <h2>${e(data.learner.name)} · Grade ${e(data.learner.grade)}</h2>
        <span class="chip">Read only</span>
      </div>
      <p class="muted">${data.updatedAt ? `Last synced ${e(dateTime(data.updatedAt))} (SAST).` : 'No study progress has synced yet.'} Offline study appears here after the learner reconnects.</p>
      <div class="study-stats">
        <div class="dashboard-panel"><p>Total XP</p><p class="stat-value">${e(data.xp)}</p></div>
        <div class="dashboard-panel"><p>Current streak</p><p class="stat-value">${e(data.streak.current)} <small>${data.streak.current === 1 ? 'day' : 'days'}</small></p></div>
        <div class="dashboard-panel"><p>Short lessons done</p><p class="stat-value">${data.completedModules.length}<small> / ${e(data.totalModules)}</small></p></div>
      </div>
      <div class="grid-2">
        <section class="dashboard-panel stack">
          <h3>Goals</h3>
          <p>Today: ${e(data.dailyGoal.today)} of ${e(data.dailyGoal.target)} XP</p>
          <progress max="${e(data.dailyGoal.target)}" value="${Math.min(data.dailyGoal.today, data.dailyGoal.target)}" aria-label="Daily goal"></progress>
          ${data.goals.length ? `<ul>${data.goals.map(goal => `<li>${e(goal)}</li>`).join('')}</ul>` : '<p class="muted">No learning goals saved yet.</p>'}
          ${data.weeklyPlan.length ? `<h3>Weekly plan</h3><ul>${data.weeklyPlan.map(item => `<li><strong>${e(item.day)}</strong> · ${e(item.subject)} · ${e(item.session)}</li>`).join('')}</ul>` : ''}
        </section>
        <section class="dashboard-panel stack">
          <h3>Recent study</h3>
          ${data.recent.length ? `<ul class="community-list">${data.recent.map(item => `<li><div><strong>${e(item.title)}</strong><p class="muted">${e(dateTime(item.at))}</p></div>${item.points ? `<span>+${e(item.points)} XP</span>` : ''}</li>`).join('')}</ul>` : '<p class="muted">No recent study activity yet.</p>'}
        </section>
      </div>
      <section class="dashboard-panel stack">
        <h3>Last 7 days</h3>
        <dl class="activity-list">${data.week.map(day => `<div><dt>${e(new Date(`${day.day}T12:00:00Z`).toLocaleDateString('en-ZA', { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'UTC' }))}</dt><dd>${e(day.activities)} activities · ${e(day.xp)} XP</dd></div>`).join('')}</dl>
        <p class="muted">Longest streak: ${e(data.streak.longest)} days · Focus sessions: ${e(data.focusSessions)}</p>
      </section>
      <section class="dashboard-panel stack">
        <h3>Courses and lessons</h3>
        <ul class="community-list">${data.courses.map(course => `<li><div><strong>${e(course.title)}</strong><p class="muted">${e(course.completed)} of ${e(course.total)} lessons completed${course.score ? ` · Quiz ${e(course.score)}` : ''}</p></div><span class="chip">${course.passed ? 'Passed' : 'In progress'}</span></li>`).join('')}</ul>
        ${data.completedModules.length ? `<h3>Completed short lessons</h3><ul>${data.completedModules.map(title => `<li>${e(title)}</li>`).join('')}</ul>` : ''}
        ${data.topics.length ? `<h3>Practice by topic</h3><ul>${data.topics.map(topic => `<li>${e(topic.title)}: ${e(topic.correct)} of ${e(topic.attempts)} correct</li>`).join('')}</ul>` : ''}
      </section>
      ${data.certificates.length ? `<section class="dashboard-panel stack"><h3>MANCI AI completion certificates</h3><ul>${data.certificates.map(cert => `<li>${e(cert.title)} · ${e(cert.id)}</li>`).join('')}</ul><p class="muted">${e(data.certificates[0].notice)}</p></section>` : ''}
    </section>`;
}

export function renderFamily(view) {
  let disposed = false;
  let selected = null;
  let invitation = null;
  let busy = false;
  const isParent = getLearner()?.role === 'parent';

  view.innerHTML = `
    ${header(isParent ? 'Parent dashboard' : 'Share with a parent', isParent
      ? 'Follow the study progress of learners who have invited you.'
      : 'Choose whether a parent or guardian can see your study progress.')}
    <div class="community" id="family-content"><p role="status">Loading…</p></div>
    <p id="family-status" role="status"></p>`;
  const content = view.querySelector('#family-content');
  const status = view.querySelector('#family-status');

  async function load(message = '') {
    try {
      const data = await api('/api/family');
      if (disposed) return;
      if (isParent) {
        if (!data.learners.some(learner => learner.id === selected)) selected = data.learners[0]?.id ?? null;
        let summary = null;
        if (selected !== null) summary = await api(`/api/family/${selected}`);
        if (disposed) return;
        const linkForm = `
            <p>Ask your learner to open <strong>Share with a parent</strong> in their account and create an invitation code.</p>
            <form id="family-link" class="community-inline">
              <label>Invitation code <input id="family-code" required maxlength="20" autocomplete="off" autocapitalize="characters"></label>
              <button class="primary-button" type="submit">Link learner</button>
            </form>`;
        content.innerHTML = `
          ${data.learners.length ? `
            <section class="dashboard-panel stack study-gap">
              <h2>Linked learners</h2>
              <div class="row">${data.learners.map(learner => `<button type="button" class="${learner.id === selected ? 'primary-button' : 'outline-button'}" data-family-select="${learner.id}" aria-pressed="${learner.id === selected}">${e(learner.name)}</button>`).join('')}</div>
              <div class="row"><button class="outline-button" type="button" id="family-refresh">Refresh progress</button><button class="ghost-button" type="button" data-family-remove="${selected}">Unlink this learner</button></div>
            </section>`               : `<section class="tool-card stack"><h2>Link a learner</h2>${linkForm}<p class="muted">No learners are linked yet.</p></section>`}
          ${summary ? summaryMarkup(summary) : ''}
          ${data.learners.length ? `<details class="dashboard-panel study-gap"><summary>Link another learner</summary><div class="stack study-gap">${linkForm}</div></details>` : ''}`;
      } else {
        content.innerHTML = `
          <section class="tool-card stack">
            <h2>Invite a parent or guardian</h2>
            <p>A linked parent can see your progress, streaks, goals, weekly plan, recent study activity and certificates. They cannot see your password, private tutor chats, notes or CV, and they cannot change your progress.</p>
            <form id="family-invite" class="stack">
              <label class="community-check"><input type="checkbox" id="family-consent" required><span>I agree to share this study progress with the parent who uses my code.</span></label>
              <div><button class="primary-button" type="submit">${data.inviteExpiresAt ? 'Create a new invitation code' : 'Create invitation code'}</button></div>
            </form>
            ${invitation ? `<div class="community-code-box"><p>Give this code only to your parent or guardian.</p><p class="community-code" id="family-invite-code">${e(invitation.code)}</p><p class="muted">One use only. Expires ${e(dateTime(invitation.expiresAt))} (SAST).</p><div class="row"><button class="outline-button" type="button" id="family-copy">Copy code</button><button class="ghost-button" type="button" id="family-cancel">Cancel invitation</button></div></div>`
              : data.inviteExpiresAt ? `<p class="muted">An invitation is active until ${e(dateTime(data.inviteExpiresAt))} (SAST). Creating a new code replaces it.</p><div><button class="ghost-button" type="button" id="family-cancel">Cancel invitation</button></div>` : ''}
          </section>
          <section class="dashboard-panel stack study-gap">
            <h2>Parents with access</h2>
            ${data.parents.length ? `<ul class="community-list">${data.parents.map(parent => `<li><div><strong>${e(parent.name)}</strong><p class="muted">${e(parent.username)} · Linked ${e(dateTime(parent.linkedAt))}</p></div><button class="outline-button" type="button" data-family-remove="${parent.id}">Remove access</button></li>`).join('')}</ul>` : '<p class="muted">No parent has access to your progress.</p>'}
          </section>`;
      }
      status.textContent = message;
      bind();
    } catch (error) {
      if (disposed) return;
      content.innerHTML = `<section class="dashboard-panel stack"><p>Your family sharing information could not be loaded.</p><div><button class="outline-button" type="button" id="family-retry">Try again</button></div></section>`;
      status.textContent = errorText(error);
      content.querySelector('#family-retry').addEventListener('click', () => load());
    }
  }

  async function run(action) {
    if (busy) return;
    busy = true;
    status.textContent = '';
    try {
      await action();
    } catch (error) {
      if (!disposed) status.textContent = errorText(error);
    } finally {
      busy = false;
    }
  }

  function bind() {
    content.querySelector('#family-link')?.addEventListener('submit', event => {
      event.preventDefault();
      run(async () => {
        const result = await api('/api/family/link', { method: 'POST', body: { code: content.querySelector('#family-code').value } });
        selected = result.learnerId;
        await load('Learner linked.');
      });
    });
    content.querySelector('#family-invite')?.addEventListener('submit', event => {
      event.preventDefault();
      run(async () => {
        invitation = await api('/api/family/invite', { method: 'POST', body: { consent: content.querySelector('#family-consent').checked } });
        await load();
      });
    });
    content.querySelector('#family-copy')?.addEventListener('click', () => copyCode(invitation.code, status));
    content.querySelector('#family-cancel')?.addEventListener('click', () => run(async () => {
      await api('/api/family/invite', { method: 'DELETE' });
      invitation = null;
      await load('Invitation cancelled.');
    }));
    content.querySelectorAll('[data-family-select]').forEach(button => button.addEventListener('click', () => run(async () => {
      selected = Number(button.dataset.familySelect);
      await load();
    })));
    content.querySelector('#family-refresh')?.addEventListener('click', () => run(() => load()));
    content.querySelectorAll('[data-family-remove]').forEach(button => button.addEventListener('click', () => {
      if (!window.confirm('Remove this parent link?')) return;
      run(async () => {
        await api(`/api/family/${Number(button.dataset.familyRemove)}`, { method: 'DELETE' });
        await load('Access removed.');
      });
    }));
  }

  load();
  const refresh = () => {
    if (isParent && !busy && document.visibilityState === 'visible' && navigator.onLine !== false) {
      // Preserve a code the parent is typing.
      if (content.querySelector('#family-code')?.value) return;
      load();
    }
  };
  const timer = isParent ? setInterval(refresh, 60000) : 0;
  const reconnect = () => {
    if (content.querySelector('#family-retry') && !busy) load();
    else refresh();
  };
  window.addEventListener('online', reconnect);
  window.addEventListener('erudai-connection-changed', reconnect);
  return () => {
    disposed = true;
    clearInterval(timer);
    window.removeEventListener('online', reconnect);
    window.removeEventListener('erudai-connection-changed', reconnect);
  };
}
