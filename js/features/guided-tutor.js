import { escapeHtml as e } from '../shared/dom.js';
import { askTutor, askLocalExplanation } from '../services/tutor.js';
import {
  createAiService,
  getByoConfig,
  saveByoConfig,
  clearByoConfig,
  getPreferredAiModel,
  setPreferredAiModel,
  loadTutorCatalog,
  getTutorCatalog
} from '../services/ai-service.js';
import { BYO_PROVIDERS, chatgptMissingMessage, geminiMissingMessage, grokMissingMessage, groqMissingMessage, isChatGptModelId, isGeminiModelId, isGrokModelId, isGroqModelId } from '../services/ai-models.js';
import { canUseNetwork } from '../services/lite.js';
import { visualForAnswer } from '../services/tutor-visuals.js';
import { getSnapshot, updateProgress, award, recordActivity } from '../services/progress.js';
import { getLearner } from '../services/learner.js';
import { tutorContext } from '../services/learning.js';
import { encyclopedia } from '../data/knowledge.js';
import { studyModules } from '../data/modules.js';
import { diagramMarkup, params, speak, stopSpeech, speechSupported } from './study-ui.js';
import { icon, labeledIcon } from '../components/icons.js';
import { renderMarkdown } from '../shared/markdown.js';
import { readJson, writeJson } from '../core/storage.js';

function body(text) {
  return renderMarkdown(text);
}

const QUICK_STARTS = [
  'Explain Newton’s second law with a Grade 12 example',
  'Help me factorise x² − 5x + 6',
  'What is the difference between mitosis and meiosis?',
  'Give me a short CAPS-style revision plan for Mathematical Literacy'
];

const FOLLOW_UPS = [
  'Explain that more simply',
  'Give me a worked example',
  'Quiz me on this',
  'What should I revise next?'
];

function chatsKey() {
  return `erudaiTutorChats:${getLearner()?.id || 'local'}`;
}

function loadChats() {
  const saved = readJson(chatsKey(), { activeId: '', chats: [] });
  return {
    activeId: saved.activeId || '',
    chats: Array.isArray(saved.chats) ? saved.chats : []
  };
}

function saveChats(state) {
  writeJson(chatsKey(), {
    activeId: state.activeId,
    chats: state.chats.slice(0, 20)
  });
}

function visualMarkup(visual, index) {
  if (!visual) return '';
  const inner = visual.kind === 'svg'
    ? visual.svg
    : visual.kind === 'image'
      ? `<img src="${e(visual.src)}" alt="${e(visual.title)}">`
      : diagramMarkup(visual.nodes, visual.title);
  return `<button class="tutor-visual" type="button" data-enlarge="${index}" aria-label="Enlarge ${e(visual.title)}">
    <span class="tutor-visual-frame">${inner}</span>
    <span class="tutor-visual-caption">${e(visual.title)}. Tap to enlarge.</span>
    <span class="muted tutor-visual-note">${e(visual.note || '')}</span>
  </button>`;
}

function attachVisual(message, question, extra = {}) {
  if (!message || message.role !== 'assistant' || !message.content) return message;
  if (/cannot answer because/.test(message.content)) return message;
  message.visual = visualForAnswer({
    question,
    answer: message.content,
    source: extra.source,
    thumbnail: extra.thumbnail,
    title: extra.title
  });
  return message;
}

function keyedUnavailable(error) {
  const message = error?.message || '';
  if (isGroqModelId(getPreferredAiModel()) && /Groq cannot answer/.test(message)) {
    return { answer: message, label: 'Tutor AI · Groq unavailable' };
  }
  if (isGrokModelId(getPreferredAiModel()) && /Grok cannot answer/.test(message)) {
    return { answer: message, label: 'Tutor AI · Grok unavailable' };
  }
  if (isChatGptModelId(getPreferredAiModel()) && /ChatGPT cannot answer/.test(message)) {
    return { answer: message, label: 'Tutor AI · ChatGPT unavailable' };
  }
  if (isGeminiModelId(getPreferredAiModel()) && /Gemini cannot answer/.test(message)) {
    return { answer: message, label: 'Tutor AI · Gemini unavailable' };
  }
  return null;
}

function prettyLabel(title, source) {
  const labels = {
    'live-ai': 'Live AI',
    'live-ai · fallback': 'Live AI · fallback',
    'live-ai (fallback)': 'Live AI · fallback',
    solver: 'Local solver',
    lite: 'Lite mode',
    local: 'On this device',
    'groq-unavailable': 'Groq unavailable',
    'chatgpt-unavailable': 'ChatGPT unavailable',
    'grok-unavailable': 'Grok unavailable',
    safeEval: 'Calculator',
    converter: 'Unit converter',
    stats: 'Statistics',
    dictionary: 'Dictionary',
    kb: 'Saved notes',
    wikipedia: 'Wikipedia'
  };
  const sourceLabel = labels[source] || source;
  if (!sourceLabel || title === sourceLabel || ['solver', 'safeEval', 'converter', 'stats', 'dictionary', 'kb', 'wikipedia', 'groq-unavailable', 'chatgpt-unavailable', 'grok-unavailable'].includes(source)) {
    return title;
  }
  return `${title} · ${sourceLabel}`;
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
  let catalog = getTutorCatalog();

  container.innerHTML = `
    <div class="ai-chat tutor-shell">
      <aside class="tutor-history" id="tutor-history" aria-label="Conversation history">
        <div class="tutor-history-head">
          <strong>Chats</strong>
          <button class="ghost-button" type="button" id="tutor-new">${labeledIcon('plus', 'New chat')}</button>
        </div>
        <div id="tutor-history-list"></div>
      </aside>
      <div class="tutor-main">
        <div class="ai-chat-top">
          <div>
            <p class="ai-empty-kicker">Tutor AI</p>
            <strong>Your study assistant</strong>
          </div>
          <button class="ghost-button tutor-history-toggle" type="button" id="tutor-history-toggle">History</button>
        </div>
        <div id="tutor-output" class="ai-chat-thread" aria-live="polite"></div>
        <form id="tutor-form" class="ai-composer">
          <div class="ai-followups" id="tutor-followups" hidden></div>
          <div class="ai-composer-controls">
            <label class="ai-picker">Model
              <select id="tutor-model" aria-label="AI model"></select>
            </label>
            <label class="ai-picker">Help style
              <select id="tutor-mode">
                <option value="socratic">Socratic</option>
                <option value="adaptive">Adaptive</option>
                <option value="hint">Hint</option>
                <option value="explain" selected>Explain fully</option>
              </select>
            </label>
          </div>
          <div class="ai-composer-box">
            <textarea id="tutor-input" rows="1" maxlength="240" placeholder="Ask anything about Grade 12 work or a modern skill">${e(initial.slice(0, 240))}</textarea>
            <button class="ai-send" type="submit" aria-label="Send">${icon('send')}</button>
          </div>
          <p class="muted ai-composer-note" id="ai-model-status" role="status"></p>
          <p class="muted ai-composer-note" id="tutor-adaptation"></p>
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
                <button class="ghost-button" type="button" id="byo-clear">Use built-in models</button>
              </div>
              <p class="muted" id="byo-status" role="status"></p>
            </div>
          </details>
        </form>
      </div>
    </div>`;

  const form = container.querySelector('#tutor-form');
  const input = container.querySelector('#tutor-input');
  const mode = container.querySelector('#tutor-mode');
  const modelSelect = container.querySelector('#tutor-model');
  const output = container.querySelector('#tutor-output');
  const adaptation = container.querySelector('#tutor-adaptation');
  const modelStatus = container.querySelector('#ai-model-status');
  const byoProvider = container.querySelector('#byo-provider');
  const byoKey = container.querySelector('#byo-key');
  const byoStatus = container.querySelector('#byo-status');
  const newChat = container.querySelector('#tutor-new');
  const historyList = container.querySelector('#tutor-history-list');
  const followUps = container.querySelector('#tutor-followups');
  let chats = loadChats();
  let chatId = chats.activeId || '';

  const resizeInput = () => {
    input.style.height = 'auto';
    input.style.height = `${Math.min(input.scrollHeight, 160)}px`;
  };

  const renderModelPicker = () => {
    if (!modelSelect || disposed) return;
    const selected = getPreferredAiModel();
    modelSelect.innerHTML = catalog.models.map(item => {
      const suffix = item.available === false ? ' · unavailable' : '';
      return `<option value="${e(item.id)}" ${item.id === selected ? 'selected' : ''}>${e(item.name)}${suffix}</option>`;
    }).join('');
    const groqNote = catalog.groqConfigured
      ? 'Auto uses Groq first when it is configured.'
      : (catalog.groqMessage || groqMissingMessage());
    const grokNote = catalog.grokConfigured
      ? (catalog.groqConfigured ? ' Grok is next if Groq is busy.' : ' Auto uses Grok first when Groq is not configured.')
      : ` ${catalog.grokMessage || grokMissingMessage()}`;
    const chatgptNote = catalog.chatgptConfigured
      ? ((catalog.groqConfigured || catalog.grokConfigured) ? ' ChatGPT is next if the earlier models are busy.' : ' Auto uses ChatGPT first when Groq and Grok are not configured.')
      : ` ${catalog.chatgptMessage || chatgptMissingMessage()}`;
    const geminiNote = catalog.geminiConfigured
      ? ' Gemini Flash can answer from the server when it is configured. Answers are study help, not personalized financial advice.'
      : ` ${catalog.geminiMessage || geminiMissingMessage()}`;
    const liteNote = canUseNetwork() ? '' : ' Lite mode or offline study keeps answers on this device.';
    modelStatus.textContent = `${groqNote}${grokNote}${chatgptNote}${geminiNote}${liteNote} Do not type ID numbers or passwords.`;
  };

  const describe = () => {
    const progress = getSnapshot().progress;
    const context = tutorContext(progress, input.value);
    const labels = { foundation: 'Extra support', standard: 'Standard', challenge: 'Challenge' };
    adaptation.textContent = `Grade 12 · ${labels[context.level]}${context.weakTopics.length ? ` · Recent practice needs: ${context.weakTopics.slice(0, 2).join(', ')}` : ''}`;
  };

  renderModelPicker();
  describe();
  resizeInput();
  loadTutorCatalog().then(next => {
    if (disposed) return;
    catalog = next;
    renderModelPicker();
  });

  modelSelect.addEventListener('change', () => {
    setPreferredAiModel(modelSelect.value);
    renderModelPicker();
  });
  input.addEventListener('input', () => {
    describe();
    resizeInput();
  });

  const existingByo = getByoConfig();
  if (existingByo && byoProvider && byoStatus) {
    byoProvider.value = existingByo.provider;
    byoStatus.textContent = `Saved locally: ${BYO_PROVIDERS[existingByo.provider].label}.`;
  }
  container.querySelector('#byo-save')?.addEventListener('click', () => {
    const saved = saveByoConfig(byoProvider.value, byoKey.value);
    if (saved) {
      byoKey.value = '';
      byoStatus.textContent = `Saved locally: ${BYO_PROVIDERS[saved.provider].label}.`;
    } else {
      byoStatus.textContent = 'Enter a valid API key to save locally.';
    }
  });
  container.querySelector('#byo-clear')?.addEventListener('click', () => {
    clearByoConfig();
    byoKey.value = '';
    byoStatus.textContent = 'Cleared. Using the built-in models.';
  });

  const recordTurn = () => {
    const turns = getSnapshot().progress.learning.tutorTurns || 0;
    updateProgress(p => { p.learning.tutorTurns = turns + 1; });
    const today = new Date().toDateString();
    const awarded = getSnapshot().progress.events.filter(event => event.ruleId === 'tutor-turn' && new Date(event.at).toDateString() === today).length;
    if (awarded < 5) award('tutor-turn', 'Guided tutor');
    else recordActivity();
  };

  const persistSession = () => {
    if (!session) return;
    const title = (session.question || 'New chat').slice(0, 48);
    const record = { id: chatId || `c${Date.now()}`, title, updatedAt: Date.now(), session };
    chatId = record.id;
    chats.chats = [record, ...chats.chats.filter(item => item.id !== chatId)].slice(0, 20);
    chats.activeId = chatId;
    saveChats(chats);
    paintHistory();
  };

  const paintHistory = () => {
    if (!historyList) return;
    historyList.innerHTML = chats.chats.length
      ? chats.chats.map(item => `<button class="tutor-history-item${item.id === chatId ? ' active' : ''}" type="button" data-chat="${e(item.id)}"><strong>${e(item.title)}</strong><span>${e(new Date(item.updatedAt).toLocaleString('en-ZA', { timeZone: 'Africa/Johannesburg', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }))}</span></button>`).join('')
      : '<p class="muted">No saved chats yet.</p>';
    historyList.querySelectorAll('[data-chat]').forEach(button => {
      button.addEventListener('click', () => {
        const found = chats.chats.find(item => item.id === button.dataset.chat);
        if (!found) return;
        persistSession();
        chatId = found.id;
        session = found.session;
        chats.activeId = chatId;
        saveChats(chats);
        paint(session.label || '');
        container.querySelector('#tutor-history')?.classList.remove('open');
      });
    });
  };

  const emptyState = () => `
    <div class="ai-empty">
      <p class="ai-empty-kicker">Tutor AI</p>
      <h2>How can I help you study?</h2>
      <p class="muted">Ask a Grade 12 CAPS question, paste an equation, or start with a prompt. Auto picks a live model. Study help is not officially verified.</p>
      <div class="ai-quick-starts">${QUICK_STARTS.map(prompt => `<button class="outline-button" type="button" data-quick="${e(prompt)}">${e(prompt)}</button>`).join('')}</div>
    </div>`;

  const paintFollowUps = () => {
    if (!followUps) return;
    if (!session?.messages?.some(item => item.role === 'assistant' && item.content)) {
      followUps.hidden = true;
      followUps.innerHTML = '';
      return;
    }
    followUps.hidden = false;
    followUps.innerHTML = FOLLOW_UPS.map(prompt => `<button class="ghost-button" type="button" data-follow="${e(prompt)}">${e(prompt)}</button>`).join('');
    followUps.querySelectorAll('[data-follow]').forEach(button => {
      button.addEventListener('click', () => {
        input.value = button.dataset.follow;
        form.requestSubmit();
      });
    });
  };

  const paint = (status = '') => {
    if (disposed) return;
    paintHistory();
    paintFollowUps();
    if (!session) {
      output.innerHTML = status ? `<p class="muted ai-thread-status">${e(status)}</p>` : emptyState();
      input.placeholder = 'Ask anything about Grade 12 work or a modern skill';
      output.querySelectorAll('[data-quick]').forEach(button => {
        button.addEventListener('click', () => {
          input.value = button.dataset.quick;
          form.requestSubmit();
        });
      });
      return;
    }
    output.innerHTML = `
      <div class="tutor-messages">
        ${session.messages.map((message, index) => `
          <div class="tutor-message ${message.role === 'user' ? 'from-learner' : 'from-tutor'}">
            <strong>${message.role === 'user' ? 'You' : 'Tutor AI'}</strong>
            <div class="tutor-md">${message.role === 'user' ? `<p>${e(message.content)}</p>` : body(message.content)}</div>
            ${message.role === 'assistant' ? visualMarkup(message.visual, index) : ''}
            ${message.role === 'assistant' && message.content && speechSupported() ? `<button class="ghost-button" type="button" data-tutor-speak="${index}">${labeledIcon('listen', 'Listen')}</button>` : ''}
          </div>`).join('')}
      </div>
      <p id="tutor-status" role="status" class="muted">${e(status)}</p>
      ${session.conversational && !session.revealed ? `
        <div class="row ai-thread-actions">
          <button class="outline-button" type="button" id="tutor-stuck" ${busy ? 'disabled' : ''}>${labeledIcon('help', "I'm stuck")}</button>
          ${session.attempts > 0 ? `<button class="outline-button" type="button" id="tutor-reveal" ${busy ? 'disabled' : ''}>${labeledIcon('spark', 'Show full explanation')}</button>` : ''}
        </div>
        ${session.attempts > 0 ? '' : '<p class="muted">Try answering the tutor first. You can then ask for the full explanation.</p>'}` : ''}
      <div class="row tutor-feedback">
        <span class="muted">How does this feel?</span>
        <button class="ghost-button" type="button" data-understanding="hard" ${busy ? 'disabled' : ''}>${labeledIcon('help', 'I need more help')}</button>
        <button class="ghost-button" type="button" data-understanding="good" ${busy ? 'disabled' : ''}>${labeledIcon('check', 'I understand')}</button>
      </div>`;
    if (session.conversational && !session.revealed) {
      input.placeholder = 'Write what you think…';
    }
    output.querySelectorAll('[data-tutor-speak]').forEach(button => button.addEventListener('click', () => {
      speak(session.messages[Number(button.dataset.tutorSpeak)].content, output.querySelector('#tutor-status'));
    }));
    output.querySelectorAll('[data-enlarge]').forEach(button => button.addEventListener('click', () => {
      openLightbox(session.messages[Number(button.dataset.enlarge)]?.visual);
    }));
    output.querySelector('#tutor-stuck')?.addEventListener('click', () => {
      session.support = true;
      followUp("I'm stuck. Can you give me a smaller hint?");
    });
    output.querySelector('#tutor-reveal')?.addEventListener('click', reveal);
    output.querySelectorAll('[data-understanding]').forEach(button => button.addEventListener('click', () => {
      const understood = button.dataset.understanding === 'good';
      updateProgress(p => {
        const id = `tutor:${session.question.toLowerCase().slice(0, 80)}`;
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
    const latestTutor = output.querySelector('.tutor-message.from-tutor:last-of-type');
    if (latestTutor) latestTutor.scrollIntoView({ block: 'start' });
    else output.scrollTop = output.scrollHeight;
    persistSession();
  };

  const restored = chats.chats.find(item => item.id === chats.activeId);
  if (restored?.session) {
    chatId = restored.id;
    session = restored.session;
  }
  paint();
  container.querySelector('#tutor-history-toggle')?.addEventListener('click', () => {
    container.querySelector('#tutor-history')?.classList.toggle('open');
  });

  function closeLightbox() {
    container.querySelector('.tutor-lightbox')?.remove();
  }

  function openLightbox(visual) {
    if (!visual) return;
    closeLightbox();
    const overlay = document.createElement('div');
    overlay.className = 'tutor-lightbox';
    overlay.setAttribute('role', 'dialog');
    overlay.setAttribute('aria-modal', 'true');
    overlay.setAttribute('aria-label', visual.title || 'Enlarged picture');
    const inner = visual.kind === 'svg'
      ? visual.svg
      : visual.kind === 'image'
        ? `<img src="${e(visual.src)}" alt="${e(visual.title)}">`
        : diagramMarkup(visual.nodes, visual.title);
    overlay.innerHTML = `
      <div class="tutor-lightbox-card">
        <button class="ghost-button tutor-lightbox-close" type="button">Close</button>
        <div class="tutor-lightbox-body">${inner}</div>
        <p class="muted">${e(visual.note || '')}</p>
      </div>`;
    overlay.addEventListener('click', event => {
      if (event.target === overlay || event.target.closest('.tutor-lightbox-close')) closeLightbox();
    });
    const onKey = event => {
      if (event.key === 'Escape') {
        closeLightbox();
        document.removeEventListener('keydown', onKey);
      }
    };
    document.addEventListener('keydown', onKey);
    container.append(overlay);
    overlay.querySelector('.tutor-lightbox-close')?.focus();
  }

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

  function setBusy(next) {
    busy = next;
    form.querySelector('[type="submit"]').disabled = next;
    input.disabled = next;
  }

  async function followUp(reply) {
    if (busy || !session) return;
    setBusy(true);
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
          const live = output.querySelector('.tutor-message.from-tutor:last-of-type .tutor-md');
          if (live) live.innerHTML = body(text);
        }
      });
      session.messages.pop();
      answer = result.answer;
      const modelTag = result.modelName ? ` · ${result.modelName}${result.fallbackUsed ? ' (fallback)' : ''}` : ' · live AI';
      session.label = (session.mode === 'socratic' ? 'Socratic Tutor AI' : 'Adaptive Tutor AI') + modelTag;
    } catch (error) {
      if (disposed || controller.signal.aborted) return;
      if (session.messages.at(-1)?.role === 'assistant') session.messages.pop();
      const blocked = keyedUnavailable(error);
      if (blocked) {
        answer = blocked.answer;
        session.label = blocked.label;
      } else {
        answer = offlineGuidance(session.question, session.attempts);
        session.label = 'Tutor AI · saved guidance';
      }
    }
    if (disposed || !session) return;
    session.messages.push(attachVisual({ role: 'assistant', content: answer }, session.question));
    setBusy(false);
    recordTurn();
    paint(session.label);
    input.focus({ preventScroll: true });
  }

  async function reveal() {
    if (busy || !session || session.attempts < 1) return;
    setBusy(true);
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
        setBusy(false);
        const reason = canUseNetwork()
          ? (error.message || 'Tutor AI could not answer just now.')
          : 'Tutor AI is unavailable while you are offline or using Lite mode.';
        paint(`${reason} You can continue with the guided questions or try showing the explanation again.`);
        return;
      }
    }
    if (disposed || !session) return;
    session.messages.push(attachVisual({ role: 'assistant', content: answer }, session.question));
    session.revealed = true;
    setBusy(false);
    paint();
  }

  function resetChat() {
    persistSession();
    controller?.abort();
    setBusy(false);
    session = null;
    chatId = '';
    chats.activeId = '';
    saveChats(chats);
    closeLightbox();
    stopSpeech();
    paint();
    input.value = '';
    resizeInput();
    input.focus();
  }

  newChat.addEventListener('click', resetChat);

  form.addEventListener('submit', async event => {
    event.preventDefault();
    if (busy) return;
    const question = input.value.trim();
    if (!question) {
      output.innerHTML = '<div class="error-state"><p>Type a question or an equation.</p></div>';
      return;
    }
    if (session?.conversational && !session.revealed) {
      input.value = '';
      resizeInput();
      await followUp(question);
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
    input.value = '';
    resizeInput();
    setBusy(true);
    controller = new AbortController();
    paint('Working…');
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
              const live = output.querySelector('.tutor-message.from-tutor:last-of-type .tutor-md');
              if (live) live.innerHTML = body(text);
            }
          });
          session.messages.pop();
          answer = result.answer;
          const modelTag = result.modelName ? ` · ${result.modelName}${result.fallbackUsed ? ' (fallback)' : ''}` : ' · live AI';
          session.label = (selected === 'socratic' ? 'Socratic Tutor AI' : 'Adaptive Tutor AI') + modelTag;
        } catch (error) {
          if (disposed || controller.signal.aborted) return;
          if (session.messages.at(-1)?.role === 'assistant') session.messages.pop();
          const blocked = keyedUnavailable(error);
          if (blocked) {
            answer = blocked.answer;
            session.label = blocked.label;
          } else {
            const match = localMatch(question);
            answer = selected === 'adaptive' && match
              ? `${match.answer.split(/(?<=[.!?])\s/).slice(0, 2).join(' ')} How would you explain this in your own words?`
              : offlineGuidance(question, 0);
            session.label = 'Tutor AI · saved guidance';
          }
        }
        if (disposed || !session) return;
        session.messages.push(attachVisual({ role: 'assistant', content: answer }, question));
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
            const live = output.querySelector('.tutor-message.from-tutor:last-of-type .tutor-md');
            if (live) live.innerHTML = body(text);
          }
        });
        session.messages.pop();
        if (disposed || !session) return;
        session.label = prettyLabel(result.title, result.source);
        session.messages.push(attachVisual({ role: 'assistant', content: result.body }, question, {
          source: result.source,
          thumbnail: result.thumbnail,
          title: result.title
        }));
        setBusy(false);
        paint(session.label);
        if (result.url) {
          const link = document.createElement('a');
          link.className = 'outline-button';
          link.href = result.url;
          link.target = '_blank';
          link.rel = 'noopener noreferrer';
          link.textContent = 'Open source';
          output.append(link);
        }
        return;
      }
      setBusy(false);
      paint(session.label);
    } catch (error) {
      if (!disposed) output.innerHTML = `<div class="error-state"><p>${e(error.message)}</p></div>`;
    } finally {
      setBusy(false);
    }
  });

  input.addEventListener('keydown', event => {
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault();
      form.requestSubmit();
    }
  });

  return () => {
    disposed = true;
    controller?.abort();
    closeLightbox();
    stopSpeech();
  };
}
