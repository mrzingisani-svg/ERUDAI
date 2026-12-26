import { studyModules } from '../data/modules.js';
import { encyclopedia, flashcards } from '../data/knowledge.js';
import { practiceSets } from '../data/practice.js';

const DAY = 24 * 60 * 60 * 1000;
const object = value => value && typeof value === 'object' && !Array.isArray(value);

export function defaultLearning() {
  return {
    onboarding: { done: false, subjects: [], dailyGoal: 20, preference: 'mixed', confidence: 'some', target: '' },
    days: {},
    decks: [],
    reviews: {},
    modules: {},
    topics: {},
    tutorTurns: 0
  };
}

export function normaliseLearning(value) {
  const base = defaultLearning();
  if (!object(value)) return base;
  const onboarding = object(value.onboarding) ? { ...base.onboarding, ...value.onboarding } : base.onboarding;
  onboarding.subjects = Array.isArray(onboarding.subjects) ? onboarding.subjects.filter(item => typeof item === 'string').slice(0, 8) : [];
  if (![10, 20, 40, 60].includes(Number(onboarding.dailyGoal))) onboarding.dailyGoal = 20;
  else onboarding.dailyGoal = Number(onboarding.dailyGoal);
  if (!['mixed', 'text', 'audio', 'visual'].includes(onboarding.preference)) onboarding.preference = 'mixed';
  return {
    ...base,
    ...value,
    onboarding,
    days: object(value.days) ? value.days : {},
    decks: Array.isArray(value.decks) ? value.decks.filter(deck => object(deck) && typeof deck.id === 'string').map(deck => ({
      ...deck,
      cards: Array.isArray(deck.cards) ? deck.cards : [],
      quiz: Array.isArray(deck.quiz) ? deck.quiz : [],
      summary: Array.isArray(deck.summary) ? deck.summary : [],
      diagram: Array.isArray(deck.diagram) ? deck.diagram : []
    })) : [],
    reviews: object(value.reviews) ? value.reviews : {},
    modules: object(value.modules) ? value.modules : {},
    topics: object(value.topics) ? value.topics : {},
    tutorTurns: Number(value.tutorTurns) || 0
  };
}

export function dayKey(date = new Date()) {
  const d = new Date(date);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function shiftDay(date, amount) {
  const d = new Date(date);
  d.setHours(12, 0, 0, 0);
  d.setDate(d.getDate() + amount);
  return d;
}

export function streakInfo(progress, now = new Date()) {
  const days = normaliseLearning(progress.learning).days;
  const active = key => (days[key]?.activities || 0) > 0;
  let cursor = new Date(now);
  if (!active(dayKey(cursor))) cursor = shiftDay(cursor, -1);
  let current = 0;
  while (active(dayKey(cursor))) {
    current += 1;
    cursor = shiftDay(cursor, -1);
  }
  const keys = Object.keys(days).filter(active).sort();
  let longest = 0;
  let run = 0;
  let previous = '';
  for (const key of keys) {
    const [y, m, d] = key.split('-').map(Number);
    const before = dayKey(shiftDay(new Date(y, m - 1, d, 12), -1));
    run = previous === before ? run + 1 : 1;
    longest = Math.max(longest, run);
    previous = key;
  }
  return { current, longest, today: active(dayKey(now)) };
}

export function levelInfo(xp) {
  const points = Math.max(0, Number(xp) || 0);
  return { level: Math.floor(points / 100) + 1, into: points % 100, needed: 100 };
}

export function recordDay(progress, points = 0, now = new Date()) {
  progress.learning = normaliseLearning(progress.learning);
  const key = dayKey(now);
  const day = progress.learning.days[key] || { xp: 0, activities: 0 };
  day.xp += points;
  day.activities += 1;
  progress.learning.days[key] = day;
  const keys = Object.keys(progress.learning.days).sort();
  // Keep a long history for streaks while bounding stored data.
  if (keys.length > 400) {
    for (const old of keys.slice(0, keys.length - 400)) delete progress.learning.days[old];
  }
  if (day.xp >= progress.learning.onboarding.dailyGoal) day.goalMet = true;
}

export function weekActivity(progress, now = new Date()) {
  const learning = normaliseLearning(progress.learning);
  return Array.from({ length: 7 }, (_, index) => {
    const date = shiftDay(now, index - 6);
    const key = dayKey(date);
    return { key, date, xp: learning.days[key]?.xp || 0, activities: learning.days[key]?.activities || 0 };
  });
}

export function scheduleReview(previous, rating, now = Date.now()) {
  if (!['again', 'hard', 'good', 'easy'].includes(rating)) throw new Error('Choose a review rating.');
  const card = {
    interval: Number(previous?.interval) || 0,
    ease: Number(previous?.ease) || 2.5,
    reps: Number(previous?.reps) || 0,
    lapses: Number(previous?.lapses) || 0
  };
  let due;
  if (rating === 'again') {
    card.reps = 0;
    card.lapses += 1;
    card.interval = 0;
    card.ease = Math.max(1.3, card.ease - 0.2);
    due = now + 10 * 60 * 1000;
  } else {
    if (rating === 'hard') {
      card.interval = card.reps === 0 ? 1 : Math.max(card.interval + 1, Math.round(card.interval * 1.2));
      card.ease = Math.max(1.3, card.ease - 0.15);
    } else if (rating === 'good') {
      card.interval = card.reps === 0 ? 1 : card.reps === 1 ? 3 : Math.max(card.interval + 1, Math.round(card.interval * card.ease));
    } else {
      card.interval = card.reps === 0 ? 3 : Math.max(card.interval + 2, Math.round(card.interval * card.ease * 1.3));
      card.ease += 0.15;
    }
    card.interval = Math.min(card.interval, 365);
    card.reps += 1;
    due = now + card.interval * DAY;
  }
  card.ease = Math.round(card.ease * 100) / 100;
  return { ...card, due, last: now, rating };
}

export function intervalLabel(previous, rating, now = Date.now()) {
  const next = scheduleReview(previous, rating, now);
  if (!next.interval) return '10 min';
  return `${next.interval} ${next.interval === 1 ? 'day' : 'days'}`;
}

export function allCards(progress) {
  const learning = normaliseLearning(progress.learning);
  const cards = flashcards.map(card => ({
    ...card,
    id: `starter:${card.id}`,
    deckId: 'starter',
    topicId: `knowledge:${card.id}`,
    topic: card.front
  }));
  for (const module of studyModules) {
    if (!learning.modules[module.id]) continue;
    module.cards.forEach((card, index) => cards.push({
      ...card,
      id: `module:${module.id}:${index}`,
      deckId: `module:${module.id}`,
      subject: module.subject,
      topicId: `module:${module.id}`,
      topic: module.title
    }));
  }
  for (const deck of learning.decks) {
    deck.cards.forEach((card, index) => cards.push({
      ...card,
      id: `deck:${deck.id}:${index}`,
      deckId: `deck:${deck.id}`,
      subject: deck.subject || 'My notes',
      topicId: `deck:${deck.id}`,
      topic: deck.title
    }));
  }
  return cards;
}

export function dueCards(progress, now = Date.now(), deckId = '') {
  const reviews = normaliseLearning(progress.learning).reviews;
  const cards = allCards(progress).filter(card => !deckId || card.deckId === deckId);
  const due = cards.filter(card => reviews[card.id] && reviews[card.id].due <= now)
    .sort((a, b) => reviews[a.id].due - reviews[b.id].due);
  const fresh = cards.filter(card => !reviews[card.id]);
  // Introduce a small number of starter cards at a time; personal decks are all available.
  const starterLimit = deckId ? fresh.length : 5;
  let starterCount = 0;
  const introduced = fresh.filter(card => {
    if (card.deckId !== 'starter') return true;
    starterCount += 1;
    return starterCount <= starterLimit;
  });
  return [...due, ...introduced];
}

export function recordTopic(progress, { id, title, subject }, correct, now = Date.now()) {
  progress.learning = normaliseLearning(progress.learning);
  const previous = progress.learning.topics[id] || { attempts: 0, correct: 0, recent: [] };
  progress.learning.topics[id] = {
    title: String(title).slice(0, 100),
    subject: String(subject || 'My notes').slice(0, 60),
    attempts: previous.attempts + 1,
    correct: previous.correct + (correct ? 1 : 0),
    recent: [...(previous.recent || []), correct ? 1 : 0].slice(-10),
    updatedAt: now
  };
}

function masteryState(recent) {
  if (!recent.length) return { score: 0, state: 'Not started' };
  const score = Math.round(100 * recent.reduce((sum, value) => sum + value, 0) / recent.length);
  if (recent.length >= 3 && score >= 80) return { score, state: 'Mastered' };
  if (score < 60) return { score, state: 'Needs practice' };
  return { score, state: 'Learning' };
}

export function masteryList(progress) {
  const learning = normaliseLearning(progress.learning);
  const list = Object.entries(learning.topics).map(([id, topic]) => ({
    id,
    title: topic.title,
    subject: topic.subject,
    attempts: topic.attempts,
    correct: topic.correct,
    updatedAt: topic.updatedAt || 0,
    ...masteryState(Array.isArray(topic.recent) ? topic.recent : [])
  }));
  for (const set of practiceSets) {
    const records = set.questions.map(question => progress.practice?.[question.id]).filter(Boolean);
    if (!records.length) continue;
    const attempts = records.reduce((sum, item) => sum + (Number(item.attempts) || 0), 0);
    const correct = records.reduce((sum, item) => sum + (Number(item.correct) || 0), 0);
    if (!attempts) continue;
    const score = Math.round(100 * correct / attempts);
    const mastered = set.questions.every(question => (progress.practice?.[question.id]?.stars || 0) >= 3);
    list.push({
      id: `practice:${set.id}`,
      title: set.title,
      subject: set.subject,
      attempts,
      correct,
      score,
      state: mastered ? 'Mastered' : score < 60 ? 'Needs practice' : 'Learning',
      updatedAt: 0
    });
  }
  return list;
}

export function availableModules(learner, progress) {
  const grade = String(learner?.grade || '10');
  const preferences = normaliseLearning(progress.learning).onboarding;
  const chosen = preferences.subjects.length ? preferences.subjects : (learner?.subjects || []);
  return studyModules
    .filter(module => module.grades.includes(grade) || module.grades.some(item => Number(item) < Number(grade)))
    .sort((a, b) => {
      const rank = module => (chosen.includes(module.subject) ? 0 : module.subject === 'Study skills' ? 2 : 1);
      return rank(a) - rank(b);
    });
}

export function studyPath(progress, learner, now = Date.now()) {
  const learning = normaliseLearning(progress.learning);
  const mastery = masteryList(progress);
  const path = [];
  const add = item => {
    if (!path.some(existing => existing.key === item.key)) path.push(item);
  };
  const reviews = allCards(progress).filter(card => learning.reviews[card.id] && learning.reviews[card.id].due <= now);
  if (reviews.length) {
    add({ key: 'review', title: `Review ${reviews.length} due ${reviews.length === 1 ? 'flashcard' : 'flashcards'}`, reason: 'These cards are scheduled for review now.', href: '#/review' });
  }
  const weak = mastery.filter(item => item.state === 'Needs practice').sort((a, b) => a.score - b.score);
  for (const topic of weak) {
    let href = '#/practice';
    if (topic.id.startsWith('module:')) href = `#/study?module=${encodeURIComponent(topic.id.slice(7))}`;
    else if (topic.id.startsWith('deck:')) href = `#/create?deck=${encodeURIComponent(topic.id.slice(5))}`;
    else if (topic.id.startsWith('knowledge:')) href = '#/review?deck=starter';
    add({ key: topic.id, title: `Practise ${topic.title}`, reason: `Your recent accuracy is ${topic.score}%.`, href });
  }
  const chosen = learning.onboarding.subjects.length ? learning.onboarding.subjects : (learner?.subjects || []);
  const modules = availableModules(learner, progress);
  const preferred = chosen.length ? modules.filter(module => chosen.includes(module.subject)) : modules;
  const candidates = preferred.length ? preferred : modules;
  for (const module of candidates) {
    const record = learning.modules[module.id];
    if (record?.completed) continue;
    const prerequisite = module.prerequisite && studyModules.find(item => item.id === module.prerequisite);
    if (prerequisite && !learning.modules[prerequisite.id]?.completed) {
      add({
        key: `module:${prerequisite.id}`,
        title: prerequisite.title,
        reason: `Builds the foundation for ${module.title.toLowerCase()}.`,
        href: `#/study?module=${prerequisite.id}`,
        module: prerequisite
      });
    }
    add({
      key: `module:${module.id}`,
      title: module.title,
      reason: record ? 'Continue this short module.' : chosen.includes(module.subject) ? `One of your chosen subjects · ${module.minutes} min` : `Suggested for Grade ${learner?.grade || '10'} · ${module.minutes} min`,
      href: `#/study?module=${module.id}`,
      module
    });
    if (path.length >= 6) break;
  }
  if (path.length < 3) {
    for (const module of modules) {
      if (learning.modules[module.id]?.completed) continue;
      add({ key: `module:${module.id}`, title: module.title, reason: `A short ${module.minutes}-minute module.`, href: `#/study?module=${module.id}`, module });
      if (path.length >= 3) break;
    }
  }
  if (!path.length) {
    add({ key: 'create', title: 'Create a study set from your notes', reason: 'Turn your next lesson into a quiz and flashcards.', href: '#/create' });
  }
  return path.slice(0, 6);
}

export function tutorContext(progress, question = '') {
  const learning = normaliseLearning(progress.learning);
  const mastery = masteryList(progress);
  const lower = String(question).toLowerCase();
  const related = mastery.find(item => {
    const words = String(item.title).toLowerCase().split(/[^a-z0-9]+/).filter(word => word.length > 4);
    return words.some(word => lower.includes(word));
  });
  let level = learning.onboarding.confidence === 'new' ? 'foundation'
    : learning.onboarding.confidence === 'confident' ? 'challenge' : 'standard';
  if (related) {
    if (related.state === 'Needs practice') level = 'foundation';
    else if (related.state === 'Mastered') level = 'challenge';
    else level = 'standard';
  }
  return {
    level,
    preference: learning.onboarding.preference,
    weakTopics: mastery.filter(item => item.state === 'Needs practice').slice(0, 5).map(item => item.title)
  };
}

export function learningBadges(progress) {
  const learning = normaliseLearning(progress.learning);
  const ids = [];
  if (learning.onboarding.done && !learning.onboarding.skipped) ids.push('ready');
  if (learning.decks.length) ids.push('creator');
  if (Object.values(learning.modules).some(item => item.completed)) ids.push('module-one');
  if (Object.keys(learning.reviews).length >= 5) ids.push('reviewer');
  if (streakInfo(progress).longest >= 3) ids.push('streak-three');
  if (Object.values(learning.days).some(day => day.goalMet)) ids.push('daily-goal');
  if (masteryList(progress).some(item => item.state === 'Mastered')) ids.push('mastery');
  return ids;
}

export function alignmentLabels(alignment) {
  if (!alignment) return ['General study material'];
  const labels = [];
  if (alignment.curriculum) {
    labels.push(`${alignment.curriculum} · Grade ${alignment.grade} · ${alignment.topic}`);
  }
  if (alignment.exam) labels.push(`Related revision: ${alignment.exam}`);
  return labels;
}

export function knowledgeTopic(id) {
  return encyclopedia.find(entry => entry.id === id);
}
