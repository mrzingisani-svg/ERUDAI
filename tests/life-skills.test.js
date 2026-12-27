import test from 'node:test';
import assert from 'node:assert/strict';
import { subjects, curriculumScope, schoolSubjects } from '../js/data/subjects.js';
import { studyModules } from '../js/data/modules.js';
import { modernSkills } from '../js/data/skills.js';
import { pastPapers } from '../js/data/papers.js';
import { encyclopedia, essayWordCount } from '../js/data/knowledge.js';
import { studyQuotes } from '../js/data/study-quotes.js';
import { containsPersonalData } from '../js/shared/validation.js';
import { APP_CONFIG } from '../js/core/config.js';

test('school study is Grade 12 only for the requested subjects', () => {
  assert.deepEqual(curriculumScope.grades, ['12']);
  assert.deepEqual(subjects.map(item => item.name), schoolSubjects);
  for (const subject of subjects) {
    assert.deepEqual(Object.keys(subject.topics), ['12']);
  }
  for (const module of studyModules) {
    assert.deepEqual(module.grades, ['12']);
  }
});

test('modern skills include every requested topic', () => {
  const titles = modernSkills.map(item => item.title.toLowerCase());
  for (const title of ['freelancer', 'content creation', 'ai', 'money', 'investing', 'fake news', 'news', 'maths', 'science', 'cv', 'opportunities', 'knowledge', 'diy', 'bursaries', 'code', 'vibe coding', 'hacker', 'economics', 'history', 'theories', 'news bulletins']) {
    assert.ok(titles.includes(title), title);
  }
});

test('past papers cover Grade 12 school subjects and stay unofficial', () => {
  const subjectsOnPapers = new Set(pastPapers.map(item => item.subject));
  for (const subject of schoolSubjects) assert.ok(subjectsOnPapers.has(subject), subject);
  for (const paper of pastPapers) {
    assert.match(paper.title, /practice paper/i);
    assert.ok(paper.questions.length >= 3);
  }
});

test('posting and comments reject personal data', () => {
  assert.equal(containsPersonalData('Revise sequences tonight'), false);
  assert.equal(containsPersonalData('Call me on 0821234567'), true);
  assert.equal(containsPersonalData('Email me at learner@example.com'), true);
  assert.equal(containsPersonalData('My ID number is 0000000000000'), true);
});

test('community routes are registered', () => {
  for (const route of ['chat', 'comments', 'live', 'posting', 'private', 'skills', 'papers']) {
    assert.ok(APP_CONFIG.routes.includes(route), route);
  }
});

test('Grade 12 checklists follow CAPS ATP terms and stay unverified study help', () => {
  assert.match(curriculumScope.status, /Aligned study help/);
  assert.match(curriculumScope.status, /not been independently verified/);
  assert.ok(curriculumScope.sources.length >= 4);
  for (const subject of subjects) {
    assert.ok(subject.terms.length >= 4, subject.name);
    assert.ok(subject.topics['12'].length >= 4, subject.name);
    assert.match(subject.atpNote, /ATP|JOP/);
  }
});

test('modern skills include practical steps a learner can do', () => {
  for (const skill of modernSkills) {
    assert.ok(Array.isArray(skill.steps) && skill.steps.length >= 4, skill.id);
    assert.ok(skill.steps.every(step => step.length > 12 && step.length < 160), skill.id);
  }
});

test('encyclopedia essays are long, sourced, and quotes stay attributed', () => {
  for (const entry of encyclopedia) {
    assert.ok(essayWordCount(entry) >= 220, entry.id);
    assert.ok(entry.sources.length >= 1, entry.id);
    assert.ok(entry.sources.every(source => source.url.startsWith('https://') || source.url.startsWith('http://')), entry.id);
  }
  assert.ok(studyQuotes.every(quote => quote.author && quote.source));
});
