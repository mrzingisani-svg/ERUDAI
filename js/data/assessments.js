import { quizArt } from './quiz-art.js';

export const assessments = Object.freeze([
  {
    id: 'science-mix',
    title: 'Grade 12 Physics / Science check',
    passMark: 2,
    questions: [
      { q: 'Which gas do plants take in for photosynthesis?', options: ['Oxygen', 'Carbon dioxide', 'Nitrogen'], answer: 1, art: quizArt.photosynthesis },
      { q: 'Newton’s second law is written as…', options: ['F = m a', 'E = m c', 'V = I R'], answer: 0, art: quizArt.newton },
      { q: 'The SI unit of resistance is the…', options: ['volt', 'ampere', 'ohm'], answer: 2, art: quizArt.circuit }
    ]
  },
  {
    id: 'maths-mix',
    title: 'Grade 12 Mathematics check',
    passMark: 2,
    questions: [
      { q: 'The discriminant of ax² + bx + c is…', options: ['b² − 4ac', '2a', 'b / 2a'], answer: 0, art: quizArt.quadratic },
      { q: 'A function assigns each allowed input…', options: ['two outputs', 'exactly one output', 'no output'], answer: 1, art: quizArt.function },
      { q: 'If Δ < 0, a quadratic equation has…', options: ['two real roots', 'one real root', 'no real roots'], answer: 2, art: quizArt.quadratic }
    ]
  }
]);
