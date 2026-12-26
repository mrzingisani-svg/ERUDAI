const isObject = value => value !== null && typeof value === 'object' && !Array.isArray(value);
const unsafe = new Set(['__proto__', 'constructor', 'prototype']);

export function stable(value) {
  if (Array.isArray(value)) return `[${value.map(stable).join(',')}]`;
  if (isObject(value)) {
    return `{${Object.keys(value).sort().filter(key => value[key] !== undefined).map(key => `${JSON.stringify(key)}:${stable(value[key])}`).join(',')}}`;
  }
  return JSON.stringify(value) ?? 'undefined';
}

const equal = (a, b) => stable(a) === stable(b);
const clone = value => value === undefined ? undefined : structuredClone(value);
const num = value => Number.isFinite(Number(value)) ? Number(value) : 0;

function additive(path) {
  const p = path.join('.');
  return p === 'progress.xp'
    || p === 'progress.learning.tutorTurns'
    || p === 'engagement.focusSessions'
    || /^progress\.learning\.days\.[^.]+\.(xp|activities)$/.test(p)
    || /^progress\.learning\.topics\.[^.]+\.(attempts|correct)$/.test(p)
    || /^progress\.practice\.[^.]+\.(attempts|correct)$/.test(p)
    || /^progress\.learning\.modules\.[^.]+\.attempts$/.test(p)
    || /^progress\.learning\.decks\.[^.]+\.attempts$/.test(p);
}

function itemKey(item, path) {
  const p = path.join('.');
  if (p === 'progress.learning.decks' && isObject(item) && item.id != null) return `id:${item.id}`;
  if (p === 'progress.learning.exams' && isObject(item) && item.id != null) return `id:${item.id}`;
  return stable(item);
}

function timestamp(value) {
  if (!isObject(value)) return 0;
  for (const key of ['last', 'updatedAt', 'at', 'createdAt']) {
    const v = value[key];
    if (typeof v === 'number') return v;
    if (typeof v === 'string') {
      const parsed = Date.parse(v);
      if (Number.isFinite(parsed)) return parsed;
    }
  }
  return 0;
}

export function mergeProgress(base, local, remote) {
  const conflicts = [];
  const knownBase = isObject(base?.progress);
  const b = knownBase ? base : {};

  function merge(bv, lv, rv, path) {
    if (equal(lv, rv)) return clone(lv);
    if (knownBase && equal(lv, bv)) return clone(rv);
    if (knownBase && equal(rv, bv)) return clone(lv);

    const p = path.join('.');

    if (p === 'progress.learning.activeExam' && isObject(lv) && isObject(rv)) {
      if (lv.id !== rv.id) {
        conflicts.push(p);
        return clone(num(lv.deadline) >= num(rv.deadline) ? lv : rv);
      }
      const before = isObject(bv) && bv.id === lv.id && Array.isArray(bv.answers) ? bv.answers : [];
      const answers = (lv.questions || []).map((_, index) => {
        const l = lv.answers?.[index] ?? null;
        const r = rv.answers?.[index] ?? null;
        const previous = before[index] ?? null;
        if (l === r) return l;
        if (l === previous) return r;
        if (r === previous) return l;
        conflicts.push(`${p}.answers.${index}`);
        return l;
      });
      return { ...clone(lv), answers };
    }

    if (additive(path) && [lv, rv].every(v => v === undefined || typeof v === 'number')) {
      if (!knownBase) return Math.max(num(lv), num(rv));
      return Math.max(0, num(lv) + num(rv) - num(bv));
    }

    if (lv === undefined || rv === undefined) {
      // A missing value on a legacy client or a deletion concurrent with an edit:
      // preserve existing data rather than silently discarding it.
      if (!knownBase) return clone(lv === undefined ? rv : lv);
      if (bv !== undefined) {
        conflicts.push(p);
        return clone(lv === undefined ? rv : lv);
      }
      return clone(lv === undefined ? rv : lv);
    }

    if (/^progress\.learning\.reviews\.[^.]+$/.test(p) && isObject(lv) && isObject(rv)) {
      return clone(timestamp(lv) >= timestamp(rv) ? lv : rv);
    }

    if (isObject(lv) && isObject(rv)) {
      const bo = isObject(bv) ? bv : {};
      const result = {};
      const keys = new Set([...Object.keys(rv), ...Object.keys(lv)]);
      for (const key of keys) {
        if (unsafe.has(key)) continue;
        const value = merge(bo[key], lv[key], rv[key], [...path, key]);
        if (value !== undefined) result[key] = value;
      }
      return result;
    }

    if (Array.isArray(lv) && Array.isArray(rv)) {
      const ba = Array.isArray(bv) ? bv : [];
      const toMap = list => {
        const map = new Map();
        for (const item of list) map.set(itemKey(item, path), item);
        return map;
      };
      const bm = toMap(ba), lm = toMap(lv), rm = toMap(rv);
      const newestFirst = p === 'progress.learning.decks' || p === 'progress.learning.exams';
      const order = newestFirst
        ? [...lm.keys(), ...rm.keys()]
        : [...rm.keys(), ...lm.keys()];
      const result = [];
      for (const key of new Set(order)) {
        const inL = lm.has(key), inR = rm.has(key), inB = bm.has(key);
        let value;
        if (inL && inR) {
          value = merge(bm.get(key), lm.get(key), rm.get(key), [...path, key.replace(/^id:/, '')]);
        } else if (inL) {
          if (knownBase && inB && equal(lm.get(key), bm.get(key))) continue;
          if (knownBase && inB) conflicts.push(`${p}.${key}`);
          value = clone(lm.get(key));
        } else {
          if (knownBase && inB && equal(rm.get(key), bm.get(key))) continue;
          if (knownBase && inB) conflicts.push(`${p}.${key}`);
          value = clone(rm.get(key));
        }
        result.push(value);
      }
      if (p === 'progress.events') {
        return result.sort((x, y) => String(x?.at || '').localeCompare(String(y?.at || ''))).slice(-80);
      }
      if (p === 'progress.learning.exams') return result.slice(0, 20);
      return result;
    }

    if (/^progress\.learning\.reviews\.[^.]+$/.test(p)) {
      return clone(timestamp(lv) >= timestamp(rv) ? lv : rv);
    }
    if (/^progress\.learning\.topics\.[^.]+\.recent$/.test(p)) {
      return clone(lv);
    }
    if (p === 'progress.lastRoute' || p === 'progress.lastCourseId') return clone(lv);
    if (/\.(best|stars)$/.test(p) && typeof lv === 'number' && typeof rv === 'number') return Math.max(lv, rv);
    if (/^progress\.learning\.modules\.[^.]+\.completed$/.test(p)) return Boolean(lv || rv);
    if (/^progress\.learning\.days\.[^.]+\.goalMet$/.test(p)) return Boolean(lv || rv);
    if (p === 'engagement.lastFocusAt' || /\.(updatedAt|last)$/.test(p)) {
      return clone(lv >= rv ? lv : rv);
    }

    conflicts.push(p);
    return clone(lv);
  }

  const merged = merge(
    { progress: b.progress, engagement: b.engagement },
    { progress: local.progress || {}, engagement: local.engagement || {} },
    { progress: remote.progress || {}, engagement: remote.engagement || {} },
    []
  );

  // Remove review records belonging to study sets that were deleted.
  const learning = merged.progress?.learning;
  if (isObject(learning) && Array.isArray(learning.decks)) {
    if (isObject(learning.activeExam) && Array.isArray(learning.exams)
        && learning.exams.some(exam => exam?.id === learning.activeExam.id)) {
      delete learning.activeExam;
    }
    const ids = new Set(learning.decks.map(deck => deck?.id));
    const previouslyKnown = new Set([
      ...(b.progress?.learning?.decks || []),
      ...(local.progress?.learning?.decks || []),
      ...(remote.progress?.learning?.decks || [])
    ].map(deck => deck?.id));
    for (const key of Object.keys(learning.reviews || {})) {
      const match = key.match(/^deck:([^:]+):/);
      if (match && previouslyKnown.has(match[1]) && !ids.has(match[1])) delete learning.reviews[key];
    }
    for (const key of Object.keys(learning.topics || {})) {
      if (key.startsWith('deck:')) {
        const id = key.slice(5);
        if (previouslyKnown.has(id) && !ids.has(id)) delete learning.topics[key];
      }
    }
  }
  return { ...merged, conflicts: [...new Set(conflicts)] };
}
