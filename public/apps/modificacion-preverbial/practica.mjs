import { families, rounds } from './banco.mjs';
import { checkBase, correctRound } from './corrector.mjs';
import { eligibleRounds, groupRounds, sessionKey } from './catalog.mjs';
import { baseAnalysis, renderModel } from './solution.mjs';
import { readState, stateSearch, modeUrl } from './state.mjs';
import { renderExamContext } from './exam-context.mjs';

const byId = id => document.getElementById(id);
const practice = byId('practice');
const form = byId('exercise');
const roundPicker = byId('round');
const roundSource = byId('round-source');
const familyPicker = byId('practice-family');
const unitPicker = byId('practice-unit');
const bases = byId('bases');
const compounds = byId('compounds');
const derivatives = byId('derivatives');
const wordContext = byId('word-context');
const baseStatus = byId('base-status');
const submit = byId('submit-stage');
const previous = byId('previous');
const showBases = byId('show-bases');
const solution = byId('solution');
const result = byId('result');
const resultSummary = byId('result-summary');
const solutionContent = byId('solution-content');
const panels = [...form.querySelectorAll(':scope > section')];
const steps = [...practice.querySelectorAll('.stages li')];
const actions = ['Comprobar bases', 'Ir a derivados', 'Corregir ejercicio'];
const numberFormat = new Intl.NumberFormat('es-ES', { minimumFractionDigits: 1 });
const state = readState(location.search);
const isLatinI = state.subject === 'lat1';

let activeRounds = rounds;
let round;
let phase;
let baseChecks;
const consulted = new Set();

function element(tag, text, lang) {
  const node = document.createElement(tag);
  if (text) node.textContent = text;
  if (lang) node.lang = lang;
  return node;
}

function answerField(id, title, language, instructions) {
  const field = element('div');
  field.className = 'answer';
  const label = element('label', title);
  label.htmlFor = id;
  const input = element('input', '', language);
  input.type = 'text';
  input.id = id;
  input.maxLength = 60;
  input.spellcheck = false;
  input.setAttribute('autocapitalize', 'none');
  input.setAttribute('aria-describedby', instructions);
  field.append(label, input);
  return field;
}

function baseField({ form: given }, index) {
  const field = answerField('base-' + index, 'Base simple', 'la', 'base-instructions base-feedback-' + index);
  field.classList.add('base-field');
  const prompt = element('span', given, 'la');
  prompt.className = 'latin-form';
  const label = field.querySelector('label');
  const name = element('span', ' de ');
  name.className = 'visually-hidden';
  name.append(element('span', given, 'la'));
  label.append(name);
  prompt.setAttribute('aria-hidden', 'true');
  field.prepend(prompt);
  const feedback = element('p');
  feedback.id = 'base-feedback-' + index;
  feedback.className = 'field-feedback';
  feedback.hidden = true;
  field.append(feedback);
  return field;
}

function compoundFields({ base }, index) {
  const group = element('fieldset');
  const legend = element('legend');
  const lemma = element('span', base, 'la');
  lemma.className = 'latin-form';
  const count = 3 - index;
  legend.append(lemma, element('span', count + ' compuestos'));
  const fields = element('div');
  fields.className = 'field-grid';
  for (let position = 1; position <= count; position++) {
    fields.append(answerField('compound-' + index + '-' + position, 'Compuesto ' + position, 'la', 'compound-instructions'));
  }
  group.append(legend, fields);
  return group;
}

function setPhase(next, focus = true) {
  phase = next;
  panels.forEach((panel, i) => { panel.hidden = i !== phase; });
  steps.forEach((step, i) => {
    step.classList.toggle('is-complete', i < phase);
    if (i === phase) step.setAttribute('aria-current', 'step');
    else step.removeAttribute('aria-current');
  });
  form.hidden = phase === 3;
  solution.hidden = phase !== 3;
  submit.textContent = actions[phase] ?? '';
  previous.hidden = phase < 1;
  showBases.hidden = phase !== 0 || !baseChecks.some(check => check.status !== 'correct' && check.status !== 'empty');
  if (focus) (phase === 3 ? result : panels[phase].querySelector('h2')).focus();
}

function renderRound(focus = false) {
  round = activeRounds.find(candidate => candidate.id === roundPicker.value);
  byId('practice-empty').hidden = Boolean(round);
  byId('practice-content').hidden = !round;
  if (!round) return;
  state.round = round.id;
  consulted.clear();
  baseChecks = [];
  baseStatus.textContent = '';
  solutionContent.replaceChildren();
  roundSource.hidden = !round.source;
  if (round.source) {
    roundSource.href = round.source;
    roundSource.textContent = round.kind === 'model' ? 'Enunciado del modelo' : 'Enunciado PAU';
    roundSource.setAttribute('aria-label', roundSource.textContent + ' (se abre en otra pestaña)');
  }
  const context = renderExamContext(round, { practice: true });
  byId('round-exam-context').replaceChildren(...(context ? [context] : []));
  bases.replaceChildren(...round.prompts.map(baseField));
  compounds.replaceChildren(...round.prompts.map(compoundFields));
  derivatives.replaceChildren(...Array.from({ length: 5 }, (_, index) =>
    answerField('word-' + index, 'Derivado ' + (index + 1), undefined, 'word-instructions')));
  setPhase(0, focus);
  syncLocation();
  studyLinks();
}

function syncLocation() {
  const query = stateSearch(state);
  history.replaceState(null, '', location.pathname + (query ? '?' + query : ''));
  byId('study-link').href = modeUrl('study', state);
  byId('practice-mode-link').href = modeUrl('practice', state);
}

function studyLinks() {
  const worked = byId('round-study');
  worked.hidden = !round.exam;
  if (round.exam) worked.href = modeUrl('study', state, { view: 'pau',
    year: String(round.exam.year), session: sessionKey(round), kind: round.kind,
    family: 'all', q: '' }) + '#' + round.id;
  const links = byId('family-study-links');
  links.replaceChildren(element('span', 'Estudiar las familias:'));
  for (const { base } of round.prompts) {
    const link = element('a');
    link.append(element('i', families[base].lemma ?? base, 'la'));
    link.href = modeUrl('study', state, { family: base, view: 'familias', q: '', prefix: 'all' });
    links.append(link);
  }
}

const baseMessages = {
  correct: '✓ Base correcta',
  empty: 'Escribe la base simple.',
  infinitive: 'Pásalo a la 1.ª persona del singular.',
  inflected: 'Es el verbo simple. Escríbelo en la 1.ª persona del singular del presente.',
  compound: 'Quita el preverbio y escribe la base en 1.ª persona.',
  unknown: 'Revisa la base del verbo.',
};

function verifyBases() {
  baseChecks = round.prompts.map((prompt, i) => {
    const answer = byId('base-' + i).value;
    const status = checkBase(prompt, answer);
    const feedback = byId('base-feedback-' + i);
    feedback.textContent = baseMessages[status];
    feedback.classList.toggle('correct', status === 'correct');
    feedback.hidden = false;
    if (status === 'correct') byId('base-' + i).removeAttribute('aria-invalid');
    else byId('base-' + i).setAttribute('aria-invalid', 'true');
    return { answer, status };
  });
}

function enteredCompounds() {
  return Array.from(compounds.children, group =>
    Array.from(group.querySelectorAll('input'), input => input.value.trim()));
}

function renderWordContext() {
  const answers = enteredCompounds();
  wordContext.replaceChildren(...round.prompts.map(({ base }, i) => {
    const row = element('p');
    const name = element('strong');
    name.append(element('i', base, 'la'));
    row.append(name);
    const proposed = answers[i].filter(Boolean).join(', ');
    if (proposed) row.append(' · ', element('i', proposed, 'la'));
    return row;
  }));
}

function reviewFeedback(item, latin) {
  const detail = element('span');
  if (item.status === 'correct') {
    detail.className = 'correct';
    if (latin) {
      const [, , prefix, meaning] = item.entry;
      detail.append('✓ ', element('i', prefix + '-', 'la'), ' · ' + meaning);
    } else {
      const [origin, wordClass] = item.entry;
      detail.append('✓ ' + wordClass + ' de ', element('i', origin, 'la'));
    }
    return detail;
  }
  detail.className = 'needs-review';
  const messages = {
    empty: 'Sin respuesta',
    duplicate: 'Respuesta equivalente ya usada',
    base: 'Base simple · añade un preverbio',
    origin: 'Requiere el compuesto ' + (item.entry?.[0] ?? ''),
    class: 'Clase repetida para la misma base',
    unknown: 'Pendiente de revisar en el diccionario',
  };
  detail.textContent = messages[item.status];
  if (item.status === 'origin') detail.replaceChildren('Requiere el compuesto ', element('i', item.entry[0], 'la'));
  return detail;
}

function reviewList(title, answers, checks, latin = false, headingLemma = '') {
  const group = element('div');
  const heading = element('h3', title);
  if (headingLemma) heading.append(element('i', headingLemma, 'la'));
  group.append(heading);
  const list = element('ul');
  list.className = 'answer-review';
  answers.forEach((answer, i) => {
    const row = element('li');
    const answerText = element('strong');
    answerText.append(element('i', answer.trim() || '—', latin ? 'la' : undefined));
    row.append(answerText, reviewFeedback(checks[i], latin));
    list.append(row);
  });
  group.append(list);
  return group;
}

function reviewBases() {
  const group = element('div');
  group.append(element('h3', 'Bases simples'));
  const list = element('ul');
  list.className = 'answer-review';
  round.prompts.forEach((prompt, i) => {
    const { answer } = baseChecks[i];
    const row = element('li');
    const feedback = element('span');
    if (consulted.has(i)) {
      feedback.className = 'needs-review';
      feedback.append('Base consultada.');
      if (answer.trim()) feedback.append(' Escribiste ', element('i', answer.trim(), 'la'), '.');
      else feedback.append(' Sin respuesta.');
    } else {
      feedback.className = 'correct';
      feedback.textContent = '✓ Identificada sin ayuda';
    }
    row.append(baseAnalysis(prompt), feedback);
    list.append(row);
  });
  group.append(list);
  return group;
}

function familyDetails(base) {
  const family = families[base];
  const details = element('details');
  const summary = element('summary', 'Consultar la familia de ');
  summary.append(element('i', base, 'la'));
  details.append(summary);
  const list = element('ul');
  for (const [lemma, infinitive, prefix, gloss] of [[base], ...family.compounds]) {
    const row = element('li');
    row.append(element('i', lemma, 'la'));
    if (infinitive) row.append(' (', element('i', infinitive, 'la'), ') · ',
      element('i', prefix + '-', 'la'), ' · ' + gloss);
    const words = family.derivatives.filter(([origin]) => origin === lemma);
    if (words.length) {
      const derivatives = element('ul');
      for (const [, wordClass, es, val] of words) {
        const item = element('li');
        item.append(element('i', es, 'es'));
        if (val && val !== es) item.append(' / ', element('i', val, 'ca-valencia'));
        item.append(' (' + wordClass + ')');
        derivatives.append(item);
      }
      row.append(derivatives);
    }
    list.append(row);
  }
  details.append(list);
  return details;
}

function showResult() {
  const compoundAnswers = enteredCompounds();
  const wordAnswers = Array.from(derivatives.querySelectorAll('input'), input => input.value);
  const correction = correctRound(round, compoundAnswers, wordAnswers);
  const identified = baseChecks.filter(({ status }, i) => status === 'correct' && !consulted.has(i)).length;
  const compoundChecks = correction.compounds.flat();
  const wordPoints = correction.words.filter(({ status }) => status === 'correct').length;
  result.textContent = 'Puntuación orientativa · ' + numberFormat.format(correction.points / 10) + ' / 1';
  byId('compound-score').textContent = (correction.points - wordPoints) + ' de ' + compoundChecks.length;
  byId('word-score').textContent = wordPoints + ' de ' + correction.words.length;
  resultSummary.textContent = identified + ' de ' + round.prompts.length + ' bases identificadas sin ayuda. ' +
    'Cada compuesto o derivado acertado suma 0,1 puntos.';

  const review = element('details');
  review.open = correction.points < compoundChecks.length + correction.words.length || identified < round.prompts.length;
  review.append(element('summary', 'Revisar mis respuestas'), reviewBases());
  for (const [i, { base }] of round.prompts.entries()) {
    review.append(reviewList('Compuestos de ', compoundAnswers[i], correction.compounds[i], true, base));
  }
  review.append(reviewList('Derivados', wordAnswers, correction.words));
  solutionContent.replaceChildren(review, renderModel(round), ...round.prompts.map(({ base }) => familyDetails(base)));
  setPhase(3);
}

function populateRounds() {
  activeRounds = eligibleRounds({ latinI: isLatinI, unit: state.unit, family: state.family });
  roundPicker.replaceChildren(...groupRounds(activeRounds).map(group => {
    const optgroup = element('optgroup');
    optgroup.label = group.label;
    for (const candidate of group.rounds) {
      const option = element('option', candidate.label);
      option.value = candidate.id;
      optgroup.append(option);
    }
    return optgroup;
  }));
  if (activeRounds.some(candidate => candidate.id === state.round)) roundPicker.value = state.round;
  renderRound();
}

function populateFamilies() {
  const available = [...new Set(eligibleRounds({ latinI: isLatinI, unit: state.unit })
    .flatMap(candidate => candidate.prompts.map(({ base }) => base)))].sort((a, b) => a.localeCompare(b, 'la'));
  familyPicker.replaceChildren(new Option('Todas las familias', 'all'),
    ...available.map(base => new Option((families[base].lemma ?? base) + ' · ' + families[base].meaning, base)));
  if (!available.includes(state.family)) state.family = 'all';
  familyPicker.value = state.family;
}
if (isLatinI) {
  byId('module-context').textContent = 'Latín I · Formación de palabras';
  byId('practice-unit-wrap').hidden = false;
  for (let unit = 2; unit <= 10; unit++) {
    const option = element('option', 'UD' + unit);
    option.value = String(unit);
    unitPicker.append(option);
  }
  unitPicker.value = state.unit;
  unitPicker.addEventListener('change', () => {
    state.unit = unitPicker.value;
    populateFamilies();
    populateRounds();
  });
}
familyPicker.addEventListener('change', () => { state.family = familyPicker.value; populateRounds(); });
roundPicker.addEventListener('change', () => renderRound());
byId('edit').addEventListener('click', () => setPhase(1));
byId('retry').addEventListener('click', () => renderRound(true));
byId('next').addEventListener('click', () => {
  roundPicker.selectedIndex = (roundPicker.selectedIndex + 1) % activeRounds.length;
  renderRound(true);
});
previous.addEventListener('click', () => setPhase(phase - 1));
showBases.addEventListener('click', () => {
  verifyBases();
  baseChecks.forEach(({ status }, i) => {
    if (status !== 'correct') consulted.add(i);
  });
  setPhase(1);
});
bases.addEventListener('input', ({ target }) => {
  target.removeAttribute('aria-invalid');
  target.nextElementSibling.hidden = true;
  baseStatus.textContent = '';
});
form.addEventListener('submit', event => {
  event.preventDefault();
  if (phase === 0) {
    verifyBases();
    if (baseChecks.every(({ status }) => status === 'correct')) {
      baseStatus.textContent = '';
      setPhase(1);
      return;
    }
    baseStatus.textContent = 'Revisa las bases marcadas.';
    setPhase(0, false);
    bases.querySelector('[aria-invalid="true"]').focus();
  } else if (phase === 1) {
    renderWordContext();
    setPhase(2);
  } else if (phase === 2) {
    showResult();
  }
});

populateFamilies();
populateRounds();
practice.hidden = false;
