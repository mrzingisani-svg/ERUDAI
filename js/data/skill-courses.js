const link = (title, url, source) => ({ title, url, source });

export const skillCourses = Object.freeze({
  freelancer: {
    hours: 'About 4 hours',
    outcomes: ['Write one clear service offer.', 'Keep a simple job record.', 'Refuse unsafe payment requests.'],
    modules: [
      { title: 'Choose a service', body: 'Pick one task you can finish well, such as typing notes, tutoring a Grade 12 topic, or making a simple poster. Write who it helps and what the finished work looks like.' },
      { title: 'Write the offer', body: 'State what the client gets, how long it takes, and the price. Keep the offer short enough to read aloud. Ask one trusted person what is unclear.' },
      { title: 'Keep records', body: 'Write the brief, deadline, amount agreed and amount received. Do not store a client’s ID number or bank PIN in a chat or public post.' },
      { title: 'Stay safe', body: 'A real job does not ask you to pay a fee first. Never share an OTP. If a message pressures you, stop and ask a trusted adult.' }
    ],
    links: [
      link('GCFGlobal work skills', 'https://edu.gcfglobal.org/en/topics/work/', 'GCFGlobal'),
      link('Resume writing', 'https://edu.gcfglobal.org/en/resumewriting/', 'GCFGlobal'),
      link('Google Digital Skills for Africa', 'https://grow.google/intl/ssa/', 'Grow with Google')
    ]
  },
  content: {
    hours: 'About 4 hours',
    outcomes: ['Plan one useful post for a named audience.', 'Credit work you did not make.', 'Leave private details out.'],
    modules: [
      { title: 'Audience and point', body: 'Name one audience and write the useful point in one sentence. A Grade 12 revision tip is enough to start.' },
      { title: 'Draft', body: 'Make a short draft: five lines of text, or a 30-second voice note. Keep the first sentence on the main fact or tip.' },
      { title: 'Check and credit', body: 'Check one fact against a textbook, class note or official page. Credit any picture or quote you did not make.' },
      { title: 'Publish carefully', body: 'Do not post someone else’s school results, photos or contact details without permission.' }
    ],
    links: [
      link('GCFGlobal technology tutorials', 'https://edu.gcfglobal.org/en/subjects/tech/', 'GCFGlobal'),
      link('BBC Bitesize English', 'https://www.bbc.co.uk/bitesize/subjects/zrkw2hv', 'BBC Bitesize'),
      link('Microsoft digital literacy', 'https://www.microsoft.com/en-za/digital-literacy', 'Microsoft')
    ]
  },
  ai: {
    hours: 'About 5 hours',
    outcomes: ['Ask a clear AI question.', 'Check important claims.', 'Keep private data out of prompts.'],
    modules: [
      { title: 'Ask clearly', body: 'Write the question in one sentence. Include the subject and Grade 12 if it is school work. Ask for a short explanation, not a finished assignment to copy.' },
      { title: 'Read with doubt', body: 'Underline any claim you would need in a test. AI tools can be fluent and still wrong.' },
      { title: 'Check the claim', body: 'Open your notes, a textbook or an official page. Rewrite the answer in your own words before you use it.' },
      { title: 'Protect private data', body: 'Do not paste passwords, ID numbers or other people’s private information into an AI chat.' }
    ],
    links: [
      link('Elements of AI', 'https://www.elementsofai.com/', 'University of Helsinki and MinnaLearn'),
      link('Learning how to learn', 'https://www.coursera.org/learn/learning-how-to-learn', 'Coursera / Deep Teaching Solutions'),
      link('MANCI AI Academy intro', '#/academy?course=intro-ai', 'MANCI AI')
    ]
  },
  money: {
    hours: 'About 3 hours',
    outcomes: ['Write a weekly budget.', 'Put needs before extras.', 'Keep PINs and OTPs private.'],
    modules: [
      { title: 'Income and needs', body: 'Write this week’s expected income. List needs first: transport, food and airtime you must have.' },
      { title: 'Save a little', body: 'Choose a small savings amount, even R10, before extras.' },
      { title: 'Review the week', body: 'Compare the plan with what you actually spent. Change one line for next week.' },
      { title: 'Keep money private', body: 'A bank PIN, card number or OTP is private. MANCI AI does not take payments.' }
    ],
    links: [
      link('Khan Academy personal finance', 'https://www.khanacademy.org/college-careers-more/personal-finance', 'Khan Academy'),
      link('GCFGlobal basic money management', 'https://edu.gcfglobal.org/en/basic-money-management/', 'GCFGlobal'),
      link('SARB statistics', 'https://www.resbank.co.za/en/home/what-we-do/statistics', 'South African Reserve Bank')
    ]
  },
  investing: {
    hours: 'About 3 hours',
    outcomes: ['Tell saving apart from investing.', 'Spot guaranteed-profit claims.', 'Ask a trusted adult before a real decision.'],
    modules: [
      { title: 'Saving and risk', body: 'Saving keeps money available. Investing can grow and can also lose value. Higher promised returns usually mean higher risk.' },
      { title: 'Read an official page', body: 'Find one official explanation of a savings account from a registered bank’s public page.' },
      { title: 'Warning signs', body: 'Be careful with a guaranteed profit, pressure to recruit other people, or a person who contacted you first.' },
      { title: 'This is not advice', body: 'These notes are general education. Ask a trusted adult before any real investment decision.' }
    ],
    links: [
      link('Khan Academy personal finance', 'https://www.khanacademy.org/college-careers-more/personal-finance', 'Khan Academy'),
      link('SARB', 'https://www.resbank.co.za/', 'South African Reserve Bank'),
      link('GCFGlobal money management', 'https://edu.gcfglobal.org/en/basic-money-management/', 'GCFGlobal')
    ]
  },
  'fake-news': {
    hours: 'About 3 hours',
    outcomes: ['Pause before sharing.', 'Check source and date.', 'Refuse to pass on an unchecked claim as fact.'],
    modules: [
      { title: 'Pause', body: 'Do not forward the message yet. A false story often asks you to share quickly.' },
      { title: 'Source and date', body: 'Find who published it and when. Cropped pictures and old clips are often reused.' },
      { title: 'Second source', body: 'Search the same claim on a second trusted news or official site.' },
      { title: 'If you cannot check it', body: 'Do not pass it on as true.' }
    ],
    links: [
      link('First Draft resources', 'https://firstdraftnews.org/articles/', 'First Draft'),
      link('International Fact-Checking Network', 'https://www.poynter.org/ifcn/', 'Poynter'),
      link('Snopes', 'https://www.snopes.com/', 'Snopes')
    ]
  },
  news: {
    hours: 'About 3 hours',
    outcomes: ['Separate fact from opinion.', 'Name the source.', 'Use official pages for exam dates.'],
    modules: [
      { title: 'Read past the headline', body: 'Read the headline, then the first three paragraphs. Write what happened, where, when, and who reported it.' },
      { title: 'Fact and opinion', body: 'Underline one sentence that is opinion rather than fact. Note one thing the story still does not know.' },
      { title: 'Breaking news', body: 'Later updates may correct the first report. Prefer official notices for exam dates, bursaries and public safety.' },
      { title: 'MANCI AI bulletins', body: 'Open the news bulletin page for sourced headlines. Credit the publisher when you discuss a story.' }
    ],
    links: [
      link('SABC News', 'https://www.sabcnews.com/sabcnews/', 'SABC News'),
      link('BBC News Africa', 'https://www.bbc.com/news/world/africa', 'BBC News'),
      link('MANCI AI news bulletins', '#/bulletins', 'MANCI AI')
    ]
  },
  maths: {
    hours: 'About 6 hours',
    outcomes: ['Follow a Grade 12 maths study loop.', 'Use free public practice.', 'Keep unofficial labels in mind.'],
    modules: [
      { title: 'Checklist first', body: 'Open the Grade 12 checklist and tick the ATP term you are in now. Alignment has not been independently verified.' },
      { title: 'One lesson', body: 'Study one short lesson on that topic. Close it and write the main formula from memory.' },
      { title: 'Practice', body: 'Answer three questions without looking at the solution first. Write the step you got wrong.' },
      { title: 'Public courses', body: 'Use Siyavula or Khan Academy for a second explanation, then return to class notes for assessed work.' }
    ],
    links: [
      link('Siyavula Grade 12 Mathematics', 'https://www.siyavula.com/read/za/mathematics/grade-12', 'Siyavula'),
      link('Khan Academy calculus', 'https://www.khanacademy.org/math/calculus-1', 'Khan Academy'),
      link('OpenStax maths', 'https://openstax.org/subjects/math', 'OpenStax'),
      link('MANCI AI Grade 12 lessons', '#/study', 'MANCI AI')
    ]
  },
  science: {
    hours: 'About 6 hours',
    outcomes: ['Study one Grade 12 Physics / Science topic.', 'Draw a labelled diagram.', 'Use a free simulation safely.'],
    modules: [
      { title: 'Find the topic', body: 'Open the Physics / Science checklist and find this term’s ATP topics.' },
      { title: 'Recall', body: 'Read one short lesson, then write the main formula from memory. Check units.' },
      { title: 'Diagram', body: 'Draw a labelled diagram or free-body sketch for that topic.' },
      { title: 'Practical safety', body: 'If a practical is due, list the apparatus and the safety rule before you start.' }
    ],
    links: [
      link('Siyavula Grade 12 Physical Sciences', 'https://www.siyavula.com/read/za/physical-sciences/grade-12', 'Siyavula'),
      link('Khan Academy physics', 'https://www.khanacademy.org/science/physics', 'Khan Academy'),
      link('PhET physics simulations', 'https://phet.colorado.edu/en/simulations/filter?subjects=physics&type=html', 'University of Colorado PhET'),
      link('MANCI AI Grade 12 curriculum', '#/curriculum', 'MANCI AI')
    ]
  },
  cv: {
    hours: 'About 3 hours',
    outcomes: ['Draft a short honest CV.', 'Prove skills with examples.', 'Leave ID and bank details off.'],
    modules: [
      { title: 'Name and contact', body: 'Write your name and one contact method you actually check.' },
      { title: 'Education and skills', body: 'Add Grade 12 school, your subjects, and three skills you can prove with an example.' },
      { title: 'Experience', body: 'Add any real responsibility, such as tutoring, sport or a family duty.' },
      { title: 'Remove private data', body: 'Remove ID numbers, home address and bank details unless an official form asks for them.' }
    ],
    links: [
      link('GCFGlobal resume writing', 'https://edu.gcfglobal.org/en/resumewriting/', 'GCFGlobal'),
      link('MANCI AI CV builder', '#/premium?feature=career', 'MANCI AI'),
      link('Google Digital Skills for Africa', 'https://grow.google/intl/ssa/', 'Grow with Google')
    ]
  },
  opportunities: {
    hours: 'About 2 hours',
    outcomes: ['Pick one dated listing.', 'Confirm the date on the official page.', 'Never pay a fee to apply.'],
    modules: [
      { title: 'Choose a listing', body: 'Open Opportunities and pick one dated listing. Write the closing date in your notebook.' },
      { title: 'Confirm officially', body: 'Open the official link and confirm the same date there.' },
      { title: 'Documents', body: 'List the documents the official page asks for.' },
      { title: 'No fees or passwords', body: 'MANCI AI never charges a fee to apply and never asks for an NSFAS password.' }
    ],
    links: [
      link('MANCI AI opportunities', '#/opportunities', 'MANCI AI'),
      link('NSFAS', 'https://www.nsfas.org.za/content/', 'NSFAS'),
      link('DHET scholarships', 'https://www.internationalscholarships.dhet.gov.za/', 'DHET')
    ]
  },
  knowledge: {
    hours: 'About 3 hours',
    outcomes: ['Read a sourced essay.', 'Check one claim.', 'Return to class notes for assessed work.'],
    modules: [
      { title: 'Choose an essay', body: 'Open Knowledge and choose one essay that matches this week’s study.' },
      { title: 'Main idea', body: 'Read the first two paragraphs, then write the main idea in one sentence.' },
      { title: 'Check a source', body: 'Open one listed source and check a claim you want to remember.' },
      { title: 'Assessed work', body: 'Return to class notes before you use the essay in assessed work.' }
    ],
    links: [
      link('MANCI AI Knowledge', '#/knowledge', 'MANCI AI'),
      link('Wikipedia', 'https://www.wikipedia.org/', 'Wikipedia'),
      link('OpenStax', 'https://openstax.org/', 'OpenStax')
    ]
  },
  diy: {
    hours: 'About 3 hours',
    outcomes: ['Plan a small safe job.', 'Measure twice.', 'Stop when the risk is high.'],
    modules: [
      { title: 'Small job', body: 'Choose a small, safe task such as tightening a loose screw or measuring a shelf.' },
      { title: 'Tools', body: 'Write the tools you need and check they are in good condition.' },
      { title: 'Measure', body: 'Measure twice before you cut, drill or buy a part. Wear eye protection if the job can throw chips or dust.' },
      { title: 'Stop', body: 'Ask a qualified person if the job involves mains electricity, gas or structure.' }
    ],
    links: [
      link('GCFGlobal technology tutorials', 'https://edu.gcfglobal.org/en/subjects/tech/', 'GCFGlobal'),
      link('Microsoft digital literacy', 'https://www.microsoft.com/en-za/digital-literacy', 'Microsoft')
    ]
  },
  bursaries: {
    hours: 'About 2 hours',
    outcomes: ['Read who may apply.', 'Use the official application page.', 'Never pay a release fee.'],
    modules: [
      { title: 'Read the notice', body: 'Choose one bursary with a closing date. Read who may apply and write the date.' },
      { title: 'Official page', body: 'Open the official application page yourself. Do not use a forwarded form.' },
      { title: 'Documents', body: 'List the documents you already have and the ones you still need.' },
      { title: 'No release fee', body: 'No genuine bursary should ask for your password or a payment to release funds.' }
    ],
    links: [
      link('MANCI AI opportunities', '#/opportunities', 'MANCI AI'),
      link('NSFAS', 'https://www.nsfas.org.za/content/', 'NSFAS'),
      link('Funza Lushaka portal named by DBE', 'https://www.eservices.gov.za/', 'South African government e-services')
    ]
  },
  code: {
    hours: 'About 8 hours',
    outcomes: ['Run a tiny program.', 'Read the first error.', 'Save a working copy.'],
    modules: [
      { title: 'One tiny task', body: 'Pick one task, such as showing your first name on a page. Write only the few lines needed.' },
      { title: 'Run and read', body: 'Run the program and read the first error if it fails. Change one thing and run again.' },
      { title: 'Save', body: 'Save a copy of the working version before the next change.' },
      { title: 'Unknown programs', body: 'Do not run unknown programs from strangers.' }
    ],
    links: [
      link('freeCodeCamp Responsive Web Design', 'https://www.freecodecamp.org/learn/2022/responsive-web-design/', 'freeCodeCamp'),
      link('MDN Learn web development', 'https://developer.mozilla.org/en-US/docs/Learn_web_development', 'MDN Web Docs'),
      link('JavaScript.info', 'https://javascript.info/', 'JavaScript.info'),
      link('Stanford CS101', 'https://web.stanford.edu/class/cs101/', 'Stanford University')
    ]
  },
  'vibe-coding': {
    hours: 'About 4 hours',
    outcomes: ['Ask for one small code change.', 'Explain every new line.', 'Keep the draft only if you can explain it.'],
    modules: [
      { title: 'Small request', body: 'Describe one small change in ordinary language. Ask the AI for that change only.' },
      { title: 'No secrets', body: 'Never paste passwords or API keys into the prompt.' },
      { title: 'Read the draft', body: 'Read every new line and write what it does in your own words.' },
      { title: 'Test', body: 'Run the code and test the one change. Keep the draft only if you can explain it without the AI.' }
    ],
    links: [
      link('freeCodeCamp JavaScript', 'https://www.freecodecamp.org/learn/javascript-algorithms-and-data-structures-v8/', 'freeCodeCamp'),
      link('MDN getting started', 'https://developer.mozilla.org/en-US/docs/Learn_web_development/Getting_started', 'MDN Web Docs'),
      link('W3Schools JavaScript', 'https://www.w3schools.com/js/', 'W3Schools')
    ]
  },
  hacker: {
    hours: 'About 4 hours',
    outcomes: ['Use a long unique password.', 'Spot a suspicious message.', 'Stay on defensive digital safety.'],
    modules: [
      { title: 'Passwords', body: 'Change one important password to a long unique phrase you do not reuse. Turn on extra sign-in checks if the account offers them.' },
      { title: 'Suspicious messages', body: 'Open a suspicious message without tapping the link, and look at the real sender.' },
      { title: 'Report', body: 'Tell a trusted adult or the official service if you think an account is at risk.' },
      { title: 'Defensive only', body: 'Do not try to enter accounts, devices or networks that are not yours. This course does not teach breaking into systems.' }
    ],
    links: [
      link('GCFGlobal internet safety', 'https://edu.gcfglobal.org/en/internetsafety/', 'GCFGlobal'),
      link('StaySafeOnline', 'https://staysafeonline.org/', 'National Cybersecurity Alliance'),
      link('OWASP Top Ten', 'https://owasp.org/www-project-top-ten/', 'OWASP')
    ]
  },
  economics: {
    hours: 'About 4 hours',
    outcomes: ['Explain demand and supply.', 'Mark equilibrium.', 'Name one demand shift.'],
    modules: [
      { title: 'Limited resources', body: 'Write one household choice you made this week because money or time was limited.' },
      { title: 'Demand and supply', body: 'Demand is what buyers will take at different prices. Supply is what sellers will offer.' },
      { title: 'Equilibrium', body: 'Draw a demand line sloping down and a supply line sloping up. Mark the meeting point.' },
      { title: 'A shift', body: 'Name one thing that would shift demand, such as a change in income. These notes are general knowledge, not a Grade 10 or 11 school course.' }
    ],
    links: [
      link('Khan Academy microeconomics', 'https://www.khanacademy.org/economics-finance-domain/microeconomics', 'Khan Academy'),
      link('Khan Academy macroeconomics', 'https://www.khanacademy.org/economics-finance-domain/macroeconomics', 'Khan Academy'),
      link('MANCI AI market indicator', '#/markets', 'MANCI AI')
    ]
  },
  history: {
    hours: 'About 4 hours',
    outcomes: ['Name a date and a cause.', 'Ask who made a source.', 'Use teacher sources for assessed work.'],
    modules: [
      { title: 'Event', body: 'Choose one event, such as the storming of the Bastille on 14 July 1789. Write the date and one cause.' },
      { title: 'Source questions', body: 'Ask who made the source and when it was made. Write one thing the source may leave out.' },
      { title: 'Viewpoints', body: 'A textbook summary is a start. Different sources can disagree.' },
      { title: 'Assessed work', body: 'Use the sources your teacher names if the work will be assessed.' }
    ],
    links: [
      link('Khan Academy world history', 'https://www.khanacademy.org/humanities/world-history', 'Khan Academy'),
      link('BBC Bitesize history', 'https://www.bbc.co.uk/bitesize/subjects/zrw76sg', 'BBC Bitesize'),
      link('Project Gutenberg', 'https://www.gutenberg.org/', 'Project Gutenberg')
    ]
  },
  theories: {
    hours: 'About 3 hours',
    outcomes: ['Write a theory in two sentences.', 'List supporting observations.', 'Reject an unsourced claim.'],
    modules: [
      { title: 'A tested explanation', body: 'A theory is a tested explanation, not a guess. Write one school science idea in two sentences.' },
      { title: 'Evidence', body: 'List two observations that support it.' },
      { title: 'Doubt', body: 'Write one result that would make you doubt it.' },
      { title: 'Rumours', body: 'Reject a social-media claim that gives no source.' }
    ],
    links: [
      link('Khan Academy biology', 'https://www.khanacademy.org/science/biology', 'Khan Academy'),
      link('OpenStax science', 'https://openstax.org/subjects/science', 'OpenStax'),
      link('PhET', 'https://phet.colorado.edu/', 'University of Colorado PhET')
    ]
  },
  bulletins: {
    hours: 'About 2 hours',
    outcomes: ['Write a short bulletin.', 'Put the source in.', 'Leave private details out.'],
    modules: [
      { title: 'Headline', body: 'Write a headline of no more than ten words. Put the main fact in the first sentence.' },
      { title: 'Place, time, source', body: 'Add place, time and the source. Read it aloud and cut any extra sentence.' },
      { title: 'Live bulletins', body: 'Open the MANCI AI news bulletin page and compare a live headline with the publisher’s page.' },
      { title: 'Privacy', body: 'Do not include private phone numbers, addresses or ID numbers.' }
    ],
    links: [
      link('MANCI AI news bulletins', '#/bulletins', 'MANCI AI'),
      link('SABC News', 'https://www.sabcnews.com/sabcnews/', 'SABC News'),
      link('BBC News Africa', 'https://www.bbc.com/news/world/africa', 'BBC News')
    ]
  }
});

export function courseForSkill(id) {
  return skillCourses[id] || null;
}
