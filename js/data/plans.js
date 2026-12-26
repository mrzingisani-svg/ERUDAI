export const plans = Object.freeze([
  {
    id: 'free', name: 'Free', price: 0, ads: true, aiDaily: 10, decks: 5,
    summary: 'Core study tools, supported by ads.',
    features: [],
    includes: [
      'All short lessons, flashcards, quizzes and spaced repetition',
      'Offline study, progress syncing and personalised study paths',
      'Instant study sets created on your device',
      '10 live AI requests per day',
      'Up to 5 saved study sets',
      'Placeholder ads between study sessions'
    ]
  },
  {
    id: 'student', name: 'Student Pass', price: 29, ads: false, aiDaily: 40, decks: 10,
    summary: 'An ad-free plan for everyday schoolwork.',
    features: ['revision'],
    includes: [
      'Everything in Free, without ads',
      '40 live AI requests per day',
      'Up to 10 saved study sets',
      'Downloadable revision sheets for lessons and study sets'
    ]
  },
  {
    id: 'pro', name: 'Pro', price: 79, ads: false, aiDaily: 100, decks: 20,
    summary: 'More practice and insight for exam preparation.',
    features: ['revision', 'exam', 'analytics'],
    includes: [
      'Everything in Student Pass',
      '100 live AI requests per day',
      'Up to 20 saved study sets',
      'Timed mixed practice exams that work offline',
      'Detailed progress reports by subject'
    ]
  },
  {
    id: 'career', name: 'Career', price: 149, ads: false, aiDaily: 200, decks: 20,
    summary: 'School study plus preparation for work and further study.',
    features: ['revision', 'exam', 'analytics', 'career'],
    includes: [
      'Everything in Pro',
      '200 live AI requests per day',
      'Career roadmaps based on your subjects and progress',
      'CV builder with a downloadable CV',
      'Interview practice with AI feedback'
    ]
  }
]);

export function getPlan(id) {
  return plans.find(plan => plan.id === id) || plans[0];
}

export function planAllows(id, feature) {
  const plan = getPlan(id);
  if (plan.id === 'free') return false;
  return plan.features.includes(feature);
}

export function requiredPlan(feature) {
  return plans.find(plan => planAllows(plan.id, feature)) || plans[plans.length - 1];
}
