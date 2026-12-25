export const assessments = Object.freeze([
  {
    id: 'science-mix',
    title: 'Science mixed check',
    passMark: 2,
    questions: [
      { q: 'Which gas do plants take in for photosynthesis?', options: ['Oxygen', 'Carbon dioxide', 'Nitrogen'], answer: 1 },
      { q: 'Newton’s second law is written as…', options: ['F = m a', 'E = m c', 'V = I R'], answer: 0 },
      { q: 'The SI unit of resistance is the…', options: ['volt', 'ampere', 'ohm'], answer: 2 }
    ]
  },
  {
    id: 'maths-mix',
    title: 'Mathematics mixed check',
    passMark: 2,
    questions: [
      { q: 'The discriminant of ax² + bx + c is…', options: ['b² − 4ac', '2a', 'b / 2a'], answer: 0 },
      { q: 'A function assigns each allowed input…', options: ['two outputs', 'exactly one output', 'no output'], answer: 1 },
      { q: 'If Δ < 0, a quadratic equation has…', options: ['two real roots', 'one real root', 'no real roots'], answer: 2 }
    ]
  }
]);
