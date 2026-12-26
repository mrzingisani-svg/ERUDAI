export const achievementRules = Object.freeze([
  { id: 'assessment-pass', points: 50, action: 'Pass a knowledge assessment' },
  { id: 'career-exploration', points: 5, action: 'Explore a career' },
  { id: 'lab-completion', points: 15, action: 'Record a lab activity' },
  { id: 'first-focus', points: 10, action: 'Finish a focus session' },
  { id: 'curriculum-check', points: 8, action: 'Tick a curriculum topic' },
  { id: 'course-complete', points: 40, action: 'Complete an Academy course' },
  { id: 'flashcard-review', points: 4, action: 'Review a flashcard' },
  { id: 'goal-set', points: 6, action: 'Save a learning goal' },
  { id: 'practice-correct', points: 8, action: 'Answer a practice question correctly' },
  { id: 'module-complete', points: 20, action: 'Complete a short study module' },
  { id: 'generated-correct', points: 5, action: 'Answer a generated quiz question correctly' },
  { id: 'deck-created', points: 5, action: 'Create a study set from notes' },
  { id: 'tutor-turn', points: 2, action: 'Work through a guided tutor question' }
]);

export const badges = Object.freeze([
  { id: 'starter', name: 'First step', rule: 'Earn any XP' },
  { id: 'focused', name: 'Focus keeper', rule: 'Finish a Pomodoro session' },
  { id: 'scholar', name: 'Assessment pass', rule: 'Pass a knowledge assessment' },
  { id: 'lab-hand', name: 'Lab hands', rule: 'Complete a hands-on lab or simulation' },
  { id: 'planner', name: 'Planner', rule: 'Save a goal or weekly plan item' },
  { id: 'ready', name: 'Ready to learn', rule: 'Finish setting up your study preferences' },
  { id: 'creator', name: 'Study set creator', rule: 'Create a quiz and flashcards from notes or a lesson' },
  { id: 'module-one', name: 'Short lesson done', rule: 'Complete a short study module' },
  { id: 'reviewer', name: 'Memory builder', rule: 'Review five different spaced-repetition flashcards' },
  { id: 'streak-three', name: 'Three-day streak', rule: 'Study on three consecutive days' },
  { id: 'daily-goal', name: 'Daily goal reached', rule: 'Reach your daily XP goal' },
  { id: 'mastery', name: 'Topic mastered', rule: 'Reach mastery in a topic' }
]);
