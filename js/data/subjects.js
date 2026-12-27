export const curriculumScope = Object.freeze({
  region: 'South Africa',
  phase: 'Grade 12',
  grades: ['12'],
  status: 'Starter directory; only cited mappings may be presented as verified.'
});

export const schoolSubjects = Object.freeze([
  'Mathematics',
  'Mathematical Literacy',
  'Physics / Science',
  'English',
  'Afrikaans FAL'
]);

export const subjects = Object.freeze([
  { id: 'mathematics', name: 'Mathematics', field: 'Grade 12', topics: {
    12: ['Sequences and series', 'Functions and inverses', 'Differential calculus', 'Analytical geometry', 'Trigonometry', 'Euclidean geometry', 'Statistics and regression', 'Probability', 'Counting']
  }},
  { id: 'math-lit', name: 'Mathematical Literacy', field: 'Grade 12', topics: {
    12: ['Tax and inflation', 'Budgets', 'Scale drawings', 'Statistics in the media', 'Finance plans', 'Exam revision']
  }},
  { id: 'physical-sciences', name: 'Physics / Science', field: 'Grade 12', topics: {
    12: ['Momentum and impulse', 'Vertical projectile motion', 'Work, energy and power', 'Doppler effect', 'Organic chemistry', 'Rate and extent', 'Electrochemical cells', 'DNA and genetic information']
  }},
  { id: 'english', name: 'English', field: 'Grade 12', topics: {
    12: ['Paper 1 skills', 'Literature set works', 'Writing craft', 'Register and tone', 'Exam technique']
  }},
  { id: 'afrikaans', name: 'Afrikaans FAL', field: 'Grade 12', topics: {
    12: ['Eksamenvaardighede', 'Letterkunde hersiening', 'Transaksionele tekste', 'Mondeling']
  }}
]);
