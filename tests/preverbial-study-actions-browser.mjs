import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { resolve, extname, sep } from 'node:path';
import { pathToFileURL } from 'node:url';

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
const origin = 'http://127.0.0.1:' + server.address().port;
const base = origin + '/apps/modificacion-preverbial/';
let browser;
try {
  browser = await chromium.launch({ headless: true,
    ...(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {}) });
  const context = await browser.newContext({ viewport: { width: 390, height: 844 },
    permissions: ['clipboard-read', 'clipboard-write'] });
  await context.addInitScript(() => {
    window.__printCalls = 0;
    window.print = () => {
      window.__printCalls += 1;
      window.dispatchEvent(new Event('beforeprint'));
    };
  });
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  const waitStudy = async () => page.waitForFunction(() => document.getElementById('study-count')?.textContent);
  const snapshot = () => page.evaluate(() => ({
    url: location.href, title: document.title,
    open: [...document.querySelectorAll('#study-entries details, #pau-entries details')].map(card => card.open),
  }));

  await page.goto(base + 'estudio.html?view=pau&year=2025&session=julio-reserva&kind=exam&round=pau-cv-2025-julio-reserva');
  await waitStudy();
  assert.equal(await page.locator('#pau-entries article').count(), 1);
  assert.deepEqual(await page.locator('.solution-formation').allTextContents(),
    ['Preverbio: ad-.', 'Forma simple, sin preverbio.']);
  assert.equal(await page.locator('.solution-formation i').getAttribute('lang'), 'la');
  await page.locator('#study-copy-link').click();
  await page.waitForFunction(() => document.getElementById('study-action-status').textContent === 'Enlace copiado.');
  assert.equal(await page.evaluate(() => navigator.clipboard.readText()), page.url());

  // La denegación del permiso ofrece el enlace actual, seleccionado y etiquetado.
  await page.evaluate(() => Object.defineProperty(navigator, 'clipboard', { configurable: true,
    value: { writeText: async () => { throw new DOMException('Denied', 'NotAllowedError'); } } }));
  await page.locator('#study-copy-link').click();
  assert.equal(await page.locator('#study-copy-fallback').isVisible(), true);
  assert.equal(await page.getByLabel('Enlace de esta selección', { exact: true }).inputValue(), page.url());
  assert.deepEqual(await page.locator('#study-copy-url').evaluate(input =>
    [document.activeElement === input, input.selectionStart, input.selectionEnd]), [true, 0, page.url().length]);
  await page.locator('#study-copy-url').press('Escape');
  assert.equal(await page.locator('#study-copy-fallback').isVisible(), false);
  assert.equal(await page.locator('#study-copy-link').evaluate(button => document.activeElement === button), true);
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth), true);

  const beforePAU = await snapshot();
  const source = await page.locator('.pau-source').getAttribute('href');
  await page.locator('#study-print').click();
  assert.equal(await page.evaluate(() => window.__printCalls), 1);
  assert.equal(await page.locator('#study-print-output .pau-card').count(), 1);
  assert.equal(await page.locator('#study-print-output .study-print-reference a').first().getAttribute('href'), source);
  assert.equal(await page.locator('#study-print-output .actions').count(), 0);
  assert.match(await page.locator('#study-print-output').textContent(), /Latín II · PAU valenciana/);
  assert.match(await page.locator('#study-print-output .study-print-filters').textContent(), /Año2025ConvocatoriaJulio · reservaDocumentoExámenes PAU/);
  assert.equal(await page.locator('#study-print-output .study-print-selection-link a').getAttribute('href'), beforePAU.url);
  assert.deepEqual(await snapshot(), beforePAU);

  await page.evaluate(() => { document.documentElement.dataset.theme = 'oled'; });
  await page.emulateMedia({ media: 'print' });
  assert.equal(await page.locator('#study-print-output').isVisible(), true);
  assert.equal(await page.locator('#contenido').isVisible(), false);
  assert.equal(await page.locator('#study-print-output .solution-formation i').evaluate(node => getComputedStyle(node).fontStyle), 'italic');
  assert.equal(await page.locator('body').evaluate(node => getComputedStyle(node).backgroundColor), 'rgb(255, 255, 255)');
  assert.equal(await page.locator('#study-print-output').evaluate(node => getComputedStyle(node).color), 'rgb(17, 17, 17)');
  const pdf = await page.pdf({ format: 'A4' });
  assert.equal(pdf.subarray(0, 5).toString(), '%PDF-');
  await page.emulateMedia({ media: 'screen' });
  await page.evaluate(() => window.dispatchEvent(new Event('afterprint')));
  assert.equal(await page.locator('#study-print-output').count(), 0);
  assert.deepEqual(await snapshot(), beforePAU);

  // Un catálogo cerrado no se convierte accidentalmente en cientos de páginas.
  await page.goto(base + 'estudio.html');
  await waitStudy();
  assert.ok(await page.locator('#study-entries > details').count() > 100);
  assert.equal(await page.locator('#study-entries > details[open]').count(), 0);
  await page.locator('#study-print').click();
  assert.equal(await page.evaluate(() => window.__printCalls), 0);
  assert.match(await page.locator('#study-action-status').textContent(), /Despliega al menos una/);
  assert.equal(await page.locator('#study-print-output').count(), 0);
  await page.evaluate(() => window.dispatchEvent(new Event('beforeprint')));
  assert.equal(await page.locator('#study-print-output .study-family').count(), 0);
  assert.match(await page.locator('#study-print-output').textContent(), /No hay familias o soluciones desplegadas/);
  await page.evaluate(() => window.dispatchEvent(new Event('afterprint')));

  // Entre varias familias filtradas, solo se imprime la que el alumno abrió.
  await page.goto(base + 'estudio.html?subject=lat1&unit=4&prefix=ad');
  await waitStudy();
  assert.ok(await page.locator('#study-entries > details').count() > 1);
  await page.locator('#study-entries > details > summary').first().click();
  const selectedFamily = await page.locator('#study-entries > details[open] > summary').textContent();
  const beforeFamily = await snapshot();
  await page.locator('#study-print').click();
  assert.equal(await page.locator('#study-print-output .study-family').count(), 1);
  assert.equal(await page.locator('#study-print-output .study-family > summary').textContent(), selectedFamily);
  assert.match(await page.locator('#study-print-output').textContent(), /Latín I · Formación de palabras/);
  assert.match(await page.locator('#study-print-output .study-print-filters').textContent(), /Hasta la unidadUD4Preverbioad-/);
  assert.equal(await page.locator('#study-print-output .study-print-filters i').getAttribute('lang'), 'la');
  assert.deepEqual(await snapshot(), beforeFamily);
  await page.evaluate(() => window.dispatchEvent(new Event('afterprint')));
  assert.equal(await page.locator('#study-print-output').count(), 0);
  assert.deepEqual(await snapshot(), beforeFamily);
  assert.deepEqual(errors, []);
  console.log('Preverbial: preverbios explícitos, copia y alternativa accesible, impresión filtrada, PDF y conservación del estado comprobados.');
} finally {
  await browser?.close();
  await new Promise(ok => server.close(ok));
}
