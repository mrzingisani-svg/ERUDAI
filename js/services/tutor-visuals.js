import { quizArt } from '../data/quiz-art.js';
import { studyModules } from '../data/modules.js';
import { isLiteMode } from './lite.js';

const EXTRA_ART = Object.freeze({
  linear: `<svg viewBox="0 0 320 160" role="img" aria-label="A balanced equation with the same operation on both sides"><rect width="320" height="160" rx="16" fill="#f2f2f2"/><rect x="28" y="52" width="110" height="56" rx="10" fill="#111"/><rect x="182" y="52" width="110" height="56" rx="10" fill="#111"/><text x="52" y="86" fill="#fff" font-size="18">3x + 4</text><text x="214" y="86" fill="#fff" font-size="18">19</text><text x="148" y="88" fill="#111" font-size="22">=</text><text x="86" y="136" fill="#111" font-size="13">same on both sides</text></svg>`,
  dna: `<svg viewBox="0 0 320 160" role="img" aria-label="A DNA double helix with paired bases"><rect width="320" height="160" rx="16" fill="#f2f2f2"/><path d="M70 24c40 28 40 84 0 112M250 24c-40 28-40 84 0 112" fill="none" stroke="#111" stroke-width="4"/><path d="M92 46h136M86 80h148M92 114h136" stroke="#111" stroke-width="3"/><text x="128" y="42" fill="#111" font-size="12">A—T</text><text x="128" y="76" fill="#111" font-size="12">C—G</text><text x="128" y="110" fill="#111" font-size="12">T—A</text></svg>`,
  demand: `<svg viewBox="0 0 320 160" role="img" aria-label="Demand and supply curves crossing at equilibrium"><rect width="320" height="160" rx="16" fill="#f2f2f2"/><path d="M36 20v116h250" fill="none" stroke="#cfcfcf" stroke-width="2"/><path d="M56 36 L250 124" fill="none" stroke="#111" stroke-width="4"/><path d="M56 124 L250 36" fill="none" stroke="#111" stroke-width="4" stroke-dasharray="8 6"/><circle cx="153" cy="80" r="6" fill="#111"/><text x="248" y="28" fill="#111" font-size="12">S</text><text x="248" y="140" fill="#111" font-size="12">D</text></svg>`,
  accounting: `<svg viewBox="0 0 320 160" role="img" aria-label="The accounting equation Assets equals Equity plus Liabilities"><rect width="320" height="160" rx="16" fill="#f2f2f2"/><rect x="18" y="48" width="84" height="64" rx="10" fill="#111"/><rect x="118" y="48" width="84" height="64" rx="10" fill="#2a2a2a"/><rect x="218" y="48" width="84" height="64" rx="10" fill="#111"/><text x="32" y="86" fill="#fff" font-size="13">Assets</text><text x="136" y="86" fill="#fff" font-size="13">Equity</text><text x="226" y="86" fill="#fff" font-size="12">Liabilities</text><text x="104" y="88" fill="#111" font-size="18">=</text><text x="204" y="88" fill="#111" font-size="18">+</text></svg>`
});

const ART_RULES = [
  { id: 'photosynthesis', art: 'photosynthesis', title: 'Photosynthesis diagram', pattern: /photosynth|chlorophyll|calvin|glucose from light/i },
  { id: 'newton', art: 'newton', title: 'Force, mass and acceleration', pattern: /newton|f\s*=\s*m\s*a|net force|acceleration/i },
  { id: 'circuit', art: 'circuit', title: 'Series circuit', pattern: /circuit|ohm|voltage|resistance|current|v\s*=\s*i\s*r/i },
  { id: 'quadratic', art: 'quadratic', title: 'Quadratic graph', pattern: /quadratic|discriminant|parabola|x\^2|x²/i },
  { id: 'function', art: 'function', title: 'Function machine', pattern: /function|gradient|y\s*=\s*mx|f\(x\)/i },
  { id: 'linear', art: 'linear', title: 'Balanced equation', pattern: /linear equation|both sides|solve\s+[0-9x]|[0-9]*x\s*[+\-−]/i },
  { id: 'dna', art: 'dna', title: 'DNA base pairs', pattern: /\bdna\b|double helix|nucleotide|adenine|thymine/i },
  { id: 'demand', art: 'demand', title: 'Demand and supply', pattern: /demand|supply|equilibrium|market price/i },
  { id: 'accounting', art: 'accounting', title: 'Accounting equation', pattern: /accounting equation|assets|liabilit|equity/i }
];

function haystack(question, answer) {
  return `${question || ''} ${answer || ''}`.toLowerCase();
}

function artMarkup(id) {
  return quizArt[id] || EXTRA_ART[id] || '';
}

function moduleDiagram(text) {
  return studyModules.find(item => {
    const title = item.title.toLowerCase();
    return text.includes(title) || title.split(/\s+/).some(word => word.length > 5 && text.includes(word));
  }) || null;
}

export function findTutorVisual(question, answer = '') {
  const text = String(question || '').toLowerCase();
  const explicit = /\b(?:diagram|graph|plot|visuali[sz]e|illustrate|draw|equation)\b/i.test(text) || /^(?:explain|what is|what are)\s+(?:photosynthesis|newton.s second law|dna|supply and demand|quadratic equations|linear equations)\b/i.test(text) || /^[\d\s.x²^+\-−*/=()]+$/i.test(text) && /[=]/.test(text);
  if (!explicit) return null;
  if (!text.trim()) return null;
  const rule = ART_RULES.find(item => item.pattern.test(text));
  if (rule) {
    const svg = artMarkup(rule.art);
    if (svg) {
      return {
        kind: 'svg',
        id: rule.id,
        title: rule.title,
        svg,
        note: 'Study diagram from this app. Curriculum alignment has not been independently verified.'
      };
    }
  }
  const module = null;
  if (module?.diagram?.length) {
    return {
      kind: 'diagram',
      id: module.id,
      title: module.title,
      nodes: module.diagram,
      note: 'Lesson diagram from this app. Curriculum alignment has not been independently verified.'
    };
  }
  return null;
}

export function wikipediaVisual(result) {
  if (!result || isLiteMode()) return null;
  const src = typeof result.thumbnail === 'string' ? result.thumbnail : '';
  if (!/^https:\/\/upload\.wikimedia\.org\//.test(src)) return null;
  return {
    kind: 'image',
    id: 'wikipedia',
    title: result.title || 'Wikipedia picture',
    src,
    note: 'Picture from Wikipedia. Check important claims in your notes or textbook.'
  };
}

export function visualForAnswer({ question, answer, source, thumbnail, title } = {}) {
  if (source === 'wikipedia') {
    return wikipediaVisual({ title, thumbnail });
  }
  if (/unavailable|error/i.test(source || '')) return null;
  return findTutorVisual(question, answer);
}
