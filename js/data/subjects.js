export const curriculumScope = Object.freeze({
  region: 'South Africa',
  phase: 'Further Education and Training',
  grades: ['10', '11', '12'],
  status: 'Starter directory; only cited mappings may be presented as verified.'
});

export const subjects = Object.freeze([
  { id: 'mathematics', name: 'Mathematics', field: 'STEM', topics: {
    10: ['Algebraic expressions', 'Equations and inequalities', 'Number patterns', 'Functions and graphs', 'Trigonometry', 'Euclidean geometry', 'Measurement', 'Statistics', 'Probability'],
    11: ['Exponents and surds', 'Quadratic equations', 'Nature of roots', 'Functions', 'Trigonometric identities', 'Analytical geometry', 'Euclidean geometry', 'Finance and growth', 'Statistics'],
    12: ['Sequences and series', 'Functions and inverses', 'Differential calculus', 'Analytical geometry', 'Trigonometry', 'Euclidean geometry', 'Statistics and regression', 'Probability', 'Counting']
  }},
  { id: 'math-lit', name: 'Mathematical Literacy', field: 'STEM', topics: {
    10: ['Numbers and calculations', 'Patterns and relationships', 'Finance', 'Measurement', 'Maps and plans', 'Data handling', 'Probability'],
    11: ['Income and expenses', 'Interest and banking', 'Measurement in context', 'Maps, plans and models', 'Probability in daily life', 'Interpreting graphs'],
    12: ['Tax and inflation', 'Budgets', 'Scale drawings', 'Statistics in the media', 'Finance plans', 'Exam revision']
  }},
  { id: 'physical-sciences', name: 'Physical Sciences', field: 'STEM', topics: {
    10: ['Matter and classification', 'The atom', 'Chemical bonding', 'Transverse waves', 'Electric circuits', 'Motion in one dimension', 'Energy'],
    11: ['Vectors', 'Newton’s laws', 'Electrostatics', 'Electric circuits', 'Atomic combinations', 'Quantitative chemistry', 'Ideal gases'],
    12: ['Momentum and impulse', 'Vertical projectile motion', 'Work, energy and power', 'Doppler effect', 'Organic chemistry', 'Rate and extent', 'Electrochemical cells']
  }},
  { id: 'life-sciences', name: 'Life Sciences', field: 'STEM', topics: {
    10: ['Chemistry of life', 'Cells', 'Cell division', 'Plant and animal tissues', 'Support and transport', 'Biodiversity'],
    11: ['Energy transformations', 'Gaseous exchange', 'Excretion', 'Biodiversity of plants', 'Animal biodiversity', 'Population ecology'],
    12: ['DNA and RNA', 'Meiosis', 'Genetics', 'Human reproduction', 'Nervous system', 'Human impact', 'Evolution']
  }},
  { id: 'accounting', name: 'Accounting', field: 'Commerce', topics: {
    10: ['Indigenous bookkeeping', 'GAAP principles', 'Source documents', 'Journals and ledgers', 'Accounting equation', 'Trial balance'],
    11: ['Reconciliations', 'Fixed assets', 'Partnerships', 'Clubs', 'Cost accounting', 'Budgets'],
    12: ['Companies', 'Cash flow', 'Analysis and interpretation', 'Inventories', 'VAT', 'Ethics']
  }},
  { id: 'business-studies', name: 'Business Studies', field: 'Commerce', topics: {
    10: ['Business environments', 'Sectors', 'Entrepreneurship', 'Forms of ownership', 'Creative thinking'],
    11: ['Influences on business', 'Business ventures', 'Marketing', 'Human resources', 'CSR'],
    12: ['Legislation', 'Human rights', 'Team performance', 'Investment', 'Problem solving']
  }},
  { id: 'economics', name: 'Economics', field: 'Commerce', topics: {
    10: ['Basic economic problem', 'Circular flow', 'Production possibility', 'Business cycles', 'Demand and supply'],
    11: ['Factors of production', 'Market structures', 'Economic growth', 'Money and banking', 'Inflation'],
    12: ['Macroeconomics', 'Public sector', 'Foreign exchange', 'Protectionism', 'Economic indicators']
  }},
  { id: 'geography', name: 'Geography', field: 'Humanities', topics: {
    10: ['The atmosphere', 'Geomorphology', 'Population', 'Water resources', 'Map skills'],
    11: ['Climate regions', 'Mass movements', 'Development', 'Resources', 'Geographic skills'],
    12: ['Climate and weather', 'Fluvial processes', 'Rural and urban settlement', 'Economic geography', 'GIS']
  }},
  { id: 'history', name: 'History', field: 'Humanities', topics: {
    10: ['The world around 1600', 'European expansion', 'French Revolution', 'Transformations in southern Africa', 'Colonialism'],
    11: ['Communism', 'Capitalism', 'Ideologies', 'Nationalisms', 'Apartheid South Africa'],
    12: ['Cold War', 'Independent Africa', 'Civil society protests', 'Coming of democracy', 'The TRC']
  }},
  { id: 'english', name: 'English Home Language', field: 'Languages', topics: {
    10: ['Reading comprehension', 'Summary', 'Language structures', 'Literature essay', 'Transactional writing', 'Oral presentation'],
    11: ['Critical language awareness', 'Poetry analysis', 'Novel study', 'Visual literacy', 'Writing process'],
    12: ['Paper 1 skills', 'Literature set works', 'Writing craft', 'Register and tone', 'Exam technique']
  }},
  { id: 'afrikaans', name: 'Afrikaans First Additional Language', field: 'Languages', topics: {
    10: ['Leesbegrip', 'Opsomming', 'Taalstrukture', 'Letterkunde', 'Skryfwerk'],
    11: ['Begripstoets', 'Gedigte', 'Roman of drama', 'Advertensies', 'Opstel'],
    12: ['Eksamenvaardighede', 'Letterkunde hersiening', 'Transaksionele tekste', 'Mondeling']
  }},
  { id: 'life-orientation', name: 'Life Orientation', field: 'Life skills', topics: {
    10: ['Development of the self', 'Social and environmental responsibility', 'Democracy and human rights', 'Careers', 'Study skills', 'Physical education'],
    11: ['Lifestyle choices', 'Nation building', 'Recreation', 'Career paths', 'Gender roles'],
    12: ['Transition to work or study', 'Democracy and human rights', 'Social responsibility', 'Revision']
  }},
  { id: 'cat', name: 'Computer Applications Technology', field: 'STEM', topics: {
    10: ['Hardware and software', 'File management', 'Word processing', 'Spreadsheets', 'Internet basics', 'Digital citizenship'],
    11: ['Systems technologies', 'Databases', 'Networks', 'Information management', 'Social implications'],
    12: ['Solution development', 'Integrated documents', 'Data handling', 'Internet services', 'Exam practical skills']
  }},
  { id: 'agricultural-sciences', name: 'Agricultural Sciences', field: 'STEM', topics: {
    10: ['Soil science', 'Plant studies', 'Animal studies', 'Agricultural economics', 'Sustainable farming'],
    11: ['Soil fertility', 'Plant reproduction', 'Animal nutrition', 'Production systems', 'Farm management'],
    12: ['Genetics in agriculture', 'Animal reproduction', 'Value adding', 'Agribusiness', 'Revision']
  }}
]);
