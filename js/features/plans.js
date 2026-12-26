import { escapeHtml as e } from '../shared/dom.js';
import { plans, requiredPlan } from '../data/plans.js';
import { currentPlan, currentPlanStatus, refreshPlan, switchPlan, hasFeature } from '../services/plans.js';
import { getSnapshot } from '../services/progress.js';
import { header } from './study-ui.js';
import { isOffline, getLearner } from '../services/learner.js';

export function lockedMarkup(feature, title) {
  const required = requiredPlan(feature);
  return `<section class="dashboard-panel stack locked-feature" data-locked="${e(feature)}">
    <span class="chip">${e(required.name)}</span>
    <h2>${e(title)}</h2>
    <p>This feature is included in ${e(required.name)}${required.id === 'career' ? '' : ' and higher plans'}. Your free lessons, flashcards, quizzes and offline study remain available.</p>
    <div class="row"><a class="primary-button" href="#/plans">Compare plans</a></div>
  </section>`;
}

export function premiumLinks() {
  const items = [
    ['revision', 'Revision sheets', 'Download summaries, flashcards and answers.'],
    ['exam', 'Timed practice exam', 'Take a mixed quiz under time pressure.'],
    ['analytics', 'Subject report', 'See accuracy and activity for each subject.'],
    ['career', 'Career preparation', 'Build a CV, plan a career and practise interviews.']
  ];
  return `<div class="card-grid">${items.map(([id, title, description]) => `
    <article class="feature-card stack">
      <span class="chip">${hasFeature(id) ? 'Included in your plan' : e(requiredPlan(id).name)}</span>
      <h3>${e(title)}</h3><p class="muted">${e(description)}</p>
      <a class="outline-button" href="#/premium?feature=${id}">${hasFeature(id) ? 'Open' : 'View access'}</a>
    </article>`).join('')}</div>`;
}

export function renderPlans(view) {
  let disposed = false;
  let switching = false;
  const paint = (message = '') => {
    if (disposed) return;
    const status = currentPlanStatus();
    const active = currentPlan();
    const decks = getSnapshot().progress.learning.decks.length;
    view.innerHTML = `
      ${header('Plans', 'Choose how you want to study. Core lessons, flashcards, quizzes and offline study are free.')}
      <section class="dashboard-panel stack" id="current-plan">
        <div class="row study-between"><h2>Current plan: ${e(active.name)}</h2><span class="chip">Demo plan</span></div>
        <p><strong>Checkout is not live.</strong> No payments are collected. You can switch plans here to preview each tier.</p>
        <p class="muted">${status.usage ? `${status.usage.count} of ${active.aiDaily} live AI requests used today · ` : ''}${decks} of ${active.decks} saved study sets</p>
        <p id="plan-status" role="status">${e(message)}</p>
      </section>
      <div class="plan-grid study-gap">
        ${plans.map(plan => `<article class="feature-card stack plan-card ${plan.id === active.id ? 'is-current' : ''}" data-plan="${plan.id}">
          <h2>${e(plan.name)}</h2>
          ${plan.price
            ? '<p class="plan-price plan-price-offer">Free for a limited time</p>'
            : '<p class="plan-price">R0</p>'}
          <p class="muted">${e(plan.summary)}</p>
          <ul>${plan.includes.map(item => `<li>${e(item)}</li>`).join('')}</ul>
          <button class="${plan.id === active.id ? 'outline-button' : 'primary-button'}" type="button" data-switch-plan="${plan.id}"
            ${plan.id === active.id || !status.canSwitch || isOffline() ? 'disabled' : ''}>
            ${plan.id === active.id ? 'Current plan' : `Preview ${e(plan.name)}`}
          </button>
        </article>`).join('')}
      </div>
      <p class="muted study-gap">Student Pass, Pro and Career are free for a limited time. Switching to a lower plan keeps your existing study sets.${isOffline() ? ' Connect to the internet to switch plans.' : ''}</p>
      <section class="study-gap"><h2>Extra study tools</h2>${premiumLinks()}</section>`;

    view.querySelectorAll('[data-switch-plan]').forEach(button => button.addEventListener('click', async () => {
      const target = button.dataset.switchPlan;
      switching = true;
      view.querySelectorAll('[data-switch-plan]').forEach(item => { item.disabled = true; });
      try {
        await switchPlan(target);
        paint(`Switched to ${currentPlan().name} for preview. No payment was taken.`);
      } catch (error) {
        paint(error.message);
      }
    }));
  };
  paint();
  const before = JSON.stringify(currentPlanStatus());
  refreshPlan().then(() => {
    if (disposed || switching || JSON.stringify(currentPlanStatus()) === before) return;
    paint();
  });
  return () => { disposed = true; };
}

export function renderAd(route) {
  const slot = document.getElementById('ad-slot');
  if (!slot) return;
  const allowed = ['overview', 'knowledge', 'academy', 'careers', 'resources', 'progress'].includes(route);
  if (!allowed || !currentPlan().ads || isOffline() || getLearner()?.role === 'parent') {
    slot.hidden = true;
    slot.innerHTML = '';
    return;
  }
  slot.hidden = false;
  slot.innerHTML = `<aside class="placeholder-ad" aria-label="Advertisement placeholder">
    <div><span class="ad-label">Advertisement · Placeholder</span>
    <p>This space shows where a free-tier ad would appear.</p></div>
    <a href="#/plans">Study without ads</a>
  </aside>`;
}
