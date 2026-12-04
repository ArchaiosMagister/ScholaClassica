// Tipografía efectiva en todo el sitio compilado y en estados creados por JS.
// Incluye texto oculto: plegar una tarjeta no debe esconder una regresión.
import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {readFile,readdir,stat} from 'node:fs/promises';
import {resolve,extname,sep} from 'node:path';
import {pathToFileURL} from 'node:url';

const {chromium}=await import('playwright').catch(error=>{
 if(!process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES)throw error;
 return import(pathToFileURL(resolve(process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES,'playwright/index.mjs')));
});
const root=resolve(import.meta.dirname,'../dist'),prefix='/ScholaClassica/';
const excluded=new Set(['assets','vendor','vendors','node_modules']);
const pages=(await readdir(root,{recursive:true})).map(file=>file.split(sep).join('/'))
 .filter(file=>file.endsWith('.html')&&!file.split('/').some(part=>excluded.has(part))).sort();
assert.ok(pages.includes('index.html')&&pages.includes('apps/gramatica/val/curso.html'),
 'La auditoría debe recorrer el sitio compilado, incluidas las páginas valencianas');
const mime={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8',
 '.mjs':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8',
 '.json':'application/json','.webmanifest':'application/manifest+json',
 '.svg':'image/svg+xml','.png':'image/png','.woff2':'font/woff2'};
const server=createServer(async(req,res)=>{
 try{
  const path=new URL(req.url,'http://localhost/').pathname;
  if(!path.startsWith(prefix))throw Error('Ruta externa');
  const file=resolve(root,decodeURIComponent(path.slice(prefix.length))+
   (path.endsWith('/')?'index.html':''));
  if(!file.startsWith(root+sep)||!(await stat(file)).isFile())throw Error('Archivo inexistente');
  res.writeHead(200,{'content-type':mime[extname(file)]||'application/octet-stream','cache-control':'no-store'});
  res.end(await readFile(file));
 }catch{res.writeHead(404);res.end('Not found');}
});
await new Promise(ok=>server.listen(0,'127.0.0.1',ok));
const origin='http://127.0.0.1:'+server.address().port,base=origin+prefix;
const totals={states:0,text:0,controls:0,hidden:0,violations:0};
const failures=[],pageErrors=[];
let browser;

async function visit(page,path){
 const response=await page.goto(base+path,{waitUntil:'load'});
 assert.equal(response.status(),200,path);
 await page.evaluate(()=>document.fonts.ready);
}
async function audit(page,label){
 const result=await page.evaluate(()=>{
  const greek=/\p{Script=Greek}/u;
  const result={text:0,controls:0,hidden:0,violations:0,examples:[]};
  const styles=new WeakMap();
  const styleOf=element=>{
   if(!styles.has(element))styles.set(element,getComputedStyle(element));
   return styles.get(element);
  };
  const describe=element=>{
   const path=[];
   for(let current=element;current&&path.length<4;current=current.parentElement){
    path.unshift(current.localName+(current.id?'#'+current.id:
     [...current.classList].slice(0,2).map(name=>'.'+name).join('')));
    if(current.id)break;
   }
   return path.join(' > ');
  };
  function check(element,text,kind,pseudo=null){
   if(!greek.test(text))return;
   result[kind==='text'?'text':'controls']++;
   if(!element.getClientRects().length)result.hidden++;
   const style=pseudo?getComputedStyle(element,pseudo):styleOf(element);
   if(style.fontStyle==='normal')return;
   result.violations++;
   if(result.examples.length<20)result.examples.push({node:describe(element),kind,
    lang:element.closest('[lang]')?.getAttribute('lang')||'',fontStyle:style.fontStyle,
    text:text.replace(/\s+/gu,' ').trim().slice(0,140)});
  }
  const walker=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT);
  for(let node=walker.nextNode();node;node=walker.nextNode()){
   const element=node.parentElement;
   // Código y plantillas inertes no son texto de la interfaz. No se excluyen
   // hidden, aria-hidden, details cerrados, opciones ni pantallas secundarias.
   if(element&&!element.closest('script,style,noscript,template'))
    check(element,node.textContent,'text');
  }
  for(const field of document.querySelectorAll('input,textarea')){
   check(field,field.value||'','value');
   check(field,field.getAttribute('placeholder')||'','placeholder','::placeholder');
  }
  return result;
 });
 totals.states++;
 for(const key of ['text','controls','hidden','violations'])totals[key]+=result[key];
 for(const failure of result.examples)if(failures.length<60)
  failures.push({page:page.url().replace(origin,''),state:label,...failure});
 return result;
}
async function screenAndPrint(page,label){
 await audit(page,label+' · pantalla');
 await page.emulateMedia({media:'print'});
 await audit(page,label+' · impresión');
 await page.emulateMedia({media:'screen'});
}
async function assertStyle(locator,expected,label){
 assert.ok(await locator.count(),label+': falta el contenido de control');
 assert.equal(await locator.first().evaluate(node=>getComputedStyle(node).fontStyle),expected,label);
}
async function preserveStaticItalics(page,path){
 if(/^apps\/gramatica\/(?:val\/)?index\.html$/.test(path)){
  const mixed=await page.locator('.hero-mark').evaluate(root=>{
   const found={},walker=document.createTreeWalker(root,NodeFilter.SHOW_TEXT);
   for(let node=walker.nextNode();node;node=walker.nextNode())
    for(const word of ['λόγος','verbum'])if(node.textContent.includes(word))
     found[word]=getComputedStyle(node.parentElement).fontStyle;
   return found;
  });
  assert.deepEqual(mixed,{'λόγος':'normal',verbum:'italic'},path+': héroe mixto');
 }
 if(/^apps\/gramatica\/(?:val\/)?adjetivos\.html$/.test(path)){
  await assertStyle(page.locator('main i[lang="la"]'),'italic',path+': término latino');
  const lang=path.includes('/val/')?'ca-valencia':'es';
  await assertStyle(page.locator('main i[lang="'+lang+'"]'),'italic',path+': mención '+lang);
 }
}

try{
 browser=await chromium.launch({headless:true,
  ...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{})});
 const context=await browser.newContext({serviceWorkers:'block',viewport:{width:1280,height:900}});
 // Solo servidor local y una respuesta pública vacía simulada. Nunca se accede
 // a cuentas, progreso real o servicios externos durante esta auditoría.
 await context.route('**/*',route=>{
  const url=new URL(route.request().url());
  if(url.origin===origin)return route.continue();
  if(url.pathname.endsWith('/functions/v1/vocabulary')&&
    JSON.parse(route.request().postData()||'{}').action==='public_words')
   return route.fulfill({status:200,contentType:'application/json',body:'{"words":[]}'});
  return route.abort();
 });
 const page=await context.newPage();
 page.on('pageerror',error=>pageErrors.push({page:page.url().replace(origin,''),message:error.message}));
 for(const path of pages){
  await visit(page,path);
  await preserveStaticItalics(page,path);
  await screenAndPrint(page,'HTML '+path);
  if(path.endsWith('/adjetivos.html')||path==='apps/gramatica/index.html'||path==='apps/gramatica/val/index.html'){
   await page.emulateMedia({media:'print'});
   await preserveStaticItalics(page,path);
   await page.emulateMedia({media:'screen'});
  }
 }

 // El lector de curso crea sus capítulos por JS: ambas lenguas de explicación.
 for(const language of ['', 'val/']){
  await visit(page,'apps/gramatica/'+language+'curso.html?lengua=griego&curso=1&unidad=8');
  await page.locator('#u8-tema3 .grammar-practice-link').waitFor();
  assert.match(await page.locator('#u8-tema3').textContent(),/\p{Script=Greek}/u);
  await screenAndPrint(page,'Curso griego '+(language?'VAL':'ES'));
 }

 await visit(page,'apps/etymologicon/estudio.html');
 await page.waitForFunction(()=>document.querySelector('#study-loading')?.hidden===true);
 assert.match(await page.locator('#study-entries').textContent(),/\p{Script=Greek}/u);
 await assertStyle(page.locator('.lexical-word-title i[lang="es"]'),'italic','Derivado castellano en estudio');
 await screenAndPrint(page,'Glosario completo, familias plegadas');
 await page.locator('#study-search').fill('ἄνθρωπος');
 await screenAndPrint(page,'Búsqueda escrita en griego');

 await visit(page,'apps/etymologicon/practicar.html');
 await page.waitForFunction(()=>document.querySelector('#exercise-content')?.hidden===false);
 await screenAndPrint(page,'Práctica: selector, étimo y teclados ocultos');
 const bank=JSON.parse(await readFile(resolve(root,'apps/etymologicon/data/gr1-decomposition.json'),'utf8'));
 const target=bank.entries.find(entry=>entry.parts.some(part=>/\p{Script=Greek}/u.test(part.combiningForm)));
 assert.ok(target,'Debe ejercitarse una nota de formante que mezcla castellano y griego');
 // Fijar solo esta elección aleatoria permite comprobar el caso mixto real
 // del banco sin cambiar sus datos ni probar de nuevo toda la corrección.
 await page.evaluate(value=>{
  window.__scholaTypographyRandom=Math.random;Math.random=()=>value;
 },(bank.entries.indexOf(target)+0.5)/bank.entries.length);
 try{await page.locator('#activity-type').selectOption('decomposition');}
 finally{await page.evaluate(()=>{Math.random=window.__scholaTypographyRandom;delete window.__scholaTypographyRandom;});}
 assert.equal((await page.locator('#decomposition-word').textContent()).trim(),target.form);
 await page.locator('#decomposition-first').fill(target.parts[0].greek);
 await page.locator('#decomposition-second').fill('zzzz');
 await page.getByRole('button',{name:'Corregir descomposición',exact:true}).click();
 assert.match(await page.locator('#decomposition-score').textContent(),/1 \/ 2 puntos/);
 await assertStyle(page.locator('#decomposition-word i[lang="es"]'),'italic','Palabra castellana analizada');
 await assertStyle(page.locator('#decomposition-answers [lang="grc-Latn"]'),'normal','Griego transliterado en redonda');
 await screenAndPrint(page,'Descomposición: respuesta, solución y formante mixto');

 await visit(page,'apps/morfologia/index.html?subject=gr1&unit=3');
 await page.waitForFunction(()=>document.querySelector('#start')?.disabled===false);
 await page.locator('#activity').selectOption('table');
 await page.locator('#kind').selectOption('sustantivo');
 await page.locator('#start').click();
 assert.match(await page.locator('#paradigm').textContent(),/\p{Script=Greek}/u);
 const fields=page.locator('#table-cells input');
 for(let index=0;index<await fields.count();index++)await fields.nth(index).fill('λόγος');
 await screenAndPrint(page,'Paradigma griego y respuesta escrita');
 await page.locator('#check-table').click();
 assert.match(await page.locator('#table-cells').textContent(),/\p{Script=Greek}/u);
 await screenAndPrint(page,'Paradigma corregido');

 assert.ok(totals.text>0&&totals.controls>0&&totals.hidden>0,
  'La auditoría debe incluir griego en texto, controles y contenido oculto');
 assert.deepEqual(pageErrors,[],'Errores de JS durante la auditoría');
 assert.equal(totals.violations,0,'Griego inclinado detectado: '+JSON.stringify(failures,null,2));
 console.log('OK: '+pages.length+' páginas HTML; '+totals.states+' estados pantalla/impresión; '+
  totals.text+' nodos griegos, '+totals.controls+' valores/placeholder y '+totals.hidden+
  ' comprobaciones de contenido oculto. Latín y menciones ES/VAL conservan la cursiva.');
}finally{
 await browser?.close();
 await new Promise(ok=>server.close(ok));
}
