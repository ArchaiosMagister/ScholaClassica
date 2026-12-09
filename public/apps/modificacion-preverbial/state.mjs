import { families, rounds } from './banco.mjs';
import { availablePrefixes, normalizePrefix, studyPauRounds, sessionKey } from './catalog.mjs';

const defaults = Object.freeze({ subject: 'lat2', unit: 'all', family: 'all', prefix: 'all',
  q: '', view: 'familias', year: 'all', session: 'all', kind: 'all', round: '' });

export function readState(search = '') {
  const params = new URLSearchParams(search);
  const state = { ...defaults };
  if (params.get('subject') === 'lat1') state.subject = 'lat1';
  if (/^(?:[2-9]|10)$/.test(params.get('unit') ?? '')) state.unit = params.get('unit');
  if (Object.hasOwn(families, params.get('family'))) state.family = params.get('family');
  const prefix = normalizePrefix(params.get('prefix'));
  if (availablePrefixes().includes(prefix)) state.prefix = prefix;
  state.q = (params.get('q') ?? '').slice(0, 160);
  if (state.subject !== 'lat1' && params.get('view') === 'pau') state.view = 'pau';
  if (studyPauRounds().some(round => String(round.exam.year) === params.get('year'))) state.year = params.get('year');
  if (studyPauRounds().some(round => sessionKey(round) === params.get('session'))) state.session = params.get('session');
  if (['exam', 'model'].includes(params.get('kind'))) state.kind = params.get('kind');
  if (rounds.some(round => round.id === params.get('round')) ||
      (state.view === 'pau' && studyPauRounds().some(round => round.id === params.get('round')))) state.round = params.get('round');
  return state;
}

export function stateSearch(state) {
  const params = new URLSearchParams();
  for (const [key, fallback] of Object.entries(defaults)) {
    const value = state[key] ?? fallback;
    if (value !== fallback && value !== '') params.set(key, String(value));
  }
  return params.toString();
}

export function modeUrl(mode, state, changes = {}) {
  const query = stateSearch({ ...state, ...changes });
  return (mode === 'study' ? './estudio.html' : './index.html') + (query ? '?' + query : '');
}
