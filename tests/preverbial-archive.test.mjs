import assert from 'node:assert/strict';
import test from 'node:test';
import { rounds, families } from '../public/apps/modificacion-preverbial/banco.mjs';
import { archivedPauRounds } from '../public/apps/modificacion-preverbial/pau-archive.mjs';
import { correctRound } from '../public/apps/modificacion-preverbial/corrector.mjs';
import { pauRounds, studyPauRounds, sourceOptions } from '../public/apps/modificacion-preverbial/catalog.mjs';
import { alternativeModelsFor } from '../public/apps/modificacion-preverbial/pau-alternatives.mjs';
import { formationNotesFor } from '../public/apps/modificacion-preverbial/formation-notes.mjs';
import { readState } from '../public/apps/modificacion-preverbial/state.mjs';
import { dossierEvidence, dossierNewRounds } from '../public/apps/modificacion-preverbial/pau-dossier.mjs';
import { verifyStudySolution } from '../public/apps/modificacion-preverbial/dossier-lexicon.mjs';

test('las opciones históricas son fichas independientes, sin alterar la práctica', () => {
  assert.equal(archivedPauRounds.length, 5);
  assert.equal(new Set(archivedPauRounds.map(r => r.source)).size, 3);
  assert.equal(pauRounds().length, 15);
  assert.equal(studyPauRounds().length, 74);
  assert.equal(rounds.length, 125);
  assert.equal(studyPauRounds({ year: '2018' }).length, 4);
  assert.equal(studyPauRounds({ year: '2018', session: 'junio-b' })[0].exam.option, 'B');
  assert.equal(readState('?view=pau&year=2018&session=junio-b').session, 'junio-b');
  for (const round of archivedPauRounds) {
    assert.equal(new URL(round.source).hostname, 'universitats.gva.es');
    assert.ok(round.studyOnly);
    assert.ok(!rounds.some(r => r.id === round.id));
    assert.equal(correctRound(round, round.prompts.map(p => p.model), round.words).points, 10, round.id);
    for (const { lemma, base } of sourceOptions(round)) {
      assert.ok(lemma === base || families[base].compounds.some(([entry]) => entry === lemma), round.id + ': ' + lemma);
    }
  }
});
test('todas las alternativas reciben ejemplos y solo se ofrecen parejas completas validadas', () => {
  for (const round of studyPauRounds()) {
    const alternatives = alternativeModelsFor(round);
    if (!round.exam.sourceGroups.some(g => g.options.length > 1)) { assert.equal(alternatives, null); continue; }
    assert.equal(alternatives.examples.flat().length, sourceOptions(round).length);
    for (const example of alternatives.examples.flat()) {
      assert.ok(example, round.id);
      assert.equal(example.model.length, example.count);
      assert.equal(new Set(example.words.map(([, kind]) => kind)).size, example.words.length);
      assert.ok(example.words.every(([origin]) => origin === example.base || example.model.includes(origin)));
    }
    assert.equal(alternatives.pairs.length, 3);
    for (const pair of alternatives.pairs) {
      if (pair.model?.archiveDerivatives) assert.ok(verifyStudySolution(pair.model), pair.label);
      else if (pair.model) assert.equal(correctRound(pair.model, pair.model.prompts.map(p => p.model), pair.model.words).points, 10);
      else assert.ok(pair.reason);
    }
  }
});
test('afficio distingue apofonía y asimilación', () => {
  const notes = formationNotesFor({base:'facio', lemma:'afficio'});
  assert.equal(notes.length, 2);
  assert.ok(notes.some(note => note.includes('Apofonía')));
  assert.ok(notes.some(note => note.includes('Asimilación')));
  assert.deepEqual(formationNotesFor({base:'capio', lemma:'afficio'}), []);
});

test('el dossier completo aporta 72 fichas únicas, 54 nuevas, todas con cinco compuestos y derivados', () => {
  const catalog = studyPauRounds();
  assert.equal(Object.keys(dossierEvidence).length, 72);
  assert.equal(dossierNewRounds.length, 54);
  assert.equal(new Set(catalog.map(r => r.id)).size, 74);
  assert.equal(catalog.filter(r => r.sourceRecord?.kind === 'dossier').length, 72);
  assert.equal(new Set(catalog.filter(r => r.sourceRecord).map(r => r.sourceRecord.page)).size, 44);
  assert.equal(studyPauRounds({year:'2006'}).length, 4);
  assert.equal(studyPauRounds({year:'2019'}).length, 4);
  assert.equal(studyPauRounds({year:'2020'}).length, 2);
  assert.equal(studyPauRounds({year:'2026',kind:'exam'}).length, 3);
  assert.equal(studyPauRounds({year:'2006',session:'septiembre-b'})[0].id, 'pau-cv-2006-septiembre-b');
  for (const [id, evidence] of Object.entries(dossierEvidence)) {
    const record = catalog.find(r => r.id === id);
    assert.ok(record, id);
    assert.equal(record.sourceRecord.page, evidence.page);
    assert.deepEqual(record.exam.sourceGroups.flatMap(g => g.options.map(p => p.form)), evidence.forms);
    if (evidence.flexible) assert.equal(record.exam.flexibleTotal, 5);
  }
  for (const record of dossierNewRounds) {
    assert.ok(record.studyOnly);
    assert.ok(!rounds.some(r => r.id === record.id));
    assert.ok(verifyStudySolution(record), record.id);
    assert.equal(record.archiveDistinctClasses, true);
  }
});

test('la única limitación de las parejas alternativas es repetir una sola familia', () => {
  const pairs = studyPauRounds().flatMap(round => alternativeModelsFor(round)?.pairs ?? []);
  assert.equal(pairs.filter(pair => pair.model).length, 28);
  assert.deepEqual(pairs.filter(pair => !pair.model).map(pair => pair.label).sort(), ['dimissi / commisso', 'permittebat / committi']);
});
