export const achievementRules = Object.freeze([
  { id: 'assessment-pass', points: 50, action: 'Pass a knowledge assessment' },
  { id: 'career-exploration', points: 5, action: 'Explore a career' },
  { id: 'lab-completion', points: 15, action: 'Record a lab activity' },
  { id: 'first-focus', points: 10, action: 'Finish a focus session' },
  { id: 'curriculum-check', points: 8, action: 'Tick a curriculum topic' },
  { id: 'course-complete', points: 40, action: 'Complete an Academy course' },
  { id: 'flashcard-review', points: 4, action: 'Review a flashcard' },
  { id: 'goal-set', points: 6, action: 'Save a learning goal' },
  { id: 'practice-correct', points: 8, action: 'Answer a practice question correctly' }
]);

export const badges = Object.freeze([
  { id: 'starter', name: 'First step', rule: 'Earn any XP' },
  { id: 'focused', name: 'Focus keeper', rule: 'Finish a Pomodoro session' },
  { id: 'scholar', name: 'Assessment pass', rule: 'Pass a knowledge assessment' },
  { id: 'lab-hand', name: 'Lab hands', rule: 'Complete a hands-on lab or simulation' },
  { id: 'planner', name: 'Planner', rule: 'Save a goal or weekly plan item' }
]);
