// Original MANCI AI study reminders. These are not official curriculum quotations.
export const studyQuotes = Object.freeze([
  'Try the question before you look at the answer.',
  'A short daily review beats a last-minute rush.',
  'Write what you remember, then check your notes.',
  'One clear step is enough to start.',
  'Mistakes show the next thing to practise.',
  'Explain the idea in your own words.',
  'Rest is part of remembering.',
  'Ask for a hint, then try again.',
  'Small sessions add up over a week.',
  'Check the units before you calculate.'
]);

export function quoteForDay(date = new Date()) {
  const start = Date.UTC(date.getFullYear(), 0, 0);
  const day = Math.floor((Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) - start) / 86_400_000);
  return studyQuotes[Math.abs(day) % studyQuotes.length];
}
