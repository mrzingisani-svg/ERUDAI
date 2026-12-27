// Original MANCI AI study material. Curriculum links are indicative and have not been independently verified.
export const studyModules = Object.freeze([
  {
    id: 'linear-equations', title: 'Solving linear equations', subject: 'Mathematics', grades: ['10', '11', '12'], minutes: 5,
    alignment: { curriculum: 'CAPS', grade: '10', topic: 'Equations and inequalities' },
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
    id: 'quadratic-equations', title: 'Quadratic equations and the discriminant', subject: 'Mathematics', grades: ['11', '12'], minutes: 6,
    alignment: { curriculum: 'CAPS', grade: '11', topic: 'Quadratic equations', exam: 'National Senior Certificate (NSC)' },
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
    id: 'linear-functions', title: 'Linear functions and gradients', subject: 'Mathematics', grades: ['10', '11', '12'], minutes: 5,
    alignment: { curriculum: 'CAPS', grade: '10', topic: 'Functions and graphs' },
    text: 'A function assigns each allowed input exactly one output. A linear function can be written as y = mx + c. The gradient m measures the change in y divided by the change in x. The value c is the y-intercept, where the graph crosses the y-axis. A positive gradient means the line rises from left to right, and a negative gradient means the line falls. For y = 2x + 1, the gradient is 2 and the y-intercept is 1.',
    summary: ['Each input has exactly one output.', 'Gradient = change in y / change in x.', 'In y = mx + c, c is the y-intercept.'],
    diagram: [
      { label: 'Input x', detail: 'Choose x = 3' },
      { label: 'Rule', detail: 'y = 2x + 1' },
      { label: 'Output y', detail: 'y = 7' }
    ],
    cards: [
      { front: 'How is the gradient of a straight line calculated?', back: 'Change in y divided by change in x.' },
      { front: 'What does c represent in y = mx + c?', back: 'The y-intercept.' }
    ],
    quiz: [
      { q: 'What is the gradient of y = −3x + 2?', options: ['2', '3', '−3', '−2'], answer: 2, explanation: 'The coefficient of x is −3.' },
      { q: 'If f(x) = 2x + 1, what is f(4)?', options: ['9', '8', '7', '11'], answer: 0, explanation: '2 × 4 + 1 = 9.' },
      { q: 'Where does y = 5x − 3 cross the y-axis?', options: ['5', '3', '0', '−3'], answer: 3, explanation: 'When x = 0, y = −3.' }
    ]
  },
  {
    id: 'newtons-laws', title: "Newton's second law", subject: 'Physical Sciences', grades: ['11', '12'], minutes: 5,
    alignment: { curriculum: 'CAPS', grade: '11', topic: 'Newton’s laws', exam: 'National Senior Certificate (NSC)' },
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
    id: 'electric-circuits', title: 'Current, voltage and resistance', subject: 'Physical Sciences', grades: ['10', '11', '12'], minutes: 5,
    alignment: { curriculum: 'CAPS', grade: '10', topic: 'Electric circuits' },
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
    id: 'photosynthesis-module', title: 'Photosynthesis', subject: 'Life Sciences', grades: ['10', '11', '12'], minutes: 5,
    alignment: { curriculum: 'CAPS', grade: '11', topic: 'Energy transformations' },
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
    id: 'dna-module', title: 'DNA and genetic information', subject: 'Life Sciences', grades: ['12'], minutes: 5,
    alignment: { curriculum: 'CAPS', grade: '12', topic: 'DNA and RNA', exam: 'National Senior Certificate (NSC)' },
    text: 'DNA stores genetic information as a sequence of nucleotide bases. The four bases in DNA are adenine, thymine, cytosine and guanine. Adenine pairs with thymine, and cytosine pairs with guanine. DNA has a double helix structure made of two strands. A gene is a segment of DNA that contains information for making RNA or a protein. DNA replication is semi-conservative because each new DNA molecule contains one original strand and one new strand.',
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
    id: 'demand-supply-module', title: 'Demand and supply', subject: 'Economics', grades: ['10', '11', '12'], minutes: 5,
    alignment: { curriculum: 'CAPS', grade: '10', topic: 'Demand and supply' },
    text: 'Demand is the quantity of a good that buyers are willing and able to buy at different prices. Supply is the quantity that sellers are willing and able to sell at different prices. When the price of a normal good rises, the quantity demanded usually falls, if other factors stay the same. When the price rises, the quantity supplied usually increases. Market equilibrium occurs where quantity demanded equals quantity supplied. Changes in income or tastes can shift the demand curve.',
    summary: ['Demand comes from buyers; supply comes from sellers.', 'A change in the good’s own price causes movement along a curve.', 'Equilibrium is where quantity demanded equals quantity supplied.'],
    diagram: [
      { label: 'Price rises', detail: 'Other factors unchanged' },
      { label: 'Buyers and sellers respond', detail: 'Quantity demanded falls; quantity supplied rises' },
      { label: 'Market adjusts', detail: 'Towards equilibrium' }
    ],
    cards: [
      { front: 'What is market equilibrium?', back: 'The point where quantity demanded equals quantity supplied.' },
      { front: 'Name two factors that can shift demand.', back: 'Income and tastes.' }
    ],
    quiz: [
      { q: 'When is a market in equilibrium?', options: ['When price is zero', 'When supply is greatest', 'When quantity demanded equals quantity supplied', 'When all buyers stop buying'], answer: 2, explanation: 'Equilibrium balances the quantities buyers and sellers want to exchange.' },
      { q: 'Which change can shift the demand curve?', options: ['A change in consumer income', 'Only a change in the good’s own price', 'Reading the graph', 'Labelling the axes'], answer: 0, explanation: 'Income is a non-price determinant of demand.' },
      { q: 'If price rises and other factors stay the same, quantity supplied usually…', options: ['Falls', 'Increases', 'Becomes zero', 'Equals demand immediately'], answer: 1, explanation: 'Sellers are usually willing to supply more at a higher price.' }
    ]
  },
  {
    id: 'accounting-equation', title: 'The accounting equation', subject: 'Accounting', grades: ['10', '11', '12'], minutes: 5,
    alignment: { curriculum: 'CAPS', grade: '10', topic: 'Accounting equation' },
    text: 'The accounting equation is Assets = Equity + Liabilities. Assets are resources controlled by a business that provide future economic benefits. Liabilities are debts or obligations that a business owes to others. Equity is the owner’s residual interest in the assets after liabilities are deducted. Income increases equity, while expenses decrease equity. Every transaction affects the accounting equation so that it remains balanced.',
    summary: ['Assets = Equity + Liabilities.', 'Liabilities are amounts owed to others.', 'Income increases equity; expenses decrease it.'],
    diagram: [
      { label: 'Assets', detail: 'R10 000' },
      { label: 'Equity', detail: 'R7 000' },
      { label: 'Liabilities', detail: 'R3 000' }
    ],
    cards: [
      { front: 'Write the accounting equation.', back: 'Assets = Equity + Liabilities.' },
      { front: 'How do expenses affect equity?', back: 'Expenses decrease equity.' }
    ],
    quiz: [
      { q: 'Assets are R20 000 and liabilities are R8 000. What is equity?', options: ['R28 000', 'R8 000', 'R20 000', 'R12 000'], answer: 3, explanation: 'Equity = 20 000 − 8 000 = 12 000.' },
      { q: 'A bank loan owed by a business is a…', options: ['Liability', 'Revenue item', 'Type of income', 'Discount'], answer: 0, explanation: 'A loan is an obligation to repay.' },
      { q: 'How does income affect equity?', options: ['It decreases equity', 'It increases equity', 'It always removes liabilities', 'It has no effect'], answer: 1, explanation: 'Income increases the owner’s equity.' }
    ]
  },
  {
    id: 'study-module', title: 'Remembering what you study', subject: 'Study skills', grades: ['10', '11', '12'], minutes: 4,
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
