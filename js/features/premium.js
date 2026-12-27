import { escapeHtml as e } from '../shared/dom.js';
import { studyModules } from '../data/modules.js';
import { careers } from '../data/careers.js';
import { getSnapshot, updateProgress, recordActivity } from '../services/progress.js';
import { getLearner } from '../services/learner.js';
import { hasFeature, currentPlan } from '../services/plans.js';
import { masteryList, normaliseLearning, recordTopic, weekActivity, alignmentLabels } from '../services/learning.js';
import { createAiService } from '../services/ai-service.js';
import { canUseNetwork } from '../services/lite.js';
import { header, params } from './study-ui.js';
import { lockedMarkup, premiumLinks } from './plans.js';

const titles = {
  revision: 'Revision sheets',
  exam: 'Timed practice exam',
  analytics: 'Subject report',
  career: 'Career preparation'
};

function download(name, content, type = 'text/plain;charset=utf-8') {
  const url = URL.createObjectURL(new Blob([content], { type }));
  const link = document.createElement('a');
  link.href = url;
  link.download = name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function id() {
  return `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`;
}

function shuffle(list) {
  const result = [...list];
  for (let i = result.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

function sources() {
  const learning = normaliseLearning(getSnapshot().progress.learning);
  return [
    ...studyModules.map(module => ({
      id: `module:${module.id}`, title: module.title, subject: module.subject,
      summary: module.summary, cards: module.cards, quiz: module.quiz,
      labels: module.alignment ? alignmentLabels(module.alignment) : []
    })),
    ...learning.decks.map(deck => ({
      id: `deck:${deck.id}`, title: deck.title, subject: deck.subject,
      summary: deck.summary, cards: deck.cards, quiz: deck.quiz, labels: []
    }))
  ];
}

function revisionText(source) {
  return [
    `MANCI AI revision sheet: ${source.title}`,
    source.subject,
    ...(source.labels.length ? [...source.labels, 'MANCI AI study aid. Curriculum and exam alignment has not been independently verified.'] : []),
    '',
    'SUMMARY',
    ...source.summary.map(item => `- ${item}`),
    '',
    'FLASHCARDS',
    ...source.cards.flatMap((card, index) => [`${index + 1}. ${card.front}`, `   ${card.back}`]),
    '',
    'QUIZ',
    ...source.quiz.flatMap((q, index) => [
      `${index + 1}. ${q.q}`,
      ...q.options.map((option, oi) => `   ${String.fromCharCode(65 + oi)}. ${option}`)
    ]),
    '',
    'ANSWERS',
    ...source.quiz.map((q, index) => `${index + 1}. ${q.options[q.answer]}${q.explanation ? ` — ${q.explanation}` : ''}`)
  ].join('\n');
}

function renderRevision(root) {
  const list = sources();
  const requested = params().get('source');
  root.innerHTML = `<section class="tool-card stack">
    <label>Lesson or study set <select id="revision-source">${list.map(item => `<option value="${e(item.id)}" ${item.id === requested ? 'selected' : ''}>${e(item.title)}</option>`).join('')}</select></label>
    <div class="row"><button class="primary-button" type="button" id="revision-download">Download revision sheet</button></div>
    <pre class="revision-preview" id="revision-preview"></pre>
  </section>`;
  const selected = () => list.find(item => item.id === root.querySelector('#revision-source').value) || list[0];
  const paint = () => { root.querySelector('#revision-preview').textContent = revisionText(selected()); };
  root.querySelector('#revision-source').addEventListener('change', paint);
  root.querySelector('#revision-download').addEventListener('click', () => {
    if (!hasFeature('revision')) return;
    const source = selected();
    const name = source.title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'revision';
    download(`erudai-${name}.txt`, revisionText(source));
  });
  paint();
}

function renderExam(root) {
  let timer = 0;
  let disposed = false;
  const getExam = () => getSnapshot().progress.learning.activeExam || null;

  const finish = () => {
    clearInterval(timer);
    const exam = getExam();
    if (!exam) return;
    let correct = 0;
    const answers = exam.questions.map((q, index) => {
      const chosen = exam.answers[index];
      const right = chosen === q.answer;
      if (right) correct += 1;
      return { ...q, chosen, right };
    });
    const result = {
      id: exam.id, at: Date.now(), subject: exam.subject,
      correct, total: exam.questions.length,
      percent: Math.round(100 * correct / exam.questions.length)
    };
    updateProgress(p => {
      for (const answer of answers) {
        if (Number.isInteger(answer.chosen)) recordTopic(p, answer.topic, answer.right);
      }
      p.learning.exams = [result, ...(Array.isArray(p.learning.exams) ? p.learning.exams : [])].slice(0, 20);
      delete p.learning.activeExam;
    });
    recordActivity(Math.min(20, correct * 2), 'practice-exam');
    root.innerHTML = `<section class="tool-card stack" id="exam-result">
      <h2>Exam complete</h2><p class="stat-value">${correct}/${exam.questions.length}</p>
      <p>${result.percent}% · ${e(exam.subject)}</p>
      <ol class="exam-review">${answers.map(answer => `<li>
        <strong>${e(answer.q)}</strong>
        <p>${answer.right ? 'Correct.' : Number.isInteger(answer.chosen) ? `Your answer: ${e(answer.options[answer.chosen])}.` : 'Not answered.'} Correct answer: ${e(answer.options[answer.answer])}.</p>
        <p class="muted">${e(answer.explanation || '')}</p>
      </li>`).join('')}</ol>
      <button class="primary-button" type="button" id="exam-again">New practice exam</button>
    </section>`;
    root.querySelector('#exam-again').addEventListener('click', paint);
  };

  const paint = () => {
    clearInterval(timer);
    if (disposed) return;
    const exam = getExam();
    if (!exam) {
      const all = sources();
      const subjects = [...new Set(all.map(item => item.subject).filter(Boolean))];
      const history = getSnapshot().progress.learning.exams || [];
      root.innerHTML = `<form class="tool-card stack" id="exam-start">
        <p>Choose a subject or mix questions from all saved lessons and study sets. Your answers are saved on this device as you go.</p>
        <label>Subject <select id="exam-subject"><option value="">All subjects</option>${subjects.map(subject => `<option>${e(subject)}</option>`).join('')}</select></label>
        <label>Number of questions <select id="exam-count"><option value="5">5</option><option value="10" selected>10</option><option value="20">20</option></select></label>
        <button class="primary-button" type="submit">Start exam</button>
      </form>
      <section class="dashboard-panel study-gap"><h2>Previous exams</h2>
      ${history.length ? `<ul>${history.map(item => `<li>${e(new Date(item.at).toLocaleDateString('en-ZA'))} · ${e(item.subject)} · ${item.correct}/${item.total} (${item.percent}%)</li>`).join('')}</ul>` : '<p class="muted">No practice exams yet.</p>'}</section>`;
      root.querySelector('#exam-start').addEventListener('submit', event => {
        event.preventDefault();
        if (!hasFeature('exam')) return;
        const subject = root.querySelector('#exam-subject').value;
        const count = Number(root.querySelector('#exam-count').value);
        const pool = all.filter(item => !subject || item.subject === subject).flatMap(item =>
          item.quiz.map(q => ({ ...q, topic: { id: item.id, title: item.title, subject: item.subject } })));
        const questions = shuffle(pool).slice(0, count);
        if (!questions.length) return;
        updateProgress(p => {
          p.learning.activeExam = {
            id: id(), subject: subject || 'All subjects', questions,
            answers: questions.map(() => null),
            deadline: Date.now() + questions.length * 90 * 1000
          };
        });
        paint();
      });
      return;
    }
    if (Date.now() >= exam.deadline) {
      finish();
      return;
    }
    root.innerHTML = `<form class="stack" id="exam-form">
      <div class="dashboard-panel row study-between"><strong>${e(exam.subject)}</strong><span id="exam-timer" role="timer"></span></div>
      ${exam.questions.map((q, index) => `<fieldset class="quiz-card"><legend>${index + 1}. ${e(q.q)}</legend>
        ${q.options.map((option, oi) => `<label class="choice"><input type="radio" name="exam-${index}" data-exam="${index}" value="${oi}" ${exam.answers[index] === oi ? 'checked' : ''}><span>${e(option)}</span></label>`).join('')}
      </fieldset>`).join('')}
      <button class="primary-button" type="submit">Submit exam</button>
    </form>`;
    const tick = () => {
      const remaining = Math.max(0, Math.ceil((exam.deadline - Date.now()) / 1000));
      const node = root.querySelector('#exam-timer');
      if (node) node.textContent = `${Math.floor(remaining / 60)}:${String(remaining % 60).padStart(2, '0')} remaining`;
      if (!remaining) finish();
    };
    root.querySelector('#exam-form').addEventListener('change', event => {
      const input = event.target.closest('[data-exam]');
      if (!input) return;
      updateProgress(p => {
        if (p.learning.activeExam?.id === exam.id) p.learning.activeExam.answers[Number(input.dataset.exam)] = Number(input.value);
      });
    });
    root.querySelector('#exam-form').addEventListener('submit', event => {
      event.preventDefault();
      finish();
    });
    timer = setInterval(tick, 1000);
    tick();
  };
  paint();
  return () => { disposed = true; clearInterval(timer); };
}

function subjectRows(progress) {
  const rows = new Map();
  for (const topic of masteryList(progress)) {
    const subject = topic.subject || 'My notes';
    const row = rows.get(subject) || { subject, topics: 0, attempts: 0, correct: 0, mastered: 0, weak: 0 };
    row.topics += 1;
    row.attempts += num(topic.attempts);
    row.correct += num(topic.correct);
    if (topic.state === 'Mastered') row.mastered += 1;
    if (topic.state === 'Needs practice') row.weak += 1;
    rows.set(subject, row);
  }
  return [...rows.values()].sort((a, b) => b.attempts - a.attempts);
}

function num(value) {
  return Number(value) || 0;
}

function renderAnalytics(root) {
  const progress = getSnapshot().progress;
  const rows = subjectRows(progress);
  const week = weekActivity(progress);
  const activeDays = week.filter(day => day.activities > 0).length;
  const xp = week.reduce((sum, day) => sum + day.xp, 0);
  root.innerHTML = `<section class="tool-card stack">
    <div class="grid-2">
      <div><p class="muted">Active days in the last 7 days</p><p class="stat-value">${activeDays}/7</p></div>
      <div><p class="muted">XP in the last 7 days</p><p class="stat-value">${xp}</p></div>
    </div>
    ${rows.length ? `<div class="report-table"><table>
      <thead><tr><th scope="col">Subject</th><th scope="col">Answers</th><th scope="col">Accuracy</th><th scope="col">Mastered topics</th><th scope="col">Need practice</th></tr></thead>
      <tbody>${rows.map(row => `<tr><th scope="row">${e(row.subject)}</th><td>${row.attempts}</td><td>${row.attempts ? Math.round(100 * row.correct / row.attempts) : 0}%</td><td>${row.mastered}</td><td>${row.weak}</td></tr>`).join('')}</tbody>
    </table></div>` : '<p>Answer some quiz questions or review flashcards to build your report.</p>'}
    <div class="row"><button class="outline-button" type="button" id="report-download" ${rows.length ? '' : 'disabled'}>Download report (CSV)</button></div>
  </section>`;
  root.querySelector('#report-download').addEventListener('click', () => {
    if (!hasFeature('analytics')) return;
    const cell = value => {
      let text = String(value);
      if (/^[=+\-@]/.test(text)) text = `'${text}`;
      return `"${text.replaceAll('"', '""')}"`;
    };
    const csv = [
      ['Subject', 'Answers', 'Correct', 'Mastered topics', 'Need practice'],
      ...rows.map(row => [row.subject, row.attempts, row.correct, row.mastered, row.weak])
    ].map(row => row.map(cell).join(',')).join('\n');
    download('erudai-subject-report.csv', csv, 'text/csv;charset=utf-8');
  });
}

const interviewQuestions = [
  'Tell me about yourself.',
  'Describe a time you worked with others to complete a task.',
  'What is a skill you are working to improve?',
  'Why are you interested in this career?'
];

function renderCareer(root) {
  const learner = getLearner();
  const progress = getSnapshot().progress;
  const saved = progress.learning.career || {};
  const cv = saved.cv || {};
  let career = careers.find(item => item.id === saved.careerId) || careers[0];
  const controller = new AbortController();

  root.innerHTML = `<div class="stack">
    <section class="tool-card stack">
      <h2>Career roadmap</h2>
      <label>Career <select id="career-choice">${careers.map(item => `<option value="${e(item.id)}" ${item.id === career.id ? 'selected' : ''}>${e(item.title)}</option>`).join('')}</select></label>
      <div id="career-roadmap"></div>
    </section>
    <form class="tool-card stack" id="cv-form">
      <h2>CV builder</h2>
      <p class="muted">Your CV draft is saved with your study progress. Leave out your ID number and bank details.</p>
      <label>Name <input name="name" maxlength="80" required value="${e(cv.name ?? learner?.name ?? '')}"></label>
      <label>Contact email or phone, optional <input name="contact" maxlength="120" value="${e(cv.contact || '')}"></label>
      <label>Short introduction <textarea name="intro" rows="3" maxlength="600">${e(cv.intro || '')}</textarea></label>
      <label>Education <textarea name="education" rows="3" maxlength="800">${e(cv.education ?? `Grade ${learner?.grade || ''}${learner?.school ? `, ${learner.school}` : ''}`)}</textarea></label>
      <label>Skills <textarea name="skills" rows="3" maxlength="800">${e(cv.skills || '')}</textarea></label>
      <label>Experience, projects and volunteering <textarea name="experience" rows="4" maxlength="1500">${e(cv.experience || '')}</textarea></label>
      <div class="row"><button class="primary-button" type="submit">Save CV</button><button class="outline-button" type="button" id="cv-download">Download CV</button></div>
      <p id="cv-status" role="status"></p>
    </form>
    <form class="tool-card stack" id="interview-form">
      <h2>Interview and career coaching</h2>
      <label>Practice question <select id="interview-question">${interviewQuestions.map(q => `<option>${e(q)}</option>`).join('')}</select></label>
      <label>Your answer or career question <textarea id="interview-answer" rows="4" maxlength="800" required></textarea></label>
      <button class="primary-button" type="submit">Get feedback</button>
      <div id="interview-output" role="status" class="study-text"></div>
    </form>
  </div>`;

  const paintRoadmap = () => {
    const p = getSnapshot().progress;
    const mastery = masteryList(p);
    const modules = studyModules.filter(module => career.subjects.some(subject => subject.includes(module.subject)));
    root.querySelector('#career-roadmap').innerHTML = `
      <p>${e(career.pathway)}</p>
      <p><strong>Useful subjects:</strong> ${e(career.subjects.join(', '))}</p>
      ${modules.length ? `<ol class="study-path">${modules.map(module => {
        const topic = mastery.find(item => item.id === `module:${module.id}`);
        return `<li><div><strong>${e(module.title)}</strong><p class="muted">${e(topic?.state || (p.learning.modules[module.id]?.completed ? 'Completed' : 'Not started'))}</p></div><a class="outline-button" href="#/study?module=${e(module.id)}">Open</a></li>`;
      }).join('')}</ol>` : '<p class="muted">Use the Academy and your own study sets to build the skills for this career.</p>'}
      <ol>
        <li>Review the subjects and entry requirements with the institution or training provider.</li>
        <li>Complete a small project or volunteer activity related to this work.</li>
        <li>Add that experience to your CV and practise explaining it in an interview.</li>
      </ol>
      <a href="#/opportunities">Find funding opportunities</a>`;
  };
  paintRoadmap();

  root.querySelector('#career-choice').addEventListener('change', event => {
    career = careers.find(item => item.id === event.target.value) || careers[0];
    updateProgress(p => { p.learning.career = { ...(p.learning.career || {}), careerId: career.id }; });
    paintRoadmap();
  });

  const form = root.querySelector('#cv-form');
  const readCv = () => Object.fromEntries([...new FormData(form).entries()].map(([key, value]) => [key, String(value).trim()]));
  const saveCv = () => {
    const data = readCv();
    updateProgress(p => { p.learning.career = { ...(p.learning.career || {}), careerId: career.id, cv: data }; });
    return data;
  };
  form.addEventListener('submit', event => {
    event.preventDefault();
    if (!hasFeature('career')) return;
    saveCv();
    root.querySelector('#cv-status').textContent = 'CV saved.';
  });
  root.querySelector('#cv-download').addEventListener('click', () => {
    if (!hasFeature('career')) return;
    if (!form.reportValidity()) return;
    const data = saveCv();
    const sections = [
      data.name, data.contact, '',
      'PROFILE', data.intro, '',
      'EDUCATION', data.education, '',
      'SKILLS', data.skills, '',
      'EXPERIENCE, PROJECTS AND VOLUNTEERING', data.experience
    ];
    download('erudai-cv.txt', sections.join('\n'));
    root.querySelector('#cv-status').textContent = 'CV saved and downloaded.';
  });

  root.querySelector('#interview-form').addEventListener('submit', async event => {
    event.preventDefault();
    if (!hasFeature('career')) return;
    const answer = root.querySelector('#interview-answer').value.trim();
    const question = root.querySelector('#interview-question').value;
    const output = root.querySelector('#interview-output');
    if (!answer) return;
    const local = () => {
      const words = answer.split(/\s+/).filter(Boolean).length;
      return `Saved guidance: Your answer has ${words} words. For "${question}", give one specific example, explain what you did, and describe the result. Connect your example to the work of a ${career.title.toLowerCase()}.`;
    };
    if (!canUseNetwork()) {
      output.textContent = local();
      return;
    }
    const button = root.querySelector('#interview-form button[type="submit"]');
    button.disabled = true;
    output.textContent = 'Preparing feedback…';
    try {
      const result = await createAiService().ask(`Career: ${career.title}. Interview question: ${question}\nMy answer: ${answer}`, {
        mode: 'career', signal: controller.signal
      });
      if (!controller.signal.aborted) output.textContent = result.answer;
    } catch (error) {
      if (!controller.signal.aborted) output.textContent = `${error.message}\n${local()}`;
    } finally {
      button.disabled = false;
    }
  });
  return () => controller.abort();
}

export function renderPremium(view) {
  const feature = params().get('feature');
  if (!titles[feature]) {
    view.innerHTML = `${header('Extra study tools', 'Additional tools included with paid plans.')}${premiumLinks()}`;
    return;
  }
  view.innerHTML = `<a class="back-link" href="#/premium">← All extra tools</a>${header(titles[feature], `Current plan: ${getPlanName()}`)}<div id="premium-content"></div>`;
  const root = view.querySelector('#premium-content');
  if (!hasFeature(feature)) {
    root.innerHTML = lockedMarkup(feature, titles[feature]);
    return;
  }
  if (feature === 'revision') return renderRevision(root);
  if (feature === 'exam') return renderExam(root);
  if (feature === 'analytics') return renderAnalytics(root);
  return renderCareer(root);
}

function getPlanName() {
  return currentPlan().name;
}
