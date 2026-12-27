import { escapeHtml as e } from '../shared/dom.js';
import { studyModules } from '../data/modules.js';
import { courses } from '../data/courses.js';
import { encyclopedia } from '../data/knowledge.js';
import { subjects } from '../data/subjects.js';
import { badges } from '../data/achievements.js';
import { getSnapshot, updateProgress, award, recordActivity, syncProgress, getSyncStatus } from '../services/progress.js';
import { getLearner, saveLearner } from '../services/learner.js';
import { canUseNetwork } from '../services/lite.js';
import { currentPlan, hasFeature } from '../services/plans.js';
import { createAiService } from '../services/ai-service.js';
import { generateLocal, MAX_SOURCE } from '../services/generate.js';
import { readStudyFile } from '../services/files.js';
import { notify } from '../components/notifications.js';
import {
  normaliseLearning, streakInfo, levelInfo, weekActivity, dayKey, scheduleReview,
  intervalLabel, allCards, dueCards, recordTopic, masteryList, studyPath,
  availableModules
} from '../services/learning.js';
import {
  params, header, alignmentMarkup, materialMarkup, bindAudio, stopSpeech,
  mountQuiz, initialDifficulty, bytes, speak, speechSupported
} from './study-ui.js';

const progressNow = () => getSnapshot().progress;
const learningNow = () => normaliseLearning(progressNow().learning);

function go(hash) {
  if (location.hash === hash) window.dispatchEvent(new HashChangeEvent('hashchange'));
  else location.hash = hash;
}

export function statsMarkup(progress) {
  const learning = normaliseLearning(progress.learning);
  const streak = streakInfo(progress);
  const level = levelInfo(progress.xp);
  const today = learning.days[dayKey()]?.xp || 0;
  const goal = learning.onboarding.dailyGoal;
  return `<div class="study-stats">
    <article class="dashboard-panel"><p class="muted">Daily goal</p><p class="stat-value">${today}<small> / ${goal} XP</small></p>
      <progress max="${goal}" value="${Math.min(today, goal)}" aria-label="Daily goal progress"></progress>
      <p class="muted">${today >= goal ? 'Goal reached today' : `${goal - today} XP to go`}</p></article>
    <article class="dashboard-panel"><p class="muted">Study streak</p><p class="stat-value">${streak.current}<small> ${streak.current === 1 ? 'day' : 'days'}</small></p>
      <p class="muted">${streak.today ? 'You studied today' : streak.current ? 'Study today to keep your streak' : 'Start by completing an activity'}</p></article>
    <article class="dashboard-panel"><p class="muted">Level ${level.level}</p><p class="stat-value">${progress.xp}<small> XP</small></p>
      <progress max="100" value="${level.into}" aria-label="Progress to next level"></progress>
      <p class="muted">${100 - level.into} XP to level ${level.level + 1}</p></article>
  </div>`;
}

export function pathMarkup(progress, limit = 6) {
  const path = studyPath(progress, getLearner()).slice(0, limit);
  return `<ol class="study-path">${path.map(item => `<li>
    <div><strong>${e(item.title)}</strong><p class="muted">${e(item.reason)}</p>
    ${item.module ? alignmentMarkup(item.module.alignment) : ''}</div>
    <a class="outline-button" href="${e(item.href)}">Open</a>
  </li>`).join('')}</ol>`;
}

export function overviewStudyMarkup(progress) {
  const learning = normaliseLearning(progress.learning);
  const due = dueCards(progress).length;
  const earned = new Set(progress.badges);
  const nextBadge = badges.find(badge => !earned.has(badge.id));
  return `
    ${!learning.onboarding.done ? `<section class="dashboard-panel onboarding-prompt"><div><h2>Set up your free study plan</h2><p>Choose your subjects, daily goal and preferred way to learn.</p></div><a class="primary-button" href="#/welcome">Set up my study plan</a></section>` : ''}
    ${statsMarkup(progress)}
    <section class="dashboard-panel study-record study-gap">
      <div class="row study-between">
        <h2>Study record</h2>
        <a href="#/xp">XP and badges</a>
      </div>
      <p class="muted">${earned.size} of ${badges.length} badges earned. Points mark completed study. They are not a school mark.</p>
      <ul class="badge-row">
        ${badges.map(badge => `<li class="${earned.has(badge.id) ? 'is-earned' : ''}"><strong>${e(badge.name)}</strong><span>${earned.has(badge.id) ? 'Earned' : e(badge.rule)}</span></li>`).join('')}
      </ul>
      ${nextBadge ? `<p class="muted">Next badge: ${e(nextBadge.name)} — ${e(nextBadge.rule)}.</p>` : '<p class="muted">Every listed badge is earned.</p>'}
    </section>
    <div class="study-shortcuts">
      <a class="study-shortcut" href="#/study"><strong>Short lessons</strong><span>Learn in 4–6 minutes</span></a>
      <a class="study-shortcut" href="#/create"><strong>Create from notes</strong><span>Quizzes and flashcards</span></a>
      <a class="study-shortcut" href="#/review"><strong>Review flashcards</strong><span>${due} ${due === 1 ? 'card' : 'cards'} ready</span></a>
      <a class="study-shortcut" href="#/progress"><strong>My mastery</strong><span>See your progress</span></a>
    </div>
    <section class="dashboard-panel study-gap"><div class="row study-between"><h2>Your study path</h2><a href="#/plan">View full path</a></div>${pathMarkup(progress, 3)}</section>
    <div class="row study-gap study-between"><a href="#/offline">Offline study and syncing</a><a href="#/plans">Plan: ${e(currentPlan().name)}</a></div>`;
}

export function renderWelcome(view) {
  const learner = getLearner();
  const settings = learningNow().onboarding;
  const chosen = settings.subjects.length ? settings.subjects : (learner?.subjects || []);
  const defaults = chosen.length ? chosen : ['Mathematics'];
  view.innerHTML = `
    ${header(`Welcome${learner ? `, ${learner.name.split(' ')[0]}` : ''}`, 'Set up your free study plan. You can change these choices later.')}
    <form class="tool-card stack onboarding-card" id="onboarding-form">
      <label>Grade
        <select id="welcome-grade">${['12'].map(grade => `<option value="${grade}" ${String(learner?.grade || '12') === grade ? 'selected' : ''}>Grade ${grade}</option>`).join('')}</select>
      </label>
      <fieldset class="choice-group"><legend>Subjects you want to study</legend>
        <div class="subject-options">${subjects.map(subject => `<label class="choice"><input type="checkbox" name="subject" value="${e(subject.name)}" ${defaults.includes(subject.name) ? 'checked' : ''}><span>${e(subject.name)}</span></label>`).join('')}</div>
      </fieldset>
      <label>Daily goal
        <select id="welcome-goal">
          ${[[10, '10 XP · a few minutes'], [20, '20 XP · about 10 minutes'], [40, '40 XP · about 20 minutes'], [60, '60 XP · about 30 minutes']].map(([value, label]) => `<option value="${value}" ${settings.dailyGoal === value ? 'selected' : ''}>${label}</option>`).join('')}
        </select>
      </label>
      <label>How do you prefer to study?
        <select id="welcome-preference">
          ${[['mixed', 'A mix of reading, listening and diagrams'], ['text', 'Start with reading'], ['audio', 'Start with a summary and audio'], ['visual', 'Start with diagrams']].map(([value, label]) => `<option value="${value}" ${settings.preference === value ? 'selected' : ''}>${label}</option>`).join('')}
        </select>
      </label>
      <label>How confident do you feel?
        <select id="welcome-confidence">
          ${[['new', 'I need extra support'], ['some', 'I know some of the basics'], ['confident', 'I am ready for a challenge']].map(([value, label]) => `<option value="${value}" ${settings.confidence === value ? 'selected' : ''}>${label}</option>`).join('')}
        </select>
      </label>
      <label>What are you preparing for?
        <select id="welcome-target">
          ${[['', 'General learning'], ['School tests', 'School tests'], ['National Senior Certificate (NSC)', 'National Senior Certificate (NSC)'], ['IEB', 'IEB examinations']].map(([value, label]) => `<option value="${e(value)}" ${settings.target === value ? 'selected' : ''}>${e(label)}</option>`).join('')}
        </select>
      </label>
      <p id="welcome-status" role="status"></p>
      <div class="row"><button class="primary-button" type="submit">Start learning for free</button><button class="ghost-button" type="button" id="welcome-skip">Skip for now</button></div>
    </form>`;

  view.querySelector('#welcome-skip').addEventListener('click', () => {
    updateProgress(progress => {
      progress.learning.onboarding.done = true;
      progress.learning.onboarding.skipped = true;
    });
    go('#/overview');
  });
  view.querySelector('#onboarding-form').addEventListener('submit', async event => {
    event.preventDefault();
    const form = event.currentTarget;
    const selected = [...form.querySelectorAll('input[name="subject"]:checked')].map(input => input.value);
    const status = view.querySelector('#welcome-status');
    if (!selected.length) {
      status.textContent = 'Choose at least one subject.';
      return;
    }
    if (selected.length > 8) {
      status.textContent = 'Choose up to eight subjects.';
      return;
    }
    const grade = view.querySelector('#welcome-grade').value;
    updateProgress(progress => {
      progress.learning.onboarding = {
        done: true,
        skipped: false,
        subjects: selected,
        dailyGoal: Number(view.querySelector('#welcome-goal').value),
        preference: view.querySelector('#welcome-preference').value,
        confidence: view.querySelector('#welcome-confidence').value,
        target: view.querySelector('#welcome-target').value
      };
    });
    const button = form.querySelector('[type="submit"]');
    button.disabled = true;
    if (learner && navigator.onLine !== false) {
      try {
        await saveLearner({ ...learner, grade, subjects: selected });
      } catch {
        updateProgress(progress => { progress.learning.onboarding.pendingGrade = grade; });
        notify('Study preferences saved on this device.');
      }
    } else if (learner && grade !== learner.grade) {
      updateProgress(progress => { progress.learning.onboarding.pendingGrade = grade; });
      notify('Study preferences saved. Update your grade in My profile when you are online.');
    }
    go('#/overview');
  });
}

function moduleCard(module, learning) {
  const record = learning.modules[module.id];
  return `<article class="feature-card stack">
    <p class="hero-kicker">${e(module.subject)} · ${module.minutes} min</p>
    <h2>${e(module.title)}</h2>
    ${alignmentMarkup(module.alignment)}
    <p class="muted">${record?.completed ? `Completed · best score ${record.best ?? 0}%` : record ? 'In progress' : 'Not started'}</p>
    <a class="primary-button" href="#/study?module=${e(module.id)}">${record?.completed ? 'Review lesson' : record ? 'Continue lesson' : 'Start lesson'}</a>
  </article>`;
}

export function renderStudy(view) {
  const progress = progressNow();
  const learning = normaliseLearning(progress.learning);
  const module = studyModules.find(item => item.id === params().get('module'));
  if (!module) {
    const learner = getLearner();
    const available = availableModules(learner, progress);
    view.innerHTML = `${header('Grade 12 lessons', 'Each lesson takes a few minutes and ends with a quick quiz. School study is Grade 12 only. Curriculum labels are unofficial.')}
      <label class="study-filter">Filter by subject
        <select id="module-filter"><option value="">All subjects</option>${[...new Set(available.map(item => item.subject))].map(subject => `<option>${e(subject)}</option>`).join('')}</select>
      </label>
      <div class="card-grid" id="module-list"></div>`;
    const paint = () => {
      const filter = view.querySelector('#module-filter').value;
      const list = available.filter(item => !filter || item.subject === filter);
      view.querySelector('#module-list').innerHTML = list.map(item => moduleCard(item, learningNow())).join('');
    };
    view.querySelector('#module-filter').addEventListener('change', paint);
    paint();
    return;
  }

  if (!learning.modules[module.id]) {
    updateProgress(p => { p.learning.modules[module.id] = { completed: false, attempts: 0, best: 0, startedAt: Date.now() }; });
  }
  const topic = { id: `module:${module.id}`, title: module.title, subject: module.subject };
  const mastery = masteryList(progressNow()).find(item => item.id === topic.id);
  let difficulty = initialDifficulty();
  if (mastery?.state === 'Needs practice') difficulty = 'foundation';
  if (mastery?.state === 'Mastered') difficulty = 'challenge';

  view.innerHTML = `
    <a class="back-link" href="#/study">← All short lessons</a>
    ${header(module.title, `${module.subject} · ${module.minutes} minutes`)}
    <article class="tool-card stack" id="module-material">
      ${alignmentMarkup(module.alignment)}
      ${materialMarkup(module, learning.onboarding.preference)}
      <div class="row">
        <a class="outline-button" href="#/review?deck=${encodeURIComponent(`module:${module.id}`)}">Practise flashcards</a>
        <a class="outline-button" href="#/create?lesson=${encodeURIComponent(`module:${module.id}`)}">Create another study set</a>
        <a class="outline-button" href="#/tutor?topic=${encodeURIComponent(module.title)}">Ask Tutor AI</a>
        <a class="outline-button" href="#/premium?feature=revision&source=${encodeURIComponent(`module:${module.id}`)}">Revision sheet${hasFeature('revision') ? '' : ' · Student Pass'}</a>
      </div>
    </article>
    <section class="dashboard-panel study-gap"><h2>Check your understanding</h2><div id="module-quiz"></div><div id="module-next"></div></section>`;
  bindAudio(view.querySelector('#module-material'), { full: module.text, summary: module.summary.join(' ') });
  mountQuiz(view.querySelector('#module-quiz'), {
    questions: module.quiz,
    topic,
    difficulty,
    onFinish: result => {
      const previous = learningNow().modules[module.id] || {};
      const percent = Math.round(100 * result.correct / result.total);
      updateProgress(p => {
        p.learning.modules[module.id] = {
          ...previous,
          completed: Boolean(previous.completed || result.passed),
          attempts: (previous.attempts || 0) + 1,
          best: Math.max(previous.best || 0, percent),
          updatedAt: Date.now()
        };
      });
      if (result.passed && !previous.completed) award('module-complete', module.id);
      const next = studyPath(progressNow(), getLearner()).find(item => item.href !== `#/study?module=${module.id}`);
      view.querySelector('#module-next').innerHTML = `<div class="row study-gap">
        ${next ? `<a class="primary-button" href="${e(next.href)}">Next: ${e(next.title)}</a>` : ''}
        <a class="outline-button" href="#/progress">View progress</a></div>`;
    }
  });
  return stopSpeech;
}

function lessonSources() {
  const list = [];
  for (const module of studyModules) list.push({ id: `module:${module.id}`, title: module.title, subject: module.subject, text: module.text, alignment: module.alignment });
  for (const course of courses) {
    for (const lesson of course.lessons) list.push({ id: `course:${lesson.id}`, title: `${course.title}: ${lesson.title}`, subject: 'General', text: lesson.body, alignment: null });
  }
  for (const entry of encyclopedia) list.push({ id: `knowledge:${entry.id}`, title: entry.title, subject: entry.subject, text: `${entry.summary} ${entry.body}`, alignment: null });
  return list;
}

function makeId() {
  return `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`;
}

export function renderCreate(view) {
  const query = params();
  const existing = learningNow().decks.find(deck => deck.id === query.get('deck'));
  if (existing) return renderDeck(view, existing.id);

  const lessons = lessonSources();
  const selectedLesson = lessons.find(item => item.id === query.get('lesson'));
  let uploaded = false;
  let disposed = false;
  let reading = false;
  const controller = new AbortController();

  view.innerHTML = `
    ${header('Create a study set', 'Turn your notes, a PDF or a lesson into a quiz, flashcards, a summary and a diagram.')}
    <form id="create-form" class="tool-card stack">
      <div class="grid-2">
        <label>Upload notes or a PDF
          <input id="study-file" type="file" accept=".pdf,.txt,.md,.markdown,.csv,application/pdf,text/plain,text/markdown">
          <small class="muted">PDF, TXT or Markdown. Files are read on this device.</small>
        </label>
        <label>Or choose a lesson
          <select id="study-lesson"><option value="">Choose a lesson</option>
            ${lessons.map(item => `<option value="${e(item.id)}" ${selectedLesson?.id === item.id ? 'selected' : ''}>${e(item.title)}</option>`).join('')}
          </select>
        </label>
      </div>
      <label>Study set title <input id="study-title" maxlength="100" placeholder="For example, Cell biology" value="${e(selectedLesson?.title || '')}"></label>
      <label>Notes or lesson text
        <textarea id="study-text" rows="8" maxlength="${MAX_SOURCE}" required placeholder="Paste your notes here, upload a file, or choose a lesson.">${e(selectedLesson?.text || '')}</textarea>
      </label>
      <div class="grid-2">
        <label>Subject
          <select id="study-subject"><option>My notes</option><option>General</option>${subjects.map(subject => `<option ${selectedLesson?.subject === subject.name ? 'selected' : ''}>${e(subject.name)}</option>`).join('')}</select>
        </label>
        <label>Curriculum or exam tag, optional
          <select id="study-alignment">
            <option value="">No tag</option>
            <option value="CAPS">CAPS</option>
            <option value="NSC">National Senior Certificate (NSC)</option>
            <option value="IEB">IEB</option>
          </select>
        </label>
      </div>
      <label>Creation method
        <select id="study-method">
          <option value="local">Instant · works offline</option>
          <option value="ai" ${canUseNetwork() ? '' : 'disabled'}>Use Tutor AI${canUseNetwork() ? '' : ' · unavailable offline or in Lite mode'}</option>
        </select>
      </label>
      <p class="muted" id="method-note">Instant creation uses sentences from your notes. AI creation sends the text through the MANCI AI server to a free AI service.</p>
      <button class="primary-button" type="submit" id="create-submit">Create quiz and flashcards</button>
      <p id="create-status" role="status"></p>
    </form>
    <section class="study-gap">
      <h2>Saved study sets</h2>
      <div class="card-grid" id="saved-decks">${deckList()}</div>
    </section>`;

  const text = view.querySelector('#study-text');
  const title = view.querySelector('#study-title');
  const subject = view.querySelector('#study-subject');
  const status = view.querySelector('#create-status');
  const lesson = view.querySelector('#study-lesson');
  const submit = view.querySelector('#create-submit');

  if (selectedLesson?.subject === 'General') subject.value = 'General';

  lesson.addEventListener('change', () => {
    const item = lessons.find(entry => entry.id === lesson.value);
    if (!item) return;
    text.value = item.text;
    title.value = item.title;
    subject.value = item.subject;
    view.querySelector('#study-file').value = '';
    uploaded = false;
    status.textContent = 'Lesson loaded.';
  });

  view.querySelector('#study-file').addEventListener('change', async event => {
    const file = event.target.files?.[0];
    if (!file) return;
    reading = true;
    submit.disabled = true;
    status.textContent = 'Reading file…';
    try {
      const result = await readStudyFile(file, message => { if (!disposed) status.textContent = message; });
      if (disposed) return;
      text.value = result.text;
      title.value = result.title;
      lesson.value = '';
      uploaded = true;
      status.textContent = result.truncated
        ? `Loaded the first ${result.text.length.toLocaleString('en-ZA')} characters. Shorten or edit the text before creating your set.`
        : 'File loaded. Check the text, then create your study set.';
    } catch (error) {
      if (!disposed) status.textContent = error.message;
    } finally {
      reading = false;
      if (!disposed) submit.disabled = false;
    }
  });

  view.querySelector('#create-form').addEventListener('submit', async event => {
    event.preventDefault();
    if (reading) return;
    const source = text.value.trim();
    let local;
    try {
      local = generateLocal(source);
    } catch (error) {
      status.textContent = error.message;
      return;
    }
    const current = progressNow();
    const plan = currentPlan();
    if (normaliseLearning(current.learning).decks.length >= plan.decks) {
      status.innerHTML = `Your ${e(plan.name)} plan includes ${plan.decks} saved study sets. Delete one to create another, or <a href="#/plans">compare plans</a>. Your existing study sets remain available.`;
      return;
    }
    submit.disabled = true;
    let material = local;
    let method = 'local';
    let fallback = '';
    if (view.querySelector('#study-method').value === 'ai') {
      if (canUseNetwork()) {
        status.textContent = 'Creating your study set with Tutor AI…';
        try {
          const result = await createAiService().ask(source, { mode: 'generate', signal: controller.signal });
          if (!result.material) throw new Error('Tutor AI did not return a study set.');
          material = result.material;
          method = 'ai';
        } catch (error) {
          if (disposed) return;
          fallback = `${error.message} Your study set was created on this device.`;
        }
      } else {
        fallback = 'Your study set was created on this device because Tutor AI is unavailable.';
      }
    }
    if (disposed) return;

    const selected = lessons.find(item => item.id === lesson.value);
    const unchangedLesson = selected && !uploaded && selected.text.trim() === source;
    const tag = view.querySelector('#study-alignment').value;
    let alignment = null;
    let personal = true;
    if (tag === 'CAPS') alignment = { curriculum: 'CAPS' };
    else if (tag === 'NSC') alignment = { exam: 'National Senior Certificate (NSC)' };
    else if (tag === 'IEB') alignment = { exam: 'IEB' };
    else if (unchangedLesson && selected.alignment) {
      alignment = selected.alignment;
      personal = false;
    }
    const deck = {
      id: makeId(),
      title: title.value.trim() || selected?.title || 'My study set',
      subject: subject.value,
      createdAt: Date.now(),
      method,
      alignment,
      personal,
      text: source,
      summary: material.summary?.length ? material.summary : local.summary,
      diagram: material.diagram?.length ? material.diagram : local.diagram,
      cards: material.flashcards,
      quiz: material.quiz,
      attempts: 0,
      best: null
    };
    const snapshot = progressNow();
    if (bytes({ progress: { ...snapshot, learning: { ...snapshot.learning, decks: [...snapshot.learning.decks, deck] } } }) > 450_000) {
      status.textContent = 'Your saved study sets are full. Delete a study set and try again.';
      submit.disabled = false;
      return;
    }
    updateProgress(p => { p.learning.decks.unshift(deck); });
    award('deck-created', deck.id);
    if (fallback) notify(fallback);
    else notify('Study set saved.');
    go(`#/create?deck=${encodeURIComponent(deck.id)}`);
  });

  return () => {
    disposed = true;
    controller.abort();
    stopSpeech();
  };
}

function deckList() {
  const decks = learningNow().decks;
  if (!decks.length) return '<p class="muted">Your study sets will appear here and remain available offline.</p>';
  return decks.map(deck => `<article class="feature-card stack">
    <p class="hero-kicker">${e(deck.subject)}</p><h3>${e(deck.title)}</h3>
    <p class="muted">${deck.cards.length} flashcards · ${deck.quiz.length} quiz questions${deck.best == null ? '' : ` · best ${deck.best}%`}</p>
    <a class="outline-button" href="#/create?deck=${e(deck.id)}">Open study set</a>
  </article>`).join('');
}

function renderDeck(view, id) {
  const deck = learningNow().decks.find(item => item.id === id);
  view.innerHTML = `
    <a class="back-link" href="#/create">← All study sets</a>
    ${header(deck.title, `${deck.subject} · ${deck.method === 'ai' ? 'Created with AI' : 'Created on this device'}`)}
    <article class="tool-card stack" id="deck-material">
      ${alignmentMarkup(deck.alignment, deck.personal !== false)}
      ${materialMarkup(deck, learningNow().onboarding.preference)}
      <div class="row">
        <a class="primary-button" href="#/review?deck=${encodeURIComponent(`deck:${deck.id}`)}">Study ${deck.cards.length} flashcards</a>
        <a class="outline-button" href="#/premium?feature=revision&source=${encodeURIComponent(`deck:${deck.id}`)}">Revision sheet${hasFeature('revision') ? '' : ' · Student Pass'}</a>
        <button class="ghost-button" type="button" id="delete-deck">Delete study set</button>
      </div>
    </article>
    <section class="dashboard-panel study-gap"><h2>Quiz</h2><div id="deck-quiz"></div></section>`;
  bindAudio(view.querySelector('#deck-material'), { full: deck.text || deck.summary.join(' '), summary: deck.summary.join(' ') });
  mountQuiz(view.querySelector('#deck-quiz'), {
    questions: deck.quiz,
    topic: { id: `deck:${deck.id}`, title: deck.title, subject: deck.subject },
    difficulty: initialDifficulty(),
    onFinish: result => {
      updateProgress(p => {
        const saved = p.learning.decks.find(item => item.id === id);
        if (!saved) return;
        const percent = Math.round(100 * result.correct / result.total);
        saved.attempts = (saved.attempts || 0) + 1;
        saved.best = Math.max(saved.best || 0, percent);
      });
    }
  });
  view.querySelector('#delete-deck').addEventListener('click', () => {
    if (!window.confirm(`Delete "${deck.title}" and its flashcard progress?`)) return;
    updateProgress(p => {
      p.learning.decks = p.learning.decks.filter(item => item.id !== id);
      for (const key of Object.keys(p.learning.reviews)) {
        if (key.startsWith(`deck:${id}:`)) delete p.learning.reviews[key];
      }
      delete p.learning.topics[`deck:${id}`];
    });
    notify('Study set deleted.');
    go('#/create');
  });
  return stopSpeech;
}

export function renderReview(view) {
  let deckId = params().get('deck') || '';
  let revealed = false;
  let currentId = '';
  let practiceAhead = false;
  let reviewed = 0;
  const skipped = new Set();

  const learning = learningNow();
  const options = [
    ['', 'All flashcards'],
    ['starter', 'Starter flashcards'],
    ...studyModules.filter(module => learning.modules[module.id]).map(module => [`module:${module.id}`, module.title]),
    ...learning.decks.map(deck => [`deck:${deck.id}`, deck.title])
  ];
  if (deckId && !options.some(([id]) => id === deckId)) deckId = '';

  view.innerHTML = `${header('Flashcard review', 'Recall the answer, reveal the card, and rate how well you remembered it.')}
    <label class="study-filter">Flashcard set
      <select id="review-deck">${options.map(([id, label]) => `<option value="${e(id)}" ${id === deckId ? 'selected' : ''}>${e(label)}</option>`).join('')}</select>
    </label>
    <section class="tool-card stack review-panel" id="review-panel"></section>`;

  const panel = view.querySelector('#review-panel');
  const paint = () => {
    stopSpeech();
    const progress = progressNow();
    const state = normaliseLearning(progress.learning);
    const cards = allCards(progress).filter(card => !deckId || card.deckId === deckId);
    let queue = dueCards(progress, Date.now(), deckId).filter(card => !skipped.has(card.id));
    if (practiceAhead) {
      queue = cards.filter(card => !skipped.has(card.id))
        .sort((a, b) => (state.reviews[a.id]?.due || 0) - (state.reviews[b.id]?.due || 0));
    }
    const card = queue.find(item => item.id === currentId) || queue[0];
    const learned = cards.filter(item => state.reviews[item.id]).length;
    if (!card) {
      const upcoming = cards.map(item => state.reviews[item.id]?.due).filter(Boolean).sort((a, b) => a - b)[0];
      panel.innerHTML = `<h2>${reviewed ? 'Review session complete' : 'No flashcards are due'}</h2>
        <p>${reviewed ? `You reviewed ${reviewed} ${reviewed === 1 ? 'card' : 'cards'}. ` : ''}${upcoming ? `Next review: ${e(new Date(upcoming).toLocaleString('en-ZA', { dateStyle: 'medium', timeStyle: 'short' }))}.` : 'Create a study set to add more flashcards.'}</p>
        <div class="row">
          ${cards.length ? '<button class="outline-button" type="button" id="review-ahead">Review this set again</button>' : ''}
          <a class="primary-button" href="#/create">Create a study set</a>
        </div>`;
      panel.querySelector('#review-ahead')?.addEventListener('click', () => {
        practiceAhead = true;
        skipped.clear();
        currentId = '';
        revealed = false;
        paint();
      });
      return;
    }
    currentId = card.id;
    const previous = state.reviews[card.id];
    const module = card.deckId.startsWith('module:') ? studyModules.find(item => `module:${item.id}` === card.deckId) : null;
    const deck = card.deckId.startsWith('deck:') ? state.decks.find(item => `deck:${item.id}` === card.deckId) : null;
    panel.innerHTML = `
      <div class="row study-between"><span class="chip">${e(card.subject)}</span><span class="muted">${queue.length} remaining · ${learned}/${cards.length} studied</span></div>
      ${module ? alignmentMarkup(module.alignment) : deck ? alignmentMarkup(deck.alignment, deck.personal !== false) : ''}
      <div class="review-card">
        <p class="muted">${previous ? 'Review' : 'New card'}</p>
        <h2 id="review-front">${e(card.front)}</h2>
        <div id="review-back" ${revealed ? '' : 'hidden'}><hr><p>${e(card.back)}</p></div>
      </div>
      <div class="row">
        ${revealed ? '' : '<button class="primary-button" type="button" id="review-reveal">Show answer</button>'}
        ${speechSupported() ? '<button class="outline-button" type="button" id="review-listen">Listen</button>' : ''}
        <button class="ghost-button" type="button" id="review-skip">Skip card</button>
      </div>
      <p class="muted" id="review-audio" role="status"></p>
      ${revealed ? `<fieldset class="rating-group"><legend>How well did you remember?</legend><div class="rating-grid">
        ${[['again', 'Again'], ['hard', 'Hard'], ['good', 'Good'], ['easy', 'Easy']].map(([rating, label]) => `<button type="button" class="${rating === 'good' ? 'primary-button' : 'outline-button'}" data-rating="${rating}"><strong>${label}</strong><small>${e(intervalLabel(previous, rating))}</small></button>`).join('')}
      </div></fieldset>` : ''}`;

    panel.querySelector('#review-reveal')?.addEventListener('click', () => { revealed = true; paint(); });
    panel.querySelector('#review-listen')?.addEventListener('click', () => {
      speak(revealed ? `${card.front} ${card.back}` : card.front, panel.querySelector('#review-audio'));
    });
    panel.querySelector('#review-skip')?.addEventListener('click', () => {
      skipped.add(card.id);
      currentId = '';
      revealed = false;
      paint();
    });
    panel.querySelectorAll('[data-rating]').forEach(button => button.addEventListener('click', () => {
      const rating = button.dataset.rating;
      const now = Date.now();
      const eligible = !previous || previous.due <= now;
      updateProgress(p => {
        p.learning.reviews[card.id] = scheduleReview(previous, rating, now);
        recordTopic(p, { id: card.topicId, title: card.topic, subject: card.subject }, rating !== 'again', now);
      });
      if (eligible && rating !== 'again') award('flashcard-review', card.id);
      else recordActivity();
      reviewed += 1;
      skipped.add(card.id);
      currentId = '';
      revealed = false;
      paint();
    }));
  };
  view.querySelector('#review-deck').addEventListener('change', event => {
    deckId = event.target.value;
    skipped.clear();
    currentId = '';
    revealed = false;
    practiceAhead = false;
    paint();
  });
  paint();
  return stopSpeech;
}

export function offlineMarkup() {
  const sync = getSyncStatus();
  return `<section class="dashboard-panel stack study-gap" id="offline-panel">
    <h2>Offline study</h2>
    <p id="offline-status" role="status">Checking saved files…</p>
    <p class="muted" id="sync-status">${sync.pending ? e(sync.error || 'Some progress is saved on this device and is waiting to sync.') : 'Your progress is saved to your account.'}</p>
    <div class="row">
      <button class="outline-button" type="button" id="save-offline">Save for offline study</button>
      <button class="ghost-button" type="button" id="sync-now">Sync progress</button>
    </div>
  </section>`;
}

export function bindOffline(view) {
  const status = view.querySelector('#offline-status');
  if (!status) return;
  const check = async () => {
    if (!('serviceWorker' in navigator) || !('caches' in window)) {
      status.textContent = 'This browser does not support offline storage for the app.';
      return;
    }
    try {
      const registration = await navigator.serviceWorker.getRegistration();
      const cached = await caches.match(new URL('./index.html', location.href).href, { ignoreSearch: true });
      status.textContent = registration?.active && cached
        ? 'Ready for offline study. Lessons, saved study sets and flashcards can open without a connection.'
        : 'Offline files are still being saved. Stay connected for a moment.';
    } catch {
      status.textContent = 'Offline storage could not be checked.';
    }
  };
  check();
  view.querySelector('#save-offline')?.addEventListener('click', async event => {
    const button = event.currentTarget;
    if (!('serviceWorker' in navigator)) return check();
    button.disabled = true;
    status.textContent = 'Saving offline files…';
    try {
      const registration = await navigator.serviceWorker.register('./sw.js');
      await navigator.serviceWorker.ready;
      const worker = registration.active;
      await new Promise((resolve, reject) => {
        const channel = new MessageChannel();
        const timer = setTimeout(() => reject(new Error('Saving took too long. Try again.')), 30000);
        channel.port1.onmessage = event => {
          clearTimeout(timer);
          if (event.data?.ok) resolve();
          else reject(new Error('Some files could not be saved. Connect to the internet and try again.'));
        };
        worker.postMessage({ type: 'SAVE_OFFLINE' }, [channel.port2]);
      });
      await check();
    } catch (error) {
      status.textContent = error.message;
    } finally {
      button.disabled = false;
    }
  });
  view.querySelector('#sync-now')?.addEventListener('click', async () => {
    const syncStatus = view.querySelector('#sync-status');
    syncStatus.textContent = 'Syncing…';
    const ok = await syncProgress({ pull: true });
    syncStatus.textContent = ok ? 'Your progress is saved to your account.' : (getSyncStatus().error || 'You are offline. Progress remains saved on this device.');
  });
}

export function dashboardMarkup(progress) {
  const learning = normaliseLearning(progress.learning);
  const mastery = masteryList(progress);
  const week = weekActivity(progress);
  const max = Math.max(learning.onboarding.dailyGoal, ...week.map(day => day.xp));
  const completed = Object.values(learning.modules).filter(item => item.completed).length;
  const reviews = Object.values(learning.reviews);
  const streak = streakInfo(progress);
  const earned = new Set(progress.badges);
  const order = { 'Needs practice': 0, Learning: 1, Mastered: 2, 'Not started': 3 };
  mastery.sort((a, b) => (order[a.state] ?? 4) - (order[b.state] ?? 4));
  return `
    ${statsMarkup(progress)}
    <div class="grid-2 study-gap">
      <section class="dashboard-panel">
        <h2>Last 7 days</h2>
        <div class="week-chart" role="img" aria-label="${e(week.map(day => `${day.date.toLocaleDateString('en-ZA', { weekday: 'short' })}: ${day.xp} XP`).join(', '))}">
          ${week.map(day => `<div class="week-day"><span>${day.xp}</span><div class="week-track"><div class="week-bar" style="height:${Math.round(100 * day.xp / max)}%"></div></div><span>${e(day.date.toLocaleDateString('en-ZA', { weekday: 'short' }))}</span></div>`).join('')}
        </div>
      </section>
      <section class="dashboard-panel">
        <h2>Study activity</h2>
        <dl class="activity-list">
          <div><dt>Short lessons completed</dt><dd>${completed}</dd></div>
          <div><dt>Flashcards studied</dt><dd>${reviews.length}</dd></div>
          <div><dt>Flashcards due now</dt><dd>${reviews.filter(item => item.due <= Date.now()).length}</dd></div>
          <div><dt>Study sets created</dt><dd>${learning.decks.length}</dd></div>
          <div><dt>Longest streak</dt><dd>${streak.longest} ${streak.longest === 1 ? 'day' : 'days'}</dd></div>
          <div><dt>Tutor AI questions</dt><dd>${learning.tutorTurns}</dd></div>
        </dl>
      </section>
    </div>
    <section class="dashboard-panel study-gap">
      <h2>Mastery by topic</h2>
      <p class="muted">Based on your recent quiz answers and flashcard reviews. Mastery requires at least three answers and 80% accuracy.</p>
      ${mastery.length ? `<div class="mastery-list">${mastery.map(item => {
        let href = '#/practice';
        if (item.id.startsWith('module:')) href = `#/study?module=${encodeURIComponent(item.id.slice(7))}`;
        if (item.id.startsWith('deck:')) href = `#/create?deck=${encodeURIComponent(item.id.slice(5))}`;
        if (item.id.startsWith('knowledge:')) href = '#/review?deck=starter';
        return `<article class="mastery-row"><div><a href="${e(href)}"><strong>${e(item.title)}</strong></a><p class="muted">${e(item.subject)} · ${item.attempts} ${item.attempts === 1 ? 'answer' : 'answers'}</p></div>
          <div class="mastery-measure"><progress max="100" value="${item.score}" aria-label="${e(item.title)} accuracy"></progress><span>${item.score}%</span></div>
          <span class="chip">${e(item.state)}</span></article>`;
      }).join('')}</div>` : '<div class="empty-state"><h3>No topic results yet</h3><p>Complete a short lesson, quiz or flashcard review to see your mastery.</p><a class="primary-button" href="#/study">Start a short lesson</a></div>'}
    </section>
    <section class="dashboard-panel study-gap"><h2>Recommended next</h2>${pathMarkup(progress, 3)}</section>
    <section class="dashboard-panel study-gap"><div class="row study-between"><h2>Badges</h2><a href="#/xp">All badges</a></div>
      <div class="badge-row">${badges.filter(badge => earned.has(badge.id)).map(badge => `<span class="chip">${e(badge.name)}</span>`).join('') || '<p class="muted">Complete a study activity to earn your first badge.</p>'}</div>
    </section>
    ${offlineMarkup()}`;
}

export function renderPersonalPlan(view) {
  const progress = progressNow();
  const settings = normaliseLearning(progress.learning).onboarding;
  const container = document.createElement('section');
  container.className = 'dashboard-panel study-gap';
  container.innerHTML = `<div class="row study-between"><h2>Your personalised study path</h2><a href="#/welcome">Edit study preferences</a></div>
    <p class="muted">${settings.subjects.length ? `Subjects: ${e(settings.subjects.join(', '))}. ` : ''}${settings.target ? `Preparing for: ${e(settings.target)}. ` : ''}This path changes as you answer questions and review flashcards.</p>
    ${pathMarkup(progress)}`;
  const headerNode = view.querySelector('.page-header');
  if (headerNode) headerNode.after(container);
  else view.prepend(container);
}
