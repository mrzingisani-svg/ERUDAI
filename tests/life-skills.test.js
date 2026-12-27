import test from 'node:test';
import assert from 'node:assert/strict';
import { subjects, curriculumScope, schoolSubjects } from '../js/data/subjects.js';
import { studyModules } from '../js/data/modules.js';
import { modernSkills } from '../js/data/skills.js';
import { pastPapers } from '../js/data/papers.js';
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
