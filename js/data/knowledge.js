function article(entry) {
  const essay = entry.essay;
  return Object.freeze({
    ...entry,
    essay: Object.freeze(essay),
    sources: Object.freeze(entry.sources),
    body: essay.slice(0, 2).join(' ')
  });
}

export const encyclopedia = Object.freeze([
  article({
    id: 'photosynthesis',
    title: 'Photosynthesis',
    subject: 'Physics / Science',
    summary: 'Plants, algae and cyanobacteria convert light energy into chemical energy stored in sugars, and oxygenic photosynthesis releases oxygen.',
    essay: [
      'Photosynthesis is a set of biological processes in which organisms that contain photopigments convert light energy, usually from sunlight, into chemical energy. The form most learners meet is oxygenic photosynthesis, carried out by plants, algae and cyanobacteria. In that process, water is split and oxygen is released. The captured energy is stored in organic compounds, especially carbohydrates such as glucose, fructose, sucrose, starch and cellulose. When the organism needs energy later, those compounds can be broken down in cellular respiration.',
      'The process begins when light is absorbed by reaction centres that contain photosynthetic pigments. In plants, the main pigments are chlorophylls held in chloroplasts. Chlorophyll absorbs red and blue light strongly and reflects green light, which is why leaves look green. In the light-dependent reactions, energy from light is used to remove electrons from water. Oxygen gas is produced. The hydrogen-related chemistry helps make two energy carriers used later: ATP and NADPH.',
      'Sugars are then built in a later sequence called the Calvin cycle, which does not itself need light. Carbon dioxide from the air is attached to an existing organic molecule, ribulose bisphosphate. ATP and NADPH from the light reactions supply the energy and reducing power needed to turn the products into carbohydrates. The overall oxygenic process can be summarised as carbon dioxide and water, in the presence of light and chlorophyll, forming carbohydrate and oxygen. The familiar school equation is a simplified net statement of that chemistry.',
      'Not every photosynthetic organism uses water or releases oxygen. Some bacteria carry out anoxygenic photosynthesis and may use hydrogen sulfide instead of water, releasing sulfur. Archaea such as Halobacterium can use a simpler pigment, retinal, to absorb light and help make ATP without fixing carbon in the same way. Those pathways matter in the history of life, but Grade 12 plant photosynthesis is the oxygenic pathway.',
      'Photosynthesis also shapes the planet. It produces and maintains much of the oxygen in the atmosphere and supplies most of the biological energy used by complex life. Wikipedia summarises estimates that global photosynthesis captures energy at a rate of about 130 terawatts and converts on the order of 100 billion tonnes of carbon into biomass each year. Those figures are scientific estimates, not classroom measurements.',
      'The rate of photosynthesis in a plant depends on conditions such as light intensity, carbon dioxide concentration and temperature, because each of those factors can limit the light reactions or the enzyme-driven Calvin cycle. A learner can test the idea with a pondweed investigation, but the encyclopedia claim here is the established mechanism: light energy is stored in chemical bonds, water can be the electron donor, and oxygen can be released.',
      'Jan Ingenhousz is credited with showing in 1779 that plants need light, not only soil and water, for this process. Later work separated the light-dependent and light-independent stages and identified chlorophyll, chloroplasts and the carbon-fixation cycle. For assessed school work, use the wording and diagrams in your class notes and the official CAPS documents. This essay is background reading with named sources.'
    ],
    sources: [
      { label: 'Wikipedia: Photosynthesis', url: 'https://en.wikipedia.org/wiki/Photosynthesis' },
      { label: 'Wikipedia: Calvin cycle', url: 'https://en.wikipedia.org/wiki/Calvin_cycle' }
    ]
  }),
  article({
    id: 'newton-2',
    title: 'Newton’s laws of motion',
    subject: 'Physics / Science',
    summary: 'Newton’s three laws relate the motion of a body to the forces acting on it and form the basis of Newtonian mechanics.',
    essay: [
      'Newton’s laws of motion are three physical laws that describe how the motion of an object is related to the forces acting on it. They were stated by Isaac Newton in Philosophiæ Naturalis Principia Mathematica, first published in 1687. Together they provide the basis for Newtonian mechanics, the classical description of motion that Grade 12 Physical Sciences still uses for everyday speeds and sizes.',
      'The first law says that a body remains at rest, or continues in motion at constant speed in a straight line, unless a force acts on it. This is the law of inertia. A book on a desk stays at rest because the forces on it balance. A spacecraft far from strong forces keeps moving in a straight line at nearly constant speed. The first law is not a separate force; it describes what happens when the net force is zero.',
      'The second law says that the net force on a body equals the rate of change of its momentum. For constant mass this is often written F_net = m a, where force is in newtons, mass in kilograms and acceleration in metres per second squared. Acceleration is the rate of change of velocity, so a larger net force produces a larger acceleration, and a larger mass produces a smaller acceleration for the same force. Grade 12 momentum work also uses the form that net force equals change in momentum divided by time.',
      'The third law says that if two bodies exert forces on each other, those forces have the same magnitude and opposite directions. The forces act on different bodies, so they do not cancel on a free-body diagram of one object. When you walk, your foot pushes backward on the ground and the ground pushes forward on you. When a rocket throws gas backward, the gas pushes the rocket forward.',
      'The laws are often applied to point masses, bodies whose size can be ignored for the problem. That approximation works when internal motion can be neglected and when the bodies are far apart compared with their size. It is reasonable for the Earth orbiting the Sun, and unreasonable for a person walking across a room if you need the motion of each limb.',
      'Newtonian mechanics has known limits. Quantum mechanics is needed for atomic scales, and relativity is needed at very high speeds or in very strong gravity. For Grade 12 mechanics, including momentum, projectiles and work-energy problems in the Physical Sciences ATP, Newton’s laws remain the working model. Draw a free-body diagram, choose a positive direction, and only then substitute values.',
      'This essay paraphrases the standard public account of the three laws. It is study help, not an official examination memorandum.'
    ],
    sources: [
      { label: 'Wikipedia: Newton’s laws of motion', url: 'https://en.wikipedia.org/wiki/Newton%27s_laws_of_motion' },
      { label: 'Wikipedia: Newton’s laws of motion — second law', url: 'https://en.wikipedia.org/wiki/Newton%27s_laws_of_motion#Newton.27s_second_law' }
    ]
  }),
  article({
    id: 'quadratic',
    title: 'Quadratic equations',
    subject: 'Mathematics',
    summary: 'A quadratic equation can be written ax² + bx + c = 0 with a ≠ 0, and its roots are given by the quadratic formula.',
    essay: [
      'A quadratic equation in one variable can be rearranged into the standard form ax² + bx + c = 0, where a, b and c are known numbers and a is not zero. If a were zero and b were not, the equation would be linear. The numbers a, b and c are the quadratic, linear and constant coefficients. The values of x that satisfy the equation are the solutions, also called the roots or zeros of the related quadratic function.',
      'A quadratic equation has at most two solutions. If the coefficients are real, there are either two real solutions, one repeated real solution, or two complex solutions that are conjugates. If complex roots are counted and a repeated root is counted twice, a quadratic always has two roots. The equation can also be written in factorised form a(x − r)(x − s) = 0 when r and s are the roots.',
      'The quadratic formula is x = [−b ± √(b² − 4ac)] / 2a. The expression under the square root, b² − 4ac, is the discriminant. For real coefficients, a positive discriminant gives two distinct real roots, a zero discriminant gives one repeated real root, and a negative discriminant gives no real roots. Completing the square is one way to derive the formula.',
      'Quadratic problems are old. Wikipedia notes that solutions to problems that can be expressed with quadratic equations were known as early as 2000 BC. In modern school algebra the same equation appears in factorising, completing the square, the formula, and in the graph of y = ax² + bx + c, which is a parabola. The roots are the x-intercepts of that graph when they are real.',
      'A bivariate quadratic involves two variables and is a different object, with terms such as x², xy and y². Grade 12 Mathematics uses one-variable quadratics widely, including in equations, inequalities and the analysis of quadratic functions. Keep a ≠ 0, write the equation in standard form before using the formula, and substitute the roots back to check, especially after you have multiplied or divided during rearrangement.',
      'This page is mathematical background. It does not replace the worked examples and mark allocation in class or in unofficial practice papers on this site.'
    ],
    sources: [
      { label: 'Wikipedia: Quadratic equation', url: 'https://en.wikipedia.org/wiki/Quadratic_equation' }
    ]
  }),
  article({
    id: 'demand-supply',
    title: 'Supply and demand',
    subject: 'Economics',
    summary: 'In a competitive market model, price tends to move toward the point where quantity demanded equals quantity supplied.',
    essay: [
      'Supply and demand is a microeconomic model of price determination. It says that, holding other factors equal, the unit price of a good in a perfectly competitive market tends to move until quantity demanded equals quantity supplied. That meeting point is called market equilibrium. The model is a foundation of modern economics teaching, including the general-knowledge economics notes on this site.',
      'A demand schedule lists the quantities buyers are willing and able to buy at different prices. In the usual diagram, demand slopes downward: a higher price, with other factors unchanged, is associated with a smaller quantity demanded. A supply schedule lists the quantities sellers will offer at different prices and usually slopes upward. A movement along a curve is caused by a change in the good’s own price. A shift of the whole curve is caused by something else, such as income, tastes, prices of related goods, input costs or technology.',
      'Equilibrium is the price and quantity at which the two curves meet. If the price is above equilibrium, quantity supplied exceeds quantity demanded and a surplus tends to push the price down. If the price is below equilibrium, quantity demanded exceeds quantity supplied and a shortage tends to push the price up. These are model statements about competitive markets, not a promise that every real price moves instantly.',
      'The simple model assumes perfect competition. If a firm has market power, its output decision can affect the market price, and oligopoly or differentiated-product models fit better. If a buyer has market power, a monopsony model may be more accurate. Macroeconomics also uses aggregate demand and aggregate supply for the whole economy, which is a different scale of analysis.',
      'There is a known theoretical caution. The Sonnenschein–Mantel–Debreu theorem shows that market demand need not inherit every property of individual demand, so aggregate curves need not always behave like a single consumer’s curve. That result does not cancel the classroom model; it marks the boundary between an introductory diagram and advanced theory.',
      'Use this essay as general knowledge. It is not a Grade 12 school subject on the MANCI AI curriculum list, and it is not personal financial advice.'
    ],
    sources: [
      { label: 'Wikipedia: Supply and demand', url: 'https://en.wikipedia.org/wiki/Supply_and_demand' }
    ]
  }),
  article({
    id: 'dna',
    title: 'DNA',
    subject: 'Physics / Science',
    summary: 'DNA is a double-stranded nucleic acid that stores genetic instructions as a sequence of four bases.',
    essay: [
      'Deoxyribonucleic acid, DNA, is a polymer made of two polynucleotide chains that coil around each other as a double helix. It carries genetic instructions for the development, functioning, growth and reproduction of all known organisms and of many viruses. DNA and RNA are the two nucleic acids found in known living organisms. This page is general science reading. DNA is not a Grade 12 Physical Sciences ATP topic; Life Sciences is a separate school subject.',
      'Each DNA strand is a chain of nucleotides. A nucleotide contains one of four bases — adenine, thymine, cytosine or guanine — plus a deoxyribose sugar and a phosphate group. Neighbouring nucleotides are joined by phosphodiester bonds, forming a sugar-phosphate backbone. The two strands are held together by hydrogen bonds between bases: adenine pairs with thymine, and cytosine pairs with guanine. Those are the Watson–Crick pairing rules.',
      'The two strands run in opposite directions, so they are antiparallel. Both strands store the same information because each base specifies its partner. When the strands separate, each can serve as a template for a new complementary strand. The sequence of bases along the backbone encodes genetic information. In transcription, an RNA strand is built from a DNA template, with uracil in RNA where DNA uses thymine. In translation, that RNA sequence can specify the amino-acid sequence of a protein.',
      'In eukaryotic cells, most DNA is packed into chromosomes in the nucleus, with smaller amounts in mitochondria and, in plants, chloroplasts. Before ordinary cell division, chromosomes are replicated so that each daughter cell can receive a complete set. Chromatin proteins such as histones compact DNA and help control which regions are transcribed. Prokaryotes store DNA in the cytoplasm, often as circular chromosomes.',
      'The usual form, B-DNA, is a right-handed helix. Wikipedia gives a pitch of about 3.4 nanometres and a radius of about 1 nanometre for that model. The molecule is not a rigid rod; it can coil and loop. Those structural facts support the school picture of a double helix without requiring every measurement to be memorised for this general essay.',
      'DNA evidence is used in biology, medicine and forensic work because the sequence differs between individuals, apart from identical twins and some other special cases. For any assessed Life Sciences task, follow the sources your teacher names. The claims above are the standard molecular account published in reference works such as Wikipedia’s DNA article.'
    ],
    sources: [
      { label: 'Wikipedia: DNA', url: 'https://en.wikipedia.org/wiki/DNA' }
    ]
  }),
  article({
    id: 'ohm',
    title: 'Ohm’s law',
    subject: 'Physics / Science',
    summary: 'Ohm’s law states that current in a conductor is proportional to the voltage across it when resistance stays constant.',
    essay: [
      'Ohm’s law states that the electric current flowing in a conductor is directly proportional to the voltage, or potential difference, between the ends of the conductor. The constant of proportionality is the resistance R. The relation is commonly written I = V / R, or V = I R. Current I is in amperes, voltage V in volts, and resistance R in ohms. Conductance G is the reciprocal of resistance, so the same idea can be written I = G V.',
      'More strictly, Ohm’s law says that R, or equivalently G, is constant and does not depend on the current. If resistance changes with current, the equation V = I R can still define a resistance at a particular operating point, but the device is not ohmic. Many metal conductors obey Ohm’s law closely over a wide range of currents when temperature is held steady. Some materials and devices do not; they are called non-ohmic. A filament lamp and a diode are common school examples of non-ohmic behaviour.',
      'Ohm’s law is an empirical relation. It describes the conductivity of a large majority of electrically conducting materials, but it is not a universal law of nature in the same sense as conservation of charge. Temperature matters: heating a metal usually increases resistance, so a measurement made while a wire is warming can drift away from a constant-R graph.',
      'In circuit analysis, the same relation is applied to individual resistors and to combinations. In a series arrangement, the current is the same through each resistor and the voltages add. In a parallel arrangement, the voltage is the same across each branch and the currents add. Grade 12 Physical Sciences electric-circuit work also includes internal resistance of a battery, which is beyond the simplest statement of Ohm’s law but still uses V = I R for the external circuit.',
      'Before substituting, convert milliampere to ampere and kilohm to ohm. A straight-line graph of voltage against current through the origin is the experimental signature of an ohmic conductor at constant temperature. This essay is background for that practical work, not an official practical worksheet.'
    ],
    sources: [
      { label: 'Wikipedia: Ohm’s law', url: 'https://en.wikipedia.org/wiki/Ohm%27s_law' }
    ]
  }),
  article({
    id: 'map-scale',
    title: 'Map scale',
    subject: 'Mathematical Literacy',
    summary: 'A scale ratio compares a length on a drawing or map with the matching length on the real object or ground.',
    essay: [
      'A scale ratio states how a linear size on a model, drawing or map compares with the same feature on the original. The ratio is dimensionless: 1:100 means one unit on the drawing stands for one hundred of the same units in reality. Scale can be written in words, as a ratio, as a fraction, or as a bar scale. An architect might write “one centimetre to one metre”, 1:100, or 1/100, and still show a bar scale on the sheet.',
      'A 1:1 scale means the representation is the same size as the object. That is rare for large things and useful when a small object must be shown at true size. Scale ratios stay exact on a true scale drawing of a small object or a building elevation, provided the drawing itself is accurate.',
      'Maps need extra care. A town plan of a small area can behave almost like an exact scale drawing. For larger areas a map projection is required, and no projection can show the curved Earth at one uniform scale. Scale then depends on position and direction. On a large-scale map of a small area the variation may be negligible for ordinary use, but it is still present. The printed scale is therefore a nominal scale.',
      'The words “large scale” and “small scale” follow the fractions. A local map at 1/10 000 is a larger scale than a world map at 1/100 000 000, because 1/10 000 is the larger fraction. There is no single official dividing line between the two phrases.',
      'In Grade 12 Mathematical Literacy, the ATP includes scale, maps and plans: ratio and bar scales, finding actual lengths from a given scale, choosing a scale for a drawing or model, grid references, and reading plans. A worked conversion must keep units consistent. For example, 1:50 000 means 1 cm on the map represents 50 000 cm on the ground, which is 500 m. Convert to metres or kilometres only after the scale multiplication.',
      'Gradient uses vertical rise and horizontal distance, not map length alone. Read the scale first, convert the map measurement to a ground distance, and only then calculate a rate or a cost. This essay is study help aligned to that skill, not an official map extract.'
    ],
    sources: [
      { label: 'Wikipedia: Scale (ratio)', url: 'https://en.wikipedia.org/wiki/Scale_(ratio)' },
      { label: 'DBE Grade 12 Mathematical Literacy ATP 2023/24', url: 'https://www.education.gov.za/LinkClick.aspx?fileticket=X4ZvlGUQ0vY%3D&forcedownload=true&mid=10755&portalid=0&tabid=3205' }
    ]
  }),
  article({
    id: 'budget',
    title: 'Budgets',
    subject: 'Mathematical Literacy',
    summary: 'A budget is a plan, usually financial, that sets expected income and spending for a defined period.',
    essay: [
      'A budget is a calculation plan, usually financial, for a defined period such as a month or a year. It can list expected income, costs, and sometimes other resources such as time. Families, firms and governments use budgets to turn plans into measurable amounts. Preparing a budget makes priorities visible and gives a later test of whether the plan was met.',
      'If income is greater than expenses, the budget shows a surplus. If expenses are greater than income, it shows a deficit. A surplus can be saved or used later. A deficit has to be covered by savings, borrowing or a cut in spending. The time period must be named before amounts are added, because a weekly grocery bill and a yearly insurance premium are not comparable until they are put on the same period.',
      'A personal or household budget allocates future income to expenses, savings and debt repayment. Past spending and existing debt are useful evidence when the plan is written. Income might be wages or a grant. Expenses include rent, food, transport and electricity. Assets such as savings can be a reserve if the month runs short. Fixed expenses stay similar from month to month. Variable expenses change with use or prices.',
      'A government budget summarises expected resources, often from taxes, and planned spending. Public budgets are often discussed as operating, capital and cash plans. A business budget forecasts revenue and costs for departments and is used to set targets. Those larger budgets follow the same surplus and deficit logic as a household plan, with more documents and more people involved.',
      'Grade 12 Mathematical Literacy includes finance contexts such as income, expenditure, profit, loss and budgets that compare projected and actual values. A learner can practise by writing one month’s income, listing needs first, then savings, then extras, and checking the arithmetic. MANCI AI does not take payments and does not give personal financial advice.',
      'Keep bank PINs, card numbers and one-time passwords out of any budget you share. A budget is a planning table, not a place to publish private account details.'
    ],
    sources: [
      { label: 'Wikipedia: Budget', url: 'https://en.wikipedia.org/wiki/Budget' },
      { label: 'DBE Grade 12 Mathematical Literacy ATP 2023/24', url: 'https://www.education.gov.za/LinkClick.aspx?fileticket=X4ZvlGUQ0vY%3D&forcedownload=true&mid=10755&portalid=0&tabid=3205' }
    ]
  }),
  article({
    id: 'french-revolution',
    title: 'The French Revolution',
    subject: 'History',
    summary: 'The French Revolution was a period of political and social change in France from 1789 to 1799.',
    essay: [
      'The French Revolution was a period of political and social change in France that began with the Estates General of 1789 and ended with the coup of 18 Brumaire on 9 November 1799. Wikipedia dates the conventional span as 5 May 1789 to 9 November 1799. Many of its ideas are treated as founding principles of liberal democracy, and they remain part of modern French political language. This page is general history reading, not a Grade 12 school course on MANCI AI.',
      'The revolution grew from social, political and economic problems that the existing regime could not manage. France faced financial crisis and widespread distress. The Estates General met in May 1789 for the first time since 1614. In June, representatives of the Third Estate broke away and formed a National Assembly. The storming of the Bastille in Paris on 14 July 1789 became a lasting symbol of the rising.',
      'The Assembly then took radical measures, including the abolition of feudalism, state control over the Catholic Church in France, and the Declaration of the Rights of Man and of the Citizen. The next years were a struggle for political control. Louis XVI’s attempted flight to Varennes in June 1791 damaged the monarchy further. After war began in April 1792, the insurrection of 10 August 1792 led to the end of the monarchy and the proclamation of the French First Republic in September. Louis XVI was executed in January 1793.',
      'After another revolt in June 1793, the constitution was suspended and power passed to the Committee of Public Safety, dominated by radical Jacobins led by Maximilien Robespierre. About 16 000 people were sentenced by the Revolutionary Tribunal and executed during the Reign of Terror, which ended in July 1794 with the Thermidorian Reaction. The Directory replaced the Committee in November 1795. Instability continued until the coup of 18 Brumaire in 1799 established the Consulate, with Napoleon Bonaparte as First Consul.',
      'Historians still debate the weight of different causes, including inequality under the Ancien Régime, state debt, harvest failure and Enlightenment criticism of privilege. A responsible summary keeps dates attached to named events and does not treat a slogan as a complete explanation. For any assessed history essay, use the sources your teacher names and distinguish a primary document from a later interpretation.',
      'The claims above follow the public chronology in Wikipedia’s French Revolution article. They are proven as standard historical dating of well-known events, not as a new interpretation.'
    ],
    sources: [
      { label: 'Wikipedia: French Revolution', url: 'https://en.wikipedia.org/wiki/French_Revolution' }
    ]
  }),
  article({
    id: 'functions',
    title: 'Functions',
    subject: 'Mathematics',
    summary: 'A function assigns to each element of its domain exactly one element of its codomain.',
    essay: [
      'In mathematics, a function from a set X to a set Y assigns to each element of X exactly one element of Y. The set X is the domain. The set Y is the codomain. The value of a function f at an input x is written f(x). If f(x) = x² + 1, then f(4) = 17. A function may be given by a formula, a graph, a table or a verbal rule, provided each allowed input has one output.',
      'The idea began as a way to describe how one varying quantity depends on another, such as the position of a planet as a function of time. Calculus in the late seventeenth century used functions that were regular enough to differentiate. In the nineteenth century the concept was formalised with set theory, which widened the kinds of functions mathematicians could study. Functions are now used throughout science, engineering and pure mathematics.',
      'Given a domain and codomain, a function is represented by the set of pairs (x, f(x)), called its graph. When both sets are real numbers, each pair can be plotted as a point in the plane. Grade 12 Mathematics studies several families: linear, quadratic, hyperbolic, exponential and logarithmic, and trigonometric graphs. For each graph, learners read domain and range, intercepts, turning points, asymptotes, symmetry and intervals of increase or decrease.',
      'The inverse of a function, where it exists, swaps input and output. The ATP requires a formal definition of a function and of the inverse, and notes that the domain may need to be restricted so that the inverse is itself a function. For example, y = x² is not one-to-one on all real numbers, so a restricted domain is needed before an inverse function can be defined.',
      'Exponential and logarithmic functions are inverses of each other under the usual conditions: y = log_b x means x = b^y, with b > 0 and b ≠ 1. Average gradient measures average rate of change between two points. These are ATP skills for Term 1 functions, not extra topics invented for this site.',
      'A sketch should show the features the question asks for before extra points are plotted. This essay is background reading aligned to that work. It is not an official memorandum.'
    ],
    sources: [
      { label: 'Wikipedia: Function (mathematics)', url: 'https://en.wikipedia.org/wiki/Function_(mathematics)' },
      { label: 'DBE Grade 12 Mathematics ATP 2023/24', url: 'https://www.education.gov.za/LinkClick.aspx?fileticket=_kS5tgxXQ0I%3D&forcedownload=true&mid=10755&portalid=0&tabid=3205' }
    ]
  })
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

export function essayWordCount(entry) {
  return (entry.essay || []).join(' ').trim().split(/\s+/).filter(Boolean).length;
}
