import assert from 'node:assert/strict';
import test from 'node:test';
import { readFile } from 'node:fs/promises';
import { families, rounds, latin1Units } from '../public/apps/modificacion-preverbial/banco.mjs';
import { availablePrefixes, eligibleRounds, groupRounds, pauRounds, sessionKey, sourceOptions } from '../public/apps/modificacion-preverbial/catalog.mjs';
import { studyFamilies } from '../public/apps/modificacion-preverbial/study.mjs';
import { solutionData } from '../public/apps/modificacion-preverbial/solution.mjs';
import { readState, stateSearch, modeUrl } from '../public/apps/modificacion-preverbial/state.mjs';

test('el catálogo distingue 14 exámenes cotejados, un modelo y las 110 prácticas', () => {
  assert.equal(rounds.length, 125);
  assert.equal(Object.keys(families).length, 120);
  assert.equal(new Set(rounds.map(round => round.id)).size, rounds.length);
  assert.ok(rounds.every(round => /^[a-z0-9-]+$/.test(round.id)));
  assert.deepEqual(pauRounds().map(round => round.id).sort(), [
    'pau-cv-2021-junio', 'pau-cv-2021-julio', 'pau-cv-2022-junio', 'pau-cv-2022-julio',
    'pau-cv-2023-junio', 'pau-cv-2023-julio', 'pau-cv-2024-junio', 'pau-cv-2024-julio',
    'pau-cv-2025-junio', 'pau-cv-2025-junio-reserva', 'pau-cv-2025-julio', 'pau-cv-2025-julio-reserva',
    'pau-cv-2026-junio', 'pau-cv-2026-junio-solap', 'pau-cv-2026-modelo',
  ].sort());
  assert.deepEqual([2021, 2022, 2023, 2024, 2025, 2026].map(year => pauRounds({ year }).length), [2, 2, 2, 2, 4, 3]);
  assert.ok(pauRounds().every(round => new URL(round.source).hostname === 'universitats.gva.es'));
  const practice = rounds.filter(round => round.kind === 'practice');
  assert.equal(practice.length, 110);
  assert.ok(practice.every(round => !round.source && !round.exam));
  assert.equal(pauRounds({ year: '2026', kind: 'exam' }).length, 2);
  assert.equal(pauRounds({ year: '2024', kind: 'model' }).length, 0);
  assert.equal(pauRounds({ year: '2026', session: 'junio-solapamiento' })[0].id, 'pau-cv-2026-junio-solap');
  assert.equal(pauRounds({ year: '2025', session: 'julio-reserva' })[0].id, 'pau-cv-2025-julio-reserva');
  assert.equal(pauRounds({ query: 'interficiuntur' })[0].id, 'pau-cv-2026-modelo');
  assert.equal(pauRounds({ family: 'traho' })[0].id, 'pau-cv-2025-junio');
});

test('las alternativas oficiales siguen disponibles sin cambiar la pareja de la práctica guiada', () => {
  const june = rounds.find(round => round.id === 'pau-cv-2023-junio');
  assert.deepEqual(june.exam.sourceGroups.map(group => group.options.map(option => option.form)),
    [['pervenit', 'sequebatur'], ['refectus', 'vastavit']]);
  assert.deepEqual(june.prompts.map(prompt => prompt.form), ['pervenit', 'refectus']);
  assert.ok(pauRounds({ query: 'sequebatur' }).some(round => round.id === june.id));
  assert.ok(pauRounds({ family: 'sequor' }).some(round => round.id === june.id));
  assert.ok(!eligibleRounds({ family: 'sequor' }).some(round => round.id === june.id));
  assert.deepEqual(studyFamilies('sequebatur').map(([key]) => key), ['sequor']);
  for (const round of pauRounds()) {
    assert.deepEqual(round.exam.sourceGroups.map(group => group.count), [3, 2]);
    assert.equal(sourceOptions(round).length, round.exam.year < 2025 ? 4 : 2);
    round.prompts.forEach((prompt, index) => {
      assert.ok(round.exam.sourceGroups[index].options.some(option =>
        option.form === prompt.form && option.lemma === prompt.lemma && option.base === prompt.base));
    });
  }
});

test('cada atribución PAU coincide con el registro independiente de fuentes cotejadas', async () => {
  const evidence = JSON.parse(await readFile(new URL('../shared/academic/preverbial/pau-sources-20261204.json', import.meta.url), 'utf8'));
  assert.equal(evidence.records.length, 15);
  assert.equal(new Set(evidence.records.map(record => record.id)).size, 15);
  const groups = items => items.map(({ count, options }) => ({ count, forms: options.map(({ form }) => form) }));
  for (const record of evidence.records) {
    const round = rounds.find(item => item.id === record.id);
    assert.ok(round, record.id);
    assert.equal(round.source, record.sourceUrl);
    assert.equal(round.kind, record.kind);
    assert.equal(round.exam.year, record.year);
    assert.equal(round.exam.session, record.session);
    assert.deepEqual(groups(round.exam.sourceGroups), groups(record.sourceGroups));
    assert.match(record.examSha256, /^[a-f0-9]{64}$/);
    assert.ok(record.pdfPage > 0);
  }
  assert.ok(evidence.excluded.every(record => !rounds.some(round => round.id === record.id)));
  assert.ok(families.habeo.derivatives.some(([base, kind, es, val]) =>
    base === 'habeo' && kind === 'adjetivo' && es === 'hábil' && val === 'hàbil'));
});

test('estudio y práctica reutilizan las mismas formas y las cinco respuestas de cada modelo', () => {
  for (const round of rounds) {
    const solution = solutionData(round);
    assert.deepEqual(solution.bases.map(({ form, lemma, base }) => ({ form, lemma, base })),
      round.prompts.map(({ form, lemma, base }) => ({ form, lemma, base })));
    assert.deepEqual(solution.bases.map(({ model }) => model), round.prompts.map(prompt => prompt.model));
    assert.deepEqual(solution.words.map(({ text }) => text), round.words);
    assert.ok(solution.words.every(({ origin, wordClass, lang }) => origin && wordClass && ['es', 'ca-valencia'].includes(lang)));
  }
});

test('los preverbios con guion y el filtro exacto no producen coincidencias por glosas', () => {
  for (const prefix of ['ad', 'in', 'sub', 'ex', 'cum', 're']) {
    const expected = Object.entries(families).filter(([, family]) =>
      (!family.compositionLabel || family.compositionLabel === 'Preverbio') &&
      family.compounds.some(([, , actual]) => actual === prefix)).map(([key]) => key).sort();
    assert.deepEqual(studyFamilies(prefix + '-').map(([key]) => key).sort(), expected, prefix);
    assert.deepEqual(studyFamilies('', 'all', { prefix }).map(([key]) => key).sort(), expected, prefix);
    assert.deepEqual(studyFamilies(prefix + '–').map(([key]) => key).sort(), expected, prefix);
  }
  assert.equal(studyFamilies('', 'all', { prefix: 'inexistente' }).length, 0);
  assert.ok(availablePrefixes().includes('re'));
});

test('encuentra formas flexionadas por su familia y respeta los límites curriculares', () => {
  for (const [form, base] of [['proferunt', 'fero'], ['distractae', 'traho'], ['acceptis', 'capio'], ['exclamavit', 'clamo']]) {
    assert.deepEqual(studyFamilies(form).map(([key]) => key), [base]);
  }
  assert.deepEqual(studyFamilies('distractae', 'all', { latinI: true }), []);
  assert.ok(studyFamilies('2025').some(([key]) => key === 'fero'));
  assert.ok(studyFamilies('re- recepción').some(([key]) => key === 'capio'));
});

test('agrupar y filtrar ejercicios conserva el curso y las ocho familias de consulta', () => {
  const groups = groupRounds(eligibleRounds());
  assert.deepEqual(groups.map(group => [group.kind, group.rounds.length]), [['exam', 14], ['model', 1], ['practice', 110]]);
  for (const unit of ['2', '4', '10']) {
    const selected = eligibleRounds({ latinI: true, unit });
    assert.ok(selected.length);
    assert.ok(selected.every(round => round.kind === 'practice' && round.prompts.every(({ base }) => latin1Units[base] <= Number(unit))));
  }
  assert.ok(eligibleRounds({ family: 'capio' }).every(round => round.prompts.some(({ base }) => base === 'capio')));
  for (const [base, family] of Object.entries(families)) {
    if (family.studyOnly) assert.equal(eligibleRounds({ family: base }).length, 0, base);
  }
});

test('la URL conserva ejercicio, familia, unidad y filtros entre los dos modos', () => {
  const input = '?subject=lat1&unit=4&family=capio&prefix=ad-&q=recepción&round=' +
    eligibleRounds({ latinI: true, unit: '4', family: 'capio' })[0].id;
  const state = readState(input);
  assert.equal(state.prefix, 'ad');
  assert.deepEqual(readState(stateSearch(state)), state);
  for (const mode of ['study', 'practice']) {
    const url = new URL(modeUrl(mode, state), 'https://example.test/ScholaClassica/apps/modificacion-preverbial/');
    assert.deepEqual(readState(url.search), state);
    assert.ok(url.pathname.startsWith('/ScholaClassica/apps/modificacion-preverbial/'));
  }
  const pau = readState('?view=pau&year=2025&session=julio-reserva&kind=exam&round=pau-cv-2025-julio-reserva');
  assert.deepEqual(readState(new URL(modeUrl('study', pau), 'https://example.test/').search), pau);
});

test('parámetros desconocidos o fuera de curso no crean selecciones inválidas', () => {
  const state = readState('?subject=lat1&view=pau&unit=99&family=__proto__&prefix=inventado&year=2000&kind=official&round=missing');
  assert.equal(state.view, 'familias');
  for (const key of ['unit', 'family', 'prefix', 'year', 'kind']) assert.equal(state[key], 'all', key);
  assert.equal(state.round, '');
});
