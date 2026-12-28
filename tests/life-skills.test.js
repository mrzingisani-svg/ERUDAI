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
import { skillCourses } from '../js/data/skill-courses.js';
import { nscPaperLinks, ncvPaperLinks } from '../js/data/paper-links.js';
import { sampleBulletins } from '../js/data/sample-bulletins.js';
import { parseRssItems, imageFromRssItem, mapSarbRates, mapFrankfurter, mapYahooChart, mapCoinGecko } from '../server/public-feeds.mjs';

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
  for (const route of ['chat', 'comments', 'live', 'posting', 'private', 'skills', 'papers', 'bulletins', 'markets', 'ainav', 'social']) {
    assert.ok(APP_CONFIG.routes.includes(route), route);
  }
});

test('modern skills are fuller courses with free public links', () => {
  for (const skill of modernSkills) {
    const course = skillCourses[skill.id];
    assert.ok(course, skill.id);
    assert.ok(course.modules.length >= 3, skill.id);
    assert.ok(course.links.length >= 2, skill.id);
    assert.ok(course.links.every(link => link.source && (link.url.startsWith('https://') || link.url.startsWith('#/'))), skill.id);
    assert.equal(skill.href, `#/skills?skill=${skill.id}`);
  }
});

test('past paper directory lists official NSC pages and free NCV study links', () => {
  assert.ok(nscPaperLinks.length >= 10);
  assert.ok(ncvPaperLinks.length >= 12);
  assert.ok(nscPaperLinks.some(item => item.official && /education\.gov\.za/.test(item.url)));
  assert.ok(ncvPaperLinks.some(item => /nols\.gov\.za/.test(item.url)));
  for (const item of [...nscPaperLinks, ...ncvPaperLinks]) {
    assert.ok(item.url.startsWith('https://'), item.id);
    assert.ok(item.source, item.id);
  }
});

test('sample bulletins stay labelled and feed parsers keep source figures', () => {
  assert.ok(sampleBulletins.every(item => item.sample && /sample/i.test(item.title)));
  const items = parseRssItems(`<rss><channel><item><title>Campus notice</title><link>https://www.sabcnews.com/sabcnews/example</link><pubDate>Sun, 27 Dec 2026 08:00:00 GMT</pubDate><media:thumbnail url="https://www.sabcnews.com/sabcnews/example.jpg"/></item></channel></rss>`, { name: 'SABC News', home: 'https://www.sabcnews.com/sabcnews/' });
  assert.equal(items[0].title, 'Campus notice');
  assert.equal(items[0].source, 'SABC News');
  assert.equal(items[0].image, 'https://www.sabcnews.com/sabcnews/example.jpg');
  assert.equal(imageFromRssItem('<item><title>No picture</title></item>'), '');
  const sarb = mapSarbRates([{ Name: 'Rand per US Dollar', Value: 17.7528, Date: '2026-12-24', SectionName: 'Exchange rates', UpDown: 1 }]);
  assert.equal(sarb[0].value, 17.7528);
  assert.equal(sarb[0].direction, 'up');
  const frankfurter = mapFrankfurter({ date: '2026-12-24', rates: { ZAR: 17.7504, EUR: 0.93502, GBP: 0.78278 } });
  assert.equal(frankfurter[0].value, 17.7504);
  const yahoo = mapYahooChart({ chart: { result: [{ meta: { regularMarketPrice: 7430.93, chartPreviousClose: 7400, currency: 'USD', shortName: 'S&P 500', regularMarketTime: 1766793600 } }] } }, 'S&P 500');
  assert.equal(yahoo.value, 7430.93);
  assert.equal(yahoo.direction, 'up');
  const crypto = mapCoinGecko({ bitcoin: { usd: 49618, zar: 880344, usd_24h_change: -1.2, last_updated_at: 1766793600 } });
  assert.equal(crypto[0].value, 49618);
  assert.equal(crypto[0].direction, 'down');
  assert.equal(crypto[1].available, false);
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
