function element(doc, tag, text) {
  const node = doc.createElement(tag);
  if (text) node.textContent = text;
  return node;
}

function printCard(card, doc) {
  const copy = card.cloneNode(true);
  // La copia solo contiene lectura: evita IDs duplicados, controles y enlaces
  // de práctica que no forman parte de la ficha impresa.
  for (const node of [copy, ...copy.querySelectorAll('*')]) {
    for (const attribute of ['id', 'tabindex', 'aria-controls', 'aria-labelledby', 'aria-describedby']) {
      node.removeAttribute(attribute);
    }
  }
  copy.querySelectorAll('.actions, .family-actions, button, input, select').forEach(node => node.remove());
  const source = card.querySelector('.pau-source');
  if (source) {
    const reference = element(doc, 'p');
    reference.className = 'study-print-reference';
    const link = element(doc, 'a', source.href);
    link.href = source.href;
    reference.append('Enunciado PAU: ', link);
    copy.append(reference);
  }
  return copy;
}

export function renderPrintSelection(selection, doc = globalThis.document) {
  const output = element(doc, 'section');
  output.id = 'study-print-output';
  output.setAttribute('aria-label', 'Selección para imprimir');
  output.append(element(doc, 'p', 'ScholaClassica'), element(doc, 'h1', selection.title),
    element(doc, 'p', selection.course), element(doc, 'h2', selection.mode));
  if (selection.filters.length) {
    const filters = element(doc, 'dl');
    filters.className = 'study-print-filters';
    for (const { label, value, term, lang } of selection.filters) {
      const description = element(doc, 'dd');
      const text = term ? element(doc, 'i', value) : doc.createTextNode(value);
      if (lang) text.lang = lang;
      description.append(text);
      filters.append(element(doc, 'dt', label), description);
    }
    output.append(filters);
  } else output.append(element(doc, 'p', 'Sin filtros activos.'));
  output.append(element(doc, 'p', selection.cards.length
    ? selection.cards.length + ' ' + selection.itemLabel[selection.cards.length === 1 ? 0 : 1] + '.'
    : 'No hay familias o soluciones desplegadas en esta selección.'));
  const cards = element(doc, 'div');
  cards.className = 'study-print-cards';
  cards.append(...selection.cards.map(card => printCard(card, doc)));
  output.append(cards);
  const reference = element(doc, 'p');
  reference.className = 'study-print-reference study-print-selection-link';
  const link = element(doc, 'a', selection.url);
  link.href = selection.url;
  reference.append('Selección en ScholaClassica: ', link);
  output.append(reference);
  return output;
}

export function installStudyActions({ getSelection, document: doc = globalThis.document,
  window: win = globalThis.window } = {}) {
  const byId = id => doc.getElementById(id);
  const copyButton = byId('study-copy-link');
  const fallback = byId('study-copy-fallback');
  const copyInput = byId('study-copy-url');
  const status = byId('study-action-status');

  function closeFallback() {
    fallback.hidden = true;
    status.textContent = '';
    copyButton.focus();
  }

  copyButton.addEventListener('click', async () => {
    const url = win.location.href;
    try {
      if (!win.navigator.clipboard?.writeText) throw Error('Portapapeles no disponible');
      await win.navigator.clipboard.writeText(url);
      fallback.hidden = true;
      status.textContent = 'Enlace copiado.';
    } catch {
      copyInput.value = url;
      fallback.hidden = false;
      status.textContent = 'El enlace está seleccionado para copiarlo manualmente.';
      copyInput.focus();
      copyInput.select();
    }
  });
  byId('study-copy-close').addEventListener('click', closeFallback);
  copyInput.addEventListener('keydown', event => {
    if (event.key === 'Escape') { event.preventDefault(); closeFallback(); }
  });

  function clearPrint() { byId('study-print-output')?.remove(); }
  function preparePrint(selection = getSelection()) {
    clearPrint();
    const output = renderPrintSelection(selection, doc);
    doc.body.append(output);
  }
  byId('study-print').addEventListener('click', () => {
    const selection = getSelection();
    if (!selection.cards.length) {
      status.textContent = 'Despliega al menos una familia o solución antes de imprimir.';
      return;
    }
    status.textContent = '';
    preparePrint(selection);
    win.print();
  });
  // También respeta la selección si se imprime desde el menú del navegador.
  win.addEventListener('beforeprint', () => preparePrint());
  win.addEventListener('afterprint', clearPrint);
  return {
    resetFeedback() {
      fallback.hidden = true;
      status.textContent = '';
      clearPrint();
    },
  };
}
