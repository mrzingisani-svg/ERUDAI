import { escapeHtml as e } from '../shared/dom.js';
import { header, params } from './study-ui.js';
import { modernSkills, skillById } from '../data/skills.js';
import { courseForSkill } from '../data/skill-courses.js';
import { pastPapers } from '../data/papers.js';
import { nscPaperLinks, ncvPaperLinks } from '../data/paper-links.js';
import { normalisePracticeAnswer } from '../data/practice.js';
import { getSnapshot, updateProgress, award, recordActivity } from '../services/progress.js';

function courseLink(item) {
  const external = /^https?:\/\//i.test(item.url);
  return `<li><a href="${e(item.url)}" ${external ? 'target="_blank" rel="noopener noreferrer"' : ''}>${e(item.title)}</a> <span class="muted">· ${e(item.source)}</span></li>`;
}

function paperLinkCard(item) {
  return `
    <article class="feature-card stack">
      <p class="chip">${item.official ? 'Official source' : 'Unofficial study link'}</p>
      <h3>${e(item.title)}</h3>
      <p class="muted">${e(item.year || item.level || '')} · ${e(item.source)}</p>
      <a class="outline-button" href="${e(item.url)}" target="_blank" rel="noopener noreferrer">Open study link</a>
    </article>`;
}

export function renderSkills(view) {
  const selected = skillById(params().get('skill'));
  if (selected) {
    const course = courseForSkill(selected.id);
    view.innerHTML = `
      <a class="back-link" href="#/skills">← All modern skills</a>
      ${header(selected.title, selected.summary)}
      <article class="tool-card stack">
        <p class="chip">${e(selected.group)}${course ? ` · ${e(course.hours)}` : ''}</p>
        <p>${e(selected.lesson)}</p>
        ${course?.outcomes?.length ? `<h2>Course outcomes</h2><ul>${course.outcomes.map(item => `<li>${e(item)}</li>`).join('')}</ul>` : ''}
        ${selected.steps?.length ? `<h2>Do this now</h2><ol class="skill-steps">${selected.steps.map(step => `<li>${e(step)}</li>`).join('')}</ol>` : ''}
        ${course?.modules?.length ? `<h2>Course modules</h2>${course.modules.map(module => `<section class="course-module"><h3>${e(module.title)}</h3><p>${e(module.body)}</p></section>`).join('')}` : ''}
        ${course?.links?.length ? `<section class="course-links"><h2>Free public course links</h2><ul>${course.links.map(courseLink).join('')}</ul></section>` : ''}
        <p class="muted">These notes are unofficial study aids for work, learning and life. External courses belong to their publishers.</p>
      </article>`;
    return;
  }
  const groups = [...new Set(modernSkills.map(item => item.group))];
  view.innerHTML = `
    ${header('Modern skills', 'Fuller courses for work, learning and life, with free public links. Academic resources provide supplementary study support. These pages are unofficial.')}
    ${groups.map(group => `
      <section class="study-gap">
        <h2>${e(group)}</h2>
        <div class="card-grid">
          ${modernSkills.filter(item => item.group === group).map(item => `
            <article class="feature-card stack">
              <p class="chip">${e(item.group)}</p>
              <h3>${e(item.title)}</h3>
              <p>${e(item.summary)}</p>
              <a class="primary-button" href="${e(item.href)}">Open ${e(item.title)} course</a>
            </article>`).join('')}
        </div>
      </section>`).join('')}`;
}

export function renderPapers(view) {
  const paperId = params().get('paper');
  const paper = pastPapers.find(item => item.id === paperId);
  if (!paper) {
    view.innerHTML = `
      ${header('Academic resources', 'Supplementary practice and published exam resources for school, college and university learners. Check your institution’s requirements for your own course.')}
      <div class="card-grid">
        ${pastPapers.map(item => `
          <article class="feature-card stack">
            <p class="chip">${e(item.subject)} · Grade 12</p>
            <h2>${e(item.title)}</h2>
            <p class="muted">${item.questions.length} questions · about ${item.minutes} minutes</p>
            <a class="primary-button" href="#/papers?paper=${e(item.id)}">Start practice paper</a>
          </article>`).join('')}
      </div>
      <section class="study-gap">
        <h2>College and university resources</h2>
        <p class="muted">Practice with published course materials and previous exams where available. Your institution’s student portal is the first place to check for your own course papers.</p>
        <div class="card-grid">
          <article class="feature-card stack"><p class="chip">University · Open course materials</p><h3>MIT Finance Theory II exams</h3><p>Practice midterm and exam solutions for an advanced finance course.</p><a class="outline-button" href="https://ocw.mit.edu/courses/15-402-finance-theory-ii-spring-2003/pages/exams/" target="_blank" rel="noopener noreferrer">Open exam resources</a></article>
          <article class="feature-card stack"><p class="chip">University · Open course materials</p><h3>Principles of Microeconomics</h3><p>Undergraduate practice exams, quizzes and problem sets.</p><a class="outline-button" href="https://www.ocw.mit.edu/courses/14-01sc-principles-of-microeconomics-fall-2011/" target="_blank" rel="noopener noreferrer">Open course resources</a></article>
          <article class="feature-card stack"><p class="chip">University · Student access</p><h3>Unisa previous exam papers</h3><p>Use your course code in myUnisa to check which papers your course provides. Access may require sign-in.</p><a class="outline-button" href="https://libguides.unisa.ac.za/c.php?g=355436&amp;p=2399805" target="_blank" rel="noopener noreferrer">Read Unisa guidance</a></article>
          <article class="feature-card stack"><p class="chip">TVET · South Africa</p><h3>NCV papers</h3><p>Browse the TVET study links below and confirm the level and subject with your college.</p><p class="muted">See the NCV links below.</p></article>
        </div>
      </section>
      <section class="study-gap">
        <h2>Grade 12 NSC study links</h2>
        <p class="muted">These open the publisher’s page. Official DBE pages are labelled official. MANCI AI does not copy or host the papers.</p>
        <div class="card-grid">${nscPaperLinks.map(paperLinkCard).join('')}</div>
      </section>
      <section class="study-gap">
        <h2 id="ncv-resources">NCV past paper study links</h2>
        <p class="muted">Free public NCV and DHET links. College and index pages are labelled unofficial study links. Confirm each paper on the official DHET or NOLS page before an exam.</p>
        <div class="card-grid">${ncvPaperLinks.map(paperLinkCard).join('')}</div>
      </section>`;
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
