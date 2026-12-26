const STOP = new Set(('a an the and or but if of to in on at by for from with as is are was were be been being it its this that these those into than then there their they them we you your our can could may might will would should do does did has have had not no also each other such when where which who what how why about through during between both more most some any all one two use used using').split(' '));

export const MAX_SOURCE = 6000;

function hash(value) {
  let h = 2166136261;
  for (let i = 0; i < value.length; i += 1) {
    h ^= value.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function cleanWord(word) {
  return word.replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, '');
}

function keywords(sentence) {
  return sentence.split(/\s+/).map(cleanWord).filter(word =>
    word.length >= 4 && !STOP.has(word.toLowerCase()) && /\p{L}/u.test(word));
}

export function splitSentences(source) {
  const lines = String(source ?? '').replace(/\r/g, '').split(/\n+/);
  const sentences = [];
  for (const line of lines) {
    const cleaned = line.replace(/^\s*(?:[-*•]|\d+[.)])\s+/, '').replace(/\s+/g, ' ').trim();
    if (!cleaned) continue;
    for (const part of cleaned.split(/(?<=[.!?])\s+(?=[\p{Lu}\p{N}"“(])/u)) {
      const sentence = part.trim();
      if (sentence.length >= 12) sentences.push(sentence.slice(0, 500));
    }
  }
  return [...new Set(sentences)];
}

function definition(sentence) {
  if (/^(if|when|while|although|because|for|after|before|to|in|on)\b/i.test(sentence)) return null;
  const match = sentence.match(/^(.{2,70}?)\s+(is|are|was|were|means|refers to|consists of|contains|produces|stores|measures|describes|causes)\s+(.{5,})$/i);
  if (match) return { term: match[1].trim(), relation: match[2], detail: match[3].replace(/[.]$/, '').trim() };
  const colon = sentence.match(/^([^:]{2,60}):\s*(.{5,})$/);
  if (colon) return { term: colon[1].trim(), relation: ':', detail: colon[2].trim() };
  return null;
}

function blank(sentence, word) {
  const index = sentence.indexOf(word);
  if (index < 0) return sentence;
  return `${sentence.slice(0, index)}_____${sentence.slice(index + word.length)}`;
}

function rotate(items, amount) {
  if (!items.length) return items;
  const offset = amount % items.length;
  return [...items.slice(offset), ...items.slice(0, offset)];
}

export function generateLocal(source, { limit = 6 } = {}) {
  const sentences = splitSentences(String(source ?? '').slice(0, MAX_SOURCE));
  if (!sentences.length) throw new Error('Add at least one complete sentence or note to create a study set.');

  const frequency = new Map();
  for (const sentence of sentences) {
    for (const word of keywords(sentence)) {
      const key = word.toLowerCase();
      frequency.set(key, (frequency.get(key) || 0) + 1);
    }
  }
  const score = sentence => keywords(sentence).reduce((sum, word) => sum + (frequency.get(word.toLowerCase()) || 0), 0)
    / Math.sqrt(Math.max(1, sentence.split(/\s+/).length));
  const summary = sentences
    .map((sentence, index) => ({ sentence, index, score: score(sentence) + (index === 0 ? 1 : 0) }))
    .sort((a, b) => b.score - a.score)
    .slice(0, 3)
    .sort((a, b) => a.index - b.index)
    .map(item => item.sentence);

  const vocabulary = [];
  const seen = new Set();
  for (const sentence of sentences) {
    for (const word of keywords(sentence)) {
      if (!seen.has(word.toLowerCase())) {
        seen.add(word.toLowerCase());
        vocabulary.push(word);
      }
    }
  }

  const cards = [];
  const quiz = [];
  const selected = sentences.slice(0, limit);
  const usedKeys = new Set();
  selected.forEach((sentence, index) => {
    const def = definition(sentence);
    const words = keywords(sentence);
    const ranked = [...words].sort((a, b) => {
      const weight = word => (usedKeys.has(word.toLowerCase()) ? -10 : 0)
        + Math.min(frequency.get(word.toLowerCase()) || 0, 3) + Math.min(word.length, 12) / 4;
      return weight(b) - weight(a);
    });
    const key = ranked[0] || '';
    if (key) usedKeys.add(key.toLowerCase());
    if (def) {
      const separator = def.relation === ':' ? ':' : ` ${def.relation}`;
      cards.push({ front: `Complete the sentence: ${def.term}${separator} _____`, back: sentence });
    } else if (key) {
      cards.push({ front: `Complete the sentence: ${blank(sentence, key)}`, back: sentence });
    } else {
      cards.push({ front: `Recall this point from your notes (${index + 1}).`, back: sentence });
    }

    if (key) {
      const distractors = rotate(vocabulary, hash(sentence) % Math.max(1, vocabulary.length))
        .filter(word => word.toLowerCase() !== key.toLowerCase())
        .slice(0, 3);
      if (distractors.length >= 1) {
        const options = [key, ...distractors];
        const position = hash(`${sentence}:${index}`) % options.length;
        [options[0], options[position]] = [options[position], options[0]];
        quiz.push({
          q: `Complete the sentence: ${blank(sentence, key)}`,
          options,
          answer: position,
          explanation: sentence
        });
        return;
      }
    }
    // Very short notes may not contain enough distinct words for distractors.
    const other = sentences.find(item => item !== sentence);
    const statement = index % 2 === 1 && other ? other : sentence;
    const isTrue = index % 2 === 0 || !other;
    const altered = isTrue ? statement : statement.replace(/\b(is|are|was|were|can|will)\b/i, match => `${match} not`);
    if (isTrue || altered !== statement) {
      quiz.push({
        q: `According to your notes, is this statement correct? ${altered}`,
        options: ['True', 'False'],
        answer: isTrue ? 0 : 1,
        explanation: statement
      });
    } else {
      quiz.push({
        q: `According to your notes, is this statement correct? ${sentence}`,
        options: ['True', 'False'],
        answer: 0,
        explanation: sentence
      });
    }
  });

  const diagram = sentences.slice(0, 5).map((sentence, index) => {
    const def = definition(sentence);
    let label = def && def.term.length <= 60 ? def.term : '';
    if (!label) {
      const conditional = sentence.match(/^(?:if|when)\s+(.{3,70}?),\s*/i);
      if (conditional) label = conditional[1].charAt(0).toUpperCase() + conditional[1].slice(1);
      else {
        const words = keywords(sentence);
        const unique = words.filter((word, i) => words.findIndex(other => other.toLowerCase() === word.toLowerCase()) === i);
        label = unique.slice(0, 3).join(' · ') || `Point ${index + 1}`;
      }
    }
    return { label, detail: sentence.length > 160 ? `${sentence.slice(0, 157)}…` : sentence };
  });

  return { summary, flashcards: cards, quiz, diagram };
}
