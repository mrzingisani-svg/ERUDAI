// Well-known attributed lines only. Each quote is copied from a named source.
export const studyQuotes = Object.freeze([
  {
    text: 'Education is the most powerful weapon we can use to change the world.',
    author: 'Nelson Mandela',
    source: 'Address at the launch of Mindset Network, Johannesburg, 16 July 2003',
    url: 'http://www.mandela.gov.za/mandela_speeches/2003/030716_mindset.htm'
  },
  {
    text: 'The function of education, therefore, is to teach one to think intensively and to think critically.',
    author: 'Martin Luther King Jr.',
    source: '“The Purpose of Education”, Maroon Tiger, January–February 1947',
    url: 'https://kinginstitute.stanford.edu/king-papers/documents/purpose-education'
  },
  {
    text: 'Intelligence plus character—that is the goal of true education.',
    author: 'Martin Luther King Jr.',
    source: '“The Purpose of Education”, Maroon Tiger, January–February 1947',
    url: 'https://kinginstitute.stanford.edu/king-papers/documents/purpose-education'
  },
  {
    text: 'Learning without thought is labor lost; thought without learning is perilous.',
    author: 'Confucius',
    source: 'Analects 2.15, James Legge translation, The Chinese Classics, vol. 1 (1861)',
    url: 'https://www.analects.net/analects/2/15/'
  },
  {
    text: 'When you know a thing, to hold that you know it; and when you do not know a thing, to allow that you do not know it — this is knowledge.',
    author: 'Confucius',
    source: 'Analects 2.17, James Legge translation',
    url: 'https://en.wikiquote.org/wiki/Confucius'
  },
  {
    text: 'The important thing is not to stop questioning.',
    author: 'Albert Einstein',
    source: 'William Miller, “Old Man’s Advice to Youth: Never Lose a Holy Curiosity”, LIFE, 2 May 1955',
    url: 'https://quoteinvestigator.com/2024/10/17/curiosity-reason/'
  }
]);

export function quoteForDay(date = new Date()) {
  const start = Date.UTC(date.getFullYear(), 0, 0);
  const day = Math.floor((Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) - start) / 86_400_000);
  return studyQuotes[Math.abs(day) % studyQuotes.length];
}
