export const practiceSets = Object.freeze([
  {
    id: 'maths-equations',
    title: 'Equations',
    subject: 'Mathematics',
    questions: [
      {
        id: 'linear-1',
        prompt: 'Solve 2x + 3 = 11.',
        answer: '4',
        hint: 'Subtract 3 from both sides, then divide by 2.',
        solution: '2x + 3 = 11. Subtract 3: 2x = 8. Divide by 2: x = 4.'
      },
      {
        id: 'linear-2',
        prompt: 'Solve 5x − 7 = 18.',
        answer: '5',
        hint: 'Add 7 to both sides first.',
        solution: '5x − 7 = 18. Add 7: 5x = 25. Divide by 5: x = 5.'
      },
      {
        id: 'quad-1',
        prompt: 'What is the positive root of x² − 5x + 6 = 0?',
        answer: '3',
        hint: 'Factorise into (x − 2)(x − 3).',
        solution: 'x² − 5x + 6 = (x − 2)(x − 3) = 0, so x = 2 or x = 3. The positive root asked for is 3.'
      }
    ]
  },
  {
    id: 'science-forces',
    title: 'Forces and electricity',
    subject: 'Physical Sciences',
    questions: [
      {
        id: 'newton-1',
        prompt: 'A 2 kg trolley accelerates at 3 m/s². What resultant force acts on it, in newtons?',
        answer: '6',
        hint: 'Use F = m a.',
        solution: 'F = m a = 2 × 3 = 6 N.'
      },
      {
        id: 'ohm-1',
        prompt: 'A resistor has 6 V across it and a current of 2 A. What is the resistance, in ohms?',
        answer: '3',
        hint: 'Use R = V / I.',
        solution: 'R = V / I = 6 / 2 = 3 Ω.'
      },
      {
        id: 'photo-1',
        prompt: 'Which gas do plants take in for photosynthesis? Answer with the gas name.',
        answer: 'carbon dioxide',
        hint: 'It is the gas people breathe out.',
        solution: 'Plants take in carbon dioxide and release oxygen during photosynthesis.'
      }
    ]
  }
]);

export function normalisePracticeAnswer(value) {
  return String(value ?? '').trim().toLowerCase().replace(/\s+/g, ' ');
}
