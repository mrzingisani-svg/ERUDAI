// Original MANCI AI practice papers. These are unofficial study aids, not DBE or NSC papers.
export const pastPapers = Object.freeze([
  {
    id: 'maths-g12-practice',
    title: 'Mathematics Grade 12 practice paper',
    subject: 'Mathematics',
    minutes: 30,
    questions: [
      { id: 'm1', prompt: 'The first term of an arithmetic sequence is 4 and the common difference is 3. What is the 5th term?', answer: '16', hint: 'Use Tn = a + (n − 1)d.', solution: 'T5 = 4 + (5 − 1)×3 = 16.' },
      { id: 'm2', prompt: 'If f(x) = 2x + 1, what is the inverse function value f⁻¹(7)?', answer: '3', hint: 'Solve 2x + 1 = 7.', solution: '2x + 1 = 7, so 2x = 6 and x = 3.' },
      { id: 'm3', prompt: 'Differentiate f(x) = x². What is f′(3)?', answer: '6', hint: 'The derivative of x² is 2x.', solution: 'f′(x) = 2x, so f′(3) = 6.' }
    ]
  },
  {
    id: 'mathlit-g12-practice',
    title: 'Mathematical Literacy Grade 12 practice paper',
    subject: 'Mathematical Literacy',
    minutes: 25,
    questions: [
      { id: 'l1', prompt: 'A jacket costs R400. A 10% discount is applied. What is the sale price in rand?', answer: '360', hint: '10% of 400 is 40.', solution: '400 − 40 = 360.' },
      { id: 'l2', prompt: 'A map scale is 1:100. A length of 3 cm on the map is how many centimetres in real life?', answer: '300', hint: 'Multiply by 100.', solution: '3 × 100 = 300 cm.' },
      { id: 'l3', prompt: 'A budget has income R2 000 and expenses R1 550. What surplus remains, in rand?', answer: '450', hint: 'Subtract expenses from income.', solution: '2000 − 1550 = 450.' }
    ]
  },
  {
    id: 'science-g12-practice',
    title: 'Physics / Science Grade 12 practice paper',
    subject: 'Physics / Science',
    minutes: 30,
    questions: [
      { id: 's1', prompt: 'A 2 kg trolley moving at 3 m/s has what momentum, in kg·m/s?', answer: '6', hint: 'p = m v.', solution: 'p = 2 × 3 = 6 kg·m/s.' },
      { id: 's2', prompt: 'A force of 10 N moves an object 4 m in the direction of the force. What work is done, in joules?', answer: '40', hint: 'W = F d when force and displacement are parallel.', solution: 'W = 10 × 4 = 40 J.' },
      { id: 's3', prompt: 'Which base pairs with adenine in DNA? Answer with the base name.', answer: 'thymine', hint: 'A pairs with T.', solution: 'Adenine pairs with thymine.' }
    ]
  },
  {
    id: 'english-g12-practice',
    title: 'English Grade 12 practice paper',
    subject: 'English',
    minutes: 25,
    questions: [
      { id: 'e1', prompt: 'In a summary, should you copy long sentences from the passage? Answer yes or no.', answer: 'no', hint: 'A summary uses your own words.', solution: 'No. A summary uses your own words and keeps the main points.' },
      { id: 'e2', prompt: 'What is the name for the feeling or attitude in a text: tone or title?', answer: 'tone', hint: 'Tone is the writer’s attitude.', solution: 'Tone is the writer’s attitude.' },
      { id: 'e3', prompt: 'A formal letter usually ends with a greeting such as Yours faithfully. Answer yes or no.', answer: 'yes', hint: 'Formal letters use a formal close.', solution: 'Yes. Formal letters often close with Yours faithfully or Yours sincerely.' }
    ]
  },
  {
    id: 'fal-g12-practice',
    title: 'Afrikaans FAL Grade 12 practice paper',
    subject: 'Afrikaans FAL',
    minutes: 25,
    questions: [
      { id: 'a1', prompt: 'In Afrikaans, what is the word for “summary”? Answer with one word.', answer: 'opsomming', hint: 'It starts with op-.', solution: 'The Afrikaans word is opsomming.' },
      { id: 'a2', prompt: 'A comprehension test in Afrikaans is called a begripstoets. Answer yes or no.', answer: 'yes', hint: 'Begrip means understanding.', solution: 'Yes. Begripstoets means comprehension test.' },
      { id: 'a3', prompt: 'Should you write a transactional text in the register the task asks for? Answer yes or no.', answer: 'yes', hint: 'Register means the level of formality.', solution: 'Yes. Match the register the task asks for.' }
    ]
  }
]);
