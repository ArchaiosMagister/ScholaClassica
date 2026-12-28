import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { resolve, extname, sep } from 'node:path';
import { pathToFileURL } from 'node:url';
import { rounds } from '../public/apps/modificacion-preverbial/banco.mjs';

const { chromium } = await import('playwright').catch(error => {
  if (!process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES) throw error;
  return import(pathToFileURL(resolve(process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES, 'playwright/index.mjs')));
});
const root = resolve(import.meta.dirname, '..', process.env.PREVERBIAL_TEST_ROOT || 'public');
const mime = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript',
  '.mjs': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png' };
const server = createServer(async (req, res) => {
  try {
    const path = new URL(req.url, 'http://localhost/').pathname;
    const file = resolve(root, '.' + decodeURIComponent(path) + (path.endsWith('/') ? 'index.html' : ''));
    if (!file.startsWith(root + sep)) throw Error('Ruta fuera del sitio');
    res.setHeader('content-type', mime[extname(file)] || 'application/octet-stream');
    res.setHeader('cache-control', 'no-store');
    res.end(await readFile(file));
  } catch { res.writeHead(404); res.end('Not found'); }
});
await new Promise(ok => server.listen(0, '127.0.0.1', ok));
const base = 'http://127.0.0.1:' + server.address().port + '/apps/modificacion-preverbial/';
let browser;
try {
  browser = await chromium.launch({ headless: true,
    ...(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {}) });
  const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  const noOverflow = async () => assert.equal(await page.evaluate(() =>
    document.documentElement.scrollWidth <= document.documentElement.clientWidth), true, 'Sin desbordamiento en móvil');
  const waitStudy = async () => page.waitForFunction(() => document.getElementById('study-count')?.textContent);

  await page.goto(base + 'estudio.html?view=pau');
  await waitStudy();
  assert.equal(await page.locator('#pau-entries article').count(), 74);
  assert.equal(await page.locator('#pau-entries details[open]').count(), 74);
  const documentKinds = await page.locator('.pau-kind').allTextContents();
  assert.equal(documentKinds.filter(kind => kind === 'Examen PAU').length, 73);
  assert.equal(documentKinds.filter(kind => kind === 'Modelo PAU').length, 1);
  assert.deepEqual(await page.locator('#pau-year option').evaluateAll(options =>
    options.map(option => option.value).filter(value => value !== 'all').sort()),
  Array.from({length: 21}, (_, i) => String(2006 + i)));
  await noOverflow();
  await page.selectOption('#pau-year', '2008');
  await page.selectOption('#pau-session', 'septiembre-a');
  assert.equal(await page.locator('#pau-entries article').count(), 1);
  assert.match(await page.locator('.dossier-source').textContent(), /pág\. 6/);
  assert.match(await page.locator('.worked-solution').textContent(), /duplicavit.*plico/);
  assert.equal(await page.locator('#pau-entries .pau-source').count(), 0);
  assert.equal(await page.getByRole('link', {name:'Practicar este ejercicio'}).count(), 0);
  await page.locator('#study-reset').click();
  await page.selectOption('#pau-year', '2025');
  assert.equal(await page.locator('#pau-entries article').count(), 4);
  await page.selectOption('#pau-session', 'julio-reserva');
  assert.equal(await page.locator('#pau-entries article').count(), 1);
  await page.getByRole('link', { name: 'Practicar este ejercicio' }).click();
  await page.waitForSelector('#practice:not([hidden])');
  assert.equal(await page.inputValue('#round'), 'pau-cv-2025-julio-reserva');
  assert.deepEqual(await page.locator('#round optgroup').evaluateAll(groups => groups.map(group => group.label)),
    ['Exámenes PAU', 'Modelos PAU', 'Práctica por familias']);
  assert.equal(await page.locator('#round option').count(), 125);
  await noOverflow();
  await page.locator('#study-link').click();
  await waitStudy();
  assert.equal(await page.inputValue('#pau-year'), '2025');
  assert.equal(await page.inputValue('#pau-session'), 'julio-reserva');
  assert.equal(await page.locator('#pau-entries article').count(), 1);
  await page.reload();
  await waitStudy();
  assert.equal(await page.inputValue('#pau-session'), 'julio-reserva');

  await page.locator('#study-reset').click();
  await page.selectOption('#pau-year', '2026');
  assert.equal(await page.locator('#pau-entries article').count(), 4);
  const kinds2026 = await page.locator('.pau-kind').allTextContents();
  assert.equal(kinds2026.filter(kind => kind === 'Examen PAU').length, 3);
  assert.equal(kinds2026.filter(kind => kind === 'Modelo PAU').length, 1);
  await page.selectOption('#pau-kind', 'exam');
  assert.equal(await page.locator('#pau-entries article').count(), 3);
  await page.selectOption('#pau-session', 'junio-solapamiento');
  assert.equal(await page.locator('#pau-entries article').count(), 1);
  assert.equal(await page.locator('#pau-entries article').getAttribute('id'), 'pau-cv-2026-junio-solap');
  await page.getByRole('link', { name: 'Practicar este ejercicio' }).click();
  await page.waitForSelector('#practice:not([hidden])');
  assert.equal(await page.inputValue('#round'), 'pau-cv-2026-junio-solap');
  assert.equal(new URL(page.url()).searchParams.get('session'), 'junio-solapamiento');
  await page.locator('#study-link').click();
  await waitStudy();
  assert.equal(await page.inputValue('#pau-year'), '2026');
  assert.equal(await page.inputValue('#pau-session'), 'junio-solapamiento');
  assert.equal(await page.locator('#pau-entries article').count(), 1);
  await page.locator('#study-reset').click();
  await page.selectOption('#pau-year', '2024');
  await page.selectOption('#pau-kind', 'model');
  assert.equal(await page.locator('#pau-entries article').count(), 0);
  assert.equal(await page.locator('#study-empty').isVisible(), true);
  await page.locator('#study-reset').click();
  await page.locator('#families-view').click();
  await page.fill('#study-search', 'proferunt');
  assert.equal(await page.locator('#study-count').textContent(), '1 familia');
  assert.ok((await page.locator('.study-match').textContent()).includes('proferunt → profero → fero'));
  await page.fill('#study-search', 'sequebatur');
  assert.equal(await page.locator('#study-count').textContent(), '1 familia');
  assert.match(await page.locator('.study-family > summary').textContent(), /^sequor, sequi/);
  assert.ok((await page.locator('.study-match').textContent()).includes('sequebatur → sequor'));
  await page.locator('#pau-view').click();
  await page.selectOption('#study-family', 'sequor');
  assert.equal(await page.locator('#pau-entries article').count(), 1,
    'Una alternativa no elegida en la solución debe localizar su examen por forma y familia');
  assert.equal(await page.locator('#pau-entries article').getAttribute('id'), 'pau-cv-2023-junio');
  await page.getByRole('link', { name: 'Practicar este ejercicio' }).click();
  await page.waitForSelector('#practice:not([hidden])');
  assert.equal(await page.inputValue('#round'), 'pau-cv-2023-junio');
  const historicalContext = page.locator('#round-exam-context');
  assert.deepEqual(await historicalContext.locator('li i[lang="la"]').allTextContents(),
    ['pervenit', 'sequebatur', 'refectus', 'vastavit']);
  assert.doesNotMatch(await historicalContext.textContent(), /\b(?:pervenio|venio|sequor|reficio|facio|vasto)\b/,
    'La práctica conserva las cuatro formas del enunciado sin revelar sus lemas ni bases');
  await noOverflow();
  await page.locator('#study-link').click();
  await waitStudy();
  await page.locator('#study-reset').click();
  await page.locator('#families-view').click();
  await page.fill('#study-search', 'ad-');
  assert.equal(await page.locator('#study-count').textContent(), '76 familias');
  await page.fill('#study-search', '');
  await page.selectOption('#study-prefix', 're');
  assert.equal(await page.locator('#study-count').textContent(), '80 familias');
  assert.equal(await page.locator('.study-origin h3').filter({ hasText: 'resequor' }).count(), 1);
  await page.selectOption('#study-prefix', 'all');
  await page.fill('#study-search', 'atañer');
  assert.match(await page.locator('.exact-match h3').textContent(), /attingo/);
  assert.match(await page.locator('.exact-match mark ~ details').first().innerText(), /attangere/);
  await noOverflow();

  await page.goto(base + 'estudio.html?subject=lat1&unit=4&family=capio');
  await waitStudy();
  assert.equal(await page.locator('#study-views').isVisible(), false);
  await page.locator('.family-actions a').click();
  await page.waitForSelector('#practice:not([hidden])');
  assert.equal(await page.inputValue('#practice-unit'), '4');
  assert.equal(await page.inputValue('#practice-family'), 'capio');
  const selected = await page.inputValue('#round');
  await page.locator('#study-link').click();
  await waitStudy();
  assert.equal(await page.inputValue('#study-unit'), '4');
  assert.equal(await page.inputValue('#study-family'), 'capio');
  await page.locator('#practice-link').click();
  await page.waitForSelector('#practice:not([hidden])');
  assert.equal(await page.inputValue('#round'), selected);

  await page.goto(base + 'estudio.html?view=pau&year=2025&session=junio-reserva');
  await waitStudy();
  assert.equal(await page.locator('#pau-entries article').count(), 1);
  assert.equal(await page.locator('#pau-entries article').getAttribute('id'), 'pau-cv-2025-junio-reserva');
  const reading = await page.locator('#pau-entries .exam-reading').textContent();
  assert.match(reading, /\bresident\b/);
  assert.match(reading, /\bpresente\b/);
  assert.match(reading, /\bresideo\b/);
  await page.getByRole('link', { name: 'Practicar este ejercicio' }).click();
  await page.waitForSelector('#practice:not([hidden])');
  assert.equal(await page.inputValue('#round'), 'pau-cv-2025-junio-reserva');
  const practiceReading = await page.locator('#round-exam-context .exam-reading').textContent();
  assert.match(practiceReading, /\bresident\b/);
  assert.match(practiceReading, /\bpresente\b/);
  assert.doesNotMatch(practiceReading, /\b(?:resideo|resido|sedeo|sido)\b/,
    'La nota de lectura en práctica no revela el lema ni su base');
  await noOverflow();

  const round = rounds.find(item => item.id === 'pau-cv-2025-junio');
  await page.goto(base + 'index.html?round=' + round.id);
  await page.waitForSelector('#practice:not([hidden])');
  for (const [index, prompt] of round.prompts.entries()) await page.fill('#base-' + index, prompt.base);
  await page.locator('#submit-stage').click();
  for (const [index, prompt] of round.prompts.entries()) {
    for (const [position, answer] of prompt.model.entries()) await page.fill('#compound-' + index + '-' + (position + 1), answer);
  }
  await page.locator('#submit-stage').click();
  for (const [index, word] of round.words.entries()) await page.fill('#word-' + index, word);
  await page.locator('#submit-stage').click();
  assert.ok((await page.locator('#result').textContent()).includes('1,0 / 1'));
  assert.equal(await page.locator('#compound-score').textContent(), '5 de 5');
  assert.equal(await page.locator('#word-score').textContent(), '5 de 5');
  await page.locator('.worked-solution > summary').click();
  assert.equal(await page.locator('.worked-solution i[lang="es"]').first().evaluate(node => getComputedStyle(node).fontStyle), 'italic');
  await noOverflow();
  await page.locator('#round-study').click();
  await waitStudy();
  assert.equal(await page.locator('#pau-entries article').count(), 1);
  assert.equal(await page.locator('#pau-entries article').getAttribute('id'), round.id);

  if (process.env.PREVERBIAL_TEST_ROOT === 'dist') {
    // A fresh context installs only this module's worker. Parent/HTTP caches
    // must not conceal a missing dependency of the standalone offline view.
    const offlineContext = await browser.newContext({ serviceWorkers: 'allow' });
    try {
      const offlinePage = await offlineContext.newPage();
      offlinePage.on('pageerror', error => errors.push(error.message));
      await offlinePage.goto(base + 'index.html');
      await offlinePage.waitForSelector('#practice:not([hidden])');
      await offlinePage.evaluate(async () => {
        await navigator.serviceWorker.register('./sw.js', { scope: './' });
        await navigator.serviceWorker.ready;
      });
      await offlinePage.reload();
      await offlinePage.waitForFunction(() => navigator.serviceWorker.controller?.scriptURL.endsWith('/modificacion-preverbial/sw.js'));
      assert.deepEqual(await offlinePage.evaluate(async () =>
        (await navigator.serviceWorker.getRegistrations()).map(registration => registration.scope)), [base],
      'La prueba offline no instala el worker del portal');
      await offlineContext.setOffline(true);
      await offlinePage.goto(base + 'estudio.html?view=pau');
      await offlinePage.waitForFunction(() => document.getElementById('study-count')?.textContent);
      assert.equal(await offlinePage.locator('#pau-entries article').count(), 74);
      assert.equal(await offlinePage.locator('#pau-entries .worked-solution[open]').count(), 74);
      const assets = await offlinePage.evaluate(async () => Promise.all(
        ['../../style.css', '../../theme.js', '../../icons/icon.svg'].map(async path => {
          const response = await fetch(new URL(path, location.href), { cache: 'reload' });
          return { path, ok: response.ok, size: (await response.arrayBuffer()).byteLength };
        })));
      assert.ok(assets.every(asset => asset.ok && asset.size > 0),
        'El worker preverbial sirve las dependencias globales exactas sin conexión: ' + JSON.stringify(assets));
      await offlinePage.locator('#practice-link').click();
      await offlinePage.waitForSelector('#practice:not([hidden])');
      assert.equal(await offlinePage.locator('#bases .base-field').count(), 2);
      assert.equal(await offlinePage.locator('#round option').count(), 125);
      console.log('Preverbial offline: 74 soluciones de estudio, 125 rondas, estilo, tema, icono y regreso a práctica sin worker del portal comprobados.');
    } finally { await offlineContext.close(); }
  }
  assert.deepEqual(errors, []);
  console.log('Preverbial: PAU resueltas, filtros, búsqueda, contexto entre modos, puntuación y móvil comprobados.');
} finally {
  await browser?.close();
  await new Promise(ok => server.close(ok));
}
