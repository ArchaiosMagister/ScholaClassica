import { dleEvidence } from './ampliacion-lexica.mjs';
import { formationNotesFor } from './formation-notes.mjs';
import { renderAlternativeModels } from './pau-alternatives.mjs';
import { latin1Units } from './banco.mjs';
import { studyFamilies, familyOrigins } from './study.mjs';
import { availablePrefixes, eligibleRounds, familyExercises, normalizeStudy,
  studyPauRounds as pauRounds, sessionKey, sessionLabel } from './catalog.mjs';
import { baseAnalysis, renderModel } from './solution.mjs';
import { readState, stateSearch, modeUrl } from './state.mjs';
import { installStudyActions } from './study-actions.mjs';
import { renderExamContext } from './exam-context.mjs';

const byId = id => document.getElementById(id);
const search = byId('study-search');
const filter = byId('study-family');
const prefix = byId('study-prefix');
const unit = byId('study-unit');
const year = byId('pau-year');
const session = byId('pau-session');
const kind = byId('pau-kind');
const entries = byId('study-entries');
const pauEntries = byId('pau-entries');
const count = byId('study-count');
const empty = byId('study-empty');
const state = readState(location.search);
const latinI = state.subject === 'lat1';
let studyActions;
if (latinI) {
  byId('study-unit-wrap').hidden = false;
  byId('study-views').hidden = true;
  byId('module-context').textContent = 'Latín I · Formación de palabras';
}

function el(tag, text, lang) {
  const node = document.createElement(tag);
  if (text) node.textContent = text;
  if (lang) node.lang = lang;
  return node;
}

const dleByWord = new Map(dleEvidence.map(record => [record.word, record]));

function originCard(origin, base) {
  const card = el('li');
  card.className = 'study-origin';
  const query = normalizeStudy(state.q);
  const matches = text => query && normalizeStudy(text) === query;
  if (matches(origin.lemma) || matches(origin.infinitive)) card.classList.add('exact-match');
  const heading = el('h3');
  heading.append(el('i', origin.lemma, 'la'));
  if (origin.infinitive) heading.append(' · ', el('i', origin.infinitive, 'la'));
  card.append(heading);
  if (origin.prefix) {
    const formation = el('p');
    formation.append(origin.compositionLabel + ': ', el('i', origin.prefix + (origin.compositionLabel === 'Preverbio' ? '-' : ''), 'la'));
    card.append(formation);
  }
  const notes = formationNotesFor({ base, lemma: origin.lemma });
  if (notes.length) { const note = el('p', notes.join(' ')); note.className = 'formation-note'; card.append(note); }
  card.append(el('p', origin.meaning));
  if (!origin.derivatives.length) {
    card.append(el('p', 'Sin derivados recogidos en este banco.'));
    return card;
  }
  const list = el('ul');
  for (const [, wordClass, es, val] of origin.derivatives) {
    const item = el('li');
    const exact = matches(es) || matches(val);
    if (exact) card.classList.add('exact-match');
    const word = el(exact ? 'mark' : 'strong');
    word.append(el('i', es, 'es'));
    item.append(word);
    if (val && val !== es) item.append(' / ', el('i', val, 'ca-valencia'));
    item.append(' · ' + wordClass);
    const record = dleByWord.get(es);
    if (record?.family === base && record.origin === origin.lemma) {
      const details = el('details');
      const summary = el('summary', 'Origen y uso');
      details.open = Boolean(exact);
      const link = el('a', 'Consultar «' + es + '» en el DLE');
      link.href = record.url;
      const explanation = record.etymon ? 'Origen según el DLE · ' + record.etymon + '.' :
        'El DLE no indica el étimo de esta acepción.';
      details.append(summary, el('p', [explanation, record.note].filter(Boolean).join(' ')), link);
      item.append(details);
    }
    list.append(item);
  }
  card.append(list);
  return card;
}

function familyCard(base, family) {
  const details = el('details');
  details.className = 'practice-card study-family';
  const summary = el('summary');
  summary.append(el('i', family.entry, 'la'), el('span', ' — ' + family.meaning));
  if (family.studyOnly) summary.append(el('span', ' · Solo estudio'));
  if (latinI) summary.append(el('span', ' · UD' + latin1Units[base]));
  details.append(summary);
  const query = normalizeStudy(state.q);
  const seenForms = new Set();
  if (query) for (const { prompt } of familyExercises(base)) {
    if (!normalizeStudy(prompt.form).includes(query) || seenForms.has(prompt.form)) continue;
    seenForms.add(prompt.form);
    const match = el('p');
    match.className = 'study-match';
    match.append('Forma de un ejercicio: ', baseAnalysis(prompt));
    details.append(match);
  }
  if (eligibleRounds({ latinI, unit: state.unit, family: base }).length) {
    const action = el('p');
    action.className = 'family-actions';
    const link = el('a');
    link.append('Practicar la familia de ', el('i', family.lemma ?? base, 'la'));
    link.href = modeUrl('practice', state, { family: base, q: '', prefix: 'all' });
    action.append(link);
    details.append(action);
  }
  const origins = el('ul');
  origins.className = 'study-origins';
  origins.append(...familyOrigins(base, family).map(origin => originCard(origin, base)));
  details.append(origins);
  if (family.reservedCompounds?.length) {
    const section = el('section');
    section.className = 'study-reservations';
    section.append(el('h3', 'Casos especiales · solo consulta'));
    const list = el('ul');
    for (const [lemma, note] of family.reservedCompounds) {
      const item = el('li');
      item.append(el('i', lemma, 'la'), ' — ' + note);
      list.append(item);
    }
    section.append(list);
    details.append(section);
  }
  return details;
}

function pauCard(round) {
  const card = el('article');
  card.id = round.id;
  card.className = 'practice-card pau-card';
  card.classList.toggle('is-selected', state.round === round.id);
  const badge = el('p', round.kind === 'model' ? 'Modelo PAU' : 'Examen PAU');
  badge.className = 'pau-kind';
  card.append(badge, el('h3', round.label), el('p', round.exam.region));
  const actions = el('div');
  actions.className = 'actions';
  const practice = el('a', 'Practicar este ejercicio');
  practice.href = modeUrl('practice', state, { round: round.id, family: 'all',
    year: String(round.exam.year), session: sessionKey(round), kind: round.kind, q: '' });
  if (!round.studyOnly) actions.append(practice);
  if (round.source) {
    const source = el('a', 'Ver enunciado PAU');
    source.className = 'pau-source';
    source.href = round.source;
    source.target = '_blank';
    source.rel = 'noopener';
    source.setAttribute('aria-label', 'Ver enunciado de ' + round.label + ' (se abre en otra pestaña)');
    actions.append(source);
  }
  if (round.sourceRecord?.kind === 'dossier') {
    const reference = el('p', 'Dossier PAU 2006–2026 · pág. ' + round.sourceRecord.page +
      (round.studyOnly ? ' · solo estudio' : ''));
    reference.className = 'study-print-reference dossier-source';
    card.append(reference);
  } else if (round.studyOnly) card.append(el('p', 'Archivo histórico · solo estudio.'));
  if (actions.childElementCount) card.append(actions);
  const examContext = renderExamContext(round);
  if (examContext) card.append(examContext);
  card.append(renderModel(round, { expanded: true, headingLevel: 4 }));
  const alternatives = renderAlternativeModels(round);
  if (alternatives) card.append(alternatives);
  return card;
}

function populateFamilies() {
  filter.replaceChildren(new Option('Todas las familias', 'all'));
  const available = studyFamilies('', 'all', { latinI, unit: state.unit });
  for (const [base, family] of available) {
    filter.append(new Option((family.lemma ?? base) + ' · ' + family.meaning, base));
  }
  if (!available.some(([base]) => base === state.family)) state.family = 'all';
  filter.value = state.family;
}

function populateSessions() {
  const items = pauRounds({ year: state.year, kind: state.kind });
  const options = new Map(items.map(round => [sessionKey(round), sessionLabel(round)]));
  session.replaceChildren(new Option('Todas las convocatorias', 'all'),
    ...[...options].map(([value, label]) => new Option(label, value)));
  if (!options.has(state.session)) state.session = 'all';
  session.value = state.session;
}

function syncLocation() {
  const query = stateSearch(state);
  history.replaceState(null, '', location.pathname + (query ? '?' + query : '') + location.hash);
  byId('practice-link').href = modeUrl('practice', state);
  byId('study-mode-link').href = modeUrl('study', state);
}

function render() {
  const pau = state.view === 'pau';
  for (const item of document.querySelectorAll('#preverbial-theory [data-base]')) {
    const ud = latin1Units[item.dataset.base];
    item.hidden = latinI && (!ud || (state.unit !== 'all' && ud > Number(state.unit)));
  }
  byId('families-view').setAttribute('aria-pressed', String(!pau));
  byId('pau-view').setAttribute('aria-pressed', String(pau));
  byId('study-prefix-wrap').hidden = pau;
  byId('pau-filters').hidden = !pau;
  byId('family-results').hidden = pau;
  byId('pau-results').hidden = !pau;
  byId('study-title').textContent = pau ? 'PAU resueltas' : 'Estudia las familias verbales';
  byId('study-intro').textContent = pau
    ? 'Consulta los ejercicios por año, convocatoria y opción. Las alternativas del enunciado también tienen ejemplos de resolución. Los modelos se identifican por separado. Esta consulta no puntúa.'
    : 'Consulta los verbos simples, sus compuestos con preverbio y sus derivados en castellano y valenciano. Busca una palabra completa para destacar su ficha. Los derivados pueden proceder de formas intermedias, como sustantivos o participios latinos.';
  if (pau) {
    const matches = pauRounds({ year: state.year, session: state.session, kind: state.kind,
      family: state.family, query: state.q });
    pauEntries.replaceChildren(...matches.map(pauCard));
    count.textContent = matches.length + (matches.length === 1 ? ' ejercicio documentado' : ' ejercicios documentados');
    empty.hidden = matches.length !== 0;
  } else {
    const matches = studyFamilies(state.q, state.family, { latinI, unit: state.unit, prefix: state.prefix });
    const reveal = Boolean(state.q.trim()) || state.family !== 'all';
    entries.replaceChildren(...matches.map(([base, family]) => {
      const card = familyCard(base, family);
      card.open = reveal;
      return card;
    }));
    count.textContent = matches.length + (matches.length === 1 ? ' familia' : ' familias');
    empty.hidden = matches.length !== 0;
  }
  syncLocation();
  studyActions?.resetFeedback();
}

function printSelection() {
  const pau = state.view === 'pau';
  const filters = [];
  if (state.q.trim()) filters.push({ label: 'Búsqueda', value: state.q, term: true });
  if (state.family !== 'all') filters.push({ label: 'Familia verbal',
    value: filter.selectedOptions[0].textContent.split(' · ')[0], term: true, lang: 'la' });
  if (latinI && state.unit !== 'all') filters.push({ label: 'Hasta la unidad', value: 'UD' + state.unit });
  if (!pau && state.prefix !== 'all') filters.push({ label: 'Preverbio', value: state.prefix + '-', term: true, lang: 'la' });
  if (pau) for (const [label, control] of [['Año', year], ['Convocatoria', session], ['Documento', kind]]) {
    if (control.value !== 'all') filters.push({ label, value: control.selectedOptions[0].textContent });
  }
  return {
    title: 'Modificación preverbial', mode: pau ? 'PAU resueltas' : 'Familias verbales',
    course: byId('module-context').textContent, filters, url: location.href,
    cards: pau
      ? [...pauEntries.querySelectorAll('article')].filter(card => card.querySelector('.worked-solution')?.open)
      : [...entries.querySelectorAll(':scope > details[open]')],
    itemLabel: pau ? ['ejercicio resuelto', 'ejercicios resueltos'] : ['familia desplegada', 'familias desplegadas'],
  };
}

search.value = state.q;
unit.value = state.unit;
for (const value of availablePrefixes()) prefix.append(new Option(value + '-', value));
prefix.value = state.prefix;
for (const value of [...new Set(pauRounds().map(round => round.exam.year))].sort((a, b) => b - a)) {
  year.append(new Option(String(value), String(value)));
}
year.value = state.year;
kind.value = state.kind;
populateFamilies();
populateSessions();

search.addEventListener('input', () => { state.q = search.value; render(); });
filter.addEventListener('change', () => { state.family = filter.value; render(); });
prefix.addEventListener('change', () => { state.prefix = prefix.value; render(); });
unit.addEventListener('change', () => { state.unit = unit.value; populateFamilies(); render(); });
year.addEventListener('change', () => { state.year = year.value; populateSessions(); render(); });
session.addEventListener('change', () => { state.session = session.value; render(); });
kind.addEventListener('change', () => { state.kind = kind.value; populateSessions(); render(); });
byId('families-view').addEventListener('click', () => { state.view = 'familias'; render(); });
byId('pau-view').addEventListener('click', () => { state.view = 'pau'; render(); });
byId('study-expand').addEventListener('click', () => {
  for (const card of (state.view === 'pau' ? pauEntries : entries).querySelectorAll('details')) card.open = true;
});
byId('study-collapse').addEventListener('click', () => {
  for (const card of (state.view === 'pau' ? pauEntries : entries).querySelectorAll('details')) card.open = false;
});
byId('study-reset').addEventListener('click', () => {
  Object.assign(state, { family: 'all', prefix: 'all', q: '', year: 'all', session: 'all', kind: 'all' });
  search.value = '';
  filter.value = prefix.value = year.value = kind.value = 'all';
  populateSessions();
  render();
});
render();
studyActions = installStudyActions({ getSelection: printSelection });
