export const curriculumScope = Object.freeze({
  region: 'South Africa',
  phase: 'Grade 12',
  grades: ['12'],
  status: 'Aligned study help for Grade 12 CAPS Annual Teaching Plans. Gauteng schools follow the national CAPS ATPs. This is not an official GDE or DBE document, and alignment has not been independently verified.',
  sources: Object.freeze([
    { label: 'DBE Circular S19 of 2025: 2023/2024 ATPs retained for 2026', url: 'https://www.education.gov.za/Portals/0/Documents/Recovery%20plan%20page/2026%20ATPs/Circular%20S19%20of%202025%20Approved.pdf' },
    { label: 'DBE 2023/24 FET Annual Teaching Plans', url: 'https://www.education.gov.za/Curriculum/NationalCurriculumStatementsGradesR-12/2023ATPsFET.aspx' },
    { label: 'DBE Grade 12 Mathematics ATP 2023/24', url: 'https://www.education.gov.za/LinkClick.aspx?fileticket=_kS5tgxXQ0I%3D&forcedownload=true&mid=10755&portalid=0&tabid=3205' },
    { label: 'DBE Grade 12 Mathematical Literacy ATP 2023/24', url: 'https://www.education.gov.za/LinkClick.aspx?fileticket=X4ZvlGUQ0vY%3D&forcedownload=true&mid=10755&portalid=0&tabid=3205' },
    { label: 'DBE Grade 12 Physical Sciences ATP 2023/24', url: 'https://www.education.gov.za/Portals/0/Documents/Recovery%20plan%20page/2023%20ATPs/FET%20Content%20Subjects/Grade%2012/1.540%20ATP%202023-24%20Gr%2012%20Phys%20Sci%20final.pdf' },
    { label: 'DBE Grade 12 English First Additional Language ATP 2023/24', url: 'https://www.education.gov.za/Portals/0/Documents/Recovery%20plan%20page/2023%20ATPs/FET%20Languages%20FAL/Grade%2012/1.130%20ATP%202023-24%20Gr%2012%20English%20FAL%20final.pdf' },
    { label: 'DBE Grade 12 Afrikaans First Additional Language ATP 2023/24', url: 'https://www.education.gov.za/LinkClick.aspx?fileticket=Kx8QXDar0JM%3D&forcedownload=true&mid=10763&portalid=0&tabid=3205' }
  ])
});

export const schoolSubjects = Object.freeze([
  'Mathematics',
  'Mathematical Literacy',
  'Physics / Science',
  'English',
  'Afrikaans FAL'
]);

function freezeSubject(subject) {
  const topics = subject.terms.flatMap(term => term.topics);
  return Object.freeze({
    ...subject,
    terms: Object.freeze(subject.terms.map(term => Object.freeze({ ...term, topics: Object.freeze(term.topics) }))),
    topics: Object.freeze({ 12: Object.freeze(topics) })
  });
}

export const subjects = Object.freeze([
  freezeSubject({
    id: 'mathematics',
    name: 'Mathematics',
    field: 'Grade 12 · CAPS ATP',
    atpNote: 'Topic order follows the DBE Grade 12 Mathematics 2023/24 ATP, retained for later years by Circular S19 of 2025.',
    terms: [
      { id: '1', label: 'Term 1', topics: ['Number patterns, sequences and series', 'Functions: definition, inverses, exponential and logarithmic', 'Trigonometry: compound angles, sine, cosine and area rules'] },
      { id: '2', label: 'Term 2', topics: ['Euclidean geometry', 'Analytical geometry', 'Differential calculus, including polynomials'] },
      { id: '3', label: 'Term 3', topics: ['Finance, growth and decay', 'Statistics', 'Counting and probability', 'Revision'] },
      { id: '4', label: 'Term 4', topics: ['Revision', 'Final examination: Paper 1 and Paper 2'] }
    ]
  }),
  freezeSubject({
    id: 'math-lit',
    name: 'Mathematical Literacy',
    field: 'Grade 12 · CAPS ATP',
    atpNote: 'Topic order follows the DBE Grade 12 Mathematical Literacy 2023/24 ATP.',
    terms: [
      { id: '1', label: 'Term 1', topics: ['Finance: documents, taxation, tariffs, income and expenditure, break-even', 'Data handling: collect, summarise and represent data', 'Probability', 'Finance: interest, banking, investments, insurance and inflation'] },
      { id: '2', label: 'Term 2', topics: ['Measurement: conversions, perimeter, area, volume, surface area, BMI', 'Maps, plans and scale', 'Revision and mid-year examinations'] },
      { id: '3', label: 'Term 3', topics: ['Plans and models', 'Revision', 'Preparatory examinations'] },
      { id: '4', label: 'Term 4', topics: ['Revision: finance, data handling, measurement, maps and plans, probability', 'Final examination: Paper 1 and Paper 2'] }
    ]
  }),
  freezeSubject({
    id: 'physical-sciences',
    name: 'Physics / Science',
    field: 'Grade 12 · CAPS ATP',
    atpNote: 'Topic order follows the DBE Grade 12 Physical Sciences 2023/24 ATP. This page is Physics / Science study help, not a Life Sciences course.',
    terms: [
      { id: '1', label: 'Term 1', topics: ['Mechanics: momentum and impulse', 'Mechanics: vertical projectile motion', 'Matter and materials: organic molecules'] },
      { id: '2', label: 'Term 2', topics: ['Mechanics: work, energy and power', 'Waves, sound and light: Doppler effect', 'Chemical change: rate and extent of reaction', 'Chemical change: chemical equilibrium', 'Chemical change: acids and bases'] },
      { id: '3', label: 'Term 3', topics: ['Electricity and magnetism: electric circuits', 'Electricity and magnetism: electrodynamics', 'Matter and materials: optical phenomena', 'Chemical change: electrochemical reactions', 'Trial examination'] },
      { id: '4', label: 'Term 4', topics: ['Consolidation and revision', 'Final examination: Paper 1 and Paper 2'] }
    ]
  }),
  freezeSubject({
    id: 'english',
    name: 'English',
    field: 'Grade 12 · CAPS ATP',
    atpNote: 'Skill headings follow the published DBE Grade 12 English First Additional Language 2023/24 ATP. If you take English Home Language, confirm paper details with your teacher. Alignment has not been independently verified.',
    terms: [
      { id: '1', label: 'Term 1', topics: ['Listening and speaking', 'Reading and viewing, including literature', 'Writing and presenting: transactional texts and essays', 'Language structures and conventions'] },
      { id: '2', label: 'Term 2', topics: ['Listening and speaking: prepared speech and oral tasks', 'Reading and viewing: comprehension, visual texts and literature', 'Writing: longer and shorter transactional texts', 'Language in context', 'Mid-year examination'] },
      { id: '3', label: 'Term 3', topics: ['Listening and speaking revision', 'Literature study for Paper 2', 'Writing for Paper 3', 'Trial examination: Paper 1, Paper 2 and Paper 3'] },
      { id: '4', label: 'Term 4', topics: ['Paper 1: language in context', 'Paper 2: literature', 'Paper 3: writing', 'Final examination'] }
    ]
  }),
  freezeSubject({
    id: 'afrikaans',
    name: 'Afrikaans FAL',
    field: 'Grade 12 · CAPS ATP',
    atpNote: 'Vaardighede volg die DBE Graad 12 Afrikaans Eerste Addisionele Taal JOP 2023/24. Hierdie lys is studietulp, nie ’n amptelike dokument nie.',
    terms: [
      { id: '1', label: 'Kwartaal 1', topics: ['Luister en praat', 'Lees en kyk, insluitend letterkunde', 'Skryf en aanbied: opsomming en transaksionele tekste', 'Taalstrukture en -konvensies'] },
      { id: '2', label: 'Kwartaal 2', topics: ['Luister en praat: voorbereide toespraak en mondeling', 'Lees en kyk: begrip, visuele tekste en letterkunde', 'Skryf en aanbied', 'Junie-eksamen'] },
      { id: '3', label: 'Kwartaal 3', topics: ['Hersiening van luister, lees, skryf en taal', 'Letterkunde vir Vraestel 2', 'Voorbereidende eksamen: Vraestel 1, 2 en 3'] },
      { id: '4', label: 'Kwartaal 4', topics: ['Vraestel 1: Taal in konteks', 'Vraestel 2: Letterkunde', 'Vraestel 3: Skryf', 'Finale eksamen'] }
    ]
  })
]);

export function topicsForGrade(subject, grade = '12') {
  return subject?.topics?.[grade] || [];
}
