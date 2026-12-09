import { dossierFamily, verifyStudySolution } from './dossier-lexicon.mjs';
import { families } from './banco.mjs';
import { correctRound } from './corrector.mjs';
import { baseAnalysis, renderModel } from './solution.mjs';
import { formationNotesFor } from './formation-notes.mjs';

function* combinations(items, count, start = 0, selected = []) {
  if (!count) { yield selected; return; }
  for (let i = start; i <= items.length - count; i++) yield* combinations(items, count - 1, i + 1, [...selected, items[i]]);
}

// Busca únicamente en el banco existente y maximiza las clases de palabra
// disponibles para cada forma. Ningún ejemplo se crea por analogía.
function optionExamples(option, count, preferred) {
  const family = dossierFamily(option.base);
  if (!family) return null;
  const compounds = family.compounds.map(([lemma]) => lemma);
  const candidates = function* () {
    if (preferred?.length === count && preferred.every(lemma => compounds.includes(lemma))) yield preferred;
    yield* combinations(compounds, count);
  };
  let best = null;
  const maxClasses = new Set(family.derivatives.map(([, kind]) => kind)).size;
  for (const model of candidates()) {
    const classes = new Map();
    for (const entry of family.derivatives) {
      const [origin, wordClass] = entry;
      if ((origin === option.base || model.includes(origin)) && !classes.has(wordClass)) classes.set(wordClass, entry);
    }
    const words = [...classes.values()];
    if (!best || words.length > best.words.length) best = { ...option, count, model, words };
    if (words.length === maxClasses) break;
  }
  return best;
}

export function alternativeModelsFor(round) {
  const groups = round.exam?.sourceGroups ?? [];
  if (!groups.some(group => group.options.length > 1)) return null;
  const examples = groups.map(group => group.options.map(option => optionExamples(option, group.count,
    round.prompts.find(prompt => prompt.form === option.form && prompt.base === option.base)?.model)));
  const pairs = [];
  for (const first of examples[0]) for (const second of examples[1]) {
    if (!first || !second) continue;
    if (round.prompts[0].form === first.form && round.prompts[1].form === second.form) continue;
    const label = first.form + ' / ' + second.form;
    if (first.base === second.base) {
      pairs.push({ label, reason: 'Las dos formas pertenecen a la misma familia. Se muestran por separado; elige o combina otras bases para no repetir clases ni compuestos.' });
      continue;
    }
    let take = Math.min(3, first.words.length);
    if (5 - take > second.words.length) take = 5 - second.words.length;
    if (take > first.words.length || take < 1 || take >= 5 || 5 - take > second.words.length) {
      pairs.push({ label, reason: 'El banco no documenta cinco derivados de clases distintas para esta pareja. Se ofrecen los ejemplos por forma, sin presentar una solución incompleta como válida.' });
      continue;
    }
    const prompts = [first, second].map(({ form, lemma, base, model }) => ({ form, lemma, base, model }));
    const entries = [...first.words.slice(0, take), ...second.words.slice(0, 5 - take)];
    const words = entries.map(entry => entry[2]);
    const model = { prompts, words };
    if (correctRound(model, prompts.map(prompt => prompt.model), words).points === 10) pairs.push({ label, model });
    else if (verifyStudySolution({...model, archiveDerivatives: entries})) pairs.push({ label, model: {...model, archiveDerivatives: entries} });
    else pairs.push({ label, reason: 'Esta pareja requiere revisión léxica adicional.' });
  }
  return { examples, pairs };
}

function el(doc, tag, text, lang) {
  const node = doc.createElement(tag);
  if (text) node.textContent = text;
  if (lang) node.lang = lang;
  return node;
}
export function renderAlternativeModels(round, doc = globalThis.document) {
  const result = alternativeModelsFor(round);
  if (!result) return null;
  const details = el(doc, 'details');
  details.className = 'pau-alternatives';
  details.append(el(doc, 'summary', 'Todas las formas y otras combinaciones'),
    el(doc, 'p', 'Ejemplos por base. No se cuentan dobletes ni se repiten clases dentro de una familia.'));
  for (const [index, options] of result.examples.entries()) {
    details.append(el(doc, 'h4', 'Grupo ' + (index + 1) + ' · ' + round.exam.sourceGroups[index].count + ' compuestos'));
    const list = el(doc, 'ul');
    for (const option of options) {
      if (!option) continue;
      const item = el(doc, 'li');
      item.append(baseAnalysis(option, doc));
      if (option.text) item.append(' (texto ' + option.text + ')');
      item.append(' — ', el(doc, 'i', option.model.join(', '), 'la'), '.');
      const notes = formationNotesFor(option);
      if (notes.length) item.append(' ' + notes.join(' '));
      const words = el(doc, 'p');
      words.append('Derivados: ');
      option.words.forEach(([origin, kind, es, val], n) => {
        if (n) words.append('; ');
        words.append(el(doc, 'i', es, 'es'));
        if (val && val !== es) words.append(' / ', el(doc, 'i', val, 'ca-valencia'));
        words.append(' (' + kind + ', de ', el(doc, 'i', origin, 'la'), ')');
      });
      item.append(words);
      list.append(item);
    }
    details.append(list);
  }
  details.append(el(doc, 'h4', 'Otras soluciones completas'));
  for (const pair of result.pairs) {
    if (pair.model) {
      const model = renderModel(pair.model, { headingLevel: 4, document: doc });
      model.querySelector('summary').replaceChildren(el(doc, 'i', pair.label, 'la'));
      details.append(model);
    } else {
      const note = el(doc, 'p');
      note.append(el(doc, 'i', pair.label, 'la'), ': ' + pair.reason);
      details.append(note);
    }
  }
  return details;
}
