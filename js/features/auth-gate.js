import { loginLearner, registerLearner, startLocalLearner } from '../services/learner.js';
import { logoMarkup } from '../components/logo.js';

function authLogo() {
  return `<div class="auth-brand"><div class="auth-logo" aria-hidden="true">${logoMarkup()}</div><p class="brand-name auth-wordmark"><span class="brand-word">MANCI</span><span class="brand-split" aria-hidden="true"></span><span class="brand-ai">AI</span></p><p class="auth-tagline">Built for work, learning, and life.</p></div>`;
}

export function mountAuthGate(onReady) {
  const gate = document.getElementById('auth-gate');
  if (!gate) {
    onReady();
    return;
  }
  gate.hidden = false;
  const showLogin = (message = '') => {
    gate.innerHTML = `
      <form class="auth-card stack" id="login-form">
        ${authLogo()}
        <p class="hero-kicker">Learner and parent sign-in</p>
        <h1>Sign in to your MANCI AI account</h1>
        <p>Your account and study progress are saved on the MANCI AI server.</p>
        <label>Username <input id="login-username" maxlength="32" required autocomplete="username"></label>
        <label>Password <input id="login-password" type="password" maxlength="72" required autocomplete="current-password"></label>
        <button class="primary-button" type="submit">Sign in</button>
        <button class="outline-button" id="show-register" type="button">Start learning for free</button>
        <button class="ghost-button" id="show-parent-register" type="button">Create a parent account</button>
        <button class="ghost-button" id="continue-local" type="button">Continue offline / local mode</button>
        <p id="auth-status" role="status">${message}</p>
      </form>`;
    gate.querySelector('#show-register').addEventListener('click', () => showRegister());
    gate.querySelector('#show-parent-register').addEventListener('click', () => showRegister(true));
    gate.querySelector('#continue-local').addEventListener('click', () => {
      startLocalLearner();
      gate.hidden = true;
      onReady();
    });
    gate.querySelector('#login-form').addEventListener('submit', async event => {
      event.preventDefault();
      const status = gate.querySelector('#auth-status');
      try {
        await loginLearner({
          username: gate.querySelector('#login-username').value,
          password: gate.querySelector('#login-password').value
        });
        gate.hidden = true;
        onReady();
      } catch (error) {
        status.textContent = error.message;
      }
    });
  };
  const showRegister = (isParent = false) => {
    gate.innerHTML = `
      <form class="auth-card stack" id="register-form">
        ${authLogo()}
        <p class="hero-kicker">Free to start</p>
        <h1>${isParent ? 'Create a parent account' : 'Create your free MANCI AI account'}</h1>
        <p>${isParent ? 'Use your own account to follow a learner who invites you.' : 'Choose a username and password. Your name, grade and progress stay with this account.'}</p>
        <label>Full name <input id="register-name" maxlength="80" required autocomplete="name"></label>
        <label>Username <input id="register-username" maxlength="32" required autocomplete="username"></label>
        <label>Password <input id="register-password" type="password" minlength="8" maxlength="72" required autocomplete="new-password"></label>
        ${isParent ? '' : `<label>Grade
          <select id="register-grade" required>
            <option value="12" selected>Grade 12</option>
          </select>
        </label>
        <details>
          <summary>Optional details</summary>
          <div class="stack">
            <label>School, optional <input id="register-school" maxlength="80"></label>
            <label>Province, optional <input id="register-province" maxlength="40"></label>
          </div>
        </details>`}
        <button class="primary-button" type="submit">Create free account</button>
        <button class="outline-button" id="show-login" type="button">I already have an account</button>
        <p id="auth-status" role="status"></p>
      </form>`;
    gate.querySelector('#show-login').addEventListener('click', () => showLogin());
    gate.querySelector('#register-form').addEventListener('submit', async event => {
      event.preventDefault();
      const status = gate.querySelector('#auth-status');
      try {
        await registerLearner({
          name: gate.querySelector('#register-name').value,
          username: gate.querySelector('#register-username').value,
          password: gate.querySelector('#register-password').value,
          grade: isParent ? '' : gate.querySelector('#register-grade').value,
          school: isParent ? '' : gate.querySelector('#register-school').value,
          province: isParent ? '' : gate.querySelector('#register-province').value,
          ...(isParent ? { role: 'parent' } : {})
        });
        gate.hidden = true;
        history.replaceState(null, '', isParent ? '#/family' : '#/welcome');
        onReady();
      } catch (error) {
        status.textContent = error.message;
      }
    });
  };
  showLogin();
}
