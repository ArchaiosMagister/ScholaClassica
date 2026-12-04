import { families, latin1Units } from './banco.mjs';
import { normalizeStudy, normalizePrefix, familyExercises } from './catalog.mjs';

// El buscador devuelve familias completas, no reconstruye ni inventa étimos.
export function studyFamilies(query = '', base = 'all', { latinI = false, unit = 'all', prefix = 'all' } = {}) {
  const terms = normalizeStudy(query).split(/\s+/).filter(Boolean);
  return Object.entries(families)
    .filter(([key, family]) => {
      if (base !== 'all' && key !== base) return false;
      if (latinI && (!latin1Units[key] || (unit !== 'all' && latin1Units[key] > Number(unit)))) return false;
      const prefixes = !family.compositionLabel || family.compositionLabel === 'Preverbio'
        ? family.compounds.map(([, , value]) => normalizePrefix(value)) : [];
      if (prefix !== 'all' && !prefixes.includes(normalizePrefix(prefix))) return false;
      const exercises = familyExercises(key).flatMap(({ prompt, round }) =>
        [prompt.form, prompt.lemma, ...(round.exam ? [round.label, round.exam.year] : [])]);
      const corpus = normalizeStudy([key, family.entry, family.meaning, ...exercises,
        ...family.compounds.flat(), ...family.derivatives.flat(), ...(family.reservedCompounds ?? []).flat()].join(' '));
      return terms.every(term => /[-‐‑–—]$/u.test(term)
        ? prefixes.includes(normalizePrefix(term)) : corpus.includes(term));
    })
    .sort(([a], [b]) => a.localeCompare(b, 'la'));
}

export function familyOrigins(base, family) {
  return [
    { lemma: family.lemma ?? base, infinitive: '', prefix: '', meaning: family.meaning },
    ...family.compounds.map(([lemma, infinitive, prefix, meaning]) => ({ lemma, infinitive, prefix, meaning })),
  ].map(origin => ({
    ...origin,
    compositionLabel: family.compositionLabel ?? 'Preverbio',
    derivatives: family.derivatives.filter(([lemma]) => lemma === origin.lemma),
  }));
}
