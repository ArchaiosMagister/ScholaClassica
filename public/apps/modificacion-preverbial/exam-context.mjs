function el(doc, tag, text, lang) {
  const node = doc.createElement(tag);
  if (text) node.textContent = text;
  if (lang) node.lang = lang;
  return node;
}

// Las alternativas pertenecen al enunciado; los prompts son la pareja que
// desarrolla esta propuesta. La práctica no anticipa las bases de la respuesta.
export function renderExamContext(round, { practice = false, document: doc = globalThis.document } = {}) {
  const groups = round.exam?.sourceGroups;
  const alternatives = groups?.some(group => group.options.length > 1);
  const reading = round.exam?.reading;
  const flexible = round.exam?.flexibleTotal;
  if (!alternatives && !reading && !flexible) return null;
  const context = el(doc, 'section');
  context.className = 'exam-context';
  context.setAttribute('aria-label', 'Contexto del enunciado PAU');
  const heading = el(doc, 'p');
  heading.append(el(doc, 'strong', 'Sobre el enunciado'));
  context.append(heading);
  if (flexible) {
    context.append(el(doc, 'p', 'El enunciado pide al menos cinco compuestos en total, sin fijar el reparto por base, y cinco palabras evolucionadas. El reparto de esta solución es una propuesta.'));
  }
  if (alternatives) {
    const list = el(doc, 'ul');
    for (const { count, options, minimum } of groups) {
      const item = el(doc, 'li', (minimum ? 'Al menos ' : '') + count + ' compuestos a partir de ');
      options.forEach(({ form, text }, index) => {
        if (index) item.append(' y/o ');
        item.append(el(doc, 'i', form, 'la'));
        if (text) item.append(' (texto ' + text + ')');
      });
      item.append('.');
      list.append(item);
    }
    const choice = el(doc, 'p', 'El examen permite combinar las bases de cada grupo. Esta propuesta desarrolla ');
    round.prompts.forEach(({ form }, index) => {
      if (index) choice.append(' y ');
      choice.append(el(doc, 'i', form, 'la'));
    });
    choice.append(round.studyOnly ? '.' : '; son también las formas de la práctica guiada.');
    context.append(list, choice);
  }
  if (reading) {
    const note = el(doc, 'p');
    note.className = 'exam-reading';
    note.append('Aquí se interpreta ', el(doc, 'i', reading.form, 'la'), ' como ' + reading.description);
    if (!practice) note.append(' de ', el(doc, 'i', reading.lemma, 'la'), ', con base ', el(doc, 'i', reading.base, 'la'));
    note.append('. El PDF no aporta un contexto que descarte su lectura como ' + reading.alternative.description);
    if (!practice) note.append(' de ', el(doc, 'i', reading.alternative.lemma, 'la'), ', con base ',
      el(doc, 'i', reading.alternative.base, 'la'));
    note.append('. La solución y la práctica siguen la primera lectura.');
    context.append(note);
  }
  return context;
}
