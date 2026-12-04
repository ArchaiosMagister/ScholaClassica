import { families, rounds, latin1Units } from './banco.mjs';

export const normalizeStudy = value => String(value ?? '').normalize('NFD')
  .replace(/\p{M}/gu, '').toLowerCase().trim();
export const normalizePrefix = value => normalizeStudy(value).replace(/[-‐‑–—]+$/u, '');

export function eligibleRounds({ latinI = false, unit = 'all', family = 'all' } = {}) {
  return rounds.filter(round => {
    if (latinI && (round.kind !== 'practice' || !round.prompts.every(({ base }) =>
      latin1Units[base] && (unit === 'all' || latin1Units[base] <= Number(unit))))) return false;
    return family === 'all' || round.prompts.some(({ base }) => base === family);
  });
}

export function groupRounds(items) {
  return [
    ['exam', 'Exámenes PAU'],
    ['model', 'Modelos PAU'],
    ['practice', 'Práctica por familias'],
  ].map(([kind, label]) => ({ kind, label, rounds: items.filter(round => round.kind === kind) }))
    .filter(group => group.rounds.length);
}

export const sessionKey = round => round.exam ?
  round.exam.session + (round.exam.reserve ? '-reserva' : '') : '';

export function sessionLabel(round) {
  if (!round.exam) return '';
  const session = round.exam.session;
  return session.charAt(0).toUpperCase() + session.slice(1) + (round.exam.reserve ? ' · reserva' : '');
}

export function pauRounds({ year = 'all', session = 'all', kind = 'all', family = 'all', query = '' } = {}) {
  const terms = normalizeStudy(query).split(/\s+/).filter(Boolean);
  return rounds.filter(round => {
    if (!round.source || !round.exam || !['exam', 'model'].includes(round.kind)) return false;
    if (year !== 'all' && round.exam.year !== Number(year)) return false;
    if (session !== 'all' && sessionKey(round) !== session) return false;
    if (kind !== 'all' && round.kind !== kind) return false;
    if (family !== 'all' && !round.prompts.some(({ base }) => base === family)) return false;
    const corpus = normalizeStudy([round.label, round.exam.region, round.exam.year,
      ...round.prompts.flatMap(prompt => [prompt.form, prompt.lemma, prompt.base, ...prompt.model,
        families[prompt.base].meaning]), ...round.words].join(' '));
    return terms.every(term => corpus.includes(term));
  });
}

export function familyExercises(base) {
  return rounds.flatMap(round => round.prompts.filter(prompt => prompt.base === base)
    .map(prompt => ({ round, prompt })));
}

export function availablePrefixes() {
  return [...new Set(Object.values(families)
    .filter(family => !family.compositionLabel || family.compositionLabel === 'Preverbio')
    .flatMap(family => family.compounds.map(([, , prefix]) => normalizePrefix(prefix))))]
    .sort((a, b) => a.localeCompare(b, 'la'));
}
