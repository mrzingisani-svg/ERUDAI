export const encyclopedia = Object.freeze([
  { id: 'photosynthesis', title: 'Photosynthesis', subject: 'Life Sciences', summary: 'Plants use light energy to make glucose from carbon dioxide and water, releasing oxygen.', body: 'The simplified word equation is carbon dioxide + water → glucose + oxygen, in the presence of light and chlorophyll. Light-dependent reactions occur in the thylakoid membranes. The Calvin cycle in the stroma uses ATP and NADPH to build sugars. Rate is affected by light intensity, carbon dioxide concentration and temperature.' },
  { id: 'newton-2', title: 'Newton’s second law', subject: 'Physical Sciences', summary: 'The net force on an object equals its mass times its acceleration.', body: 'In symbols, F_net = m a. Force is measured in newtons, mass in kilograms, and acceleration in metres per second squared. If the net force is zero, acceleration is zero: the object stays at rest or keeps constant velocity. Always draw a free-body diagram and choose a positive direction before substituting values.' },
  { id: 'quadratic', title: 'Quadratic formula', subject: 'Mathematics', summary: 'The roots of ax² + bx + c = 0 are given by x = [-b ± √(b² − 4ac)] / 2a.', body: 'The discriminant Δ = b² − 4ac tells you the nature of the roots: Δ > 0 two real roots, Δ = 0 one real root, Δ < 0 no real roots. Keep a ≠ 0. After solving, substitute back to check, especially after multiplying or dividing during rearrangement.' },
  { id: 'demand-supply', title: 'Demand and supply', subject: 'Economics', summary: 'In a competitive market, price tends to move toward the point where quantity demanded equals quantity supplied.', body: 'Demand usually slopes downward: a higher price, with other factors unchanged, reduces quantity demanded. Supply usually slopes upward. A shift of a curve is different from a movement along a curve. Income, tastes and prices of related goods shift demand. Input costs and technology shift supply.' },
  { id: 'dna', title: 'DNA', subject: 'Life Sciences', summary: 'DNA stores genetic information as a sequence of nucleotide bases.', body: 'The four bases are adenine, thymine, cytosine and guanine. A pairs with T, and C pairs with G. The molecule is a double helix. Genes are DNA segments that code for RNA and, often, proteins. DNA replication is semi-conservative: each new molecule keeps one original strand.' },
  { id: 'ohm', title: 'Ohm’s law', subject: 'Physical Sciences', summary: 'For an ohmic conductor at constant temperature, potential difference is proportional to current.', body: 'V = I R. Resistance is measured in ohms. In a series circuit, current is the same through each resistor and voltages add. In a parallel circuit, voltage is the same across each branch and currents add. Always convert milliamperes to amperes before substituting.' },
  { id: 'map-scale', title: 'Map scale', subject: 'Geography', summary: 'Scale tells you the relationship between a distance on the map and the same distance on the ground.', body: 'A scale of 1:50 000 means 1 cm on the map represents 50 000 cm on the ground, which is 500 m. Convert units carefully. Linear scale, ratio scale and word scale can describe the same relationship. Gradient uses vertical and horizontal distance, not map length alone.' },
  { id: 'gaap', title: 'GAAP ideas in school Accounting', subject: 'Accounting', summary: 'School Accounting uses Generally Accepted Accounting Practice ideas such as prudence, matching and historical cost.', body: 'The accounting equation is Assets = Equity + Liabilities. Transactions are recorded from source documents, then journals, ledgers and the trial balance. Matching means expenses are recorded in the period they help to earn income. Historical cost records assets at original cost, not imagined market value.' },
  { id: 'french-revolution', title: 'French Revolution, starter notes', subject: 'History', summary: 'From 1789, France moved from absolute monarchy through republic, terror and eventually Napoleonic rule.', body: 'Causes often discussed in FET classes include inequality under the Ancien Régime, financial crisis, Enlightenment ideas and harvest failures. The storming of the Bastille on 14 July 1789 became a symbol. Later phases include constitutional monarchy, the Republic and the Reign of Terror. Use your class sources for dates and interpretations required in essays.' },
  { id: 'functions', title: 'Functions as rules', subject: 'Mathematics', summary: 'A function assigns each allowed input exactly one output.', body: 'Common FET families include linear, quadratic, hyperbolic, exponential and trigonometric functions. Domain is the set of allowed x-values. Range is the set of resulting y-values. The inverse of a function, where it exists, swaps input and output. Sketch intercepts, turning points and asymptotes before plotting extra points.' }
]);

export const flashcards = Object.freeze(encyclopedia.map(entry => ({
  id: entry.id,
  front: entry.title,
  back: entry.summary,
  subject: entry.subject
})));

export const dictionary = Object.freeze([
  { term: 'acceleration', definition: 'The rate of change of velocity. Unit: m·s⁻².' },
  { term: 'allele', definition: 'A version of a gene.' },
  { term: 'asset', definition: 'A resource owned or controlled that is expected to bring future economic benefit.' },
  { term: 'covalent bond', definition: 'A chemical bond formed by shared pairs of electrons.' },
  { term: 'demand', definition: 'The quantity of a good or service buyers are willing and able to buy at each price.' },
  { term: 'photosynthesis', definition: 'The process plants use to make glucose from carbon dioxide and water using light energy.' },
  { term: 'isotope', definition: 'Atoms of the same element with the same proton number but different nucleon numbers.' },
  { term: 'inflation', definition: 'A sustained increase in the general price level.' }
]);
