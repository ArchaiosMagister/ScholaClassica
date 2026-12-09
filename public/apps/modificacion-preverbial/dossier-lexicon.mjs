import { families } from './banco.mjs';
import { dossierFamilies, dossierSupplementDerivatives } from './pau-dossier.mjs';

// Léxico complementario de consulta, independiente del corrector de práctica.
export function dossierFamily(base) {
  const family = families[base] ?? dossierFamilies[base];
  if (!family) return null;
  const additional = dossierSupplementDerivatives[base];
  return additional ? {...family, derivatives: [...family.derivatives, ...additional]} : family;
}

export function verifyStudySolution(round) {
  if (round.prompts.length !== 2 || round.words.length !== 5 ||
      round.archiveDerivatives?.length !== 5 ||
      new Set(round.words).size !== 5) return false;
  const compounds = round.prompts.flatMap(p => p.model);
  if (compounds.length !== 5 || new Set(compounds).size !== 5) return false;
  const classes = new Map(), used = new Set();
  for (const [index, prompt] of round.prompts.entries()) {
    const family = dossierFamily(prompt.base);
    if (!family || prompt.model.length === 0 ||
        !prompt.model.every(lemma => family.compounds.some(([entry]) => entry === lemma))) return false;
    const group = round.exam?.sourceGroups?.[index];
    if (group && !round.exam.flexibleTotal && prompt.model.length !== group.count) return false;
    if (group && !group.options.some(p => p.form === prompt.form && p.lemma === prompt.lemma && p.base === prompt.base)) return false;
    classes.set(prompt.base, new Set());
  }
  for (const [index, entry] of round.archiveDerivatives.entries()) {
    if (entry[2] !== round.words[index]) return false;
    const [origin, wordClass] = entry;
    const prompt = round.prompts.find(p =>
      (p.base === origin || p.model.includes(origin)) &&
      dossierFamily(p.base).derivatives.some(row => row.every((value, i) => value === entry[i])));
    if (!prompt || classes.get(prompt.base).has(wordClass)) return false;
    classes.get(prompt.base).add(wordClass);
    used.add(prompt.base);
  }
  return used.size === 2;
}
