import { escapeHtml as e } from '../shared/dom.js';
import { askTutor, askLocalExplanation } from '../services/tutor.js';
import { createAiService, getAiModelStatus, getByoConfig, saveByoConfig, clearByoConfig, getLastAiMeta } from '../services/ai-service.js';
import { getFirebaseTutorStatus } from '../services/firebase-ai.js';
import { BYO_PROVIDERS } from '../services/ai-models.js';
import { canUseNetwork } from '../services/lite.js';
import { getSnapshot, updateProgress, award, recordActivity } from '../services/progress.js';
import { getLearner } from '../services/learner.js';
import { tutorContext } from '../services/learning.js';
import { encyclopedia } from '../data/knowledge.js';
import { studyModules } from '../data/modules.js';
import { params, speak, stopSpeech, speechSupported } from './study-ui.js';
import { labeledIcon } from '../components/icons.js';

function body(text) {
  return e(text).replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>');
}

function localMatch(question) {
  const lower = question.toLowerCase();
  const module = studyModules.find(item => {
    const title = item.title.toLowerCase();
    return lower.includes(title) || title.split(/\s+/).some(word => word.length > 5 && lower.includes(word));
  });
  if (module) return { title: module.title, answer: `${module.summary.join(' ')} ${module.text}`, href: `#/study?module=${module.id}` };
  const entry = encyclopedia.find(item => lower.includes(item.title.toLowerCase()));
  if (entry) return { title: entry.title, answer: `${entry.summary} ${entry.body}`, href: '#/knowledge' };
  const deck = getSnapshot().progress.learning.decks.find(item => item.title.length > 3 && lower.includes(item.title.toLowerCase()));
  if (deck) return { title: deck.title, answer: deck.summary.join(' '), href: `#/create?deck=${encodeURIComponent(deck.id)}` };
  return null;
}

function offlineGuidance(question, turn) {
  const equation = question.replace(/\s+/g, '').match(/(?:solve)?([+-]?\d*\.?\d*)x([+-]\d*\.?\d+)?=([+-]?\d*\.?\d+)/i);
  if (equation) {
    if (turn === 0) return 'Looking at both sides of the equation, which operation would remove the number added to or subtracted from the x term?';
    if (turn === 1) return 'After collecting the constant terms on one side, what number is multiplying x?';
    return 'Which inverse operation would leave x on its own, and how could you check your result?';
  }
  const match = localMatch(question);
  const prompts = [
    match ? `What do you already know about ${match.title}?` : 'What information are you given, and what are you trying to find out?',
    'Which key idea, definition or formula could help you take the next step?',
    'Can you explain your reasoning in your own words and give an example?',
    'Which part is still unclear, and how could you check what you have so far?'
  ];
  return prompts[Math.min(turn, prompts.length - 1)];
}

export function renderGuidedTutor(view) {
  const container = view.querySelector('#guided-tutor');
  if (!container) return () => {};
  const initial = params().get('topic') || '';
  const learner = getLearner();
  let session = null;
  let busy = false;
  let disposed = false;
  let controller = null;

  container.innerHTML = `
    <div class="ai-model-strip" id="ai-model-strip" aria-label="Tutor AI with Firebase Gemini and free fallback models"></div>
    <form id="tutor-form" class="tool-card stack">
      <label>Question or equation
        <textarea id="tutor-input" rows="3" maxlength="240" placeholder="Example: explain photosynthesis, 2x+3=11, convert 2 km to m">${e(initial.slice(0, 240))}</textarea>
      </label>
      <label>Help style
        <select id="tutor-mode">
          <option value="socratic">Socratic · ask me questions first</option>
          <option value="adaptive">Adaptive · guide me step by step</option>
          <option value="hint">Guide me with a hint</option>
          <option value="explain">Explain fully</option>
        </select>
      </label>
      <p class="muted" id="tutor-adaptation"></p>
      <button class="primary-button" type="submit">${labeledIcon('send', 'Ask Tutor AI')}</button>
      <p class="muted">Do not type ID numbers or passwords. Tutor AI tries Firebase Gemini first, then the existing free fallback models if Firebase is unavailable.</p>
      <details class="ai-key-drawer" id="ai-key-drawer">
        <summary>Optional: add your own free AI key (stored only in your browser)</summary>
        <div class="stack" style="margin-top:10px">
          <label>Provider
            <select id="byo-provider">
              ${Object.entries(BYO_PROVIDERS).map(([id, p]) => `<option value="${e(id)}">${e(p.label)}</option>`).join('')}
            </select>
          </label>
          <label>API key
            <input id="byo-key" type="password" autocomplete="off" placeholder="Paste your personal free key (never sent to our server)">
          </label>
          <div class="row">
            <button class="outline-button" type="button" id="byo-save">Save key locally</button>
            <button class="ghost-button" type="button" id="byo-clear">Use free built-in models</button>
          </div>
          <p class="muted" id="byo-status" role="status"></p>
        </div>
      </details>
    </form>
    <div id="tutor-output" class="study-gap" aria-live="polite"></div>`;

  const form = container.querySelector('#tutor-form');
  const input = container.querySelector('#tutor-input');
  const mode = container.querySelector('#tutor-mode');
  const output = container.querySelector('#tutor-output');
  const adaptation = container.querySelector('#tutor-adaptation');
  const modelStrip = container.querySelector('#ai-model-strip');
  const byoProvider = container.querySelector('#byo-provider');
  const byoKey = container.querySelector('#byo-key');
  const byoStatus = container.querySelector('#byo-status');

  const renderModelStrip = () => {
    if (!modelStrip || disposed) return;
    const byo = getByoConfig();
    const models = getAiModelStatus();
    const byoChip = byo ? `<span class="model-pill is-ready is-byo" title="Your personal key runs first"><span class="model-dot"></span><strong>0.</strong> ${e(BYO_PROVIDERS[byo.provider].label.split(' (')[0])} <small>BYO</small></span>` : '';
    const firebaseActive = getLastAiMeta().provider === 'firebase-ai';
    const firebaseError = getFirebaseTutorStatus().error;
    const firebaseState = firebaseActive ? 'Active' : (firebaseError ? 'Fallback' : 'Ready');
    const firebaseChip = `<span class="model-pill ${firebaseActive ? 'is-active' : (firebaseError ? 'is-cooldown' : 'is-ready')}" title="${e(firebaseError || 'Firebase AI Logic · Gemini')}"><span class="model-dot"></span><strong>AI.</strong> Tutor AI · Gemini <small>${firebaseState}</small></span>`;
    modelStrip.innerHTML = `<div class="ai-strip-head"><strong>Tutor AI</strong><span class="muted">Firebase Gemini first, then free fallback models</span></div><div class="ai-strip-pills">${firebaseChip}${byoChip}${models.map((m, idx) => {
      const cls = m.status === 'cooldown' ? 'is-cooldown' : (m.active ? 'is-active' : 'is-ready');
      const stateLabel = m.status === 'cooldown' ? `Limit · ${m.retryInSec}s` : (m.active ? 'Active' : 'Ready');
      return `<span class="model-pill ${cls}" title="${e(m.provider)} · ${e(m.model)}${m.lastLatencyMs ? ` · ${m.lastLatencyMs}ms` : ''}"><span class="model-dot"></span><strong>${idx + 1}.</strong> ${e(m.name)} <small>${e(stateLabel)}</small></span>`;
    }).join('')}</div>`;
  };
  renderModelStrip();
  const existingByo = getByoConfig();
  if (existingByo && byoProvider && byoStatus) {
    byoProvider.value = existingByo.provider;
    byoStatus.textContent = `Saved locally: ${BYO_PROVIDERS[existingByo.provider].label}. Runs first before the 4 free fallback models.`;
  }
  container.querySelector('#byo-save')?.addEventListener('click', () => {
    const saved = saveByoConfig(byoProvider.value, byoKey.value);
    if (saved) {
      byoKey.value = '';
      byoStatus.textContent = `Saved locally: ${BYO_PROVIDERS[saved.provider].label}.`;
    } else {
      byoStatus.textContent = 'Enter a valid API key to save locally.';
    }
    renderModelStrip();
  });
  container.querySelector('#byo-clear')?.addEventListener('click', () => {
    clearByoConfig();
    byoKey.value = '';
    byoStatus.textContent = 'Cleared. Using the 4 built-in free AI models with auto-fallback.';
    renderModelStrip();
  });
  const onModelsChanged = () => renderModelStrip();
  window.addEventListener('erudai-ai-models-changed', onModelsChanged);
  const stripTimer = window.setInterval(renderModelStrip, 5000);

  const describe = () => {
    const progress = getSnapshot().progress;
    const context = tutorContext(progress, input.value);
    const labels = { foundation: 'Extra support', standard: 'Standard', challenge: 'Challenge' };
    adaptation.textContent = `Grade ${learner?.grade || '10'} · ${labels[context.level]}${context.weakTopics.length ? ` · Recent practice needs: ${context.weakTopics.slice(0, 2).join(', ')}` : ''}`;
  };
  describe();
  input.addEventListener('input', describe);

  const recordTurn = () => {
    const turns = getSnapshot().progress.learning.tutorTurns || 0;
    updateProgress(p => { p.learning.tutorTurns = turns + 1; });
    // Limit tutor XP to a few turns per day while still counting study activity.
    const today = new Date().toDateString();
    const awarded = getSnapshot().progress.events.filter(event => event.ruleId === 'tutor-turn' && new Date(event.at).toDateString() === today).length;
    if (awarded < 5) award('tutor-turn', 'Guided tutor');
    else recordActivity();
  };

  const paint = (status = '') => {
    if (disposed) return;
    if (!session) {
      output.innerHTML = status ? `<p class="muted">${e(status)}</p>` : '';
      return;
    }
    output.innerHTML = `<article class="dashboard-panel stack tutor-conversation">
      <div class="row study-between"><span class="chip">${e(session.label)}</span><button class="ghost-button" type="button" id="tutor-new">${labeledIcon('plus', 'New question')}</button></div>
      <div class="tutor-messages">${session.messages.map((message, index) => `
        <div class="tutor-message ${message.role === 'user' ? 'from-learner' : 'from-tutor'}">
          <strong>${message.role === 'user' ? 'You' : 'Tutor AI'}</strong>
          <p>${body(message.content)}</p>
          ${message.role === 'assistant' && speechSupported() ? `<button class="ghost-button" type="button" data-tutor-speak="${index}">${labeledIcon('listen', 'Listen')}</button>` : ''}
        </div>`).join('')}</div>
      <p id="tutor-status" role="status" class="muted">${e(status)}</p>
      ${session.conversational && !session.revealed ? `
        <form id="tutor-followup" class="stack">
          <label>Your response <textarea id="tutor-reply" rows="2" maxlength="600" required placeholder="Write what you think…" ${busy ? 'disabled' : ''}></textarea></label>
          <div class="row">
            <button class="primary-button" type="submit" ${busy ? 'disabled' : ''}>${labeledIcon('send', 'Send response')}</button>
            <button class="outline-button" type="button" id="tutor-stuck" ${busy ? 'disabled' : ''}>${labeledIcon('help', "I'm stuck")}</button>
          </div>
        </form>
        ${session.attempts > 0 ? `<button class="outline-button" type="button" id="tutor-reveal" ${busy ? 'disabled' : ''}>${labeledIcon('spark', 'Show full explanation')}</button>` : '<p class="muted">Try answering the tutor first. You can then ask for the full explanation.</p>'}` : ''}
      <div class="row tutor-feedback">
        <span class="muted">How does this feel?</span>
        <button class="ghost-button" type="button" data-understanding="hard" ${busy ? 'disabled' : ''}>${labeledIcon('help', 'I need more help')}</button>
        <button class="ghost-button" type="button" data-understanding="good" ${busy ? 'disabled' : ''}>${labeledIcon('check', 'I understand')}</button>
      </div>
    </article>`;

    output.querySelector('#tutor-new').addEventListener('click', () => {
      controller?.abort();
      busy = false;
      session = null;
      stopSpeech();
      paint();
      input.value = '';
      input.focus();
    });
    output.querySelectorAll('[data-tutor-speak]').forEach(button => button.addEventListener('click', () => {
      speak(session.messages[Number(button.dataset.tutorSpeak)].content, output.querySelector('#tutor-status'));
    }));
    output.querySelector('#tutor-followup')?.addEventListener('submit', event => {
      event.preventDefault();
      const reply = output.querySelector('#tutor-reply').value.trim();
      if (reply) followUp(reply);
    });
    output.querySelector('#tutor-stuck')?.addEventListener('click', () => {
      session.support = true;
      followUp("I'm stuck. Can you give me a smaller hint?");
    });
    output.querySelector('#tutor-reveal')?.addEventListener('click', reveal);
    output.querySelectorAll('[data-understanding]').forEach(button => button.addEventListener('click', () => {
      const understood = button.dataset.understanding === 'good';
      updateProgress(p => {
        const id = `tutor:${session.question.toLowerCase().slice(0, 80)}`;
        // Store tutor self-assessment separately from scored mastery.
        p.learning.tutorFeedback = {
          ...(p.learning.tutorFeedback || {}),
          [id]: { question: session.question.slice(0, 120), understood, at: Date.now() }
        };
        const entries = Object.entries(p.learning.tutorFeedback).sort((a, b) => b[1].at - a[1].at).slice(0, 10);
        p.learning.tutorFeedback = Object.fromEntries(entries);
      });
      if (!understood) session.support = true;
      output.querySelector('#tutor-status').textContent = understood
        ? 'Saved. Try a related short lesson or quiz to check your understanding.'
        : 'Saved. Your next guided response will use smaller steps.';
    }));
  };

  function contextFor(question) {
    const progress = getSnapshot().progress;
    const context = tutorContext(progress, question);
    if (session?.support) context.level = 'foundation';
    const feedback = Object.values(progress.learning.tutorFeedback || {})
      .filter(item => !item.understood)
      .slice(0, 2)
      .map(item => item.question.slice(0, 80));
    context.weakTopics = [...new Set([...context.weakTopics, ...feedback])].slice(0, 5);
    return context;
  }

  function historyForRequest() {
    const messages = session.messages.map(({ role, content }) => ({ role, content: content.slice(0, 800) }));
    if (messages.length <= 8) return messages;
    return [...messages.slice(0, 2), ...messages.slice(-6)];
  }

  async function followUp(reply) {
    if (busy || !session) return;
    busy = true;
    const history = historyForRequest();
    session.messages.push({ role: 'user', content: reply });
    session.attempts += 1;
    paint('Working…');
    controller = new AbortController();
    let answer;
    try {
      if (!canUseNetwork()) throw new Error('offline');
      session.messages.push({ role: 'assistant', content: '' });
      paint('Tutor AI is answering…');
      const result = await createAiService().ask(reply, {
        mode: session.mode,
        context: contextFor(session.question),
        history,
        signal: controller.signal,
        onChunk: text => {
          if (!session) return;
          session.messages[session.messages.length - 1].content = text;
          const live = output.querySelector('.tutor-message.from-tutor:last-of-type p');
          if (live) live.innerHTML = body(text);
        }
      });
      session.messages.pop();
      answer = result.answer;
      const modelTag = result.modelName ? ` · ${result.modelName}${result.fallbackUsed ? ' (fallback)' : ''}` : ' · live AI';
      session.label = (session.mode === 'socratic' ? 'Socratic Tutor AI' : 'Adaptive Tutor AI') + modelTag;
    } catch {
      if (disposed || controller.signal.aborted) return;
      if (session.messages.at(-1)?.role === 'assistant') session.messages.pop();
      answer = offlineGuidance(session.question, session.attempts);
      session.label = 'Tutor AI · saved guidance';
    }
    if (disposed || !session) return;
    session.messages.push({ role: 'assistant', content: answer });
    busy = false;
    recordTurn();
    paint();
    output.querySelector('#tutor-reply')?.focus({ preventScroll: true });
  }

  async function reveal() {
    if (busy || !session || session.attempts < 1) return;
    busy = true;
    paint('Preparing the explanation…');
    controller = new AbortController();
    let answer;
    try {
      if (!canUseNetwork()) throw new Error('offline');
      const result = await createAiService().ask(`Please explain the answer to my original question: ${session.question}`, {
        mode: 'reveal',
        context: contextFor(session.question),
        history: historyForRequest(),
        signal: controller.signal
      });
      answer = result.answer;
    } catch (error) {
      if (disposed || controller.signal.aborted) return;
      const match = localMatch(session.question);
      const query = session.question.replace(/^(solve|calculate|what is)\s+/i, '').replace(/[?]$/, '').trim();
      answer = match?.answer || await askLocalExplanation(query);
      if (!answer) {
        busy = false;
        const reason = canUseNetwork()
          ? (error.message || 'Tutor AI could not answer just now.')
          : 'Tutor AI is unavailable while you are offline or using Lite mode.';
        paint(`${reason} You can continue with the guided questions or try showing the explanation again.`);
        return;
      }
    }
    if (disposed || !session) return;
    session.messages.push({ role: 'assistant', content: answer });
    session.revealed = true;
    busy = false;
    paint();
  }

  form.addEventListener('submit', async event => {
    event.preventDefault();
    if (busy) return;
    const question = input.value.trim();
    if (!question) {
      output.innerHTML = '<div class="error-state"><p>Type a question or an equation.</p></div>';
      return;
    }
    stopSpeech();
    const selected = mode.value;
    const conversational = selected === 'socratic' || selected === 'adaptive';
    session = {
      question,
      mode: selected,
      conversational,
      attempts: 0,
      revealed: false,
      support: false,
      label: 'Tutor AI',
      messages: [{ role: 'user', content: question }]
    };
    const feedback = getSnapshot().progress.learning.tutorFeedback || {};
    if (Object.values(feedback).some(item => !item.understood && item.question.toLowerCase() === question.toLowerCase().slice(0, 120))) {
      session.support = true;
    }
    busy = true;
    form.querySelector('[type="submit"]').disabled = true;
    controller = new AbortController();
    output.innerHTML = '<p class="muted">Working…</p>';
    try {
      if (conversational) {
        let answer;
        try {
          if (!canUseNetwork()) throw new Error('offline');
          session.messages.push({ role: 'assistant', content: '' });
          paint('Tutor AI is answering…');
          const result = await createAiService().ask(question, {
            mode: selected,
            context: contextFor(question),
            history: [],
            signal: controller.signal,
            onChunk: text => {
              if (!session) return;
              session.messages[session.messages.length - 1].content = text;
              const live = output.querySelector('.tutor-message.from-tutor:last-of-type p');
              if (live) live.innerHTML = body(text);
            }
          });
          session.messages.pop();
          answer = result.answer;
          const modelTag = result.modelName ? ` · ${result.modelName}${result.fallbackUsed ? ' (fallback)' : ''}` : ' · live AI';
          session.label = (selected === 'socratic' ? 'Socratic Tutor AI' : 'Adaptive Tutor AI') + modelTag;
        } catch {
          if (disposed || controller.signal.aborted) return;
          if (session.messages.at(-1)?.role === 'assistant') session.messages.pop();
          const match = localMatch(question);
          answer = selected === 'adaptive' && match
            ? `${match.answer.split(/(?<=[.!?])\s/).slice(0, 2).join(' ')} How would you explain this in your own words?`
            : offlineGuidance(question, 0);
          session.label = 'Tutor AI · saved guidance';
        }
        if (disposed || !session) return;
        session.messages.push({ role: 'assistant', content: answer });
        recordTurn();
      } else {
        session.messages.push({ role: 'assistant', content: '' });
        paint('Tutor AI is answering…');
        const result = await askTutor(question, {
          mode: selected,
          signal: controller.signal,
          onChunk: text => {
            if (!session) return;
            session.messages[session.messages.length - 1].content = text;
            const live = output.querySelector('.tutor-message.from-tutor:last-of-type p');
            if (live) live.innerHTML = body(text);
          }
        });
        session.messages.pop();
        if (disposed || !session) return;
        session.label = `${result.title} · ${result.source}`;
        session.messages.push({ role: 'assistant', content: result.body });
        busy = false;
        paint();
        if (result.url) {
          const link = document.createElement('a');
          link.className = 'outline-button';
          link.href = result.url;
          link.target = '_blank';
          link.rel = 'noopener noreferrer';
          link.textContent = 'Open source';
          output.querySelector('article')?.append(link);
        }
        return;
      }
      busy = false;
      paint();
    } catch (error) {
      if (!disposed) output.innerHTML = `<div class="error-state"><p>${e(error.message)}</p></div>`;
    } finally {
      busy = false;
      if (!disposed) form.querySelector('[type="submit"]').disabled = false;
    }
  });

  return () => {
    disposed = true;
    controller?.abort();
    stopSpeech();
    window.removeEventListener('erudai-ai-models-changed', onModelsChanged);
    window.clearInterval(stripTimer);
  };
}
