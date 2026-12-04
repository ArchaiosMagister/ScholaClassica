// Regresión end-to-end del Etymologicon REAL servido en la subruta GitHub Pages.
// Sin tocar el catálogo filológico, ni datos de alumnado, ni Supabase.
import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {readFile,stat} from 'node:fs/promises';
import {resolve,extname,sep} from 'node:path';
import {chromium} from 'playwright';

const root=resolve(import.meta.dirname,'../dist');
const prefix='/ScholaClassica/';
const modulePath=prefix+'apps/etymologicon/';
const mime={
 '.html':'text/html; charset=utf-8','.mjs':'text/javascript; charset=utf-8',
 '.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8',
 '.json':'application/json','.webmanifest':'application/manifest+json',
 '.svg':'image/svg+xml','.png':'image/png'
};
const server=createServer(async(req,res)=>{
 try{
  const pathname=new URL(req.url,'http://localhost/').pathname;
  if(!pathname.startsWith(prefix))throw Error('Ruta externa');
  const relative=decodeURIComponent(pathname.slice(prefix.length));
  const file=resolve(root,relative+(pathname.endsWith('/')?'index.html':''));
  if(!file.startsWith(root+sep)||!(await stat(file)).isFile())
    throw Error('Archivo inexistente');
  res.writeHead(200,{'content-type':mime[extname(file)]||'application/octet-stream'});
  res.end(await readFile(file));
 }catch{
  res.writeHead(404,{'content-type':'text/plain; charset=utf-8'});
  res.end('Not found');
 }
});
await new Promise(resolveReady=>server.listen(0,'127.0.0.1',resolveReady));
const base='http://127.0.0.1:'+server.address().port;
let browser;
try{
 browser=await chromium.launch({headless:true});
 const ctx=await browser.newContext({serviceWorkers:'allow'});
 const page=await ctx.newPage();
 const pageErrors=[];
 page.on('pageerror',error=>pageErrors.push(error.message));

 let response=await page.goto(base+modulePath+'index.html',{waitUntil:'load'});
 assert.equal(response.status(),200,'Portada Etymologicon');
 assert.match(await page.title(),/Etymologicon/);
 assert.equal(await page.locator('a.home-choice--practice').getAttribute('href'),'./practicar.html');
 assert.equal(await page.locator('a.home-choice--study').getAttribute('href'),'./estudio.html');

 await page.locator('a.home-choice--study').click();
 assert.match(page.url(),/\/apps\/etymologicon\/estudio\.html$/);
 await page.waitForFunction(()=>document.querySelector('#study-loading')?.hidden===true);
 assert.equal(await page.locator('#study-error').isHidden(),true,'El glosario debe cargar');
 assert.equal(await page.locator('#study-entries details.lexicon-group').count(),111,
  'Los 111 étimos del glosario deben poder consultarse');
 assert.match(await page.locator('#study-count').textContent(),/^111 étimos · /);

 // Glosas de estudio abreviadas: no se modifica el significado académico ni la búsqueda.
 const headerMeaning=id=>page.locator('details[data-etymon-id="'+id+'"] .lexicon-meaning');
 assert.equal(await headerMeaning('grc:φερω').textContent(),'llevar');
 assert.equal(await headerMeaning('grc:θεοσ').textContent(),'dios');
 assert.equal(await headerMeaning('grc:λογοσ').textContent(),'palabra; discurso; razón');
 const academicMeanings=await page.evaluate(async()=>{
   const [practice,study]=await Promise.all(['gr1.json','gr1-study.json'].map(async name=>
     (await fetch('./data/'+name)).json()));
   return [practice,study].map(catalog=>catalog.etymons.find(e=>e.id==='grc:φερω').meaning);
 });
 for(const meaning of academicMeanings)assert.match(meaning,/transportar/);
 await page.locator('#study-search').fill('transportar');
 assert.equal(await headerMeaning('grc:φερω').textContent(),'llevar');
 await page.locator('#study-search').fill('antropología');
 const anthropology=page.locator('.lexical-word').filter({
   has:page.locator('.lexical-word-title',{hasText:/^antropología$/})
 }).first();
 assert.match(await anthropology.locator('.lexical-component').filter({hasText:'λόγος'}).textContent(),/estudio/);
 await page.locator('#study-search').fill('');


 // Solo las fichas con explicación marcada conservan el sentido etimológico.
 const connectionAudit=await page.evaluate(async()=>{
   const catalog=await (await fetch('./data/gr1-study.json')).json();
   const byId=new Map(catalog.words.map(word=>[word.id,word]));
   const cards=[...document.querySelectorAll('#study-entries .lexical-word')];
   const errors=[];
   let retained=0,omitted=0;
   for(const card of cards){
     const word=byId.get(card.dataset.wordId);
     if(!word){errors.push('Ficha sin correspondencia');continue;}
     const connection=card.querySelector('.lexical-connection');
     const label=[...card.querySelectorAll('.lexical-small-label')].some(el=>el.textContent==='Sentido etimológico');
     const expected=Boolean(word.reviewedDefinition&&word.connection);
     if(expected)retained++;else omitted++;
     if(Boolean(connection)!==expected||label!==expected||
       (expected&&connection.textContent!==word.connection))errors.push(word.form+': sentido etimológico');
     if(card.querySelector('.lexical-definition')?.textContent!==(word.reviewedDefinition||word.definition))
       errors.push(word.form+': definición');
     if(card.querySelectorAll('.lexical-component').length!==word.components.length)
       errors.push(word.form+': componentes');
     if(word.editorialNote&&card.querySelector('.lexical-alert')?.textContent!==word.editorialNote)
       errors.push(word.form+': nota editorial');
   }
   return {retained,omitted,errors};
 });
 assert.ok(connectionAudit.retained>0&&connectionAudit.omitted>0);
 assert.deepEqual(connectionAudit.errors,[],'Conservar solo sentidos marcados y toda la información restante');

 // Jerarquía curricular: cada étimo aparece una sola vez, en su primera unidad.
 const grouped=await page.locator('.lexicon-unit-section').evaluateAll(sections=>sections.map(section=>({
   unit:section.dataset.unit,
   ids:[...section.querySelectorAll('details')].map(group=>group.dataset.etymonId),
   expected:[...section.querySelectorAll('.lexicon-units')].map(el=>{
     const units=[...el.textContent.matchAll(/UD(\d+)/g)].map(match=>Number(match[1]));
     return units.length?'UD'+Math.min(...units):'unassigned';
   })
 })));
 assert.ok(grouped.length>1,'Debe haber separación visual entre unidades');
 const groupedIds=grouped.flatMap(section=>section.ids);
 assert.equal(groupedIds.length,111);
 assert.equal(new Set(groupedIds).size,111);
 for(const section of grouped)assert.ok(section.expected.every(unit=>unit===section.unit));
 await page.locator('#study-options-label').click();
 await page.locator('#study-sort').selectOption('alphabetical');
 assert.equal(await page.locator('.lexicon-unit-section').count(),0);
 assert.equal(await page.locator('#study-entries details.lexicon-group').count(),111);
 await page.locator('#study-sort').selectOption('curriculum');
 // Las tarjetas se acomodan por columnas y usan la altura real de su texto.
 const originalViewport=page.viewportSize();
 const familyIndex=await page.locator('#study-entries details.lexicon-group').evaluateAll(groups=>
   groups.findIndex(group=>group.querySelectorAll('.lexicon-word-list > .lexical-word').length>=4));
 assert.ok(familyIndex>=0,'Debe existir una familia con al menos cuatro derivados');
 const gridFamily=page.locator('#study-entries details.lexicon-group').nth(familyIndex);
 if(await gridFamily.getAttribute('open')===null)await gridFamily.locator('summary').click();
 assert.equal(await gridFamily.getAttribute('open'),'','Familia abierta antes de medir');
 const wordList=gridFamily.locator('.lexicon-word-list');
 await wordList.waitFor({state:'visible'});
 for(const [width,columns] of [[375,1],[768,2],[1024,3],[1280,3]]){
   await page.setViewportSize({width,height:900});
   const layout=await wordList.evaluate(async el=>{
     const reflow=()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
     await reflow();
     if(!el.closest('details').open)throw Error('Familia cerrada antes de medir');
     const cards=[...el.querySelectorAll(':scope > .lexical-word')];
     const rects=cards.map(card=>card.getBoundingClientRect());
     const definition=cards[0].querySelector('.lexical-definition');
     const originalText=definition.textContent;
     const before=rects[0].height,otherBefore=rects[1].height;
     definition.textContent+=(' Explicación adicional para comprobar el ajuste vertical de la ficha.').repeat(12);
     await reflow();
     const expanded=cards[0].getBoundingClientRect().height;
     const otherExpanded=cards[1].getBoundingClientRect().height;
     definition.textContent=originalText;
     await reflow();
     const restored=cards[0].getBoundingClientRect().height;
     return {
       columns:new Set(rects.map(rect=>Math.round(rect.left))).size,
       uniformWidth:rects.every(rect=>Math.abs(rect.width-rects[0].width)<2),
       adaptive:expanded>before+24&&Math.abs(otherBefore-otherExpanded)<2&&Math.abs(restored-before)<2,
       unfragmented:cards.every(card=>card.getClientRects().length===1),
       withinCards:cards.every(card=>card.getBoundingClientRect().width>0&&
         card.getBoundingClientRect().height>0&&card.scrollWidth<=card.clientWidth+1&&
         card.scrollHeight<=card.clientHeight+1),
       pageFits:document.documentElement.scrollWidth<=window.innerWidth
     };
   });
   assert.equal(layout.columns,columns,'Número de columnas fluidas a '+width+' px');
   assert.ok(layout.uniformWidth,'Ancho consistente de fichas a '+width+' px');
   assert.ok(layout.adaptive,'Cada tarjeta debe crecer con su texto sin estirar las demás a '+width+' px');
   assert.ok(layout.unfragmented,'Ninguna tarjeta debe dividirse entre columnas a '+width+' px');
   assert.ok(layout.withinCards,'Contenido íntegro sin desbordamiento a '+width+' px');
   assert.ok(layout.pageFits,'Sin desplazamiento horizontal a '+width+' px');
 }
 await gridFamily.locator('summary').click();
 if(originalViewport)await page.setViewportSize(originalViewport);

 // Filtros y búsqueda normalizada, sin escrituras en el historial.
 const sampleWord=(await page.locator('#study-entries .lexical-word-title').first().textContent()).trim();
 assert.ok(sampleWord.length>1,'Debe existir un derivado consultable');
 await page.locator('#study-search').fill(sampleWord);
 assert.ok(await page.locator('#study-entries .lexical-word-title').count()>0,
  'La búsqueda debe encontrar un derivado realmente presente en el glosario');
 assert.ok((await page.locator('#study-entries').textContent()).includes(sampleWord),
  'El resultado de búsqueda debe conservar la forma del derivado');
 await page.locator('#study-search').fill('');
 // Navegación transversal por los componentes explícitos de los derivados.
 await page.locator('#study-search').fill('filología');
 const filologia=page.locator('.lexical-word').filter({
   has:page.locator('.lexical-word-title',{hasText:'filología'})
 }).first();
 const initialStudyUrl=page.url();
 await filologia.locator('.component-greek-link',{hasText:'λόγος'}).click();
 const logos=page.locator('details[data-etymon-id="grc:λογοσ"]');
 assert.equal(page.url(),initialStudyUrl,'Navegar por étimos no debe salir del glosario');
 assert.equal(await page.locator('#study-search').inputValue(),'');
 assert.equal(await page.locator('#study-unit').inputValue(),'all');
 assert.equal(await logos.getAttribute('open'),'');
 assert.ok(await logos.locator('.lexical-word-title').count()>0,
   'Al pulsar un componente se muestran los derivados de ese étimo');
 assert.ok(await logos.evaluate(el=>el.contains(document.activeElement)),
   'El foco accesible se sitúa en la familia etimológica de destino');

 // El componente complementario sin ficha conserva la página y muestra un aviso local.
 await page.locator('#study-search').fill('antropocentrismo');
 const antropocentrismo=page.locator('.lexical-word').filter({
   has:page.locator('.lexical-word-title',{hasText:'antropocentrismo'})
 }).first();
 await antropocentrismo.locator('.component-greek-link',{hasText:'κέντρον'}).click();
 assert.equal(page.url(),initialStudyUrl);
 assert.equal(await page.locator('#study-search').inputValue(),'antropocentrismo');
 assert.match(await antropocentrismo.locator('.lexical-component-feedback').textContent(),
   /no tiene ficha de étimo disponible/);
 assert.equal(await antropocentrismo.locator('.lexical-component-feedback').isVisible(),true);
 await page.locator('#study-search').fill('');
 await page.locator('#study-unit').selectOption({index:1});
 assert.ok((await page.locator('#study-entries details.lexicon-group').count())>0,
  'La primera unidad debe ofrecer entradas');
 assert.equal(await page.locator('.lexicon-unit-section').count(),1);
 assert.equal(await page.locator('.lexicon-unit-section').getAttribute('data-unit'),
   await page.locator('#study-unit').inputValue());
 await page.locator('#study-unit').selectOption('all');
 await page.locator('#study-expand').click();
 assert.equal(await page.locator('#study-entries details[open]').count(),111);
 await page.locator('#study-collapse').click();
 assert.equal(await page.locator('#study-entries details[open]').count(),0);
 await page.locator('#study-theme').selectOption('oled');
 assert.equal(await page.evaluate(()=>document.documentElement.dataset.theme),'oled');
 assert.equal(await page.evaluate(()=>localStorage.getItem('scholaclassica-etymologicon-progress-v1')),null,
  'Estudio no debe escribir en el progreso');

 // Tarjetas inversas: el étimo permanece oculto hasta descubrirlo; no se repiten en una ronda.
 await page.locator('#study-inverse-toggle').click();
 assert.equal(await page.locator('#study-inverse').isVisible(),true);
 assert.equal(await page.locator('#lista-etimos').isHidden(),true);
 assert.match(await page.locator('#inverse-count').textContent(),/^1 de 484 palabras$/);
 const firstInverse=await page.locator('#inverse-word').textContent();
 assert.ok(firstInverse&&await page.locator('#inverse-definition').textContent());
 assert.equal(await page.locator('#inverse-answer').isHidden(),true);
 assert.equal(await page.locator('#inverse-answer').textContent(),'');
 assert.equal(await page.locator('#inverse-next').isDisabled(),true);
 await page.locator('#inverse-reveal').click();
 assert.equal(await page.locator('#inverse-answer').isVisible(),true);
 assert.ok(await page.locator('#inverse-answer [lang="grc"]').count()>0);
 const inverseConnectionAudit=await page.evaluate(async()=>{
   const catalog=await (await fetch('./data/gr1-study.json')).json();
   const form=document.querySelector('#inverse-word').textContent;
   const definition=document.querySelector('#inverse-definition').textContent;
   const word=catalog.words.find(w=>w.admission?.practiceEligible&&w.form===form&&
     (w.reviewedDefinition||w.definition)===definition);
   const answer=document.querySelector('#inverse-answer');
   const connection=answer.querySelector('.lexical-connection');
   const label=[...answer.querySelectorAll('.lexical-small-label')].some(el=>el.textContent==='Sentido etimológico');
   return Boolean(word)&&Boolean(connection)===Boolean(word.reviewedDefinition&&word.connection)&&
     label===Boolean(connection)&&(!connection||connection.textContent===word.connection)&&
     (!word.editorialNote||answer.querySelector('.lexical-alert')?.textContent===word.editorialNote);
 });
 assert.ok(inverseConnectionAudit,'Estudio inverso: mismo criterio de presentación y notas conservadas');
 await page.locator('#inverse-next').click();
 assert.notEqual(await page.locator('#inverse-word').textContent(),firstInverse);
 assert.equal(await page.locator('#inverse-answer').textContent(),'');
 assert.equal(await page.locator('#inverse-answer').isHidden(),true);
 await page.locator('#study-unit').selectOption({index:1});
 assert.match(await page.locator('#inverse-count').textContent(),/^1 de /);
 await page.locator('#study-inverse-toggle').click();
 assert.equal(await page.locator('#study-inverse').isHidden(),true);
 assert.equal(await page.locator('#lista-etimos').isVisible(),true);
 await page.locator('#study-unit').selectOption('all');
 assert.equal(await page.evaluate(()=>localStorage.getItem('scholaclassica-etymologicon-progress-v1')),null);
 
 // Anteriormente el acceso «Ir a practicar» conducía a la portada por error.
 assert.equal(await page.locator('a.lexicon-practice-link').getAttribute('href'),'./practicar.html');
 await page.locator('a.lexicon-practice-link').click();
 assert.match(page.url(),/\/apps\/etymologicon\/practicar\.html$/);
 await page.waitForFunction(()=>document.querySelector('#exercise-content')?.hidden===false);
 assert.equal(await page.locator('#load-error').isHidden(),true);
 assert.equal(await page.locator('#theme-select').inputValue(),'oled',
  'El tema común debe persistir entre Estudio y Práctica');
 assert.equal(await page.locator('#etymon-select option').count(),107,
  'Escritura debe ofrecer solo étimos con dos respuestas aptas');

 // Correspondencia docente fijada: proselito (falta) + prosodia (correcta) = 1,5.
 await page.locator('#etymon-select').selectOption('grc:προσ');
 await page.locator('#answer-1').fill('proselito');
 await page.locator('#answer-2').fill('prosodia');
 await page.locator('#grade-button').click();
 assert.equal(await page.locator('#results').isHidden(),false);
 assert.match(await page.locator('#result-total').textContent(),/1,5\s*\/\s*2/);
 assert.equal(await page.locator('#result-items li').count(),2);
 assert.equal(await page.locator('#stats-exercises').textContent(),'1');
 const saved=await page.evaluate(()=>{
  const value=localStorage.getItem('scholaclassica-etymologicon-progress-v1');
  return value?JSON.parse(value):null;
 });
 assert.equal(saved.schema,'etymologicon-progress/v1');
 assert.equal(saved.courses.gr1.records['grc:προσ'].attempts,1);
 assert.equal(saved.courses.gr1.records['grc:προσ'].exact,1);
 assert.equal(saved.courses.gr1.records['grc:προσ'].typo,1);
 assert.equal(saved.courses.gr1.records['grc:προσ'].lastScore,1.5);

 // Modalidades independientes: no deben desaparecer al cambiar de actividad.
 for(const [activity,section] of [
  ['cards','#flashcard-section'],['matching','#matching-section'],
  ['mcq','#mcq-section'],['inverse','#inverse-section'],
  ['decomposition','#decomposition-section']
 ]){
  await page.locator('#activity-type').selectOption(activity);
  assert.equal(await page.locator(section).isHidden(),false,
   'La actividad '+activity+' debe mostrar su área de trabajo');
 }
 await page.locator('#activity-type').selectOption('writing');
 await page.locator('#unit-select').selectOption({index:1});
 assert.equal(await page.locator('#practice-mode').inputValue(),'unit');
 await page.locator('#unit-select').selectOption('all');
 assert.equal(await page.locator('#practice-mode').inputValue(),'general');

 // Progreso local recuperable tras navegación, sin depender de la nube.
 await page.goto(base+modulePath+'estudio.html');
 await page.waitForFunction(()=>document.querySelector('#study-loading')?.hidden===true);
 const afterStudy=await page.evaluate(()=>
  JSON.parse(localStorage.getItem('scholaclassica-etymologicon-progress-v1')));
 assert.deepEqual(afterStudy,saved,'El glosario no debe modificar el progreso');
 await page.goto(base+modulePath+'practicar.html');
 await page.waitForFunction(()=>document.querySelector('#exercise-content')?.hidden===false);
 assert.equal(await page.locator('#stats-exercises').textContent(),'1');

 // PWA aislada: todos los recursos precargados deben funcionar sin red.
 await page.evaluate(()=>navigator.serviceWorker.ready);
 await page.waitForFunction(()=>Boolean(navigator.serviceWorker.controller),null,{timeout:15000});
 const cacheNames=await page.evaluate(()=>caches.keys());
 assert.ok(cacheNames.some(name=>name.startsWith('schola-etymologicon-')),
  'Etymologicon debe conservar su caché propia');
 await ctx.setOffline(true);
 response=await page.goto(base+modulePath+'estudio.html',{waitUntil:'domcontentloaded'});
 assert.equal(response.status(),200,'El glosario debe abrir sin conexión');
 await page.waitForFunction(()=>document.querySelector('#study-loading')?.hidden===true);
 assert.equal(await page.locator('#study-error').isHidden(),true);
 assert.equal(await page.locator('#study-entries details').count(),111);
 response=await page.goto(base+modulePath+'practicar.html',{waitUntil:'domcontentloaded'});
 assert.equal(response.status(),200,'La práctica debe abrir sin conexión');
 await page.waitForFunction(()=>document.querySelector('#exercise-content')?.hidden===false);
 assert.equal(await page.locator('#etymon-select option').count(),107);
 assert.equal(await page.locator('#stats-exercises').textContent(),'1');
 assert.deepEqual(pageErrors,[],'No debe haber excepciones JavaScript');

 await ctx.close();
 console.log('Etymologicon: portada, glosario, 111 étimos, corrección 1,5/2, 6 actividades, progreso y PWA offline: OK');
}finally{
 if(browser)await browser.close();
 await new Promise(ok=>server.close(ok));
}
