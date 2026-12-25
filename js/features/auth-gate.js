import { getLearner, isLearnerUnlocked, saveLearner, unlockLearner } from '../services/learner.js';
import { escapeHtml } from '../shared/dom.js';
import { logoMarkup } from '../components/logo.js';

function authLogo() {
  return `<div class="auth-logo" aria-hidden="true">${logoMarkup()}</div>`;
}

export function mountAuthGate(onReady) {
  const gate = document.getElementById('auth-gate');
  if (!gate) {
    onReady();
    return;
  }
  const learner = getLearner();
  if (learner && isLearnerUnlocked()) {
    gate.hidden = true;
    onReady();
    return;
  }
  gate.hidden = false;
  if (learner) {
    gate.innerHTML = `
      <form class="auth-card stack" id="unlock-form">
        ${authLogo()}
        <p class="hero-kicker">Welcome back</p>
        <h1>${escapeHtml(learner.name)}</h1>
        <p>Enter the PIN saved on this device to open your ErudAI progress.</p>
        <label>PIN <input id="unlock-pin" inputmode="numeric" maxlength="8" required></label>
        <button class="primary-button" type="submit">Continue</button>
        <p id="auth-status" role="status"></p>
      </form>`;
    gate.querySelector('#unlock-form').addEventListener('submit', async event => {
      event.preventDefault();
      try {
        await unlockLearner(gate.querySelector('#unlock-pin').value);
        gate.hidden = true;
        onReady();
      } catch (error) {
        gate.querySelector('#auth-status').textContent = error.message;
      }
    });
    return;
  }
  gate.innerHTML = `
    <form class="auth-card stack" id="login-form">
      ${authLogo()}
      <p class="hero-kicker">Learner sign-in</p>
      <h1>Save your details on this device</h1>
      <p>ErudAI does not create an online account. Your name, grade and progress stay in this browser.</p>
      <label>Full name <input id="login-name" maxlength="80" required autocomplete="name"></label>
      <label>Grade
        <select id="login-grade" required>
          <option value="10">Grade 10</option>
          <option value="11">Grade 11</option>
          <option value="12">Grade 12</option>
        </select>
      </label>
      <label>School, optional <input id="login-school" maxlength="80"></label>
      <label>Province, optional <input id="login-province" maxlength="40"></label>
      <label>PIN, optional <input id="login-pin" inputmode="numeric" maxlength="8" placeholder="4 to 8 digits"></label>
      <button class="primary-button" type="submit">Start learning</button>
      <p id="auth-status" role="status"></p>
    </form>`;
  gate.querySelector('#login-form').addEventListener('submit', async event => {
    event.preventDefault();
    try {
      await saveLearner({
        name: gate.querySelector('#login-name').value,
        grade: gate.querySelector('#login-grade').value,
        school: gate.querySelector('#login-school').value,
        province: gate.querySelector('#login-province').value,
        pin: gate.querySelector('#login-pin').value
      });
      gate.hidden = true;
      onReady();
    } catch (error) {
      gate.querySelector('#auth-status').textContent = error.message;
    }
  });
}
