import { escapeHtml as e } from '../shared/dom.js';
import { header, params } from './study-ui.js';
import { modernSkills, skillById } from '../data/skills.js';
import { pastPapers } from '../data/papers.js';
import { normalisePracticeAnswer } from '../data/practice.js';
import { getSnapshot, updateProgress, award, recordActivity } from '../services/progress.js';

export function renderSkills(view) {
  const selected = skillById(params().get('skill'));
  if (selected && selected.href.startsWith('#/skills')) {
    view.innerHTML = `
      <a class="back-link" href="#/skills">← All modern skills</a>
      ${header(selected.title, selected.summary)}
      <article class="tool-card stack">
        <p class="chip">${e(selected.group)}</p>
        <p>${e(selected.lesson)}</p>
        ${selected.steps?.length ? `<h2>Do this now</h2><ol class="skill-steps">${selected.steps.map(step => `<li>${e(step)}</li>`).join('')}</ol>` : ''}
        <p class="muted">These notes are unofficial study aids for work, learning and life.</p>
      </article>`;
    return;
  }
  const groups = [...new Set(modernSkills.map(item => item.group))];
  view.innerHTML = `
    ${header('Modern skills', 'Skills for work, learning and life. School study stays on Grade 12. These pages are unofficial.')}
    ${groups.map(group => `
      <section class="study-gap">
        <h2>${e(group)}</h2>
        <div class="card-grid">
          ${modernSkills.filter(item => item.group === group).map(item => `
            <article class="feature-card stack">
              <p class="chip">${e(item.group)}</p>
              <h3>${e(item.title)}</h3>
              <p>${e(item.summary)}</p>
              <a class="primary-button" href="${e(item.href)}">Open ${e(item.title)}</a>
            </article>`).join('')}
        </div>
      </section>`).join('')}`;
}

export function renderPapers(view) {
  const paperId = params().get('paper');
  const paper = pastPapers.find(item => item.id === paperId);
  if (!paper) {
    view.innerHTML = `
      ${header('Past papers', 'Unofficial Grade 12 practice papers for Mathematics, Mathematical Literacy, Physics / Science, English and Afrikaans FAL. These are MANCI AI study aids, not official NSC papers.')}
      <div class="card-grid">
        ${pastPapers.map(item => `
          <article class="feature-card stack">
            <p class="chip">${e(item.subject)} · Grade 12</p>
            <h2>${e(item.title)}</h2>
            <p class="muted">${item.questions.length} questions · about ${item.minutes} minutes</p>
            <a class="primary-button" href="#/papers?paper=${e(item.id)}">Start practice paper</a>
          </article>`).join('')}
      </div>`;
    return;
  }

  let index = 0;
  view.innerHTML = `
    <a class="back-link" href="#/papers">← All past papers</a>
    ${header(paper.title, `${paper.subject} · Grade 12 · unofficial practice paper`)}
    <article class="tool-card stack" id="paper-card"></article>`;

  const paint = () => {
    const question = paper.questions[index];
    const saved = getSnapshot().progress.practice[question.id] || { stars: 0 };
    view.querySelector('#paper-card').innerHTML = `
      <p class="hero-kicker">Question ${index + 1} of ${paper.questions.length}</p>
      <h2>${e(question.prompt)}</h2>
      <p class="muted">${saved.stars || 0} of 3 mastery stars</p>
      <label>Your answer <input id="paper-answer" maxlength="80" autocomplete="off"></label>
      <div class="row">
        <button class="primary-button" id="paper-check" type="button">Check answer</button>
        <button class="outline-button" id="paper-hint" type="button">Show hint</button>
        <button class="ghost-button" id="paper-next" type="button">Next question</button>
      </div>
      <p id="paper-feedback" role="status"></p>
      <p class="muted" id="paper-solution" hidden></p>
      <p class="muted">Curriculum alignment has not been independently verified. This is not an official examination paper.</p>`;
    view.querySelector('#paper-check').addEventListener('click', () => {
      const given = normalisePracticeAnswer(view.querySelector('#paper-answer').value);
      const feedback = view.querySelector('#paper-feedback');
      const solution = view.querySelector('#paper-solution');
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
      feedback.textContent = correct ? 'Correct. A mastery star was added.' : 'Not yet. Read the worked solution, then try again.';
      solution.hidden = false;
      solution.textContent = question.solution;
    });
    view.querySelector('#paper-hint').addEventListener('click', () => {
      view.querySelector('#paper-feedback').textContent = question.hint;
    });
    view.querySelector('#paper-next').addEventListener('click', () => {
      index = (index + 1) % paper.questions.length;
      paint();
    });
  };
  paint();
}
