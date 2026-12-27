// Original MANCI AI study material. Curriculum links are indicative and have not been independently verified.
export const studyModules = Object.freeze([
  {
    id: 'linear-equations', title: 'Solving linear equations', subject: 'Mathematics', grades: ['12'], minutes: 5,
    alignment: { curriculum: 'CAPS ATP aligned study help', grade: '12', topic: 'Equations revision' },
    text: 'A linear equation has an unknown with the highest power of one. To solve a linear equation, perform the same operation on both sides to keep the equation balanced. Inverse operations undo each other: subtraction undoes addition, and division undoes multiplication. For 3x + 4 = 19, subtract 4 from both sides to get 3x = 15. Then divide both sides by 3 to get x = 5. Substitute the answer into the original equation to check that both sides are equal.',
    summary: ['Do the same operation to both sides.', 'Use inverse operations to isolate the unknown.', 'Substitute your answer to check it.'],
    diagram: [
      { label: 'Start', detail: '3x + 4 = 19' },
      { label: 'Subtract 4', detail: '3x = 15' },
      { label: 'Divide by 3', detail: 'x = 5' },
      { label: 'Check', detail: '3(5) + 4 = 19' }
    ],
    cards: [
      { front: 'What keeps an equation balanced?', back: 'Performing the same operation on both sides.' },
      { front: 'How do you check a solution to an equation?', back: 'Substitute it into the original equation and compare both sides.' }
    ],
    quiz: [
      { q: 'Solve 2x + 6 = 14.', options: ['2', '4', '8', '10'], answer: 1, explanation: 'Subtract 6 to get 2x = 8, then divide by 2.' },
      { q: 'Which operation undoes multiplying by 5?', options: ['Adding 5', 'Subtracting 5', 'Dividing by 5', 'Multiplying by 5'], answer: 2, explanation: 'Division is the inverse of multiplication.' },
      { q: 'Solve 4x − 3 = 9.', options: ['1.5', '2', '4', '3'], answer: 3, explanation: 'Add 3 to get 4x = 12, then divide by 4.' }
    ]
  },
  {
    id: 'quadratic-equations', title: 'Quadratic equations and the discriminant', subject: 'Mathematics', grades: ['12'], minutes: 6,
    alignment: { curriculum: 'CAPS ATP aligned study help', grade: '12', topic: 'Quadratic equations', exam: 'National Senior Certificate (NSC)' },
    prerequisite: 'linear-equations',
    text: 'A quadratic equation can be written as ax² + bx + c = 0, where a is not zero. The discriminant is Δ = b² − 4ac. If the discriminant is positive, the equation has two different real roots. If the discriminant is zero, the equation has one repeated real root. If the discriminant is negative, the equation has no real roots. The quadratic formula is x = [−b ± √(b² − 4ac)] / 2a. For x² − 5x + 6 = 0, the discriminant is 25 − 24 = 1, and the roots are 2 and 3.',
    summary: ['Write the equation in standard form.', 'Calculate Δ = b² − 4ac.', 'The sign of Δ tells you how many real roots exist.'],
    diagram: [
      { label: 'Δ > 0', detail: 'Two different real roots' },
      { label: 'Δ = 0', detail: 'One repeated real root' },
      { label: 'Δ < 0', detail: 'No real roots' }
    ],
    cards: [
      { front: 'What is the discriminant of ax² + bx + c = 0?', back: 'Δ = b² − 4ac' },
      { front: 'What does a negative discriminant mean?', back: 'The quadratic equation has no real roots.' }
    ],
    quiz: [
      { q: 'What is the discriminant of x² + 4x + 4 = 0?', options: ['0', '4', '16', '32'], answer: 0, explanation: '16 − 4(1)(4) = 0.' },
      { q: 'How many real roots does x² + 2x + 5 = 0 have?', options: ['Two', 'One', 'None', 'Infinitely many'], answer: 2, explanation: 'Δ = 4 − 20 = −16, so there are no real roots.' },
      { q: 'Which values solve (x − 1)(x − 4) = 0?', options: ['−1 and −4', '1 and 4', '0 and 4', '1 and −4'], answer: 1, explanation: 'Each factor is zero when x = 1 or x = 4.' }
    ]
  },
  {
    id: 'sequences-series', title: 'Sequences and series', subject: 'Mathematics', grades: ['12'], minutes: 6,
    alignment: { curriculum: 'CAPS ATP aligned study help', grade: '12', topic: 'Sequences and series', exam: 'National Senior Certificate (NSC)' },
    text: 'An arithmetic sequence has a constant difference between consecutive terms. The nth term is Tn = a + (n − 1)d, where a is the first term and d is the common difference. A geometric sequence has a constant ratio r. The nth term is Tn = a r^(n−1). A series is the sum of the terms of a sequence. For a finite arithmetic series, Sn = n/2 [2a + (n − 1)d]. Check the first few terms before you use a formula.',
    summary: ['Arithmetic sequences add a constant difference.', 'Geometric sequences multiply by a constant ratio.', 'A series is a sum of terms.'],
    diagram: [
      { label: 'First term', detail: 'a = 4' },
      { label: 'Common difference', detail: 'd = 3' },
      { label: 'Fifth term', detail: 'T5 = 16' }
    ],
    cards: [
      { front: 'What is the nth term of an arithmetic sequence?', back: 'Tn = a + (n − 1)d' },
      { front: 'What stays constant in a geometric sequence?', back: 'The common ratio.' }
    ],
    quiz: [
      { q: 'The first term is 5 and d = 2. What is T4?', options: ['9', '11', '13', '8'], answer: 1, explanation: 'T4 = 5 + 3×2 = 11.' },
      { q: 'Which sequence is geometric?', options: ['2, 4, 6, 8', '3, 6, 12, 24', '1, 1, 2, 3', '10, 7, 4, 1'], answer: 1, explanation: 'Each term is multiplied by 2.' },
      { q: 'A series is…', options: ['a single term', 'the sum of terms', 'only a graph', 'a remainder'], answer: 1, explanation: 'A series adds the terms of a sequence.' }
    ]
  },
  {
    id: 'math-lit-budgets', title: 'Budgets and finance plans', subject: 'Mathematical Literacy', grades: ['12'], minutes: 5,
    alignment: { curriculum: 'CAPS ATP aligned study help', grade: '12', topic: 'Budgets' },
    text: 'A budget compares income with expenses over a set time. Income is money coming in. Expenses are money going out. A surplus remains when income is greater than expenses. A deficit appears when expenses are greater than income. Fixed expenses, such as rent, stay similar each month. Variable expenses, such as airtime, can change. Write the period, list the amounts, then subtract total expenses from total income.',
    summary: ['Income minus expenses gives surplus or deficit.', 'Fixed expenses stay similar; variable expenses change.', 'Name the time period of the budget.'],
    diagram: [
      { label: 'Income', detail: 'R2 000' },
      { label: 'Expenses', detail: 'R1 550' },
      { label: 'Surplus', detail: 'R450' }
    ],
    cards: [
      { front: 'What is a surplus?', back: 'Income is greater than expenses.' },
      { front: 'Give an example of a fixed expense.', back: 'Rent that stays the same each month.' }
    ],
    quiz: [
      { q: 'Income is R1 200 and expenses are R900. The surplus is…', options: ['R300', 'R900', 'R2 100', 'R1 200'], answer: 0, explanation: '1200 − 900 = 300.' },
      { q: 'A deficit means…', options: ['Income equals expenses', 'Expenses are greater than income', 'There is no income', 'The budget is weekly'], answer: 1, explanation: 'A deficit appears when spending is higher than income.' },
      { q: 'Airtime that changes each month is usually a…', options: ['Fixed expense', 'Variable expense', 'Surplus', 'Tax refund'], answer: 1, explanation: 'Variable expenses can change from one period to the next.' }
    ]
  },
  {
    id: 'newtons-laws', title: "Newton's second law", subject: 'Physics / Science', grades: ['12'], minutes: 5,
    alignment: { curriculum: 'CAPS ATP aligned study help', grade: '12', topic: 'Newton’s laws revision', exam: 'National Senior Certificate (NSC)' },
    text: "Newton's second law states that the net force on an object equals its mass multiplied by its acceleration. Force is measured in newtons, mass in kilograms, and acceleration in metres per second squared. A larger net force produces a larger acceleration for the same mass. A larger mass produces a smaller acceleration for the same net force. If the net force is zero, the acceleration is zero. For a 4 kg object accelerating at 2 m/s², the net force is 8 N.",
    summary: ['Net force = mass × acceleration.', 'Zero net force means zero acceleration.', 'Use kilograms, metres and seconds.'],
    diagram: [
      { label: 'Mass', detail: '4 kg' },
      { label: 'Multiply by acceleration', detail: '2 m/s²' },
      { label: 'Net force', detail: '8 N' }
    ],
    cards: [
      { front: "Write Newton's second law as a formula.", back: 'F net = m × a' },
      { front: 'What is the SI unit of force?', back: 'The newton (N).' }
    ],
    quiz: [
      { q: 'A 3 kg object accelerates at 4 m/s². What is the net force?', options: ['1.3 N', '7 N', '12 N', '16 N'], answer: 2, explanation: 'F = 3 × 4 = 12 N.' },
      { q: 'What happens to acceleration if net force is zero?', options: ['It is zero', 'It doubles', 'It becomes negative', 'It equals the mass'], answer: 0, explanation: 'Acceleration is net force divided by mass.' },
      { q: 'A net force of 20 N acts on a 5 kg object. What is its acceleration?', options: ['100 m/s²', '4 m/s²', '15 m/s²', '0.25 m/s²'], answer: 1, explanation: 'a = 20 / 5 = 4 m/s².' }
    ]
  },
  {
    id: 'momentum-impulse', title: 'Momentum and impulse', subject: 'Physics / Science', grades: ['12'], minutes: 6,
    alignment: { curriculum: 'CAPS ATP aligned study help', grade: '12', topic: 'Momentum and impulse', exam: 'National Senior Certificate (NSC)' },
    text: 'Momentum is the product of mass and velocity: p = m v. It is a vector, so direction matters. The SI unit is kg·m/s. Impulse is the change in momentum, and it also equals the net force multiplied by the time it acts: Fnet Δt = Δp. A longer stopping time can reduce the force for the same change in momentum. Choose a positive direction before you substitute values.',
    summary: ['Momentum p = m v.', 'Impulse equals change in momentum.', 'Direction must be chosen before calculating.'],
    diagram: [
      { label: 'Mass', detail: '2 kg' },
      { label: 'Velocity', detail: '3 m/s' },
      { label: 'Momentum', detail: '6 kg·m/s' }
    ],
    cards: [
      { front: 'Write the formula for momentum.', back: 'p = m v' },
      { front: 'What is impulse equal to?', back: 'The change in momentum.' }
    ],
    quiz: [
      { q: 'A 4 kg object moves at 2 m/s. Its momentum is…', options: ['2 kg·m/s', '6 kg·m/s', '8 kg·m/s', '0.5 kg·m/s'], answer: 2, explanation: 'p = 4 × 2 = 8 kg·m/s.' },
      { q: 'Impulse equals…', options: ['mass only', 'change in momentum', 'speed only', 'distance'], answer: 1, explanation: 'Impulse is the change in momentum.' },
      { q: 'Momentum is a…', options: ['scalar only', 'vector', 'unit of time', 'type of energy'], answer: 1, explanation: 'Momentum has magnitude and direction.' }
    ]
  },
  {
    id: 'electric-circuits', title: 'Current, voltage and resistance', subject: 'Physics / Science', grades: ['12'], minutes: 5,
    alignment: { curriculum: 'CAPS ATP aligned study help', grade: '12', topic: 'Electric circuits revision' },
    text: 'Electric current is the rate of flow of charge and is measured in amperes. Potential difference is measured in volts. Resistance is measured in ohms. For an ohmic conductor at constant temperature, potential difference equals current multiplied by resistance: V = I × R. In a series circuit, the same current flows through each component. In a parallel circuit, each branch has the same potential difference across it.',
    summary: ['V = I × R for an ohmic conductor at constant temperature.', 'Series components carry the same current.', 'Parallel branches share the same potential difference.'],
    diagram: [
      { label: 'Current', detail: 'I = 2 A' },
      { label: 'Resistance', detail: 'R = 6 Ω' },
      { label: 'Potential difference', detail: 'V = 2 × 6 = 12 V' }
    ],
    cards: [
      { front: "Write Ohm's law.", back: 'V = I × R, at constant temperature for an ohmic conductor.' },
      { front: 'What is the same for components in a series circuit?', back: 'The current.' }
    ],
    quiz: [
      { q: 'A current of 3 A flows through a 4 Ω resistor. What is the potential difference?', options: ['7 V', '1.3 V', '12 V', '0.75 V'], answer: 2, explanation: 'V = 3 × 4 = 12 V.' },
      { q: 'Which unit measures electric current?', options: ['Ampere', 'Volt', 'Ohm', 'Joule'], answer: 0, explanation: 'Current is measured in amperes.' },
      { q: 'What is the same across parallel branches connected to one battery?', options: ['Always the current', 'The potential difference', 'Always the resistance', 'Nothing'], answer: 1, explanation: 'Parallel branches are connected across the same two points.' }
    ]
  },
  {
    id: 'photosynthesis-module', title: 'Photosynthesis', subject: 'Physics / Science', grades: ['12'], minutes: 5,
    alignment: { curriculum: 'CAPS ATP aligned study help', grade: '12', topic: 'Energy transformations revision' },
    text: 'Photosynthesis is the process by which plants use light energy to make glucose from carbon dioxide and water. Chlorophyll is the green pigment that absorbs light in chloroplasts. Oxygen is released as a product of photosynthesis. The light-dependent reactions take place in the thylakoid membranes. The Calvin cycle takes place in the stroma and uses ATP and NADPH to build sugars. Light intensity, carbon dioxide concentration and temperature can limit the rate of photosynthesis.',
    summary: ['Plants use carbon dioxide, water and light.', 'Photosynthesis produces glucose and releases oxygen.', 'Light, carbon dioxide and temperature affect the rate.'],
    diagram: [
      { label: 'Inputs', detail: 'Carbon dioxide and water' },
      { label: 'Light absorption', detail: 'Chlorophyll in chloroplasts' },
      { label: 'Outputs', detail: 'Glucose and oxygen' }
    ],
    cards: [
      { front: 'Which pigment absorbs light during photosynthesis?', back: 'Chlorophyll.' },
      { front: 'Where does the Calvin cycle take place?', back: 'In the stroma of the chloroplast.' }
    ],
    quiz: [
      { q: 'Which gas do plants take in for photosynthesis?', options: ['Oxygen', 'Nitrogen', 'Hydrogen', 'Carbon dioxide'], answer: 3, explanation: 'Plants use carbon dioxide and water to make glucose.' },
      { q: 'Where do the light-dependent reactions occur?', options: ['Stroma', 'Thylakoid membranes', 'Nucleus', 'Cell wall'], answer: 1, explanation: 'Light-dependent reactions occur in thylakoid membranes.' },
      { q: 'Which gas is released during photosynthesis?', options: ['Oxygen', 'Carbon dioxide', 'Methane', 'Nitrogen'], answer: 0, explanation: 'Oxygen is released as a product.' }
    ]
  },
  {
    id: 'dna-module', title: 'DNA and genetic information', subject: 'Physics / Science', grades: ['12'], minutes: 5,
    alignment: null,
    text: 'This is general science reading, not a Grade 12 Physical Sciences ATP topic. DNA stores genetic information as a sequence of nucleotide bases. The four bases in DNA are adenine, thymine, cytosine and guanine. Adenine pairs with thymine, and cytosine pairs with guanine. DNA has a double helix structure made of two strands. A gene is a segment of DNA that contains information for making RNA or a protein. DNA replication is semi-conservative because each new DNA molecule contains one original strand and one new strand.',
    summary: ['DNA stores genetic information.', 'A pairs with T; C pairs with G.', 'Replication keeps one original strand in each new molecule.'],
    diagram: [
      { label: 'Nucleotides', detail: 'Sugar, phosphate and base' },
      { label: 'Base pairs', detail: 'A–T and C–G' },
      { label: 'Double helix', detail: 'Two strands twist together' }
    ],
    cards: [
      { front: 'Which base pairs with adenine in DNA?', back: 'Thymine.' },
      { front: 'What does semi-conservative replication mean?', back: 'Each new DNA molecule has one original strand and one new strand.' }
    ],
    quiz: [
      { q: 'Which base pairs with guanine?', options: ['Adenine', 'Thymine', 'Cytosine', 'Uracil'], answer: 2, explanation: 'Cytosine pairs with guanine.' },
      { q: 'What is the structure of DNA?', options: ['Single straight chain', 'Double helix', 'Flat ring', 'Triple helix'], answer: 1, explanation: 'Two strands form a double helix.' },
      { q: 'A DNA strand reads A T C G. What is the complementary strand?', options: ['T A G C', 'A T C G', 'G C A T', 'C G T A'], answer: 0, explanation: 'A pairs with T, T with A, C with G, and G with C.' }
    ]
  },
  {
    id: 'english-paper1', title: 'English Paper 1 skills', subject: 'English', grades: ['12'], minutes: 5,
    alignment: { curriculum: 'CAPS ATP aligned study help', grade: '12', topic: 'Language in context' },
    text: 'English Paper 1 usually checks comprehension, summary and language. Read the questions before a long passage so you know what to look for. In a summary, keep the main points and use your own words. For language questions, look at the whole sentence, not only one word. Tone is the writer’s attitude. Register is the level of formality. Check spelling of names and subject words before you finish.',
    summary: ['Read the questions first.', 'Summarise in your own words.', 'Tone is attitude; register is formality.'],
    diagram: [
      { label: 'Read', detail: 'Questions, then passage' },
      { label: 'Answer', detail: 'Main points in own words' },
      { label: 'Check', detail: 'Tone, register and spelling' }
    ],
    cards: [
      { front: 'What is tone in a text?', back: 'The writer’s attitude.' },
      { front: 'What should a summary use?', back: 'Your own words and the main points.' }
    ],
    quiz: [
      { q: 'A summary should…', options: ['Copy the passage', 'Use your own words', 'Ignore the main points', 'Add a new story'], answer: 1, explanation: 'A summary restates the main points in your own words.' },
      { q: 'Register describes…', options: ['The page number', 'The level of formality', 'The author’s age', 'The font'], answer: 1, explanation: 'Register is how formal or informal the language is.' },
      { q: 'Tone is…', options: ['The writer’s attitude', 'The title only', 'A type of rhyme', 'The word count'], answer: 0, explanation: 'Tone is the attitude in the writing.' }
    ]
  },
  {
    id: 'fal-exam', title: 'Afrikaans FAL exam skills', subject: 'Afrikaans FAL', grades: ['12'], minutes: 5,
    alignment: { curriculum: 'CAPS ATP aligned study help', grade: '12', topic: 'Luister, lees, skryf en taal' },
    text: 'In Afrikaans First Additional Language, exam tasks often include a begripstoets, an opsomming, letterkunde and transactional writing. Read the instruction words carefully: noem, verduidelik and bespreek ask for different kinds of answers. Keep to the required length. Match the register of a letter, dialogue or report to the task. Check verb forms and word order before you finish.',
    summary: ['Read instruction words carefully.', 'Keep to the required length.', 'Match register to the task.'],
    diagram: [
      { label: 'Lees', detail: 'Opdrag en teks' },
      { label: 'Skryf', detail: 'Antwoord volgens die vraag' },
      { label: 'Kontroleer', detail: 'Lengte, register en spelling' }
    ],
    cards: [
      { front: 'What is a begripstoets?', back: 'A comprehension test.' },
      { front: 'What is an opsomming?', back: 'A summary.' }
    ],
    quiz: [
      { q: 'Begripstoets means…', options: ['A poem', 'A comprehension test', 'A dictionary', 'A speech only'], answer: 1, explanation: 'Begripstoets is a comprehension test.' },
      { q: 'Opsomming means…', options: ['Summary', 'Novel', 'Greeting', 'Title'], answer: 0, explanation: 'Opsomming is a summary.' },
      { q: 'A transactional text should match…', options: ['Any register', 'The register the task asks for', 'Only slang', 'No greeting'], answer: 1, explanation: 'Match the formality the task requires.' }
    ]
  },
  {
    id: 'study-module', title: 'Remembering what you study', subject: 'Study skills', grades: ['12'], minutes: 4,
    alignment: null,
    text: 'Retrieval practice means trying to recall information without looking at your notes. Spaced repetition means reviewing information at increasing intervals over time. Closing your book and writing down what you remember is one form of retrieval practice. Short study sessions with breaks help you stay focused. Checking your recalled answers against your notes helps you correct mistakes. Explaining an idea in your own words can show you which parts you still need to study.',
    summary: ['Try to recall information before checking.', 'Review over increasing intervals.', 'Use short sessions and correct mistakes.'],
    diagram: [
      { label: 'Learn', detail: 'Read a short lesson' },
      { label: 'Recall', detail: 'Answer from memory' },
      { label: 'Check', detail: 'Correct mistakes' },
      { label: 'Review later', detail: 'Increase the interval' }
    ],
    cards: [
      { front: 'What is retrieval practice?', back: 'Trying to recall information without looking at your notes.' },
      { front: 'What is spaced repetition?', back: 'Reviewing information at increasing intervals over time.' }
    ],
    quiz: [
      { q: 'Which activity is retrieval practice?', options: ['Highlighting a page again', 'Copying notes word for word', 'Writing what you remember with the book closed', 'Reading the answers first'], answer: 2, explanation: 'You recall the information before checking.' },
      { q: 'What does spaced repetition change over time?', options: ['The intervals between reviews', 'The subject you study', 'The length of the textbook', 'The number of teachers'], answer: 0, explanation: 'Reviews are spread further apart as recall improves.' },
      { q: 'Why check your recalled answer?', options: ['To avoid studying', 'To correct mistakes', 'To skip breaks', 'To delete your notes'], answer: 1, explanation: 'Checking helps you correct mistakes.' }
    ]
  }
]);
