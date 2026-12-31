import { safeEval } from '../shared/safe-eval.js';
import { cleanLearnerText } from '../shared/validation.js';
import { dictionary } from '../data/knowledge.js';
import { encyclopedia } from '../data/knowledge.js';
import { searchWikipedia, fetchWikipediaSummary } from './wikipedia.js';
import { createAiService } from './ai-service.js';
import { canUseNetwork } from './lite.js';

const UNITS = {
  length: { m: 1, km: 1000, cm: 0.01, mm: 0.001, mile: 1609.344 },
  mass: { kg: 1, g: 0.001, mg: 0.000001, ton: 1000 },
  time: { s: 1, min: 60, h: 3600 }
};

function parseLinear(input) {
  const text = input.replace(/\s+/g, '').toLowerCase().replaceAll('−', '-');
  const match = text.match(/^([+-]?\d*\.?\d*)x([+-]\d*\.?\d+)?=([+-]?\d*\.?\d+)$/);
  if (!match) return null;
  const a = match[1] === '' || match[1] === '+' ? 1 : match[1] === '-' ? -1 : Number(match[1]);
  const b = match[2] ? Number(match[2]) : 0;
  const c = Number(match[3]);
  if (!a) return { kind: 'linear', text: 'This is not a linear equation in one unknown because the coefficient of x is 0.' };
  const x = (c - b) / a;
  return { kind: 'linear', text: `x = ${Number(x.toPrecision(10))}` };
}

function parseQuadratic(input) {
  const text = input.replace(/\s+/g, '').toLowerCase().replaceAll('−', '-').replaceAll('²', '^2');
  const match = text.match(/^([+-]?\d*\.?\d*)x\^2(([+-]\d*\.?\d*)x)?(([+-]\d*\.?\d+))?=0$/);
  if (!match) return null;
  const aRaw = match[1];
  const a = aRaw === '' || aRaw === '+' ? 1 : aRaw === '-' ? -1 : Number(aRaw);
  const bRaw = match[3];
  const b = !match[2] ? 0 : (bRaw === '+' || bRaw === '' || bRaw == null ? 1 : bRaw === '-' ? -1 : Number(bRaw));
  const c = match[5] ? Number(match[5]) : 0;
  if (!a) return { kind: 'quadratic', text: 'a cannot be 0 in a quadratic equation.' };
  const disc = b * b - 4 * a * c;
  if (disc > 0) {
    const root = Math.sqrt(disc);
    const x1 = (-b + root) / (2 * a);
    const x2 = (-b - root) / (2 * a);
    return { kind: 'quadratic', text: `Δ = ${disc}. Two real roots: x = ${Number(x1.toPrecision(10))} or x = ${Number(x2.toPrecision(10))}.` };
  }
  if (disc === 0) {
    const x = -b / (2 * a);
    return { kind: 'quadratic', text: `Δ = 0. One real root: x = ${Number(x.toPrecision(10))}.` };
  }
  return { kind: 'quadratic', text: `Δ = ${disc}. There are no real roots.` };
}

export function convertUnits(value, from, to, kind) {
  const amount = Number(value);
  if (!Number.isFinite(amount)) throw new Error('Enter a numeric value.');
  if (kind === 'temperature') {
    const fromUnit = from.toLowerCase();
    const toUnit = to.toLowerCase();
    let celsius = amount;
    if (fromUnit === 'f') celsius = (amount - 32) * 5 / 9;
    if (fromUnit === 'k') celsius = amount - 273.15;
    if (!['c', 'f', 'k'].includes(fromUnit) || !['c', 'f', 'k'].includes(toUnit)) throw new Error('Use C, F or K.');
    let result = celsius;
    if (toUnit === 'f') result = celsius * 9 / 5 + 32;
    if (toUnit === 'k') result = celsius + 273.15;
    return Number(result.toPrecision(8));
  }
  const table = UNITS[kind];
  if (!table || !(from in table) || !(to in table)) throw new Error('Choose supported units.');
  return Number(((amount * table[from]) / table[to]).toPrecision(8));
}

export function describeStats(raw) {
  const values = String(raw).split(/[\s,;]+/).filter(Boolean).map(Number);
  if (!values.length || values.some(value => !Number.isFinite(value))) throw new Error('Enter numbers separated by spaces or commas.');
  const sorted = [...values].sort((a, b) => a - b);
  const sum = values.reduce((total, value) => total + value, 0);
  const mean = sum / values.length;
  const mid = Math.floor(sorted.length / 2);
  const median = sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
  const variance = values.reduce((total, value) => total + (value - mean) ** 2, 0) / values.length;
  return {
    count: values.length,
    min: sorted[0],
    max: sorted[sorted.length - 1],
    mean: Number(mean.toPrecision(8)),
    median: Number(median.toPrecision(8)),
    stdev: Number(Math.sqrt(variance).toPrecision(8))
  };
}

function lookupDictionary(query) {
  const needle = query.toLowerCase().replace(/^(?:define|meaning of|what is|what are)\s+/i,'').replace(/[?!.]+$/,'').trim();
  return dictionary.find(entry => entry.term.toLowerCase() === needle) || null;
}

function lookupKb(query) {
  const needle = query.toLowerCase();
  return encyclopedia.find(entry => needle.includes(entry.title.toLowerCase()) || entry.title.toLowerCase().includes(needle)) || null;
}

export async function askTutor(question, { signal, mode = 'explain', onChunk } = {}) {
  const query = cleanLearnerText(question, 240);
  if (!query) return { title: 'Tutor AI', body: 'Type a question, an equation, or a unit conversion.', source: 'local' };
  if (mode === 'hint') {
    try {
      const live = await createAiService().ask(query, { signal, live: canUseNetwork(), mode: 'hint', onChunk });
      return {
        title: live.mode === 'live' ? `Hint · ${live.modelName || live.provider || 'Tutor AI'}` : 'Lite Tutor AI',
        body: live.answer,
        source: live.mode === 'live' ? (live.fallbackUsed ? 'live-ai (fallback)' : 'live-ai') : 'lite',
        modelName: live.modelName || '',
        fallbackUsed: Boolean(live.fallbackUsed)
      };
    } catch (error) {
      const groqBlocked = /Groq cannot answer/.test(error.message || '');
      const grokBlocked = /Grok cannot answer/.test(error.message || '');
      const chatgptBlocked = /ChatGPT cannot answer/.test(error.message || '');
      const geminiBlocked = /Gemini cannot answer/.test(error.message || '');
      const tregBlocked = /Treg Web Research cannot answer/.test(error.message || '');
      return {
        title: groqBlocked ? 'Groq unavailable' : grokBlocked ? 'Grok unavailable' : chatgptBlocked ? 'ChatGPT unavailable' : geminiBlocked ? 'Gemini unavailable' : tregBlocked ? 'Treg unavailable' : 'Tutor AI',
        body: error.message || 'Tutor AI could not answer just now.',
        source: groqBlocked ? 'groq-unavailable' : grokBlocked ? 'grok-unavailable' : chatgptBlocked ? 'chatgpt-unavailable' : geminiBlocked ? 'gemini-unavailable' : tregBlocked ? 'treg-unavailable' : 'local'
      };
    }
  }

  try {
    const value = safeEval(query);
    return { title: 'Calculator', body: `${query} = ${Number(value.toPrecision(10))}`, source: 'safeEval' };
  } catch {
    // Continue to the other local tools.
  }

  const linear = parseLinear(query);
  if (linear) return { title: 'Linear solver', body: linear.text, source: 'solver' };
  const quadratic = parseQuadratic(query);
  if (quadratic) return { title: 'Quadratic solver', body: quadratic.text, source: 'solver' };

  const conversion = query.match(/convert\s+(-?\d*\.?\d+)\s*([a-z]+)\s+to\s+([a-z]+)/i);
  if (conversion) {
    const [, amount, from, to] = conversion;
    const kind = ['c', 'f', 'k'].includes(from.toLowerCase()) ? 'temperature'
      : UNITS.length[from] ? 'length'
      : UNITS.mass[from] ? 'mass'
      : UNITS.time[from] ? 'time' : '';
    if (!kind) return { title: 'Unit converter', body: 'Supported units: m, km, cm, mm, mile, kg, g, mg, ton, s, min, h, C, F, K.', source: 'converter' };
    const result = convertUnits(amount, from, to, kind);
    return { title: 'Unit converter', body: `${amount} ${from} = ${result} ${to}`, source: 'converter' };
  }

  if (/^(mean|stats|statistics)\b/i.test(query)) {
    const stats = describeStats(query.replace(/^(mean|stats|statistics)\b/i, ''));
    return { title: 'Statistics', body: `n = ${stats.count}, mean = ${stats.mean}, median = ${stats.median}, min = ${stats.min}, max = ${stats.max}, population SD = ${stats.stdev}.`, source: 'stats' };
  }

  const dict = lookupDictionary(query);
  if (dict && /defin|meaning|what is|dictionary/i.test(query)) {
    return { title: dict.term, body: dict.definition, source: 'dictionary' };
  }

  const kb = /^(?:define|meaning of|what is|what are)\s+(.+?)[?!.]?$/i.test(query) ? lookupKb(query.replace(/^(?:define|meaning of|what is|what are)\s+/i,'').replace(/[?!.]+$/,'')) : null;
  if (kb && kb.title.toLowerCase() === query.replace(/^(?:define|meaning of|what is|what are)\s+/i,'').replace(/[?!.]+$/,'').trim().toLowerCase()) return { title: kb.title, body: `${kb.summary} ${kb.body}`, source: 'kb' };

  const wantsWiki = /\b(?:wikipedia|wiki)\b/i.test(query);
  const looksLikeTopic = /^[a-z][a-z\s'-]{2,60}$/i.test(query) && query.split(' ').length <= 5;
  if (wantsWiki && canUseNetwork()) {
    const topic = query.replace(/wikipedia|wiki/ig, '').trim() || query;
    try {
      const results = await searchWikipedia(topic, { signal });
      const match = results.find(page => {
        const title = page.title.toLowerCase();
        const needle = topic.toLowerCase();
        return title.includes(needle) || needle.includes(title);
      });
      if (match) {
        const summary = await fetchWikipediaSummary(match.title, { signal });
        return { title: summary.title, body: summary.extract, source: 'wikipedia', url: summary.url, thumbnail: summary.thumbnail || '' };
      }
      if (wantsWiki) return { title: 'Wikipedia', body: 'No close Wikipedia title matched that search.', source: 'wikipedia' };
    } catch (error) {
      if (wantsWiki) return { title: 'Wikipedia', body: error.message, source: 'error' };
    }
  }

  try {
    const live = await createAiService().ask(query, { signal, live: canUseNetwork(), mode, onChunk });
    return {
      title: live.mode === 'live' ? (live.modelName || 'Tutor AI') : 'Lite Tutor AI',
      body: live.answer,
      source: live.mode === 'live' ? (live.fallbackUsed ? 'live-ai · fallback' : 'live-ai') : 'lite',
      modelName: live.modelName || '',
      fallbackUsed: Boolean(live.fallbackUsed)
    };
  } catch (error) {
    const groqBlocked = /Groq cannot answer/.test(error.message || '');
    const grokBlocked = /Grok cannot answer/.test(error.message || '');
    const chatgptBlocked = /ChatGPT cannot answer/.test(error.message || '');
    const geminiBlocked = /Gemini cannot answer/.test(error.message || '');
    const tregBlocked = /Treg Web Research cannot answer/.test(error.message || '');
    const blocked = groqBlocked || grokBlocked || chatgptBlocked || geminiBlocked || tregBlocked;
    return {
      title: groqBlocked ? 'Groq unavailable' : grokBlocked ? 'Grok unavailable' : chatgptBlocked ? 'ChatGPT unavailable' : geminiBlocked ? 'Gemini unavailable' : tregBlocked ? 'Treg unavailable' : 'Tutor AI',
      body: blocked
        ? error.message
        : `${error.message} You can still use an equation, convert 2 km to m, stats 4 8 8 10, a known term, or wikipedia followed by a topic.`,
      source: groqBlocked ? 'groq-unavailable' : grokBlocked ? 'grok-unavailable' : chatgptBlocked ? 'chatgpt-unavailable' : geminiBlocked ? 'gemini-unavailable' : tregBlocked ? 'treg-unavailable' : 'local'
    };
  }
}

export { safeEval };

export async function askLocalExplanation(question) {
  const query = cleanLearnerText(question, 240);
  try {
    const value = safeEval(query);
    return `${query} = ${Number(value.toPrecision(10))}`;
  } catch {
    // Continue with saved solvers.
  }
  const linear = parseLinear(query);
  if (linear) return linear.text;
  const quadratic = parseQuadratic(query);
  if (quadratic) return quadratic.text;
  const dict = lookupDictionary(query);
  if (dict) return `${dict.term}: ${dict.definition}`;
  const kb = lookupKb(query);
  if (kb) return `${kb.summary} ${kb.body}`;
  return '';
}
