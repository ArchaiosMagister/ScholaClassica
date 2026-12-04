import { families } from './banco.mjs';
import { correctRound } from './corrector.mjs';

export function solutionData(round) {
  const corrected = correctRound(round, round.prompts.map(prompt => prompt.model), round.words);
  return {
    bases: round.prompts.map(prompt => ({ ...prompt, meaning: families[prompt.base].meaning })),
    words: corrected.words.map(({ entry: [origin, wordClass, es] }, index) => ({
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
  const forms = lemma === base ? [form, base] : [form, lemma, base];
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
    row.append(baseAnalysis(prompt, doc), ' («' + prompt.meaning + '»). ',
      'Compuestos como ', el(doc, 'i', prompt.model.join(', '), 'la'), '.');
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
  return model;
}
