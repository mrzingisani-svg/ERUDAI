import { escapeHtml as e } from '../shared/dom.js';
import { getSnapshot, syncProgress, getSyncStatus, dismissSyncNotice, updateProgress } from '../services/progress.js';
import { getLearner, isOffline } from '../services/learner.js';
import { studyModules } from '../data/modules.js';
import { normaliseLearning, dueCards, allCards, studyPath } from '../services/learning.js';
import { header, mountQuiz, initialDifficulty, params } from './study-ui.js';
import { pathMarkup } from './study.js';
import { isLiteMode, setLiteMode } from '../services/lite.js';

export function workerMessage(type, extra = {}) {
  return (async () => {
    if (!('serviceWorker' in navigator)) throw new Error('This browser does not support offline storage for the app.');
    const registration = await navigator.serviceWorker.getRegistration() || await navigator.serviceWorker.register('./sw.js');
    const ready = registration.active ? registration : await navigator.serviceWorker.ready;
    return new Promise((resolve, reject) => {
      const channel = new MessageChannel();
      const timer = setTimeout(() => reject(new Error('Checking offline files took too long. Try again.')), 30000);
      channel.port1.onmessage = event => {
        clearTimeout(timer);
        channel.port1.close();
        resolve(event.data || {});
      };
      ready.active.postMessage({ type, ...extra }, [channel.port2]);
    });
  })();
}

function formatBytes(value) {
  if (!Number.isFinite(value)) return 'Unknown';
  if (value < 1024 * 1024) return `${Math.max(1, Math.round(value / 1024))} KB`;
  return `${(value / (1024 * 1024)).toFixed(1)} MB`;
}

export function syncText() {
  const sync = getSyncStatus();
  if (sync.error) return sync.error;
  if (sync.pending) return isOffline()
    ? 'Your changes are saved on this device and will sync when you reconnect.'
    : 'Some changes are saved on this device and are waiting to sync.';
  if (isOffline()) return 'You are offline. Your saved progress is available on this device.';
  return sync.lastSynced
    ? `Progress synced at ${new Date(sync.lastSynced).toLocaleTimeString('en-ZA', { hour: '2-digit', minute: '2-digit' })}.`
    : 'Your progress is saved to your account.';
}

export function renderOffline(view) {
  let disposed = false;
  const progress = getSnapshot().progress;
  const learning = normaliseLearning(progress.learning);
  const learner = getLearner();
  const due = dueCards(progress).length;
  const savedTutor = Array.isArray(learning.savedTutor) ? learning.savedTutor : [];

  view.innerHTML = `
    ${header('Offline study', 'Lessons, flashcards, quizzes and your study path are available here without using mobile data.')}
    <section class="tool-card stack">
      <h2>Saved on this device</h2>
      <p id="offline-readiness" role="status">Checking saved files…</p>
      <dl class="activity-list">
        <div><dt>Short lessons</dt><dd>${studyModules.length}</dd></div>
        <div><dt>Flashcards</dt><dd>${allCards(progress).length}</dd></div>
        <div><dt>Saved study sets</dt><dd>${learning.decks.length}</dd></div>
        <div><dt>Saved Tutor AI answers</dt><dd>${savedTutor.length}</dd></div>
        <div><dt>Browser storage used</dt><dd id="offline-storage">Checking…</dd></div>
      </dl>
      <div class="row">
        <button class="primary-button" type="button" id="offline-repair">Save or repair offline files</button>
        <button class="outline-button" type="button" id="offline-pdf">Also save PDF reader</button>
        <button class="ghost-button" type="button" id="offline-export">Download study pack</button>
      </div>
      <p class="muted">The PDF reader is an optional download of about 530 KB. Saving offline files only downloads files that are missing.</p>
      <div class="row">
        <button class="outline-button" type="button" id="offline-persist">Keep data on this device</button>
        <span class="muted" id="offline-persist-status" role="status"></span>
      </div>
    </section>

    <section class="dashboard-panel stack study-gap">
      <h2>Progress syncing</h2>
      <p id="offline-sync-status" role="status">${e(syncText())}</p>
      ${getSyncStatus().mergedAt ? `<div id="sync-merge-notice"><p>Changes from this device and your account were combined.${getSyncStatus().conflicts.length ? ' Where both copies changed the same setting or item, one version was kept. Deleted study sets were kept if the other copy had changed them.' : ''}</p><button class="ghost-button" type="button" id="dismiss-sync">Dismiss</button></div>` : ''}
      <div class="row"><button class="outline-button" type="button" id="offline-sync">Sync now</button></div>
    </section>

    <section class="dashboard-panel stack study-gap">
      <h2>Quick offline quiz</h2>
      <div id="offline-quiz"></div>
    </section>

    <section class="dashboard-panel study-gap">
      <h2>Your study path</h2>
      ${pathMarkup(progress)}
    </section>

    <div class="study-shortcuts study-gap">
      <a class="study-shortcut" href="#/study"><strong>Short lessons</strong><span>${studyModules.length} lessons saved</span></a>
      <a class="study-shortcut" href="#/review"><strong>Flashcards</strong><span>${due} ready to review</span></a>
      <a class="study-shortcut" href="#/create"><strong>My study sets</strong><span>Create from notes without data</span></a>
      <a class="study-shortcut" href="#/progress"><strong>Progress</strong><span>See your mastery</span></a>
    </div>

    <section class="dashboard-panel stack study-gap">
      <h2>Saved Tutor AI answers</h2>
      ${savedTutor.length ? savedTutor.map(item => `<details><summary>${e(item.question)}</summary><p class="study-text">${e(item.answer)}</p></details>`).join('') : '<p class="muted">Tutor AI explanations are saved here automatically so you can read them offline.</p>'}
    </section>

    <section class="dashboard-panel stack study-gap">
      <h2>Low-data settings</h2>
      <p>Lite mode uses saved files first and pauses live AI, Wikipedia and 3D labs.</p>
      <div class="row"><button class="outline-button" type="button" id="offline-lite">${isLiteMode() ? 'Turn off Lite mode' : 'Turn on Lite mode'}</button></div>
    </section>`;

  const readiness = view.querySelector('#offline-readiness');
  const check = async () => {
    try {
      const result = await workerMessage('OFFLINE_STATUS');
      if (disposed) return;
      readiness.textContent = result.missing === 0
        ? `Ready for offline study. All ${result.total} core files are saved.${result.pdf ? ' The PDF reader is also saved.' : ''}`
        : `${result.missing} of ${result.total} core files are missing. Connect to the internet and save the offline files.`;
    } catch (error) {
      if (!disposed) readiness.textContent = error.message;
    }
    try {
      const estimate = await navigator.storage?.estimate?.();
      if (!disposed) view.querySelector('#offline-storage').textContent = estimate ? formatBytes(estimate.usage) : 'Unknown';
      const persisted = await navigator.storage?.persisted?.();
      if (!disposed && persisted) {
        view.querySelector('#offline-persist-status').textContent = 'The browser will keep this data when space is low.';
        view.querySelector('#offline-persist').hidden = true;
      }
    } catch {
      if (!disposed) view.querySelector('#offline-storage').textContent = 'Unknown';
    }
  };

  const save = async (button, pdf) => {
    button.disabled = true;
    readiness.textContent = 'Saving offline files…';
    try {
      const result = await workerMessage('SAVE_OFFLINE', { pdf });
      if (!result.ok) throw new Error('Some files could not be saved. Connect to the internet and try again.');
      await check();
    } catch (error) {
      if (!disposed) readiness.textContent = error.message;
    } finally {
      button.disabled = false;
    }
  };
  view.querySelector('#offline-repair').addEventListener('click', event => save(event.currentTarget, false));
  view.querySelector('#offline-pdf').addEventListener('click', event => save(event.currentTarget, true));
  view.querySelector('#offline-persist').addEventListener('click', async () => {
    const status = view.querySelector('#offline-persist-status');
    try {
      const granted = await navigator.storage?.persist?.();
      status.textContent = granted
        ? 'The browser will keep this data when space is low.'
        : 'The browser did not grant persistent storage. Your progress still syncs to your account.';
    } catch {
      status.textContent = 'This browser could not change its storage settings.';
    }
  });

  view.querySelector('#offline-export').addEventListener('click', () => {
    const chosen = learning.onboarding.subjects;
    const modules = chosen.length ? studyModules.filter(module => chosen.includes(module.subject)) : studyModules;
    const lines = [`MANCI AI study pack${learner ? ` for ${learner.name}` : ''}`, '', 'STUDY PATH',
      ...studyPath(getSnapshot().progress, learner).map((item, index) => `${index + 1}. ${item.title} — ${item.reason}`)];
    for (const module of (modules.length ? modules : studyModules)) {
      lines.push('', module.title.toUpperCase(), module.text, '', ...module.summary.map(item => `- ${item}`));
    }
    for (const deck of learning.decks) {
      lines.push('', deck.title.toUpperCase(), ...deck.summary.map(item => `- ${item}`),
        ...deck.cards.map(card => `Q: ${card.front}\nA: ${card.back}`));
    }
    const url = URL.createObjectURL(new Blob([lines.join('\n')], { type: 'text/plain;charset=utf-8' }));
    const link = document.createElement('a');
    link.href = url;
    link.download = 'erudai-study-pack.txt';
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  });

  view.querySelector('#offline-sync').addEventListener('click', async () => {
    const status = view.querySelector('#offline-sync-status');
    status.textContent = 'Syncing…';
    await syncProgress({ pull: true });
    if (!disposed) status.textContent = syncText();
  });
  view.querySelector('#dismiss-sync')?.addEventListener('click', () => {
    dismissSyncNotice();
    view.querySelector('#sync-merge-notice')?.remove();
  });
  view.querySelector('#offline-lite').addEventListener('click', () => {
    setLiteMode(isLiteMode() ? 'off' : 'on');
    window.dispatchEvent(new CustomEvent('erudai-lite-changed'));
    renderOffline(view);
  });

  const quiz = view.querySelector('#offline-quiz');
  const startQuiz = () => {
    const current = getSnapshot().progress;
    const path = studyPath(current, learner);
    const preferred = new Set(path.filter(item => item.module).map(item => item.module.id));
    const chosen = current.learning.onboarding.subjects || [];
    const modules = [...studyModules].sort((a, b) => {
      const rank = module => preferred.has(module.id) ? 0 : chosen.includes(module.subject) ? 1 : 2;
      return rank(a) - rank(b);
    });
    // Use one topic per quiz so the result updates the right mastery record.
    const module = modules[0];
    const questions = module.quiz;
    quiz.innerHTML = `<label>Lesson <select id="offline-quiz-module">${modules.map(item => `<option value="${e(item.id)}">${e(item.title)}</option>`).join('')}</select></label>
      <div class="row"><button class="primary-button" type="button" id="offline-quiz-start">Start quiz</button></div><div id="offline-quiz-body"></div>`;
    const begin = () => {
      const selected = studyModules.find(item => item.id === quiz.querySelector('#offline-quiz-module').value) || module;
      mountQuiz(quiz.querySelector('#offline-quiz-body'), {
        questions: selected.quiz || questions,
        topic: { id: `module:${selected.id}`, title: selected.title, subject: selected.subject },
        difficulty: initialDifficulty(),
        onFinish: result => {
          updateQuizModule(selected.id, result);
        }
      });
    };
    quiz.querySelector('#offline-quiz-start').addEventListener('click', begin);
    if (params().get('quiz') === '1') begin();
  };
  startQuiz();
  check();

  const update = () => {
    const node = view.querySelector('#offline-sync-status');
    if (node && !disposed) node.textContent = syncText();
  };
  window.addEventListener('online', update);
  window.addEventListener('offline', update);
  window.addEventListener('erudai-connection-changed', update);
  return () => {
    disposed = true;
    window.removeEventListener('online', update);
    window.removeEventListener('offline', update);
    window.removeEventListener('erudai-connection-changed', update);
  };
}

function updateQuizModule(moduleId, result) {
  const percent = Math.round(100 * result.correct / result.total);
  updateProgress(p => {
    const previous = p.learning.modules[moduleId] || {};
    p.learning.modules[moduleId] = {
      ...previous,
      completed: Boolean(previous.completed || result.passed),
      attempts: (previous.attempts || 0) + 1,
      best: Math.max(previous.best || 0, percent),
      updatedAt: Date.now()
    };
  });
}
