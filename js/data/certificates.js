import { courses } from './courses.js';
import { studyModules } from './modules.js';

export const CERTIFICATE_NOTICE = 'This is a MANCI AI completion certificate. It is not an official school, exam or industry certificate.';

const courseItems = course => [
  ...course.lessons.map(lesson => ({
    type: 'lesson', id: lesson.id, title: lesson.title,
    href: `#/academy?course=${encodeURIComponent(course.id)}`
  })),
  {
    type: 'quiz', id: course.id, title: 'Pass the course quiz',
    href: `#/academy?course=${encodeURIComponent(course.id)}`
  }
];

const moduleItems = ids => ids.map(id => {
  const module = studyModules.find(item => item.id === id);
  return { type: 'module', id, title: module.title, href: `#/study?module=${encodeURIComponent(id)}` };
});

export const certificatePrograms = Object.freeze([
  ...courses.map(course => ({
    id: `course-${course.id}`, kind: 'Course', title: course.title, items: courseItems(course)
  })),
  {
    id: 'path-mathematics', kind: 'Learning path', title: 'Grade 12 Mathematics',
    items: moduleItems(['linear-equations', 'quadratic-equations', 'sequences-series'])
  },
  {
    id: 'path-physical-sciences', kind: 'Learning path', title: 'Grade 12 Physics / Science',
    items: moduleItems(['newtons-laws', 'electric-circuits', 'momentum-impulse'])
  },
  {
    id: 'path-life-sciences', kind: 'Learning path', title: 'Grade 12 Science',
    items: moduleItems(['photosynthesis-module', 'dna-module'])
  },
  {
    id: 'path-commerce', kind: 'Learning path', title: 'Grade 12 Mathematical Literacy',
    items: moduleItems(['math-lit-budgets'])
  },
  {
    id: 'path-english-fal', kind: 'Learning path', title: 'Grade 12 English and Afrikaans FAL',
    items: moduleItems(['english-paper1', 'fal-exam'])
  },
  {
    id: 'path-study-skills', kind: 'Learning path', title: 'Independent learning skills',
    items: [...courseItems(courses.find(course => course.id === 'study-skills')), ...moduleItems(['study-module'])]
  }
]);

const obj = value => value && typeof value === 'object' && !Array.isArray(value) ? value : {};

export function programProgress(program, value) {
  const progress = obj(value);
  const lessons = obj(progress.lessons);
  const quizzes = obj(progress.quizzes);
  const modules = obj(obj(progress.learning).modules);
  const items = program.items.map(item => ({
    ...item,
    done: item.type === 'lesson' ? Boolean(lessons[item.id])
      : item.type === 'quiz' ? quizzes[item.id]?.passed === true
        : modules[item.id]?.completed === true
  }));
  const completed = items.filter(item => item.done).length;
  return { items, completed, total: items.length, eligible: completed === items.length };
}
