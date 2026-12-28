import { readJson } from '../core/storage.js';
import { renderFamily } from './family.js';
import { renderRooms } from './rooms.js';
import { renderCertificates } from './certificates.js';
import { renderPlans, renderAd } from './plans.js';
import { renderPremium } from './premium.js';
import { renderOffline } from './offline.js';
import { escapeHtml } from '../shared/dom.js';
import { dayKey } from '../services/learning.js';
import { cleanLearnerText } from '../shared/validation.js';
import { courses } from '../data/courses.js';
import { encyclopedia, flashcards } from '../data/knowledge.js';
import { subjects, curriculumScope, topicsForGrade } from '../data/subjects.js';
import { careers } from '../data/careers.js';
import { experiments } from '../data/experiments.js';
import { SIMS } from '../data/simulations.js';
import { assessments } from '../data/assessments.js';
import { badges } from '../data/achievements.js';
import { getSnapshot, award, updateProgress, recordFocusSession, exportBackup, importBackup } from '../services/progress.js';
import { askTutor, convertUnits, describeStats } from '../services/tutor.js';
import { searchWikipedia, fetchWikipediaSummary } from '../services/wikipedia.js';
import { drawSimulation2d, mountSimulation3d } from './sim-runtime.js';
import { notify } from '../components/notifications.js';
import { opportunities, opportunitiesCheckedOn } from '../data/opportunities.js';
import { freeResources } from '../data/resources.js';
import { getLearner, saveLearner, signOutLearner } from '../services/learner.js';
import { isLiteMode, canUseNetwork } from '../services/lite.js';
import { practiceSets, normalisePracticeAnswer } from '../data/practice.js';
import { renderWelcome, renderStudy, renderCreate, renderReview, overviewStudyMarkup, dashboardMarkup, bindOffline, renderPersonalPlan, statsMarkup } from './study.js';
import { renderGuidedTutor } from './guided-tutor.js';
import { alignmentMarkup, stopSpeech } from './study-ui.js';
import { recordActivity, getSyncStatus, syncProgress } from '../services/progress.js';
import { navIcon } from '../components/icons.js';
import { quoteForDay } from '../data/study-quotes.js';
import { renderSkills, renderPapers } from './skills.js';
import { renderChat, renderComments, renderLive, renderPosting, renderPrivate } from './social.js';
import { modernSkills } from '../data/skills.js';
import { renderBulletins, renderMarkets, overviewFeedsMarkup, bindOverviewFeeds } from './bulletins.js';
import { renderSocialFeed } from './social-feed.js';
import { renderAiNav } from './ai-nav.js';

const NAV = [
  ['overview', 'Home'],
  ['tutor', 'Tutor AI'],
  ['chat', 'Chats'],
  ['markets', 'Markets'],
  ['social', 'Social posts'],
  ['bulletins', 'News bulletins'],
  ['study', 'Grade 12 lessons'],
  ['papers', 'Past papers'],
  ['practice', 'Practice'],
  ['curriculum', 'Grade 12 curriculum'],
  ['assessments', 'Assessments'],
  ['ainav', 'AI navigation'],
  ['skills', 'Modern skills'],
  ['knowledge', 'Knowledge'],
  ['academy', 'Academy'],
  ['careers', 'CV and careers'],
  ['opportunities', 'Opportunities'],
  ['create', 'Create study set'],
  ['review', 'Flashcard review'],
  ['comments', 'Comments'],
  ['live', 'Live'],
  ['posting', 'Posting'],
  ['private', 'Private'],
  ['rooms', 'Study rooms'],
  ['simulations', 'Simulations'],
  ['experiments', 'Labs'],
  ['resources', 'Free resources'],
  ['xp', 'XP & badges'],
  ['progress', 'Progress'],
  ['goals', 'Goals'],
  ['plan', 'Plan'],
  ['certificates', 'Certificates'],
  ['family', 'Share with a parent'],
  ['offline', 'Offline study'],
  ['premium', 'Extra study tools'],
  ['plans', 'Plans'],
  ['profile', 'My profile']
];

let cleanup = () => {};
let pomodoro = { remaining: 25 * 60, running: false, timer: 0, mode: 'focus' };

export function renderNav(active) {
  const list = document.getElementById('nav-list');
  if (getLearner()?.role === 'parent') {
    const parentNav = [['family', 'Parent dashboard'], ['plans', 'Plans'], ['profile', 'My profile']];
    list.innerHTML = parentNav.map(([id, label]) => `<li><a href="#/${id}" ${id === active ? 'aria-current="page"' : ''}>${navIcon(id, id === active)}<span>${label}</span></a></li>`).join('');
    const mobile = document.getElementById('mobile-nav');
    if (mobile) {
      mobile.classList.add('parent-mobile-nav');
      mobile.innerHTML = parentNav.map(([id, label]) => `<a href="#/${id}" ${id === active ? 'aria-current="page"' : ''}>${navIcon(id, id === active)}<span>${label}</span></a>`).join('');
    }
    return;
  }
  list.innerHTML = NAV.map(([id, label]) => `<li><a href="#/${id}" ${id === active ? 'aria-current="page"' : ''}>${navIcon(id, id === active)}<span>${label}</span>${id === 'ainav' ? '<span class="intel-light nav-intel" aria-hidden="true"></span>' : ''}</a></li>`).join('');
  const mobile = document.getElementById('mobile-nav');
  if (mobile) {
    mobile.innerHTML = [
      ['overview', 'Home'], ['tutor', 'Tutor'], ['chat', 'Chats'], ['markets', 'Markets'], ['study', 'Grade 12']
    ].map(([id, label]) => `<a href="#/${id}" ${id === active ? 'aria-current="page"' : ''}>${navIcon(id, id === active)}<span>${label}</span></a>`).join('');
  }
}

function tutorBody(text) {
  return escapeHtml(text).replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>');
}

function pageHeader(title, lede) {
  return `<header class="page-header"><h1>${escapeHtml(title)}</h1><p class="lede">${escapeHtml(lede)}</p></header>`;
}

function emptyState(title, body) {
  return `<div class="empty-state"><h2>${escapeHtml(title)}</h2><p>${escapeHtml(body)}</p></div>`;
}

export function renderPage(route, view) {
  cleanup();
  stopSpeech();
  cleanup = () => {};
  document.getElementById('main')?.classList.toggle('ai-chat-page', route === 'tutor' || route === 'chat');
  document.getElementById('main')?.classList.toggle('chat-page', route === 'chat');
  document.getElementById('main')?.classList.toggle('overview-page', route === 'overview');
  document.body.classList.toggle('overview-page', route === 'overview');
  const snapshot = getSnapshot();
  const renderers = {
    overview: renderOverview,
    welcome: renderWelcome,
    study: renderStudy,
    create: renderCreate,
    review: renderReview,
    knowledge: renderKnowledge,
    academy: renderAcademy,
    tutor: renderTutor,
    ainav: renderAiNav,
    practice: renderPractice,
    curriculum: renderCurriculum,
    assessments: renderAssessments,
    papers: renderPapers,
    skills: renderSkills,
    bulletins: renderBulletins,
    markets: renderMarkets,
    social: renderSocialFeed,
    chat: renderChat,
    comments: renderComments,
    live: renderLive,
    posting: renderPosting,
    private: renderPrivate,
    careers: renderCareers,
    simulations: renderSimulations,
    experiments: renderExperiments,
    opportunities: renderOpportunities,
    resources: renderResources,
    xp: renderXp,
    progress: renderProgress,
    goals: renderGoals,
    plan: renderPlan,
    offline: renderOffline,
    family: renderFamily,
    rooms: renderRooms,
    certificates: renderCertificates,
    premium: renderPremium,
    plans: renderPlans,
    profile: renderProfile
  };
  const parentRoute = getLearner()?.role === 'parent' && ['overview', 'welcome'].includes(route);
  const result = parentRoute ? renderFamily(view) : (renderers[route] || renderOverview)(view, snapshot);
  if (typeof result === 'function') cleanup = result;
  renderAd(route);
  if (window.matchMedia('(min-width: 701px)').matches && document.documentElement.dataset.lite !== 'on') {
    view.classList.remove('view-enter');
    void view.offsetWidth;
    view.classList.add('view-enter');
  }
}

function masteryStars(stars) {
  const filled = Math.max(0, Math.min(3, Number(stars) || 0));
  return `${'★'.repeat(filled)}${'☆'.repeat(3 - filled)}`;
}

function practiceSummary(progress) {
  const records = Object.values(progress.practice || {});
  const mastered = records.filter(item => (item.stars || 0) >= 3).length;
  const started = records.length;
  return { mastered, started };
}

function renderOverview(view, snapshot) {
  const { progress, engagement } = snapshot;
  const lastCourse = courses.find(course => course.id === progress.lastCourseId) || courses[0];
  const learner = getLearner();
  const mastery = practiceSummary(progress);
  const quote = quoteForDay();
  view.innerHTML = `
    <section class="overview-quote-bg" aria-label="Quote from an intellectual">
      <blockquote>
        <p>${escapeHtml(quote.text)}</p>
        <footer>
          <cite>${escapeHtml(quote.author)}</cite>
          <a href="${escapeHtml(quote.url)}" target="_blank" rel="noopener noreferrer">${escapeHtml(quote.source)}</a>
        </footer>
      </blockquote>
    </section>
    <section class="hero-panel">
      <p class="hero-kicker">${learner ? `Grade 12 · ${escapeHtml(learner.name)}` : 'Grade 12 study'}</p>
      <h1>${learner ? `Welcome back, ${escapeHtml(learner.name.split(' ')[0])}` : 'Built for work, learning, and life.'}</h1>
      <p>Study Grade 12, practise a modern skill, or open chat, live study and private notes.</p>
      <div class="row">
        <a class="primary-button" href="#/study">Start a Grade 12 lesson</a>
        <a class="outline-button" href="#/papers">Open past papers</a>
        <a class="outline-button" href="#/skills">Browse modern skills</a>
        <a class="outline-button" href="#/tutor">Ask Tutor AI</a>
        <a class="outline-button" href="#/ainav">AI navigation</a>
      </div>
    </section>
    ${overviewStudyMarkup(progress)}
    ${overviewFeedsMarkup()}
    <section class="dashboard-panel study-gap">
      <h2>Grade 12 school</h2>
      <p class="muted">Mathematics, Mathematical Literacy, Physics / Science, English, Afrikaans FAL and past papers. Checklists are aligned study help for CAPS ATPs. Alignment has not been independently verified.</p>
      <div class="study-shortcuts">
        <a class="study-shortcut" href="#/curriculum"><strong>Grade 12 checklists</strong><span>CAPS ATP aligned study help</span></a>
        <a class="study-shortcut" href="#/papers"><strong>Past papers</strong><span>Practice papers and free study links</span></a>
        <a class="study-shortcut" href="#/practice"><strong>Practice</strong><span>One question at a time</span></a>
      </div>
    </section>
    <section class="dashboard-panel study-gap">
      <h2>Modern skills</h2>
      <div class="study-shortcuts">
        ${modernSkills.slice(0, 8).map(item => `<a class="study-shortcut" href="${escapeHtml(item.href)}"><strong>${escapeHtml(item.title)}</strong><span>${escapeHtml(item.summary)}</span></a>`).join('')}
      </div>
      <p><a href="#/skills">See all modern skills</a></p>
    </section>
    <div class="study-shortcuts community-shortcuts study-gap">
      <a class="study-shortcut" href="#/chat"><strong>Chat</strong><span>Study chat and Tutor AI</span></a>
      <a class="study-shortcut" href="#/comments"><strong>Comments</strong><span>Reply to a study post</span></a>
      <a class="study-shortcut" href="#/live"><strong>Live</strong><span>Join a live study block</span></a>
      <a class="study-shortcut" href="#/posting"><strong>Posting</strong><span>Share a study post, no personal data</span></a>
      <a class="study-shortcut" href="#/private"><strong>Private</strong><span>Notes and rooms stay private</span></a>
      <a class="study-shortcut" href="#/rooms"><strong>Study rooms</strong><span>Study with other learners</span></a>
      <a class="study-shortcut" href="#/certificates"><strong>Certificates</strong><span>See your completed courses</span></a>
      <a class="study-shortcut" href="#/family"><strong>Share with a parent</strong><span>Choose who can see your progress</span></a>
    </div>
    <div class="grid-2" style="margin-top:16px">
      <article class="continue-card">
        <h2>Continue learning</h2>
        <p>${escapeHtml(lastCourse.title)}</p>
        <a class="primary-button" href="#/academy">Open Academy</a>
      </article>
      <article class="dashboard-panel">
        <h2>Open opportunities</h2>
        ${opportunities.filter(item => item.status === 'open').map(item => `<p><strong>${escapeHtml(item.title)}</strong><br><span class="muted">Closes ${escapeHtml(item.closes)}</span></p>`).join('') || '<p class="muted">No dated opportunity is marked open. Check the official pages.</p>'}
        <a class="outline-button" href="#/opportunities">See dates and official links</a>
      </article>
    </div>
    <div class="grid-2" style="margin-top:16px">
      <article class="continue-card">
        <h2>Picture quiz</h2>
        <p>Short checks with a diagram, instant feedback, and a saved score.</p>
        <a class="primary-button" href="#/assessments">Start a quiz</a>
      </article>
      <article class="dashboard-panel">
        <h2>Focus timer</h2>
        <p class="timer-face" id="timer-face">${formatTime(pomodoro.remaining)}</p>
        <div class="row">
          <button class="primary-button" id="timer-toggle" type="button">${pomodoro.running ? 'Pause' : 'Start'}</button>
          <button class="outline-button" id="timer-reset" type="button">Reset</button>
        </div>
        <p class="muted">25 minutes of focus, then a 5-minute break. A finished focus block awards XP.</p>
      </article>
    </div>`;
  bindTimer();
  return bindOverviewFeeds(view);
}

function formatTime(total) {
  const minutes = String(Math.floor(total / 60)).padStart(2, '0');
  const seconds = String(total % 60).padStart(2, '0');
  return `${minutes}:${seconds}`;
}

function bindTimer() {
  const face = document.getElementById('timer-face');
  const toggle = document.getElementById('timer-toggle');
  const reset = document.getElementById('timer-reset');
  const tick = () => {
    if (!pomodoro.running) return;
    pomodoro.remaining -= 1;
    if (face) face.textContent = formatTime(pomodoro.remaining);
    if (pomodoro.remaining <= 0) {
      pomodoro.running = false;
      window.clearInterval(pomodoro.timer);
      if (pomodoro.mode === 'focus') {
        recordFocusSession();
        notify('Focus session complete. Take a short break.');
        pomodoro = { remaining: 5 * 60, running: false, timer: 0, mode: 'break' };
      } else {
        notify('Break finished. Ready for another focus block.');
        pomodoro = { remaining: 25 * 60, running: false, timer: 0, mode: 'focus' };
      }
      if (face) face.textContent = formatTime(pomodoro.remaining);
      if (toggle) toggle.textContent = 'Start';
    }
  };
  toggle?.addEventListener('click', () => {
    pomodoro.running = !pomodoro.running;
    toggle.textContent = pomodoro.running ? 'Pause' : 'Start';
    window.clearInterval(pomodoro.timer);
    if (pomodoro.running) pomodoro.timer = window.setInterval(tick, 1000);
  });
  reset?.addEventListener('click', () => {
    window.clearInterval(pomodoro.timer);
    pomodoro = { remaining: 25 * 60, running: false, timer: 0, mode: 'focus' };
    if (face) face.textContent = formatTime(pomodoro.remaining);
    if (toggle) toggle.textContent = 'Start';
  });
  cleanup = () => window.clearInterval(pomodoro.timer);
}

function renderKnowledge(view) {
  const articleId = new URLSearchParams(location.hash.split('?')[1] || '').get('article');
  const article = encyclopedia.find(entry => entry.id === articleId);
  if (article) {
    view.innerHTML = `
      <a class="back-link" href="#/knowledge">← All knowledge essays</a>
      ${pageHeader(article.title, article.summary)}
      <article class="tool-card knowledge-essay">
        <p class="chip">${escapeHtml(article.subject)}</p>
        ${(article.essay || []).map(paragraph => `<p>${escapeHtml(paragraph)}</p>`).join('')}
        <h2>Sources</h2>
        <ul class="source-list">
          ${(article.sources || []).map(source => `<li><a href="${escapeHtml(source.url)}" target="_blank" rel="noopener noreferrer">${escapeHtml(source.label)}</a></li>`).join('')}
        </ul>
        <p class="muted">These essays paraphrase public sources and include only claims those sources support. They are study help, not official curriculum documents.</p>
        <a class="outline-button" href="#/create?lesson=${encodeURIComponent(`knowledge:${article.id}`)}">Create quiz and flashcards</a>
      </article>`;
    return;
  }
  view.innerHTML = `
    ${pageHeader('Knowledge', canUseNetwork() ? 'Read long encyclopedia essays with visible sources, search Wikipedia, and review flashcards. Essays paraphrase public sources. They are study help, not official curriculum documents.' : 'Lite or offline mode is on. The saved encyclopedia essays and flashcards still work. Wikipedia waits until you have a connection and Lite mode is off.')}
    <div class="grid-2">
      <section class="tool-card stack">
        <h2>Encyclopedia</h2>
        <label>Filter <input id="ency-filter" type="search" placeholder="Photosynthesis, DNA, GAAP…"></label>
        <div id="ency-list" class="stack"></div>
      </section>
      <section class="tool-card stack">
        <h2>Wikipedia</h2>
        <form id="wiki-form" class="stack">
          <label>Search <input id="wiki-query" name="q" type="search" required maxlength="120" ${canUseNetwork() ? '' : 'disabled'}></label>
          <button class="primary-button" type="submit" ${canUseNetwork() ? '' : 'disabled'}>Search</button>
        </form>
        <div id="wiki-status" class="muted" role="status"></div>
        <div id="wiki-results" class="stack"></div>
      </section>
    </div>
    <section class="dashboard-panel" style="margin-top:16px">
      <h2>Flashcards</h2>
      <p class="muted">Try to recall the answer, then flip the card. <a href="#/review">Open spaced-repetition review</a></p>
      <div class="flashcard" id="flashcard" tabindex="0"></div>
      <div class="row">
        <button class="outline-button" id="card-flip" type="button">Flip</button>
        <button class="primary-button" id="card-next" type="button">I reviewed this</button>
      </div>
    </section>`;

  const list = view.querySelector('#ency-list');
  const drawList = (filter = '') => {
    const needle = filter.toLowerCase();
    const items = encyclopedia.filter(entry => `${entry.title} ${entry.subject} ${entry.summary} ${(entry.essay || []).join(' ')}`.toLowerCase().includes(needle));
    list.innerHTML = items.length ? items.map(entry => `
      <article class="feature-card">
        <p class="chip">${escapeHtml(entry.subject)}</p>
        <h3>${escapeHtml(entry.title)}</h3>
        <p>${escapeHtml(entry.summary)}</p>
        <a class="outline-button" href="#/knowledge?article=${encodeURIComponent(entry.id)}">Read essay</a>
        <a href="#/create?lesson=${encodeURIComponent(`knowledge:${entry.id}`)}">Create quiz and flashcards</a>
      </article>`).join('') : emptyState('No matching articles', 'Try a broader word, or search Wikipedia.');
  };
  drawList();
  view.querySelector('#ency-filter').addEventListener('input', event => drawList(event.target.value));

  view.querySelector('#wiki-form').addEventListener('submit', async event => {
    event.preventDefault();
    const status = view.querySelector('#wiki-status');
    const results = view.querySelector('#wiki-results');
    status.textContent = 'Searching Wikipedia…';
    results.innerHTML = '';
    try {
      const pages = await searchWikipedia(view.querySelector('#wiki-query').value);
      status.textContent = pages.length ? `${pages.length} results` : 'No Wikipedia titles matched that search.';
      results.innerHTML = pages.map(page => `
        <article class="feature-card">
          <h3>${escapeHtml(page.title)}</h3>
          <p>${escapeHtml(page.description)}</p>
          <button class="outline-button wiki-open" type="button" data-title="${escapeHtml(page.title)}">Open summary</button>
          <a class="ghost-button" href="${escapeHtml(page.url)}" target="_blank" rel="noopener noreferrer">Wikipedia</a>
        </article>`).join('');
    } catch (error) {
      status.textContent = '';
      results.innerHTML = `<div class="error-state"><h3>Wikipedia unavailable</h3><p>${escapeHtml(error.message)}</p></div>`;
    }
  });

  view.querySelector('#wiki-results').addEventListener('click', async event => {
    const button = event.target.closest('.wiki-open');
    if (!button) return;
    const results = view.querySelector('#wiki-results');
    results.innerHTML = '<p class="muted">Loading summary…</p>';
    try {
      const summary = await fetchWikipediaSummary(button.dataset.title);
      results.innerHTML = `<article class="feature-card">${summary.thumbnail ? `<img class="wiki-thumb" src="${escapeHtml(summary.thumbnail)}" alt="">` : ''}<h3>${escapeHtml(summary.title)}</h3><p>${escapeHtml(summary.extract)}</p><a class="outline-button" href="${escapeHtml(summary.url)}" target="_blank" rel="noopener noreferrer">Read on Wikipedia</a></article>`;
      results.scrollIntoView({ block: 'nearest' });
    } catch (error) {
      results.innerHTML = `<div class="error-state"><p>${escapeHtml(error.message)}</p></div>`;
    }
  });

  let index = 0;
  let flipped = false;
  const card = view.querySelector('#flashcard');
  const paint = () => {
    const item = flashcards[index];
    card.textContent = flipped ? item.back : item.front;
  };
  paint();
  view.querySelector('#card-flip').addEventListener('click', () => { flipped = !flipped; paint(); });
  card.addEventListener('click', () => { flipped = !flipped; paint(); });
  view.querySelector('#card-next').addEventListener('click', () => {
    updateProgress(progress => { progress.flashcards[flashcards[index].id] = (progress.flashcards[flashcards[index].id] || 0) + 1; });
    award('flashcard-review', flashcards[index].id);
    index = (index + 1) % flashcards.length;
    flipped = false;
    paint();
    notify('Flashcard review saved.');
  });
}

function renderAcademy(view, snapshot) {
  const requestedCourse = new URLSearchParams(location.hash.split('?')[1] || '').get('course');
  const selected = courses.find(course => course.id === requestedCourse)
    || courses.find(course => course.id === snapshot.progress.lastCourseId) || courses[0];
  view.innerHTML = `
    <section class="academy-banner">
      <p class="hero-kicker">Academy</p>
      <h1>Short courses with a quiz and a completion certificate</h1>
      <p>These are study aids, not official DBE materials.</p>
      <div><a class="outline-button" href="#/certificates">View certificates</a></div>
    </section>
    <div class="grid-3">
      ${courses.map(course => `
        <article class="academy-course">
          <p class="chip">${escapeHtml(course.level)}</p>
          <h2>${escapeHtml(course.title)}</h2>
          ${alignmentMarkup(null)}
          <p>${escapeHtml(course.summary)}</p>
          <button class="primary-button open-course" type="button" data-id="${escapeHtml(course.id)}">Open course</button>
        </article>`).join('')}
    </div>
    <div id="course-detail" style="margin-top:16px"></div>`;
  const open = id => {
    const course = courses.find(item => item.id === id) || selected;
    updateProgress(progress => { progress.lastCourseId = course.id; });
    const detail = view.querySelector('#course-detail');
    const score = getSnapshot().progress.quizzes[course.id];
    detail.innerHTML = `
      <div class="grid-2">
        <article class="lesson-main stack">
          <h2>${escapeHtml(course.title)}</h2>
          ${course.lessons.map(lesson => `<section><h3>${escapeHtml(lesson.title)}</h3><p>${escapeHtml(lesson.body)}</p><div class="row"><button class="outline-button mark-lesson" type="button" data-lesson="${escapeHtml(lesson.id)}">${getSnapshot().progress.lessons[lesson.id] ? 'Completed' : 'Mark lesson done'}</button><a class="ghost-button" href="#/create?lesson=${encodeURIComponent(`course:${lesson.id}`)}">Create quiz and flashcards</a></div></section>`).join('')}
        </article>
        <aside class="lesson-sidebar stack">
          <h2>Quiz</h2>
          <form id="course-quiz" class="stack">
            ${course.quiz.map((item, qi) => `
              <fieldset class="quiz-card">
                <legend>${escapeHtml(item.q)}</legend>
                ${item.options.map((option, oi) => `<label class="choice"><input type="radio" name="q${qi}" value="${oi}" required> ${escapeHtml(option)}</label>`).join('')}
              </fieldset>`).join('')}
            <button class="primary-button" type="submit">Submit quiz</button>
          </form>
          <div id="quiz-result">${score ? `<p>${score.passed ? 'Passed' : 'Not yet passed'}: ${score.correct}/${score.total}</p>` : '<p class="muted">No attempt saved yet.</p>'}</div>
          ${score?.passed ? `<a class="outline-button" href="#/certificates">Get or view completion certificate</a><div class="certificate" id="certificate"><p>MANCI AI completion certificate</p><h2>${escapeHtml(course.title)}</h2><p>This is a MANCI AI completion certificate. It is not an official school, exam or industry certificate.</p></div>` : ''}
        </aside>
      </div>`;
    detail.querySelectorAll('.mark-lesson').forEach(button => button.addEventListener('click', () => {
      const first = !getSnapshot().progress.lessons[button.dataset.lesson];
      updateProgress(progress => { progress.lessons[button.dataset.lesson] = true; });
      if (first) recordActivity(5, 'lesson-complete');
      button.textContent = 'Completed';
    }));
    detail.querySelector('#course-quiz').addEventListener('submit', event => {
      event.preventDefault();
      const data = new FormData(event.target);
      let correct = 0;
      course.quiz.forEach((item, qi) => { if (Number(data.get(`q${qi}`)) === item.answer) correct += 1; });
      const passed = correct >= Math.ceil(course.quiz.length * 0.67);
      updateProgress(progress => {
        progress.quizzes[course.id] = { correct, total: course.quiz.length, passed };
        if (passed && !progress.certificates.includes(course.id)) progress.certificates.push(course.id);
      });
      if (passed) award('course-complete', course.id);
      notify(passed ? 'Course quiz passed.' : 'Quiz saved. Review the lessons and try again.');
      open(course.id);
    });
  };
  view.querySelectorAll('.open-course').forEach(button => button.addEventListener('click', () => open(button.dataset.id)));
  open(selected.id);
}

function renderTutor(view) {
  view.innerHTML = `
    <div id="guided-tutor"></div>
    <details class="study-gap ai-tools" hidden><summary>Unit converter and statistics</summary>
    <div class="grid-2" style="margin-top:16px">
      <form id="convert-form" class="tool-card stack">
        <h2>Unit converter</h2>
        <label>Value <input id="convert-value" type="number" step="any" required></label>
        <label>From <input id="convert-from" required placeholder="km"></label>
        <label>To <input id="convert-to" required placeholder="m"></label>
        <label>Type
          <select id="convert-kind">
            <option value="length">Length</option>
            <option value="mass">Mass</option>
            <option value="time">Time</option>
            <option value="temperature">Temperature (C/F/K)</option>
          </select>
        </label>
        <button class="outline-button" type="submit">Convert</button>
        <p id="convert-out" role="status"></p>
      </form>
      <form id="stats-form" class="tool-card stack">
        <h2>Statistics</h2>
        <label>Numbers <input id="stats-input" placeholder="4, 8, 8, 10" required></label>
        <button class="outline-button" type="submit">Calculate</button>
        <p id="stats-out" role="status"></p>
      </form>
    </div></details>`;

  const stopTutor = renderGuidedTutor(view);
  view.querySelector('#convert-form').addEventListener('submit', event => {
    event.preventDefault();
    const out = view.querySelector('#convert-out');
    try {
      const result = convertUnits(view.querySelector('#convert-value').value, view.querySelector('#convert-from').value.trim(), view.querySelector('#convert-to').value.trim(), view.querySelector('#convert-kind').value);
      out.textContent = `${view.querySelector('#convert-value').value} ${view.querySelector('#convert-from').value.trim()} = ${result} ${view.querySelector('#convert-to').value.trim()}`;
    } catch (error) {
      out.textContent = error.message;
    }
  });
  view.querySelector('#stats-form').addEventListener('submit', event => {
    event.preventDefault();
    const out = view.querySelector('#stats-out');
    try {
      const stats = describeStats(view.querySelector('#stats-input').value);
      out.textContent = `n=${stats.count}, mean=${stats.mean}, median=${stats.median}, population SD=${stats.stdev}`;
    } catch (error) {
      out.textContent = error.message;
    }
  });
  return stopTutor;
}

function renderCurriculum(view, snapshot) {
  view.innerHTML = `
    <section class="curriculum-hero">
      <p class="hero-kicker">Aligned study help · Grade 12 CAPS ATP</p>
      <h1>Grade 12 subjects</h1>
      <p>${escapeHtml(curriculumScope.status)} These lists help you plan revision. They are not a substitute for official CAPS or ATP documents.</p>
      <ul class="source-list">${curriculumScope.sources.map(source => `<li><a href="${escapeHtml(source.url)}" target="_blank" rel="noopener noreferrer">${escapeHtml(source.label)}</a></li>`).join('')}</ul>
    </section>
    <div class="curriculum-controls tool-card row">
      <label>Subject
        <select id="subject-select">${subjects.map(subject => `<option value="${subject.id}">${escapeHtml(subject.name)}</option>`).join('')}</select>
      </label>
      <p class="muted">Grade 12 only</p>
    </div>
    <div class="subject-chip-row" id="subject-cards" style="margin-top:16px"></div>
    <article class="curriculum-detail" id="curriculum-detail" style="margin-top:16px"></article>`;
  const paint = () => {
    const subject = subjects.find(item => item.id === view.querySelector('#subject-select').value) || subjects[0];
    const grade = '12';
    view.querySelector('#subject-cards').innerHTML = subjects.map(item => `<button class="subject-card" type="button" data-id="${item.id}"><strong>${escapeHtml(item.name)}</strong><span class="muted">${escapeHtml(item.field)}</span></button>`).join('');
    const topics = topicsForGrade(subject, grade);
    const done = snapshot.progress.curriculum;
    const terms = subject.terms || [{ id: 'all', label: 'Grade 12', topics }];
    view.querySelector('#curriculum-detail').innerHTML = `
      <h2>${escapeHtml(subject.name)} · Grade 12</h2>
      <div class="alignment"><span class="chip">Aligned study help · ${escapeHtml(subject.name)} · Grade 12 CAPS ATP</span><span class="chip">Revision for Grade 12 exams, including the National Senior Certificate (NSC)</span><small>${escapeHtml(subject.atpNote || '')} Alignment has not been independently verified. <a href="https://www.education.gov.za/" target="_blank" rel="noopener noreferrer">Official Department of Basic Education website</a></small></div>
      ${terms.map(term => `
        <section class="atp-term">
          <h3>${escapeHtml(term.label)}</h3>
          <ul class="checklist">
            ${term.topics.map(topic => {
              const key = `${subject.id}:${grade}:${topic}`;
              return `<li><label><input type="checkbox" data-key="${escapeHtml(key)}" ${done[key] ? 'checked' : ''}> ${escapeHtml(topic)}</label></li>`;
            }).join('')}
          </ul>
        </section>`).join('')}`;
  };
  paint();
  view.querySelector('#subject-select').addEventListener('change', paint);
  view.querySelector('#subject-cards').addEventListener('click', event => {
    const button = event.target.closest('[data-id]');
    if (!button) return;
    view.querySelector('#subject-select').value = button.dataset.id;
    paint();
  });
  view.querySelector('#curriculum-detail').addEventListener('change', event => {
    const box = event.target.closest('input[type="checkbox"]');
    if (!box) return;
    updateProgress(progress => { progress.curriculum[box.dataset.key] = box.checked; });
    if (box.checked) award('curriculum-check', box.dataset.key);
    snapshot = getSnapshot();
  });
}

function practiceAlignment(id) {
  const map = {
    'linear-1': { curriculum: 'CAPS', grade: '12', topic: 'Equations revision' },
    'linear-2': { curriculum: 'CAPS', grade: '12', topic: 'Equations revision' },
    'quad-1': { curriculum: 'CAPS', grade: '12', topic: 'Quadratic equations', exam: 'National Senior Certificate (NSC)' },
    'newton-1': { curriculum: 'CAPS', grade: '12', topic: 'Newton’s laws' },
    'ohm-1': { curriculum: 'CAPS', grade: '12', topic: 'Electric circuits' },
    'photo-1': { curriculum: 'CAPS', grade: '12', topic: 'Energy transformations' }
  };
  return map[id] || null;
}

function renderPractice(view, snapshot) {
  const set = practiceSets[0];
  view.innerHTML = `
    ${pageHeader('Practice', 'Grade 12 practice. Work one question at a time. A hint comes before the answer, and a correct answer adds a mastery star. These items are unofficial.')}
    <div class="subject-chip-row" id="practice-sets">
      ${practiceSets.map(item => `<button class="subject-card" type="button" data-id="${escapeHtml(item.id)}"><strong>${escapeHtml(item.title)}</strong><span class="muted">${escapeHtml(item.subject)}</span></button>`).join('')}
    </div>
    <article class="tool-card stack practice-card" id="practice-card" style="margin-top:16px"></article>`;
  let current = set;
  let index = 0;
  const paint = () => {
    const question = current.questions[index];
    const record = snapshot.progress.practice[question.id] || { stars: 0, attempts: 0 };
    view.querySelector('#practice-card').innerHTML = `
      <p class="hero-kicker">${escapeHtml(current.subject)} · ${escapeHtml(current.title)}</p>
      ${alignmentMarkup(practiceAlignment(question.id))}
      <h2>${escapeHtml(question.prompt)}</h2>
      <p class="mastery-stars" aria-label="${record.stars || 0} of 3 mastery stars">${masteryStars(record.stars)}</p>
      <label>Your answer <input id="practice-answer" maxlength="80" autocomplete="off"></label>
      <div class="row">
        <button class="primary-button" id="practice-check" type="button">Check answer</button>
        <button class="outline-button" id="practice-hint" type="button">Show hint</button>
        <button class="ghost-button" id="practice-next" type="button">Next question</button>
      </div>
      <p id="practice-feedback" role="status"></p>
      <p class="muted" id="practice-solution" hidden></p>`;
    view.querySelector('#practice-check').addEventListener('click', () => {
      const given = normalisePracticeAnswer(view.querySelector('#practice-answer').value);
      const feedback = view.querySelector('#practice-feedback');
      const solution = view.querySelector('#practice-solution');
      if (!given) {
        feedback.textContent = 'Type an answer first.';
        return;
      }
      const correct = given === normalisePracticeAnswer(question.answer);
      updateProgress(progress => {
        const previous = progress.practice[question.id] || { stars: 0, attempts: 0, correct: 0 };
        progress.practice[question.id] = {
          attempts: previous.attempts + 1,
          correct: previous.correct + (correct ? 1 : 0),
          stars: correct ? Math.min(3, (previous.stars || 0) + 1) : previous.stars || 0
        };
      });
      if (correct) award('practice-correct', question.id);
      else recordActivity();
      snapshot = getSnapshot();
      feedback.textContent = correct ? 'Correct. A mastery star was added.' : 'Not yet. Read the worked solution, then try again.';
      solution.hidden = false;
      solution.textContent = question.solution;
      view.querySelector('.mastery-stars').textContent = masteryStars(snapshot.progress.practice[question.id].stars);
    });
    view.querySelector('#practice-hint').addEventListener('click', () => {
      view.querySelector('#practice-feedback').textContent = question.hint;
    });
    view.querySelector('#practice-next').addEventListener('click', () => {
      index = (index + 1) % current.questions.length;
      paint();
    });
  };
  view.querySelector('#practice-sets').addEventListener('click', event => {
    const button = event.target.closest('[data-id]');
    if (!button) return;
    current = practiceSets.find(item => item.id === button.dataset.id) || practiceSets[0];
    index = 0;
    paint();
  });
  paint();
}

function renderAssessments(view, snapshot) {
  view.innerHTML = `
    ${pageHeader('Assessments', 'Grade 12 knowledge checks. A pass awards XP and a badge. These are unofficial practice items, not NSC papers.')}
    <div class="stack">
      ${assessments.map(assessment => {
        const saved = snapshot.progress.quizzes[assessment.id];
        return `<article class="quiz-card">
          <h2>${escapeHtml(assessment.title)}</h2>
          ${saved ? `<p>${saved.passed ? 'Passed' : 'Not yet passed'}: ${saved.correct}/${saved.total}</p>` : '<p class="muted">Not attempted yet.</p>'}
          <form class="assessment-form stack" data-id="${assessment.id}">
            ${assessment.questions.map((item, qi) => `<fieldset><legend>${escapeHtml(item.q)}</legend>${item.art ? `<div class="quiz-art">${item.art}</div>` : ''}${item.options.map((option, oi) => `<label class="choice"><input type="radio" name="q${qi}" value="${oi}" required> ${escapeHtml(option)}</label>`).join('')}<button class="ghost-button check-one" type="button" data-q="${qi}" data-answer="${item.answer}">Check this question</button><p class="muted check-result" data-q="${qi}"></p></fieldset>`).join('')}
            <button class="primary-button" type="submit">Mark assessment</button>
          </form>
        </article>`;
      }).join('')}
    </div>`;
  view.querySelectorAll('.check-one').forEach(button => button.addEventListener('click', () => {
    const fieldset = button.closest('fieldset');
    const chosen = fieldset.querySelector('input:checked');
    const result = fieldset.querySelector('.check-result');
    if (!chosen) { result.textContent = 'Choose an answer first.'; return; }
    result.textContent = Number(chosen.value) === Number(button.dataset.answer) ? 'Correct.' : 'Not yet. Look at the picture and try again.';
  }));
  view.querySelectorAll('.assessment-form').forEach(form => form.addEventListener('submit', event => {
    event.preventDefault();
    const assessment = assessments.find(item => item.id === form.dataset.id);
    const data = new FormData(form);
    let correct = 0;
    assessment.questions.forEach((item, qi) => { if (Number(data.get(`q${qi}`)) === item.answer) correct += 1; });
    const passed = correct >= assessment.passMark;
    updateProgress(progress => { progress.quizzes[assessment.id] = { correct, total: assessment.questions.length, passed }; });
    if (passed) award('assessment-pass', assessment.id);
    notify(passed ? 'Assessment passed.' : 'Keep practising. Your attempt was saved.');
    renderAssessments(view, getSnapshot());
  }));
}

function renderCareers(view, snapshot) {
  view.innerHTML = `
    ${pageHeader('CV and careers', 'Build a CV and read starter career notes after Grade 12. Confirm entry requirements with the institution.')}
    <section class="dashboard-panel row study-between study-gap">
      <div><h2>Career preparation</h2><p class="muted">Build a CV, follow a career roadmap and practise interviews with the Career plan.</p></div>
      <a class="outline-button" href="#/premium?feature=career">Open career preparation</a>
    </section>
    <div class="card-grid study-gap">
      ${careers.map(career => `
        <article class="feature-card">
          <p class="chip">${escapeHtml(career.cluster)}</p>
          <h2>${escapeHtml(career.title)}</h2>
          <p>${escapeHtml(career.summary)}</p>
          <p><strong>Useful subjects:</strong> ${escapeHtml(career.subjects.join(', '))}</p>
          <p>${escapeHtml(career.pathway)}</p>
          <button class="outline-button explore-career" type="button" data-id="${escapeHtml(career.id)}">${snapshot.progress.careers.includes(career.id) ? 'Explored' : 'Mark explored'}</button>
        </article>`).join('')}
    </div>`;
  view.querySelectorAll('.explore-career').forEach(button => button.addEventListener('click', () => {
    if (!getSnapshot().progress.careers.includes(button.dataset.id)) {
      updateProgress(progress => progress.careers.push(button.dataset.id));
      award('career-exploration', button.dataset.id);
    }
    button.textContent = 'Explored';
    notify('Career exploration saved.');
  }));
}

function renderSimulations(view) {
  view.innerHTML = `
    ${pageHeader('Simulation labs', isLiteMode() ? 'Lite mode is on, so labs use the light 2D canvas and do not download the 3D engine.' : 'Twelve labs. Full mode tries a Three.js view and falls back to 2D canvas if WebGL is unavailable. Turn on Lite mode for low data.')}
    <div class="card-grid">
      ${SIMS.map(sim => `<article class="feature-card"><p class="chip">${escapeHtml(sim.subject)}</p><h2>${escapeHtml(sim.title)}</h2><p>${escapeHtml(sim.blurb)}</p><button class="primary-button open-sim" type="button" data-id="${sim.id}">Open lab</button></article>`).join('')}
    </div>
    <section class="dashboard-panel" id="sim-panel" style="margin-top:16px" hidden>
      <h2 id="sim-title"></h2>
      <canvas class="sim-stage" id="sim-canvas"></canvas>
      <div class="sim-controls row">
        <button class="outline-button" id="sim-pause" type="button">Pause</button>
        <label>Speed <input id="sim-speed" type="range" min="0.25" max="2" step="0.25" value="1"></label>
        <label>Setting <input id="sim-amount" type="range" min="10" max="90" value="50"></label>
      </div>
      <p class="muted" id="sim-mode"></p>
      <button class="outline-button" id="sim-complete" type="button">Record lab activity</button>
    </section>`;
  let stop3d = null;
  let frame = 0;
  let active = '';
  let paused = false;
  let frozen = 0;
  const controls = { speed: 1, paused: false };
  const canvas = view.querySelector('#sim-canvas');
  const stop = () => {
    cancelAnimationFrame(frame);
    stop3d?.();
    stop3d = null;
  };
  cleanup = stop;
  const speedInput = view.querySelector('#sim-speed');
  const amountInput = view.querySelector('#sim-amount');
  const pauseButton = view.querySelector('#sim-pause');
  speedInput.addEventListener('input', () => { controls.speed = Number(speedInput.value) || 1; });
  pauseButton.addEventListener('click', () => {
    paused = !paused;
    controls.paused = paused;
    pauseButton.textContent = paused ? 'Play' : 'Pause';
  });
  view.querySelectorAll('.open-sim').forEach(button => button.addEventListener('click', async () => {
    stop();
    paused = false;
    controls.paused = false;
    frozen = 0;
    pauseButton.textContent = 'Pause';
    active = button.dataset.id;
    const sim = SIMS.find(item => item.id === active);
    view.querySelector('#sim-panel').hidden = false;
    view.querySelector('#sim-title').textContent = sim.title;
    view.querySelector('#sim-panel').scrollIntoView({ block: 'start' });
    const mode = view.querySelector('#sim-mode');
    const start2d = note => {
      mode.textContent = note;
      const loop = time => {
        if (!paused) frozen = time * controls.speed;
        drawSimulation2d(sim.id, canvas, frozen, { amount: Number(amountInput.value) });
        frame = requestAnimationFrame(loop);
      };
      frame = requestAnimationFrame(loop);
    };
    amountInput.onchange = () => {
      if (!active) return;
      stop();
      start2d('Setting changed. This view uses the light 2D lab so the change is visible.');
    };
    if (isLiteMode()) start2d('Lite 2D lab. No 3D download. Pause, speed and the setting stay interactive.');
    else {
      try {
        stop3d = await mountSimulation3d(sim.id, canvas, controls);
        mode.textContent = '3D view using local Three.js. Move the setting to switch to the adjustable 2D lab.';
      } catch {
        start2d('2D canvas fallback.');
      }
    }
  }));
  view.querySelector('#sim-complete').addEventListener('click', () => {
    if (!active) return notify('Open a lab first.');
    updateProgress(progress => { if (!progress.labs.includes(active)) progress.labs.push(active); });
    award('lab-completion', active);
    notify('Lab activity recorded.');
  });
}

function renderExperiments(view, snapshot) {
  view.innerHTML = `
    ${pageHeader('Hands-on labs', 'Short practicals you can do with supervision. Record a completion after you have actually tried the steps.')}
    <div class="stack">
      ${experiments.map(lab => `
        <article class="feature-card">
          <p class="chip">${escapeHtml(lab.subject)} · ${escapeHtml(lab.duration)}</p>
          <h2>${escapeHtml(lab.title)}</h2>
          <p><strong>Materials:</strong> ${escapeHtml(lab.materials.join(', '))}</p>
          <ol>${lab.steps.map(step => `<li>${escapeHtml(step)}</li>`).join('')}</ol>
          <p class="muted">${escapeHtml(lab.safety)}</p>
          <button class="outline-button finish-lab" type="button" data-id="${lab.id}">${snapshot.progress.labs.includes(lab.id) ? 'Recorded' : 'Record lab activity'}</button>
        </article>`).join('')}
    </div>`;
  view.querySelectorAll('.finish-lab').forEach(button => button.addEventListener('click', () => {
    updateProgress(progress => { if (!progress.labs.includes(button.dataset.id)) progress.labs.push(button.dataset.id); });
    award('lab-completion', button.dataset.id);
    button.textContent = 'Recorded';
  }));
}

function renderXp(view, snapshot) {
  const earned = new Set(snapshot.progress.badges);
  view.innerHTML = `
    ${pageHeader('XP and badges', 'Points are saved to your MANCI AI account. They are a motivation aid, not a school mark.')}
    ${statsMarkup(snapshot.progress)}
    <div class="card-grid" style="margin-top:16px">
      ${badges.map(badge => `<article class="feature-card"><h2>${escapeHtml(badge.name)}</h2><p>${escapeHtml(badge.rule)}</p><p>${earned.has(badge.id) ? 'Earned' : 'Not earned yet'}</p></article>`).join('')}
    </div>
    <section class="dashboard-panel" style="margin-top:16px">
      <h2>Recent XP</h2>
      ${snapshot.progress.events.length ? `<ul>${snapshot.progress.events.slice().reverse().slice(0, 12).map(event => `<li>${escapeHtml(event.ruleId)} · +${event.points}</li>`).join('')}</ul>` : emptyState('No XP yet', 'Finish a focus session, tick a topic, or pass an assessment.')}
    </section>`;
}

function renderProgress(view, snapshot) {
  const ticked = Object.values(snapshot.progress.curriculum).filter(Boolean).length;
  view.innerHTML = `
    ${pageHeader('Progress and mastery', 'See what you have learned and which topics need more practice.')}
    ${dashboardMarkup(snapshot.progress)}
    <h2 class="study-gap">Courses and backup</h2>
    <div class="grid-3">
      <article class="progress-course"><h2>Lessons done</h2><p class="stat-value">${Object.keys(snapshot.progress.lessons).length}</p></article>
      <article class="progress-course"><h2>Checklist ticks</h2><p class="stat-value">${ticked}</p></article>
      <article class="progress-course"><h2>Certificates</h2><p class="stat-value">${Math.max(snapshot.progress.certificates.length, readJson(`erudaiCertificates:${getLearner()?.id}`, []).length)}</p><a href="#/certificates">View certificates</a></article>
    </div>
    <div class="row" style="margin-top:16px">
      <button class="primary-button" id="export-backup" type="button">Export backup</button>
      <label class="outline-button">Import backup <input id="import-backup" type="file" accept="application/json" hidden></label>
    </div>
    <p id="backup-status" role="status"></p>`;
  bindOffline(view);
  view.querySelector('#export-backup').addEventListener('click', () => {
    const blob = new Blob([JSON.stringify(exportBackup(), null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'erudai-backup.json';
    link.click();
    URL.revokeObjectURL(url);
  });
  view.querySelector('#import-backup').addEventListener('change', async event => {
    const file = event.target.files?.[0];
    const status = view.querySelector('#backup-status');
    if (!file) return;
    try {
      const payload = JSON.parse(await file.text());
      importBackup(payload);
      status.textContent = 'Backup restored.';
      notify('Backup restored.');
      renderProgress(view, getSnapshot());
    } catch (error) {
      status.textContent = error.message || 'Could not import that file.';
    }
  });
}

function renderGoals(view, snapshot) {
  view.innerHTML = `
    ${pageHeader('Goals', 'Keep a short list of learning goals on your account.')}
    <form id="daily-goal-form" class="tool-card stack study-gap">
      <h2>Daily goal</h2>
      <p>${snapshot.progress.learning.days[dayKey()]?.xp || 0} of ${snapshot.progress.learning.onboarding.dailyGoal} XP earned today.</p>
      <div class="row">
        <label>Daily XP target <select id="daily-goal">${[10, 20, 40, 60].map(value => `<option value="${value}" ${snapshot.progress.learning.onboarding.dailyGoal === value ? 'selected' : ''}>${value} XP</option>`).join('')}</select></label>
        <button class="outline-button" type="submit">Save daily goal</button>
      </div>
    </form>
    <form id="goal-form" class="tool-card row">
      <label style="flex:1">New goal <input id="goal-input" maxlength="120" required></label>
      <button class="primary-button" type="submit">Save goal</button>
    </form>
    <div class="stack" id="goal-list" style="margin-top:16px">
      ${snapshot.progress.goals.length ? snapshot.progress.goals.map((goal, index) => `<article class="goal-card row"><span>${escapeHtml(goal.text)}</span><button class="ghost-button delete-goal" type="button" data-index="${index}">Remove</button></article>`).join('') : emptyState('No goals yet', 'Add one subject target for this week.')}
    </div>`;
  view.querySelector('#daily-goal-form').addEventListener('submit', event => {
    event.preventDefault();
    updateProgress(p => { p.learning.onboarding.dailyGoal = Number(view.querySelector('#daily-goal').value); });
    notify('Daily goal saved.');
    renderGoals(view, getSnapshot());
  });
  view.querySelector('#goal-form').addEventListener('submit', event => {
    event.preventDefault();
    const text = cleanLearnerText(view.querySelector('#goal-input').value, 120);
    if (!text) return;
    updateProgress(progress => progress.goals.push({ text, at: new Date().toISOString() }));
    award('goal-set', text);
    renderGoals(view, getSnapshot());
  });
  view.querySelector('#goal-list').addEventListener('click', event => {
    const button = event.target.closest('.delete-goal');
    if (!button) return;
    updateProgress(progress => progress.goals.splice(Number(button.dataset.index), 1));
    renderGoals(view, getSnapshot());
  });
}

function renderPlan(view, snapshot) {
  view.innerHTML = `
    ${pageHeader('Weekly plan', 'Name the session, the subject and the day. Keep the plan small enough to finish.')}
    <form id="plan-form" class="tool-card grid-3">
      <label>Day <select id="plan-day"><option>Monday</option><option>Tuesday</option><option>Wednesday</option><option>Thursday</option><option>Friday</option><option>Saturday</option><option>Sunday</option></select></label>
      <label>Subject <input id="plan-subject" maxlength="60" required></label>
      <label>Session <input id="plan-session" maxlength="80" required placeholder="Quadratic equations"></label>
      <button class="primary-button" type="submit">Add to plan</button>
    </form>
    <div class="stack" style="margin-top:16px">
      ${snapshot.progress.plan.length ? snapshot.progress.plan.map((item, index) => `<article class="goal-card row"><strong>${escapeHtml(item.day)}</strong><span>${escapeHtml(item.subject)} · ${escapeHtml(item.session)}</span><button class="ghost-button delete-plan" type="button" data-index="${index}">Remove</button></article>`).join('') : emptyState('No sessions planned', 'Add two short sessions for one subject.')}
    </div>`;
  view.querySelector('#plan-form').addEventListener('submit', event => {
    event.preventDefault();
    updateProgress(progress => progress.plan.push({
      day: view.querySelector('#plan-day').value,
      subject: cleanLearnerText(view.querySelector('#plan-subject').value, 60),
      session: cleanLearnerText(view.querySelector('#plan-session').value, 80)
    }));
    award('goal-set', 'plan');
    renderPlan(view, getSnapshot());
  });
  view.querySelectorAll('.delete-plan').forEach(button => button.addEventListener('click', () => {
    updateProgress(progress => progress.plan.splice(Number(button.dataset.index), 1));
    renderPlan(view, getSnapshot());
  }));
  renderPersonalPlan(view);
}

function statusLabel(status) {
  if (status === 'open') return 'Open';
  if (status === 'closed') return 'Closed';
  return 'Check official dates';
}

function renderOpportunities(view) {
  view.innerHTML = `
    ${pageHeader('Opportunities and bursaries', `NSFAS, government bursaries and scholarships. Dates were checked on ${opportunitiesCheckedOn}. Always confirm on the official site before you apply. MANCI AI never charges a fee and never asks for an NSFAS password.`)}
    <div class="stack">
      ${opportunities.map(item => `
        <article class="feature-card opportunity-card">
          <p class="status-pill status-${escapeHtml(item.status)}">${escapeHtml(statusLabel(item.status))}</p>
          <h2>${escapeHtml(item.title)}</h2>
          <p class="muted">${escapeHtml(item.provider)}</p>
          <p><strong>Opens:</strong> ${escapeHtml(item.opens)} · <strong>Closes:</strong> ${escapeHtml(item.closes)}</p>
          <p>${escapeHtml(item.summary)}</p>
          <p>${escapeHtml(item.who)}</p>
          <div class="row">
            <a class="primary-button" href="${escapeHtml(item.applyUrl)}" target="_blank" rel="noopener noreferrer">Official application page</a>
            <a class="outline-button" href="${escapeHtml(item.source)}" target="_blank" rel="noopener noreferrer">Source</a>
          </div>
        </article>`).join('')}
    </div>`;
}

function renderResources(view) {
  view.innerHTML = `
    ${pageHeader('Free resources', 'Official and free learning sites. External sites need data. The MANCI AI shelf works after the app has been opened once, including in lite mode.')}
    <div class="card-grid">
      ${freeResources.map(item => `
        <article class="feature-card">
          <p class="chip">${escapeHtml(item.kind)}</p>
          <h2>${escapeHtml(item.title)}</h2>
          <p>${escapeHtml(item.summary)}</p>
          <p class="muted">${item.offline ? 'Available offline on this device' : 'Needs a connection'}</p>
          <a class="outline-button" href="${escapeHtml(item.url)}" ${item.url.startsWith('http') ? 'target="_blank" rel="noopener noreferrer"' : ''}>Open</a>
        </article>`).join('')}
    </div>`;
}

function renderProfile(view) {
  if (getLearner()?.role === 'parent') {
    const parent = getLearner();
    view.innerHTML = `${pageHeader('My profile', 'These details are saved to your MANCI AI account.')}
      <form id="profile-form" class="tool-card stack">
        <p class="muted">Parent account · Username: ${escapeHtml(parent.username)}</p>
        <label>Full name <input id="profile-name" maxlength="80" required value="${escapeHtml(parent.name)}"></label>
        <div class="row"><button class="primary-button" type="submit">Save profile</button><button class="outline-button" id="profile-signout" type="button">Sign out</button></div>
        <p id="profile-status" role="status"></p>
      </form>`;
    view.querySelector('#profile-form').addEventListener('submit', async event => {
      event.preventDefault();
      const status = view.querySelector('#profile-status');
      try {
        await saveLearner({ name: view.querySelector('#profile-name').value, grade: '', school: '', province: '', subjects: [] });
        status.textContent = 'Profile saved to your account.';
      } catch (error) {
        status.textContent = error.message;
      }
    });
    view.querySelector('#profile-signout').addEventListener('click', async () => {
      await signOutLearner();
      location.hash = '#/family';
      location.reload();
    });
    return;
  }

  const learner = getLearner() || { name: '', grade: '12', school: '', province: '', subjects: [] };
  view.innerHTML = `
    ${pageHeader('My profile', 'These details are saved to your MANCI AI account.')}
    <form id="profile-form" class="tool-card stack">
      <p class="muted">Username: ${escapeHtml(learner.username || '')}</p>
      <label>Full name <input id="profile-name" maxlength="80" required value="${escapeHtml(learner.name)}"></label>
      <label>Grade
        <select id="profile-grade">
          ${['12'].map(grade => `<option ${learner.grade === grade ? 'selected' : ''}>${grade}</option>`).join('')}
        </select>
      </label>
      <label>School <input id="profile-school" maxlength="80" value="${escapeHtml(learner.school || '')}"></label>
      <label>Province <input id="profile-province" maxlength="40" value="${escapeHtml(learner.province || '')}"></label>
      <label>Subjects, separated by commas <input id="profile-subjects" value="${escapeHtml((learner.subjects || []).join(', '))}"></label>
      <div class="row">
        <button class="primary-button" type="submit">Save profile</button>
        <button class="outline-button" id="profile-signout" type="button">Sign out</button>
      </div>
      <div class="row"><a class="outline-button" href="#/welcome">Edit study preferences</a><a class="outline-button" href="#/plans">Plans</a><a class="outline-button" href="#/offline">Offline study</a><a class="outline-button" href="#/family">Family sharing</a></div>
      <p id="profile-status" role="status"></p>
    </form>`;
  view.querySelector('#profile-form').addEventListener('submit', async event => {
    event.preventDefault();
    const status = view.querySelector('#profile-status');
    try {
      await saveLearner({
        name: view.querySelector('#profile-name').value,
        grade: view.querySelector('#profile-grade').value,
        school: view.querySelector('#profile-school').value,
        province: view.querySelector('#profile-province').value,
        subjects: view.querySelector('#profile-subjects').value.split(','),
      });
      status.textContent = 'Profile saved to your account.';
      notify('Learner profile saved.');
    } catch (error) {
      status.textContent = error.message;
    }
  });
  view.querySelector('#profile-signout').addEventListener('click', async () => {
    if (getSyncStatus().pending && navigator.onLine !== false) await syncProgress();
    await signOutLearner();
    location.reload();
  });
}
