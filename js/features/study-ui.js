import { escapeHtml as e } from '../shared/dom.js';
import { alignmentLabels, recordTopic, normaliseLearning } from '../services/learning.js';
import { getSnapshot, updateProgress, award, recordActivity } from '../services/progress.js';

export function params() {
  const index = location.hash.indexOf('?');
  return new URLSearchParams(index >= 0 ? location.hash.slice(index + 1) : '');
}

export function header(title, lede) {
  return `<header class="page-header"><h1>${e(title)}</h1><p class="lede">${e(lede)}</p></header>`;
}

export function alignmentMarkup(alignment, personal = false) {
  if (!alignment && !personal) return '<div class="alignment"><span class="chip">General study material</span></div>';
  if (personal) {
    alignment = alignment || {};
    const labels = [];
    if (alignment.curriculum) labels.push(alignment.curriculum);
    if (alignment.exam) labels.push(alignment.exam);
    if (!labels.length) return '<div class="alignment"><span class="chip">Personal study material</span></div>';
    return `<div class="alignment">${labels.map(label => `<span class="chip">Your tag: ${e(label)}</span>`).join('')}<small>Tagged by you. MANCI AI has not checked this alignment.</small></div>`;
  }
  return `<div class="alignment">${alignmentLabels(alignment).map(label => `<span class="chip">${e(label)}</span>`).join('')}<small>MANCI AI study aid. Curriculum and exam alignment has not been independently verified.</small></div>`;
}

export function diagramMarkup(nodes, title = 'Visual overview') {
  if (!Array.isArray(nodes) || !nodes.length) return '';
  return `<figure class="study-diagram">
    <figcaption>${e(title)}</figcaption>
    <ol>${nodes.map((node, index) => `<li><span class="diagram-number" aria-hidden="true">${index + 1}</span><strong>${e(node.label)}</strong>${node.detail ? `<span>${e(node.detail)}</span>` : ''}</li>`).join('')}</ol>
  </figure>`;
}

export function speechSupported() {
  return typeof window !== 'undefined' && 'speechSynthesis' in window && 'SpeechSynthesisUtterance' in window;
}

export function stopSpeech() {
  if (speechSupported()) window.speechSynthesis.cancel();
}

export function audioMarkup() {
  if (!speechSupported()) return '<p class="muted">Audio playback is not available in this browser.</p>';
  return `<div class="row audio-controls">
    <button class="outline-button" type="button" data-speak="full">Listen</button>
    <button class="outline-button" type="button" data-speak="summary">Listen to summary</button>
    <button class="ghost-button" type="button" data-speak="stop">Stop audio</button>
    <label class="audio-rate">Speed
      <select data-speech-rate><option value="0.8">Slow</option><option value="1" selected>Normal</option><option value="1.2">Fast</option></select>
    </label>
    <span class="muted" data-audio-status role="status"></span>
  </div>`;
}

export function speak(text, status, onEnd = () => {}) {
  if (!speechSupported()) {
    if (status) status.textContent = 'Audio playback is not available in this browser.';
    return;
  }
  const synth = window.speechSynthesis;
  synth.cancel();
  const offline = navigator.onLine === false;
  const voices = synth.getVoices();
  const english = voices.filter(voice => /^en\b|^en[-_]/i.test(voice.lang));
  const usable = offline ? english.filter(voice => voice.localService) : english;
  const voice = usable.find(item => /en[-_]ZA/i.test(item.lang)) || usable.find(item => item.localService) || usable[0];
  if (offline && !voice) {
    if (status) status.textContent = 'No offline voice is installed on this device. You can still read the text.';
    onEnd();
    return;
  }
  const parts = String(text).match(/[^.!?\n]+[.!?]?/g) || [String(text)];
  const rate = Number(document.querySelector('[data-speech-rate]')?.value) || 1;
  let index = 0;
  const next = () => {
    if (index >= parts.length) {
      if (status) status.textContent = '';
      onEnd();
      return;
    }
    const utterance = new SpeechSynthesisUtterance(parts[index++].trim());
    utterance.lang = voice?.lang || 'en-ZA';
    if (voice) utterance.voice = voice;
    utterance.rate = rate;
    utterance.onend = next;
    utterance.onerror = event => {
      if (status) status.textContent = ['canceled', 'interrupted'].includes(event.error) ? '' : 'Audio could not be played on this device.';
      onEnd();
    };
    synth.speak(utterance);
  };
  if (status) status.textContent = 'Reading aloud…';
  next();
}

export function bindAudio(root, { full, summary }) {
  root.querySelectorAll('[data-speak]').forEach(button => {
    button.addEventListener('click', () => {
      const status = root.querySelector('[data-audio-status]');
      if (button.dataset.speak === 'stop') {
        stopSpeech();
        if (status) status.textContent = '';
        return;
      }
      speak(button.dataset.speak === 'summary' ? summary : full, status);
    });
  });
}

export function materialMarkup(material, preference = 'mixed') {
  const summary = `<section class="study-section"><h3>Summary</h3><ul>${(material.summary || []).map(item => `<li>${e(item)}</li>`).join('')}</ul></section>`;
  const diagram = `<section class="study-section">${diagramMarkup(material.diagram)}</section>`;
  const text = material.text ? `<section class="study-section"><h3>Read</h3><p class="study-text">${e(material.text)}</p></section>` : '';
  const ordered = preference === 'visual' ? diagram + summary + text
    : preference === 'text' ? text + summary + diagram
      : summary + diagram + text;
  return `${audioMarkup()}${ordered}`;
}

export function mountQuiz(container, { questions, topic, onFinish, difficulty = 'standard' }) {
  if (!questions.length) {
    container.innerHTML = '<p class="muted">No quiz questions are available.</p>';
    return;
  }
  let queue = questions.map((question, index) => ({ question, index, retry: false }));
  let position = 0;
  let correct = 0;
  let answered = false;
  const rewarded = new Set();
  let level = difficulty;
  let streak = 0;

  const paint = () => {
    answered = false;
    if (position >= queue.length) {
      const result = { correct, total: questions.length, passed: correct / questions.length >= 0.67 };
      container.innerHTML = `<div class="stack quiz-summary" tabindex="-1">
        <h3>${result.passed ? 'Quiz complete' : 'Keep practising'}</h3>
        <p class="stat-value">${correct}/${questions.length}</p>
        <p>${result.passed ? 'You answered most questions correctly on your first try.' : 'Review the summary and try the quiz again.'}</p>
        <div class="row"><button class="outline-button" type="button" data-retry>Try quiz again</button></div>
      </div>`;
      container.querySelector('[data-retry]').addEventListener('click', () => {
        queue = questions.map((question, index) => ({ question, index, retry: false }));
        position = 0;
        correct = 0;
        streak = 0;
        mountQuiz(container, { questions, topic, onFinish, difficulty: level });
      });
      onFinish?.(result);
      return;
    }
    const item = queue[position];
    const q = item.question;
    // Foundation support removes one incorrect option; the learner can still choose among the rest.
    let hidden = -1;
    if (level === 'foundation' && q.options.length > 2) {
      hidden = q.options.findIndex((_, index) => index !== q.answer);
    }
    container.innerHTML = `<form class="stack study-quiz">
      <div class="row study-between">
        <span class="muted">${item.retry ? 'Try again' : `Question ${position + 1} of ${questions.length}`}</span>
        <span class="chip">${level === 'foundation' ? 'Extra support' : level === 'challenge' ? 'Challenge' : 'Standard'}</span>
      </div>
      <progress max="${queue.length}" value="${position}" aria-label="Quiz progress"></progress>
      <fieldset class="quiz-card">
        <legend>${e(q.q)}</legend>
        ${q.options.map((option, index) => index === hidden ? '' : `<label class="choice"><input type="radio" name="study-answer" value="${index}" required><span>${e(option)}</span></label>`).join('')}
      </fieldset>
      <div class="row">
        <button class="primary-button" type="submit">Check answer</button>
        <button class="ghost-button" type="button" data-hint>Show hint</button>
      </div>
      <p class="quiz-feedback" role="status"></p>
      <button class="primary-button" type="button" data-next hidden>${position + 1 === queue.length ? 'Finish quiz' : 'Next question'}</button>
    </form>`;
    const form = container.querySelector('form');
    const feedback = form.querySelector('.quiz-feedback');
    form.querySelector('[data-hint]').addEventListener('click', () => {
      const answer = String(q.options[q.answer] || '');
      feedback.textContent = answer.length <= 30
        ? `The answer starts with “${answer.slice(0, 1)}” and has ${answer.length} characters.`
        : 'Review the summary, then eliminate the options that do not match it.';
    });
    form.addEventListener('submit', event => {
      event.preventDefault();
      if (answered) return;
      const chosen = form.querySelector('input:checked');
      if (!chosen) {
        feedback.textContent = 'Choose an answer first.';
        return;
      }
      answered = true;
      const right = Number(chosen.value) === q.answer;
      updateProgress(progress => recordTopic(progress, topic, right));
      if (right && !item.retry) correct += 1;
      if (right && !rewarded.has(item.index)) {
        rewarded.add(item.index);
        award('generated-correct', topic.id);
      } else {
        recordActivity();
      }
      if (right) {
        streak += 1;
        if (streak >= 2 && level === 'foundation') level = 'standard';
        else if (streak >= 3) level = 'challenge';
      } else {
        streak = 0;
        level = 'foundation';
        if (!item.retry) queue.push({ question: q, index: item.index, retry: true });
      }
      form.querySelectorAll('input').forEach(input => { input.disabled = true; });
      form.querySelector('[type="submit"]').hidden = true;
      form.querySelector('[data-hint]').hidden = true;
      feedback.textContent = right
        ? `Correct. ${q.explanation || ''}`
        : `Not yet. The answer is ${q.options[q.answer]}. ${q.explanation || ''}${item.retry ? '' : ' You will see this question again.'}`;
      const next = form.querySelector('[data-next]');
      next.hidden = false;
      next.focus({ preventScroll: true });
    });
    form.querySelector('[data-next]').addEventListener('click', () => {
      position += 1;
      paint();
    });
  };
  paint();
}

export function learningState() {
  return normaliseLearning(getSnapshot().progress.learning);
}

export function initialDifficulty() {
  const confidence = learningState().onboarding.confidence;
  return confidence === 'new' ? 'foundation' : confidence === 'confident' ? 'challenge' : 'standard';
}

export function bytes(value) {
  return new TextEncoder().encode(JSON.stringify(value)).length;
}
