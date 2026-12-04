import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {readFile,stat} from 'node:fs/promises';
import {resolve,join,extname,sep} from 'node:path';
import {chromium} from 'playwright';

const root=resolve(import.meta.dirname,'../dist'),prefix='/ScholaClassica/';
const mime={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8',
 '.mjs':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.json':'application/json',
 '.svg':'image/svg+xml','.png':'image/png','.webp':'image/webp','.webmanifest':'application/manifest+json'};
const server=createServer(async(req,res)=>{
 try{
  const path=new URL(req.url,'http://localhost/').pathname;
  if(!path.startsWith(prefix))throw Error('Outside project');
  const file=resolve(root,decodeURIComponent(path.slice(prefix.length))+(path.endsWith('/')?'index.html':''));
  if(!file.startsWith(root+sep)||!(await stat(file)).isFile())throw Error('Not a site file');
  res.writeHead(200,{'content-type':mime[extname(file)]||'application/octet-stream'});
  res.end(await readFile(file));
 }catch{res.writeHead(404);res.end('Not found')}
});
await new Promise(ok=>server.listen(0,'127.0.0.1',ok));
const origin='http://127.0.0.1:'+server.address().port,base=origin+prefix;
let browser;
try{
 browser=await chromium.launch({headless:true});
 // This check concerns navigation and preferences; the existing PWA tests
 // separately check caches. No background backend request is needed here.
 const context=await browser.newContext({serviceWorkers:'block',colorScheme:'light'});
 await context.route('**/*',route=>new URL(route.request().url()).origin===origin?route.continue():route.abort());
 await context.addInitScript(()=>{
  if(localStorage.getItem('navigation-test-seeded'))return;
  localStorage.setItem('navigation-test-seeded','true');
  localStorage.setItem('scholaclassica-aspecto-v1','light');
  localStorage.setItem('appendix-color-mode','dark');
  localStorage.setItem('ev_theme','light');
  localStorage.setItem('navigation-progress-sentinel','unchanged');
 });
 const page=await context.newPage(),errors=[];
 page.on('pageerror',error=>errors.push(error.message));
 const ready=async(path)=>{
  const response=await page.goto(base+path,{waitUntil:'domcontentloaded'});
  assert.equal(response.status(),200,path);
  await page.waitForFunction(()=>Boolean(window.ScholaTheme));
 };
 await ready('apps/gramatica/val/curso.html?lengua=griego&curso=1&unidad=5');
 await page.waitForFunction(()=>document.documentElement.dataset.theme==='dark');
 assert.match(await page.locator('.schola-back').textContent(),/Tornar a ScholaClassica/);
 assert.equal(await page.evaluate(()=>localStorage.getItem('scholaclassica-shared-theme-v1')),null,
  'Opening grammar must preserve its existing dark preference without setting a shared override');
 await page.locator('#theme-mode').selectOption('light');
 assert.equal(await page.locator('html').getAttribute('data-theme'),'light');
 await page.evaluate(()=>localStorage.setItem('appendix-color-mode','system'));
 await page.reload({waitUntil:'domcontentloaded'});
 await page.waitForFunction(()=>document.documentElement.dataset.theme==='light');
 await page.emulateMedia({colorScheme:'dark'});
 await page.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done))));
 assert.equal(await page.locator('html').getAttribute('data-theme'),'light',
  'Legacy Automatic must not override an explicit shared Light choice when the device goes dark');
 await page.emulateMedia({colorScheme:'light'});
 await page.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done))));
 assert.equal(await page.locator('html').getAttribute('data-theme'),'light');
 await page.locator('#theme-mode').selectOption('oled');
 assert.equal(await page.locator('html').getAttribute('data-theme'),'oled');

 const second=await context.newPage();
 await second.goto(base,{waitUntil:'domcontentloaded'});
 await second.waitForFunction(()=>document.querySelector('#portal-theme')?.value==='oled');
 assert.equal(await second.locator('html').getAttribute('data-theme'),'oled');

 await ready('apps/evolucion-fonetica/index.html');
 await page.waitForFunction(()=>document.querySelector('#theme-select')?.value==='oled');
 await page.locator('#theme-select').selectOption('system');
 assert.equal(await page.locator('#theme-select').inputValue(),'system',
  'The legacy Evolutio change handler must not turn Automatic back into Light');
 assert.equal(await page.locator('html').getAttribute('data-theme'),'light');
 await second.waitForFunction(()=>document.querySelector('#portal-theme')?.value==='system');
 await page.emulateMedia({colorScheme:'dark'});
 await page.waitForFunction(()=>document.documentElement.dataset.theme==='dark');
 await page.reload({waitUntil:'domcontentloaded'});
 await page.waitForFunction(()=>document.querySelector('#theme-select')?.value==='system'&&document.documentElement.dataset.theme==='dark');
 assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('scholaclassica-shared-theme-v1')).choice),'system');

 await ready('apps/morfologia/index.html?subject=gr1&unit=5&kind=adjetivo');
 await page.waitForFunction(()=>document.querySelector('#subject')?.value==='griego'&&
  document.querySelector('#unit')?.value==='5'&&document.querySelector('#kind')?.value==='adjetivo');
 await page.getByRole('link',{name:'Consultar gramática',exact:true}).click();
 await page.waitForURL(/curso\.html\?lengua=griego&curso=1&unidad=5/);
 await page.locator('.schola-back').click();
 await page.waitForURL(/\/ScholaClassica\/\?subject=gr1&unit=5#itinerario/);
 await page.waitForFunction(()=>document.querySelector('#study-course')?.value==='gr1');
 const grammar=page.locator('#study-path-results [data-study-tool="gramatica"]');
 await page.waitForFunction(()=>document.querySelector('#study-path-results [data-study-tool="gramatica"]')?.href.includes('unidad=5'));
 assert.match(await grammar.getAttribute('href'),/unidad=5/,'Portal grammar links resume the remembered UD');
 const morphology=page.locator('#study-path-results [data-study-tool="morfologia"]');
 assert.match(await morphology.getAttribute('href'),/subject=gr1&unit=5/);
 await morphology.click();
 await page.waitForFunction(()=>document.querySelector('#subject')?.value==='griego'&&document.querySelector('#unit')?.value==='5');
 for(const width of [320,744,1280]){
  await page.setViewportSize({width,height:900});
  assert.ok(await page.locator('.schola-navigation').evaluate(node=>{
   const box=node.getBoundingClientRect();return box.left>=0&&box.right<=innerWidth&&box.height>0;
  }),'Common return navigation fits '+width+'px');
  assert.equal(await page.locator('.schola-back').isVisible(),true);
 }
 assert.equal(await page.evaluate(()=>localStorage.getItem('navigation-progress-sentinel')),'unchanged');
 assert.deepEqual(errors,[]);
 await context.close();
 console.log('Shared navigation: existing preferences, cross-tab themes, Evolutio Automatic, course/UD round trip and narrow screens verified.');
}finally{
 await browser?.close();
 await new Promise(ok=>server.close(ok));
}
