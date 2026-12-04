// Regresiones de interacción de Etymologicon en una subruta Pages local.
// Los dos contextos contienen únicamente progreso creado por esta prueba.
import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {readFile,stat} from 'node:fs/promises';
import {resolve,extname,sep} from 'node:path';
import {pathToFileURL} from 'node:url';

const {chromium}=await import('playwright').catch(error=>{
 if(!process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES)throw error;
 return import(pathToFileURL(resolve(process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES,'playwright/index.mjs')));
});
const root=resolve(import.meta.dirname,'../dist');
const prefix='/ScholaClassica/';
const modulePath=prefix+'apps/etymologicon/';
const progressKey='scholaclassica-etymologicon-progress-v1';
const catalog=JSON.parse(await readFile(resolve(root,'apps/etymologicon/data/gr1.json'),'utf8'));
const mime={'.html':'text/html; charset=utf-8','.mjs':'text/javascript; charset=utf-8',
 '.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8',
 '.json':'application/json','.webmanifest':'application/manifest+json',
 '.svg':'image/svg+xml','.png':'image/png'};
const server=createServer(async(req,res)=>{
 try{
  const pathname=new URL(req.url,'http://localhost/').pathname;
  if(!pathname.startsWith(prefix))throw Error('Ruta externa');
  const file=resolve(root,decodeURIComponent(pathname.slice(prefix.length))+
   (pathname.endsWith('/')?'index.html':''));
  if(!file.startsWith(root+sep)||!(await stat(file)).isFile())throw Error('Archivo inexistente');
  res.writeHead(200,{'content-type':mime[extname(file)]||'application/octet-stream','cache-control':'no-store'});
  res.end(await readFile(file));
 }catch{res.writeHead(404);res.end('Not found');}
});
await new Promise(ok=>server.listen(0,'127.0.0.1',ok));
const base='http://127.0.0.1:'+server.address().port;
let browser;
const pageErrors=[];
const waitPractice=page=>page.waitForFunction(()=>document.querySelector('#exercise-content')?.hidden===false);
const waitStudy=page=>page.waitForFunction(()=>document.querySelector('#study-loading')?.hidden===true);
const progress=page=>page.evaluate(key=>JSON.parse(localStorage.getItem(key)),progressKey);
const documentTop=(page,selector)=>page.locator(selector).evaluate(node=>node.getBoundingClientRect().top+scrollY);
async function fits(page,label){
 const sizes=await page.evaluate(()=>({width:document.documentElement.clientWidth,scroll:document.documentElement.scrollWidth}));
 assert.ok(sizes.scroll<=sizes.width,label+': desbordamiento horizontal '+JSON.stringify(sizes));
}
async function usableMobileCards(page,selector,label){
 const layout=await page.locator(selector).evaluateAll(cards=>({
  count:cards.length,
  clipped:cards.filter(card=>card.scrollWidth>card.clientWidth+1||card.scrollHeight>card.clientHeight+1)
   .map(card=>card.querySelector('h3')?.textContent||card.id),
  smallTargets:cards.flatMap(card=>[...card.querySelectorAll('.component-greek-link')])
   .filter(button=>{const rect=button.getBoundingClientRect();return rect.width<44||rect.height<44;})
   .map(button=>button.textContent),
  tiltedGreek:cards.flatMap(card=>[...card.querySelectorAll('[lang="grc"]')])
   .filter(term=>getComputedStyle(term).fontStyle!=='normal').map(term=>term.textContent)
 }));
 assert.ok(layout.count,label+': hay tarjetas visibles que comprobar');
 assert.deepEqual(layout.clipped,[],label+': contenido íntegro dentro de cada tarjeta');
 assert.deepEqual(layout.smallTargets,[],label+': componentes con blanco táctil de al menos 44 × 44 px');
 assert.deepEqual(layout.tiltedGreek,[],label+': términos griegos en redonda');
}
async function navigation(page,file,label){
 const nav=page.getByRole('navigation',{name:'Navegación principal',exact:true});
 const current=nav.locator('a[aria-current="page"]');
 assert.equal(await current.count(),1,'Una sola sección activa');
 assert.equal(await current.textContent(),label);
 assert.equal(new URL(await current.getAttribute('href'),page.url()).pathname,modulePath+file);
 assert.equal(await page.getByRole('link',{name:/Volver a ScholaClassica/}).count(),1);
 const portalLinks=await page.locator('a[href]').evaluateAll((anchors,{base,prefix})=>anchors.filter(anchor=>{
  const url=new URL(anchor.href);
  return anchor.getClientRects().length&&url.origin===base&&[prefix,prefix+'index.html'].includes(url.pathname);
 }).length,{base,prefix});
 assert.equal(portalLinks,1,'El regreso al portal no se duplica con otro enlace en la cabecera');
}
function inverseOwner(form){
 const derivative=catalog.derivatives.find(word=>word.form===form);
 assert.ok(derivative,'La pregunta inversa procede del catálogo');
 const owners=catalog.etymons.filter(etymon=>etymon.teacherApprovedDerivatives.includes(derivative.id));
 assert.equal(owners.length,1,'La pregunta elegida tiene dueño inequívoco');
 return owners[0];
}
async function inverseIsConcealed(page){
 const owner=inverseOwner((await page.locator('#inverse-word').textContent()).trim());
 for(const selector of ['#etymon-field','#etymon-select','#etymon-head','#exercise-title','#meaning-card','#inverse-meaning-card']){
  assert.equal(await page.locator(selector).isVisible(),false,'La pregunta inversa no anticipa la solución en '+selector);
 }
 assert.equal(await page.getByRole('combobox',{name:'Elegir étimo',exact:true}).count(),0,
  'El selector oculto tampoco se ofrece como control accesible');
 assert.equal((await page.locator('body').innerText()).includes(owner.lemma),false,
  'El étimo esperado no aparece en el texto visible antes de responder');
 assert.equal(await page.locator('#inverse-feedback').textContent(),'');
 return owner;
}
try{
 browser=await chromium.launch({headless:true,
  ...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{})});
 const makeContext=async()=>{
  const context=await browser.newContext({serviceWorkers:'block',viewport:{width:1280,height:900}});
  // La prueba no necesita consultar servicios ni páginas públicas.
  await context.route('**/*',route=>new URL(route.request().url()).origin===base?route.continue():route.abort());
  context.on('page',page=>page.on('pageerror',error=>pageErrors.push(error.message)));
  return context;
 };
 const context=await makeContext();
 const page=await context.newPage();
 await page.goto(base+modulePath+'index.html');
 await navigation(page,'index.html','Inicio');
 await page.getByRole('navigation',{name:'Navegación principal',exact:true}).getByRole('link',{name:'Práctica',exact:true}).click();
 await waitPractice(page);
 await navigation(page,'practicar.html','Práctica');
 assert.equal(await progress(page),null,'Contexto desechable sin progreso inicial');
 assert.equal(await page.locator('.progress-details').getAttribute('open'),null);
 assert.equal(await page.locator('.progress-management').getAttribute('open'),null);

 // Se prueba la secuencia real de teclado, no solo el href del enlace de salto.
 await page.keyboard.press('Tab');
 assert.equal(await page.evaluate(()=>document.activeElement?.getAttribute('href')),'#ejercicio');
 await page.keyboard.press('Enter');
 assert.equal(await page.evaluate(()=>document.activeElement?.id),'ejercicio');
 await page.keyboard.press('Tab');
 assert.equal(await page.locator('#ejercicio').evaluate(node=>node.contains(document.activeElement)),true,
  'El siguiente Tab permanece dentro del ejercicio');

 // La ayuda plegada acerca el ejercicio; se compara con su propia versión
 // desplegada, sin fijar una coordenada dependiente de fuente o dispositivo.
 for(const width of [390,320]){
  await page.setViewportSize({width,height:844});
  const preferences=page.locator('.settings > details.preferences');
  assert.equal(await preferences.getAttribute('open'),null);
  const compactTop=await documentTop(page,'#ejercicio');
  await preferences.locator(':scope > summary').click();
  const expandedTop=await documentTop(page,'#ejercicio');
  assert.ok(compactTop<expandedTop,'Las preferencias plegadas adelantan el ejercicio a '+width+' px');
  await fits(page,'Preferencias abiertas a '+width+' px');
  await preferences.locator(':scope > summary').click();
  for(const activity of ['writing','cards','matching','mcq','inverse','decomposition']){
   await page.locator('#activity-type').selectOption(activity);
   await fits(page,activity+' a '+width+' px');
  }
  await page.locator('#activity-type').selectOption('inverse');
  const keyboard=page.locator('#inverse-section .virtual-keyboard');
  if(await keyboard.getAttribute('open')===null)await keyboard.locator('summary').click();
  await fits(page,'Teclado griego abierto a '+width+' px');
  await keyboard.locator('summary').click();
  await page.locator('#activity-type').selectOption('writing');
 }
 await page.setViewportSize({width:1280,height:900});

 // La nota no cambia el destino del foco: los aciertos tampoco lo desvían a la glosa.
 await page.locator('#etymon-select').selectOption('grc:προσ');
 for(const {answers,total} of [
  {answers:['heliópolis','ginecólogo'],total:0},
  {answers:['prosélito','prosodia'],total:2}
 ]){
  await page.locator('#clear-button').click();
  await page.locator('#answer-1').fill(answers[0]);
  await page.locator('#answer-2').fill(answers[1]);
  await page.locator('#grade-button').click();
  assert.match(await page.locator('#result-total').textContent(),new RegExp('^'+total+' / 2'));
  assert.equal(await page.locator('#results').isVisible(),true);
  assert.equal(await page.locator('#result-total').evaluate(node=>document.activeElement===node),true,
   'La corrección de '+total+'/2 recibe el foco');
 }
 assert.equal(await page.locator('#meaning-card').isVisible(),true,'La glosa positiva sigue disponible');
 assert.equal(await page.locator('#stats-exercises').textContent(),'2');

 await page.locator('#activity-type').selectOption('cards');
 await page.locator('#etymon-select').selectOption('grc:προσ');
 assert.equal(await page.locator('#flashcard-back').isVisible(),false);
 await page.locator('#flashcard-reveal').click();
 const visibleMeanings=await page.locator('#meaning,#flashcard-meaning').evaluateAll(nodes=>
  nodes.filter(node=>node.getClientRects().length).map(node=>node.textContent));
 assert.deepEqual(visibleMeanings,[catalog.etymons.find(etymon=>etymon.id==='grc:προσ').meaning],
  'La tarjeta revelada presenta una sola copia del significado');
 assert.equal(await page.locator('#flashcard-back').evaluate(node=>node.contains(document.activeElement)),true);
 await page.locator('#flashcard-forgotten').click();
 assert.match(await page.locator('#flashcard-feedback').textContent(),/marcado para repaso/);

 await page.locator('#activity-type').selectOption('inverse');
 const owner=await inverseIsConcealed(page);
 await page.locator('#inverse-answer').fill('zzzz');
 await page.locator('#inverse-submit').click();
 assert.ok((await page.locator('#inverse-feedback').textContent()).includes(owner.lemma),
  'Tras contestar se ofrece el étimo correcto');
 await page.locator('#random-button').click();
 await inverseIsConcealed(page);

 // Los paneles secundarios siguen plegados mientras las cifras se actualizan.
 assert.equal(await page.locator('.progress-details').getAttribute('open'),null);
 assert.equal(await page.locator('.progress-management').getAttribute('open'),null);
 await page.locator('.progress-details > summary').click();
 assert.equal(await page.locator('#stats-cards').textContent(),'1');
 assert.equal(await page.locator('#stats-inverse').textContent(),'1');
 assert.equal(await page.locator('#stats-exact').textContent(),'2');
 await page.locator('.progress-management > summary').click();
 const saved=await progress(page);
 const downloadPromise=page.waitForEvent('download');
 await page.locator('#export-progress').click();
 const download=await downloadPromise;
 const stream=await download.createReadStream();
 const chunks=[];
 for await(const chunk of stream)chunks.push(chunk);
 const exported=Buffer.concat(chunks);
 const {exportedAt,...payload}=JSON.parse(exported.toString('utf8'));
 assert.ok(exportedAt);
 assert.deepEqual(payload,saved,'Exportar conserva todas las actividades y notas');

 await page.getByRole('navigation',{name:'Navegación principal',exact:true}).getByRole('link',{name:'Estudio',exact:true}).click();
 await waitStudy(page);
 await navigation(page,'estudio.html','Estudio');
 assert.deepEqual(await progress(page),saved,'La consulta no cambia el progreso');
 assert.equal(await page.locator('details.lexicon-options').getAttribute('open'),null);
 await page.locator('#study-search').fill('antropología');
 const anthropology=page.locator('.lexical-word').filter({has:page.locator('.lexical-word-title',{hasText:/^antropología$/})});
 assert.ok(await anthropology.count()>0);
 assert.ok((await page.locator('.lexicon-group-count').allTextContents()).every(text=>text==='1 derivado'),
  'Cada familia encontrada de antropología cuenta su único derivado en singular');
 assert.doesNotMatch(await page.locator('#study-count').textContent(),/\b1 (?:étimos|derivados)\b/);
 assert.match(await anthropology.first().locator('.lexical-component').filter({hasText:'λόγος'}).textContent(),/estudio/);
 const studyUrl=page.url();
 const logosComponent=anthropology.first().locator('.component-greek-link',{hasText:'λόγος'});
 await logosComponent.focus();
 await logosComponent.press('Enter');
 const logos=page.locator('details[data-etymon-id="grc:λογοσ"]');
 assert.equal(page.url(),studyUrl,'El componente abre su familia dentro del glosario');
 assert.equal(await page.locator('#study-search').inputValue(),'');
 assert.equal(await logos.getAttribute('open'),'');
 assert.equal(await logos.evaluate(node=>node.contains(document.activeElement)),true);
 for(const width of [390,320]){
  await page.setViewportSize({width,height:844});
  await fits(page,'Glosario con familia abierta a '+width+' px');
  await usableMobileCards(page,'details[open] .lexical-word','Glosario a '+width+' px');
 }
 // El cambio visual de las inversas conserva el descubrimiento y el avance
 // también en móvil; la lógica completa de la ronda se prueba en integración.
 await page.locator('#study-inverse-toggle').click();
 for(const width of [390,320]){
  await page.setViewportSize({width,height:844});
  const before=await page.locator('#inverse-word').textContent();
  assert.equal(await page.locator('#inverse-answer').isVisible(),false);
  assert.equal(await page.locator('#inverse-next').isDisabled(),true);
  await page.locator('#inverse-reveal').focus();
  await page.locator('#inverse-reveal').press('Enter');
  assert.equal(await page.locator('#inverse-answer').isVisible(),true);
  assert.equal(await page.locator('#inverse-reveal').getAttribute('aria-expanded'),'true');
  await fits(page,'Tarjeta inversa revelada a '+width+' px');
  await usableMobileCards(page,'#inverse-card','Tarjeta inversa a '+width+' px');
  await page.locator('#inverse-next').click();
  assert.notEqual(await page.locator('#inverse-word').textContent(),before);
 }
 assert.equal(await page.locator('#inverse-answer').isVisible(),false);
 assert.deepEqual(await progress(page),saved);

 // La recuperación se hace en otro dispositivo simulado y exige confirmación.
 const receivingContext=await makeContext();
 const receiver=await receivingContext.newPage();
 await receiver.goto(base+modulePath+'practicar.html');
 await waitPractice(receiver);
 assert.equal(await progress(receiver),null);
 await receiver.locator('.progress-management > summary').click();
 const file={name:'etymologicon-progreso-prueba.json',mimeType:'application/json',buffer:exported};
 await receiver.locator('#import-file').setInputFiles(file);
 await receiver.locator('#import-preview').waitFor({state:'visible'});
 assert.equal(await receiver.locator('#stats-exercises').textContent(),'0');
 assert.equal(await progress(receiver),null,'La previsualización no importa por sí sola');
 await receiver.locator('#cancel-import').click();
 assert.equal(await progress(receiver),null,'Cancelar mantiene intacto el progreso inicial');
 await receiver.locator('#import-file').setInputFiles(file);
 await receiver.locator('#import-preview').waitFor({state:'visible'});
 await receiver.locator('#confirm-import').click();
 assert.deepEqual(await progress(receiver),saved,'Confirmar recupera el progreso exportado completo');
 assert.equal(await receiver.locator('#stats-exercises').textContent(),'2');
 await receiver.reload();
 await waitPractice(receiver);
 assert.deepEqual(await progress(receiver),saved,'La recuperación persiste tras recargar');
 assert.equal(await receiver.locator('#stats-exercises').textContent(),'2');
 await receiver.locator('.progress-management > summary').click();
 receiver.once('dialog',dialog=>dialog.dismiss());
 await receiver.locator('#reset-progress').click();
 assert.deepEqual(await progress(receiver),saved,'Cancelar el borrado conserva el progreso');
 receiver.once('dialog',dialog=>dialog.accept());
 await receiver.locator('#reset-progress').click();
 assert.equal(await progress(receiver),null);
 assert.equal(await receiver.locator('#stats-exercises').textContent(),'0');
 assert.deepEqual(pageErrors,[],'Sin errores JavaScript');
 await receivingContext.close();
 await context.close();
 console.log('Etymologicon interfaz: respuesta inversa oculta, foco 0/2 y 2/2, glosa única, salto por teclado, móvil, glosario, navegación y recuperación del progreso: OK');
}finally{
 await browser?.close();
 await new Promise(ok=>server.close(ok));
}
