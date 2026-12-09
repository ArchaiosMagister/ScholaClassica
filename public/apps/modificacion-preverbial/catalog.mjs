import { dossierEvidence, dossierNewRounds, dossierFamilies } from './pau-dossier.mjs';
import { archivedPauRounds } from './pau-archive.mjs';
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
  round.exam.session + (round.exam.variant === 'solapamiento' ? '-solapamiento' : round.exam.reserve ? '-reserva' : '') + (round.exam.option ? '-' + round.exam.option.toLowerCase() : '') : '';

export function sessionLabel(round) {
  if (!round.exam) return '';
  const session = round.exam.session;
  return session.charAt(0).toUpperCase() + session.slice(1) +
    (round.exam.variant === 'solapamiento' ? ' · solapamiento' : round.exam.reserve ? ' · reserva' : '') + (round.exam.option ? ' · opción ' + round.exam.option : '');
}

export function sourceOptions(round) {
  const options = round.exam?.sourceGroups?.flatMap(group => group.options) ?? round.prompts;
  return [...new Map(options.map(option => [option.form + ':' + option.base, option])).values()];
}

function filterPauRounds(items, { year = 'all', session = 'all', kind = 'all', family = 'all', query = '' } = {}) {
  const terms = normalizeStudy(query).split(/\s+/).filter(Boolean);
  return items.filter(round => {
    if ((!round.source && !round.sourceRecord) || !round.exam || !['exam', 'model'].includes(round.kind)) return false;
    if (year !== 'all' && round.exam.year !== Number(year)) return false;
    if (session !== 'all' && sessionKey(round) !== session) return false;
    if (kind !== 'all' && round.kind !== kind) return false;
    const options = sourceOptions(round);
    if (family !== 'all' && !options.some(({ base }) => base === family)) return false;
    const corpus = normalizeStudy([round.label, round.exam.region, round.exam.year,
      ...options.flatMap(prompt => [prompt.form, prompt.lemma, prompt.base, (families[prompt.base] ?? dossierFamilies[prompt.base])?.meaning]),
      ...round.prompts.flatMap(prompt => prompt.model), ...round.words].join(' '));
    return terms.every(term => corpus.includes(term));
  }).sort((a, b) => b.exam.year - a.exam.year ||
    Number(a.kind === 'model') - Number(b.kind === 'model') ||
    a.exam.session.localeCompare(b.exam.session, 'es') ||
    Number(Boolean(a.exam.reserve || a.exam.variant)) - Number(Boolean(b.exam.reserve || b.exam.variant)));
}

export function pauRounds(filters) { return filterPauRounds(rounds, filters); }
// Las 18 fichas ya presentes conservan su URL original y su solución.
// Se añade la página del dossier, sin duplicarlas ni tocar la práctica.
function withDossierEvidence(round) {
  const evidence = dossierEvidence[round.id];
  if (!evidence || !round.exam) return round;
  const sourceGroups = round.exam.sourceGroups.map((group, i) => ({
    ...group, options: group.options.map(option => {
      const match = evidence.groups[i]?.find(p => p.form === option.form);
      return match?.text ? {...option, text: match.text} : option;
    }),
  }));
  return {...round, sourceRecord: {kind: 'dossier', page: evidence.page,
    sha256: 'b1b3b640e3418096e0bdc19a197cc76fe93ae5fd2188596adcc7d59fa2d74578'}, exam: {...round.exam, sourceGroups}};
}
export function studyPauRounds(filters) {
  return filterPauRounds([...rounds, ...archivedPauRounds, ...dossierNewRounds]
    .map(withDossierEvidence), filters);
}

export function familyExercises(base) {
  return [...rounds, ...archivedPauRounds, ...dossierNewRounds].flatMap(round => sourceOptions(round).filter(prompt => prompt.base === base)
    .map(prompt => ({ round, prompt })));
}

export function availablePrefixes() {
  return [...new Set(Object.values(families)
    .filter(family => !family.compositionLabel || family.compositionLabel === 'Preverbio')
    .flatMap(family => family.compounds.map(([, , prefix]) => normalizePrefix(prefix))))]
    .sort((a, b) => a.localeCompare(b, 'la'));
}
