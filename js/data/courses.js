import { moneyCourses } from './money-courses.js';
export const starterCourse = Object.freeze({
  id: 'intro-ai',
  title: 'Introduction to Artificial Intelligence',
  level: 'Beginner',
  durationMinutes: 15
});

export const courses = Object.freeze([
  {
    id: 'intro-ai',
    title: 'Introduction to Artificial Intelligence',
    level: 'Beginner',
    durationMinutes: 15,
    summary: 'A short, careful introduction to what AI systems can and cannot do for a learner.',
    lessons: [
      { id: 'ai-1', title: 'What AI is', body: 'Artificial intelligence is software that finds patterns in data and uses those patterns to make a prediction or generate text. It is not a person, and it does not automatically know the CAPS curriculum.' },
      { id: 'ai-2', title: 'Useful classroom uses', body: 'A learner can use AI-style tools to practise questions, check a unit conversion, or find a public encyclopedia article. The learner still has to read, compare and decide.' },
      { id: 'ai-3', title: 'Limits and honesty', body: 'Generated answers can be incomplete or wrong. For tests and projects, check claims against class notes, a textbook, or a teacher. When Lite mode is off and you are online, Tutor AI can send a question to a live service. Lite mode keeps Tutor AI local.' }
    ],
    quiz: [
      { q: 'What should you do with an AI explanation before you rely on it?', options: ['Copy it without reading', 'Check it against a trusted source', 'Assume it is always official'], answer: 1 },
      { q: 'When can Tutor AI send a question to a live service?', options: ['Always, even with no connection', 'When Lite mode is off and the device is online', 'Only after you pay a fee'], answer: 1 },
      { q: 'Which task is a reasonable use of a study helper?', options: ['Inventing lab results', 'Practising a definition, then checking the textbook', 'Skipping all reading'], answer: 1 }
    ]
  },
  {
    id: 'study-skills',
    title: 'Grade 12 study skills',
    level: 'Beginner',
    durationMinutes: 20,
    summary: 'Plan short focus sessions, retrieve ideas from memory, and keep a simple weekly plan.',
    lessons: [
      { id: 'ss-1', title: 'Focus blocks', body: 'A 25-minute focus block with a short break is easier to start than an undefined evening. Write the one topic you will finish before you start the timer.' },
      { id: 'ss-2', title: 'Retrieval practice', body: 'Close the book and write what you remember. Then check. Flashcards help most when you try to recall the answer before you flip the card.' },
      { id: 'ss-3', title: 'A weekly plan', body: 'Choose three subjects for the week. Give each one two short sessions. Leave one catch-up slot. A plan you can finish beats a perfect plan you ignore.' }
    ],
    quiz: [
      { q: 'What makes flashcards more useful?', options: ['Reading the answer first every time', 'Trying to recall the answer before flipping', 'Collecting as many cards as possible'], answer: 1 },
      { q: 'A realistic weekly plan should…', options: ['List every topic in the textbook', 'Name a few sessions you can actually finish', 'Avoid breaks'], answer: 1 }
    ]
  },
  {
    id: 'scientific-method',
    title: 'Working like a scientist',
    level: 'Intermediate',
    durationMinutes: 25,
    summary: 'Turn a question into a fair test, record results, and write a conclusion that matches the evidence.',
    lessons: [
      { id: 'sm-1', title: 'A testable question', body: '“Does salt change the boiling point of water?” can be tested. “Is chemistry nice?” cannot. Name the independent variable, the dependent variable, and what you will keep the same.' },
      { id: 'sm-2', title: 'Fair tests and repeats', body: 'Change one factor at a time. Repeat measurements when you can. Record units. A single dramatic result is weaker than a repeated pattern.' },
      { id: 'sm-3', title: 'Conclusions', body: 'A conclusion answers the question and stays inside the evidence. If the results are mixed, say so. Do not invent readings to match a hoped-for outcome.' }
    ],
    quiz: [
      { q: 'In a fair test you should…', options: ['Change every variable at once', 'Change one independent variable and control the others', 'Skip recording units'], answer: 1 },
      { q: 'A good conclusion…', options: ['Adds results you did not measure', 'Matches the evidence, including uncertainty', 'Ignores unexpected results'], answer: 1 }
    ]
  }
, ...moneyCourses
]);
