import assert from 'node:assert/strict';
import {cp,mkdtemp,readFile,rm,stat} from 'node:fs/promises';
import {createServer} from 'node:http';
import {tmpdir} from 'node:os';
import {resolve,join,extname,sep} from 'node:path';
import {adaptAppendixLatin1} from '../scripts/adapt-appendix-latin1.mjs';
import {adaptAppendixLatin4} from '../scripts/adapt-appendix-latin4.mjs';
import {adaptAppendixGreek1} from '../scripts/grammar-bilingual-editorial.mjs';
import {adaptAppendixLatin1UI} from '../scripts/adapt-appendix-latin1-ui.mjs';
import {adaptAppendixLatin4UI} from '../scripts/adapt-appendix-latin4-ui.mjs';
import {adaptAppendixGreek1UI} from '../scripts/adapt-appendix-griego1-ui.mjs';
import {buildReviewedGrammar} from '../scripts/grammar-reviewed-edition.mjs';

const root=resolve(import.meta.dirname,'..');
const imported=await import('playwright').catch(error=>{
 if(!process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES)throw error;
 return import(process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES+'/playwright/index.js');
});
const chromium=imported.chromium||imported.default.chromium;
const temporary=await mkdtemp(join(tmpdir(),'schola-grammar-reader-'));
const destination=join(temporary,'ScholaClassica/apps/gramatica');
const source=join(root,'vendor/appendix');
let browser,server;
try{
 await cp(source,destination,{recursive:true});
 await adaptAppendixLatin4({destination,source,vocabulaSource:join(root,'vendor/vocabula')});
 await adaptAppendixLatin1({destination,source});
 await adaptAppendixGreek1({destination,source});
 await adaptAppendixLatin4UI(destination);await adaptAppendixLatin1UI(destination);await adaptAppendixGreek1UI(destination);
 await buildReviewedGrammar({root,destination});
 const mime={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8',
  '.css':'text/css; charset=utf-8','.json':'application/json','.svg':'image/svg+xml','.png':'image/png'};
 server=createServer(async(req,res)=>{
  try{
   const path=new URL(req.url,'http://localhost').pathname;
   const file=resolve(temporary,decodeURIComponent(path).slice(1)+(path.endsWith('/')?'index.html':''));
   assert.ok(file.startsWith(temporary+sep));assert.ok((await stat(file)).isFile());
   res.setHeader('content-type',mime[extname(file)]||'application/octet-stream');res.end(await readFile(file));
  }catch{res.writeHead(404);res.end('Not found');}
 });
 await new Promise(ok=>server.listen(0,'127.0.0.1',ok));
 const origin='http://127.0.0.1:'+server.address().port;
 const base=origin+'/ScholaClassica/apps/gramatica/';
 browser=await chromium.launch({headless:true,
  ...(process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE?{executablePath:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE}:{})});
 const context=await browser.newContext({viewport:{width:390,height:844},permissions:['clipboard-read','clipboard-write']});
 const page=await context.newPage(),errors=[];page.on('pageerror',error=>errors.push(error.message));
 await page.goto(base+'sustantivos.html');
 await page.locator('.grammar-toc').waitFor({state:'visible'});
 assert.ok(await page.locator('.grammar-copy-link').count()>2);
 await page.waitForFunction(()=>[...document.querySelectorAll('.grammar-table-hint')].some(x=>!x.hidden));
 assert.equal(await page.locator('.grammar-sticky-case tr>th:first-child').first().evaluate(x=>getComputedStyle(x).position),'sticky');
 assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),true,'La tabla no desborda toda la página');
 const copy=page.locator('.grammar-copy-link').first();
 await copy.click();
 assert.match(await page.evaluate(()=>navigator.clipboard.readText()),/sustantivos\.html#el-enunciado-de-los-sustantivos$/);
 await page.goto(base+'curso.html?lengua=latin&curso=1&unidad=1');
 await page.locator('#u1-tema1 .grammar-practice-link').waitFor();
 assert.equal(await page.locator('#u1-tema1 h3 i').last().textContent(),'-er');
 assert.equal(await page.locator('#u1-tema1 h3 i').last().evaluate(x=>getComputedStyle(x).fontStyle),'italic');
 const first=new URL(await page.locator('#u1-tema1 .grammar-practice-link').getAttribute('href'));
 assert.equal(first.pathname,'/ScholaClassica/apps/morfologia/index.html');
 assert.equal(first.searchParams.get('subject'),'lat1');assert.equal(first.searchParams.get('unit'),'1');
 assert.equal(first.searchParams.get('kind'),'sustantivo');
 await page.locator('#unit-buttons [data-unit="5"]').click();
 await page.locator('#u5-tema1 .grammar-practice-link').waitFor();
 const fifth=new URL(await page.locator('#u5-tema1 .grammar-practice-link').getAttribute('href'));
 assert.equal(fifth.searchParams.get('unit'),'5');assert.equal(fifth.searchParams.get('kind'),'adjetivo');
 assert.equal(await page.locator('#u5-tema1 .grammar-practice-link').count(),1,'No duplicar enlaces al reconstruir el curso');
 // Un enlace copiado de una unidad anterior debe abrir su acordeón al entrar directamente.
 await page.locator('#unit-buttons [data-unit="6"]').click();
 await page.locator('#u6-tema1 .grammar-copy-link').first().waitFor();
 assert.equal(await page.locator('#u5-tema1').evaluate(x=>x.open),false,'La UD5 empieza cerrada al consultar la UD6');
 await page.locator('#u5-tema1 > summary').click({position:{x:20,y:20}});
 const subsection=page.locator('#u5-tema1 h3').first();
 await subsection.locator(':scope > .grammar-copy-link').click();
 const copiedSubsection=await page.evaluate(()=>navigator.clipboard.readText());
 const anchor=await subsection.getAttribute('id');
 assert.equal(new URL(copiedSubsection).hash,'#'+anchor);
 assert.equal(new URL(copiedSubsection).searchParams.get('unidad'),'6');
 const direct=await context.newPage();direct.on('pageerror',error=>errors.push(error.message));
 await direct.goto(copiedSubsection);
 await direct.locator('[id="'+anchor+'"]').waitFor({state:'attached'});
 await direct.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
 const landing=await direct.locator('[id="'+anchor+'"]').evaluate(target=>{
  const rect=target.getBoundingClientRect();let current=target,ancestorsOpen=true;
  while(current){if(current.matches('details')&&!current.open)ancestorsOpen=false;current=current.parentElement;}
  return{ancestorsOpen,visible:rect.bottom>0&&rect.top<innerHeight,scrollY};
 });
 assert.equal(landing.ancestorsOpen,true,'El enlace directo abre todos los details del subapartado de UD5');
 assert.equal(landing.visible,true,'El enlace directo desplaza hasta el encabezado creado por JS');
 assert.ok(landing.scrollY>0,'El enlace directo no deja la página en su inicio');
 await direct.locator('#u5-tema1 > summary').click({position:{x:20,y:20}});
 await direct.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
 assert.equal(await direct.locator('#u5-tema1').evaluate(x=>x.open),false,'La restauración no impide cerrar después el acordeón');
 const nextAnchor=await direct.locator('#u5-tema2 h3').first().getAttribute('id');
 await direct.evaluate(id=>{location.hash=id;},nextAnchor);
 await direct.waitForFunction(()=>document.querySelector('#u5-tema2').open);
 assert.equal(await direct.locator('[id="'+nextAnchor+'"]').evaluate(x=>{
  const rect=x.getBoundingClientRect();return rect.bottom>0&&rect.top<innerHeight;
 }),true,'Cambiar el fragmento también abre y muestra el subapartado');
 await direct.close();
 await page.locator('#unit-buttons [data-unit="5"]').click();
 await page.locator('#u5-tema1 .grammar-practice-link').waitFor();
 // Sin API de portapapeles: el enlace sigue disponible en un campo seleccionable.
 await page.evaluate(()=>Object.defineProperty(navigator,'clipboard',{value:undefined,configurable:true}));
 await page.locator('#u5-tema1 > summary > .grammar-copy-link').click();
 assert.match(await page.locator('#u5-tema1 + .grammar-copy-fallback input').inputValue(),/unidad=5#u5-tema1$/);
 await page.goto(base+'val/curso.html?lengua=griego&curso=1&unidad=8');
 await page.locator('#u8-tema3 .grammar-practice-link').waitFor();
 const greek=new URL(await page.locator('#u8-tema3 .grammar-practice-link').getAttribute('href'));
 assert.equal(greek.searchParams.get('subject'),'gr1');assert.equal(greek.searchParams.get('unit'),'8');
 assert.equal(greek.pathname,'/ScholaClassica/apps/morfologia/index.html');
 assert.ok((await page.locator('#u8-tema3').textContent()).includes('μητρός'));
 await page.goto(base+'griego-sustantivos.html');
 await page.locator('.grammar-toc').waitFor();
 assert.equal(await page.locator('.grammar-practice-link').count(),0,'No enlazar Griego II con ejercicios de otro curso');
 assert.deepEqual(errors,[]);
 console.log('Gramática: móvil, tablas, cursivas, copia/fallback, enlaces directos a subapartados, cambios de unidad y ES/VAL verificados.');
}finally{
 await browser?.close();
 if(server)await new Promise(ok=>server.close(ok));
 await rm(temporary,{recursive:true,force:true});
}
