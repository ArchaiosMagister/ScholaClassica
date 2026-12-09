import { dossierFamily } from './dossier-lexicon.mjs';
import { formationNotesFor } from './formation-notes.mjs';
import { families } from './banco.mjs';
import { correctRound } from './corrector.mjs';

// La forma flexionada no se segmenta: la composición procede del lema
// documentado en su familia, incluidos los componentes que no son preverbios.
export function formationFor({ base, lemma }) {
  const family = dossierFamily(base);
  if (!family) return null;
  if (lemma === (family.lemma ?? base)) return { kind: 'simple' };
  const compound = family.compounds.find(([entry]) => entry === lemma);
  if (!compound?.[2]) return null;
  const label = family.compositionLabel ?? 'Preverbio';
  return { kind: label === 'Preverbio' ? 'preverb' : 'component', label, prefix: compound[2] };
}

export function solutionData(round) {
  const corrected = round.archiveDerivatives ? null : correctRound(round, round.prompts.map(prompt => prompt.model), round.words);
  const entries = round.archiveDerivatives ?? corrected.words.map(({ entry }) => entry);
  return {
    bases: round.prompts.map(prompt => ({ ...prompt, meaning: dossierFamily(prompt.base).meaning,
      formation: formationFor(prompt) })),
    words: entries.map(([origin, wordClass, es], index) => ({
      text: round.words[index], origin, wordClass,
      lang: round.words[index] === es ? 'es' : 'ca-valencia',
    })),
  };
}

function el(doc, tag, text, lang) {
  const node = doc.createElement(tag);
  if (text) node.textContent = text;
  if (lang) node.lang = lang;
  return node;
}

export function baseAnalysis({ form, lemma, base }, doc = globalThis.document) {
  const result = el(doc, 'strong');
  const baseLabel = base === 'cand-historica' ? 'cand- / cend-' : base;
  const forms = [form, lemma, baseLabel].filter((value, index, list) => index === 0 || value !== list[index - 1]);
  forms.forEach((value, index) => {
    if (index) result.append(' → ');
    result.append(el(doc, 'i', value, 'la'));
  });
  return result;
}

export function renderModel(round, { expanded = false, headingLevel = 3, document: doc = globalThis.document } = {}) {
  const data = solutionData(round);
  const model = el(doc, 'details');
  model.className = 'worked-solution';
  model.open = expanded;
  model.append(el(doc, 'summary', 'Una solución posible'));
  const examples = el(doc, 'ul');
  for (const prompt of data.bases) {
    const row = el(doc, 'li');
    row.append(baseAnalysis(prompt, doc), ' («' + prompt.meaning + '»). ');
    if (prompt.formation) {
      const formation = el(doc, 'span');
      formation.className = 'solution-formation';
      if (prompt.formation.kind === 'simple') formation.textContent = 'Forma simple, sin preverbio.';
      else formation.append(prompt.formation.label + ': ',
        el(doc, 'i', prompt.formation.prefix + (prompt.formation.kind === 'preverb' ? '-' : ''), 'la'), '.');
      row.append(formation, ' ');
    }
    const notes = formationNotesFor(prompt);
    if (notes.length) row.append(el(doc, 'span', notes.join(' ') + ' '));
    row.append('Compuestos como ', el(doc, 'i', prompt.model.join(', '), 'la'), '.');
    examples.append(row);
  }
  model.append(examples, el(doc, headingLevel === 4 ? 'h4' : 'h3', 'Derivados'));
  const words = el(doc, 'ul');
  for (const { text, lang, wordClass, origin } of data.words) {
    const row = el(doc, 'li');
    const word = el(doc, 'strong');
    word.append(el(doc, 'i', text, lang));
    row.append(word, ' · ' + wordClass + ' de ', el(doc, 'i', origin, 'la'));
    words.append(row);
  }
  model.append(words);
  for (const note of round.archiveNotes ?? []) model.append(el(doc, 'p', note));
  return model;
}
