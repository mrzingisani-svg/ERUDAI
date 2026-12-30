import { escapeHtml } from '../shared/dom.js';

const DESTINATIONS = [
  { href: '#/study', title: 'Grade 12 lessons', keys: ['maths', 'math', 'science', 'english', 'afrikaans', 'lesson', 'study'] },
  { href: '#/tutor', title: 'Tutor AI', keys: ['tutor', 'explain', 'help', 'question'] },
  { href: '#/papers', title: 'Past papers', keys: ['paper', 'nsc', 'ncv', 'exam'] },
  { href: '#/skills', title: 'Modern skills', keys: ['skill', 'code', 'cv', 'money', 'job'] },
  { href: '#/bulletins', title: 'News bulletins', keys: ['news', 'headline', 'bulletin'] },
  { href: '/nexus/', title: 'Nexus Terminal Pro preview', keys: ['nexus', 'terminal', 'paper trading', 'risk calculator'] },
  { href: '#/markets', title: 'Market indicator', keys: ['market', 'rand', 'crypto', 'bitcoin', 'price'] },
  { href: '#/knowledge', title: 'Knowledge', keys: ['essay', 'knowledge', 'history'] },
  { href: '#/practice', title: 'Practice', keys: ['practice', 'quiz', 'question'] }
];

function header(title, lede) {
  return `<header class="page-header"><h1>${escapeHtml(title)}</h1><p class="lede">${escapeHtml(lede)}</p></header>`;
}

function matchDestination(query) {
  const text = String(query || '').toLowerCase();
  return DESTINATIONS.find(item => item.keys.some(key => text.includes(key))) || null;
}

export function renderAiNav(view) {
  view.innerHTML = `
    ${header('AI navigation', 'A local guide with an intelligence light. It points you to a MANCI AI page. It does not invent facts or prices.')}
    <section class="dashboard-panel stack ai-nav-panel">
      <div class="ai-nav-head">
        <span class="intel-light" aria-hidden="true"></span>
        <div>
          <p class="chip">Intelligence light</p>
          <h2>Where do you want to go?</h2>
        </div>
      </div>
      <form id="ai-nav-form" class="stack">
        <label>Ask for a page <input id="ai-nav-query" maxlength="80" placeholder="For example: Grade 12 maths, news, or bitcoin figures"></label>
        <button class="primary-button" type="submit">Find a page</button>
      </form>
      <p id="ai-nav-result" role="status"></p>
      <div class="study-shortcuts">
        ${DESTINATIONS.map(item => `<a class="study-shortcut" href="${escapeHtml(item.href)}"><strong>${escapeHtml(item.title)}</strong><span>Open this area</span></a>`).join('')}
      </div>
    </section>`;

  const form = view.querySelector('#ai-nav-form');
  form?.addEventListener('submit', event => {
    event.preventDefault();
    const query = view.querySelector('#ai-nav-query')?.value || '';
    const result = view.querySelector('#ai-nav-result');
    const match = matchDestination(query);
    if (!result) return;
    if (!query.trim()) {
      result.textContent = 'Type a short request first.';
      return;
    }
    if (!match) {
      result.innerHTML = 'No close page matched. Try Tutor AI, Grade 12 lessons, news or markets.';
      return;
    }
    result.innerHTML = `The intelligence light points to <a href="${escapeHtml(match.href)}">${escapeHtml(match.title)}</a>.`;
  });
}
