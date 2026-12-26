import { loginLearner, registerLearner } from '../services/learner.js';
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
  gate.hidden = false;
  const showLogin = (message = '') => {
    gate.innerHTML = `
      <form class="auth-card stack" id="login-form">
        ${authLogo()}
        <p class="hero-kicker">Learner sign-in</p>
        <h1>Sign in to your ErudAI account</h1>
        <p>Your account and study progress are saved on the ErudAI server.</p>
        <label>Username <input id="login-username" maxlength="32" required autocomplete="username"></label>
        <label>Password <input id="login-password" type="password" maxlength="72" required autocomplete="current-password"></label>
        <button class="primary-button" type="submit">Sign in</button>
        <button class="outline-button" id="show-register" type="button">Start learning for free</button>
        <p id="auth-status" role="status">${message}</p>
      </form>`;
    gate.querySelector('#show-register').addEventListener('click', () => showRegister());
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
  const showRegister = () => {
    gate.innerHTML = `
      <form class="auth-card stack" id="register-form">
        ${authLogo()}
        <p class="hero-kicker">Free to start</p>
        <h1>Create your free ErudAI account</h1>
        <p>Choose a username and password. Your name, grade and progress stay with this account.</p>
        <label>Full name <input id="register-name" maxlength="80" required autocomplete="name"></label>
        <label>Username <input id="register-username" maxlength="32" required autocomplete="username"></label>
        <label>Password <input id="register-password" type="password" minlength="8" maxlength="72" required autocomplete="new-password"></label>
        <label>Grade
          <select id="register-grade" required>
            <option value="10">Grade 10</option>
            <option value="11">Grade 11</option>
            <option value="12">Grade 12</option>
          </select>
        </label>
        <details>
          <summary>Optional details</summary>
          <div class="stack">
            <label>School, optional <input id="register-school" maxlength="80"></label>
            <label>Province, optional <input id="register-province" maxlength="40"></label>
          </div>
        </details>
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
          grade: gate.querySelector('#register-grade').value,
          school: gate.querySelector('#register-school').value,
          province: gate.querySelector('#register-province').value
        });
        gate.hidden = true;
        history.replaceState(null, '', '#/welcome');
        onReady();
      } catch (error) {
        status.textContent = error.message;
      }
    });
  };
  showLogin();
}
