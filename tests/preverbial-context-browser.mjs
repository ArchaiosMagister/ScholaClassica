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
  assert.equal(await page.locator('#pau-entries article').count(), 3);
  assert.equal(await page.locator('#pau-entries details[open]').count(), 3);
  assert.deepEqual(await page.locator('.pau-kind').allTextContents(), ['Examen PAU', 'Examen PAU', 'Modelo PAU']);
  await noOverflow();
  await page.selectOption('#pau-year', '2025');
  assert.equal(await page.locator('#pau-entries article').count(), 2);
  await page.selectOption('#pau-session', 'julio-reserva');
  assert.equal(await page.locator('#pau-entries article').count(), 1);
  await page.getByRole('link', { name: 'Practicar este ejercicio' }).click();
  await page.waitForSelector('#practice:not([hidden])');
  assert.equal(await page.inputValue('#round'), 'pau-cv-2025-julio-reserva');
  assert.deepEqual(await page.locator('#round optgroup').evaluateAll(groups => groups.map(group => group.label)),
    ['Exámenes PAU', 'Modelos PAU', 'Práctica por familias']);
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
  assert.equal(await page.locator('#pau-entries article').count(), 1);
  assert.equal(await page.locator('.pau-kind').textContent(), 'Modelo PAU');
  await page.selectOption('#pau-kind', 'exam');
  assert.equal(await page.locator('#pau-entries article').count(), 0);
  assert.equal(await page.locator('#study-empty').isVisible(), true);
  await page.locator('#study-reset').click();
  await page.locator('#families-view').click();
  await page.fill('#study-search', 'proferunt');
  assert.equal(await page.locator('#study-count').textContent(), '1 familia');
  assert.ok((await page.locator('.study-match').textContent()).includes('proferunt → profero → fero'));
  await page.fill('#study-search', 'ad-');
  assert.equal(await page.locator('#study-count').textContent(), '76 familias');
  await page.fill('#study-search', '');
  await page.selectOption('#study-prefix', 're');
  assert.equal(await page.locator('#study-count').textContent(), '79 familias');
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
      assert.equal(await offlinePage.locator('#pau-entries article').count(), 3);
      assert.equal(await offlinePage.locator('#pau-entries .worked-solution[open]').count(), 3);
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
      assert.equal(await offlinePage.locator('#round option').count(), 113);
      console.log('Preverbial offline: tres soluciones, estilo, tema, icono y regreso a práctica sin worker del portal comprobados.');
    } finally { await offlineContext.close(); }
  }
  assert.deepEqual(errors, []);
  console.log('Preverbial: PAU resueltas, filtros, búsqueda, contexto entre modos, puntuación y móvil comprobados.');
} finally {
  await browser?.close();
  await new Promise(ok => server.close(ok));
}
