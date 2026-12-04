import {createWriteTwoCorrector} from './corrector/write-two.mjs';
import {createStudyController} from './activities-ui.mjs';
import {createQuizController} from './quiz-ui.mjs';
import {createDecompositionController} from './decomposition-ui.mjs';
import {emptyProgress,loadProgress,saveProgress,removeProgress,exportProgress,
  importProgress,recordExercise,progressSummary,filteredEtyma,chooseAdaptive}
  from './progress.mjs';

const $=id=>document.getElementById(id);
const ui={
  activity:$('activity-type'),mode:$('practice-mode'),unit:$('unit-select'),etymon:$('etymon-select'),
  etymonField:$('etymon-field'),
  random:$('random-button'),theme:$('theme-select'),poolSize:$('pool-size'),
  loadState:$('load-state'),error:$('load-error'),retry:$('retry-button'),
  content:$('exercise-content'),lemma:$('exercise-title'),meaning:$('meaning'),
  meaningCard:$('meaning-card'),
  unitSummary:$('unit-summary'),form:$('answer-form'),first:$('answer-1'),
  second:$('answer-2'),clear:$('clear-button'),results:$('results'),
  instruction:$('exercise-instruction'),head:$('etymon-head'),empty:$('practice-empty'),
  total:$('result-total'),items:$('result-items'),next:$('next-button'),
  exercises:$('stats-exercises'),average:$('stats-average'),exact:$('stats-exact'),
  cards:$('stats-cards'),cardsForgotten:$('stats-cards-forgotten'),
  pairs:$('stats-pairs'),pairsCorrect:$('stats-pairs-correct'),
  mcq:$('stats-mcq'),mcqCorrect:$('stats-mcq-correct'),
  inverse:$('stats-inverse'),inverseCorrect:$('stats-inverse-correct'),
  decomposition:$('stats-decomposition'),
  decompositionPerfect:$('stats-decomposition-perfect'),
  typo:$('stats-typos'),wrong:$('stats-wrong'),pending:$('stats-pending'),
  unitStats:$('stats-units'),progressStatus:$('progress-status'),
  exportProgress:$('export-progress'),importFile:$('import-file'),
  resetProgress:$('reset-progress'),importPreview:$('import-preview'),
  importDescription:$('import-description'),confirmImport:$('confirm-import'),
  cancelImport:$('cancel-import')
};
const themeKey='scholaclassica-etymologicon-theme-v1';
const themes=new Set(['auto','light','dark','oled']);
const fmt=new Intl.NumberFormat('es-ES',{maximumFractionDigits:1});
let catalog=null,engine=null,eligible=[],pool=[],progress=emptyProgress();
let graded=false,pendingImport=null,storageLocked=false,studyController=null,quizController=null,decompositionController=null;
const storage=(()=>{
  try{return window.localStorage;}
  catch{return {getItem(){throw new Error('No storage');},
    setItem(){throw new Error('No storage');},
    removeItem(){throw new Error('No storage');}};}
})();

function option(value,label){
  const item=document.createElement('option');
  item.value=value;
  item.textContent=label;
  return item;
}
function themeMode(mode){
  const safe=themes.has(mode)?mode:'auto';
  ui.theme.value=safe;
  if(safe==='auto')document.documentElement.removeAttribute('data-theme');
  else document.documentElement.dataset.theme=safe;
}
try{
  const saved=localStorage.getItem(themeKey);
  themeMode(saved||'auto');
}catch{themeMode('auto');}
ui.theme.addEventListener('change',()=>{
  themeMode(ui.theme.value);
  try{localStorage.setItem(themeKey,ui.theme.value);}catch{/* Modo privado: continuar sin persistencia */ }
});

function revealGreekMeaning(){
  if(currentEtymon()&&ui.meaning.textContent.trim())
    ui.meaningCard.hidden=false;
}
function hideResults(){
  ui.meaningCard.hidden=true;
  graded=false;
  ui.results.hidden=true;
  ui.items.replaceChildren();
  ui.total.textContent='';
}
function clearAnswers({focus=false}={}){
  ui.first.value='';
  ui.second.value='';
  hideResults();
  if(focus)ui.first.focus();
}
function currentEtymon(){
  return pool.find(e=>e.id===ui.etymon.value)||null;
}
function renderEtymon(){
  const item=currentEtymon();
  const kind=ui.activity.value;
  const matching=kind==='matching';
  const inverse=kind==='inverse';
  const decomposition=kind==='decomposition';
  ui.etymonField.hidden=matching||inverse||decomposition;
  ui.empty.hidden=matching||decomposition||Boolean(item);
  ui.head.hidden=matching||inverse||decomposition||!item;
  ui.lemma.hidden=matching||inverse||decomposition||!item;
  ui.meaningCard.hidden=true;
  ui.form.hidden=kind!=='writing'||!item;
  ui.instruction.hidden=matching||kind!=='writing'||!item;
  ui.random.textContent=matching?'Otra ronda':kind==='cards'?'Otra tarjeta':
    kind==='mcq'?'Otra pregunta':(inverse||decomposition)?'Otra palabra':'Otro étimo';
  if(!item){
    ui.lemma.textContent='';
    ui.meaning.textContent='';
    ui.unitSummary.textContent='';
    const noMistakes=ui.mode.value==='errors';
    ui.empty.textContent=noMistakes
      ?'Todavía no tienes étimos pendientes de repaso. Practica primero en «Repaso general», o vuelve cuando hayas cometido alguna falta.'
      :'No hay étimos disponibles para esta selección.';
    clearAnswers();
  }else{
    ui.lemma.replaceChildren(lexicalTerm(item.lemma,'grc'));
    ui.meaning.textContent=item.meaning;
    ui.unitSummary.textContent=item.units.join(' · ');
    clearAnswers();
  }
  studyController?.render({kind,item,pool});
  quizController?.render({kind,item,pool});
  decompositionController?.render({kind,mode:ui.mode.value,unit:ui.unit.value,pool});
}
function updateEtymonChoices({preserve=true}={}){
  const selected=preserve?ui.etymon.value:null;
  const mode=ui.mode.value;
  // La unidad se puede elegir directamente sin tener que activar antes otro modo.
  ui.unit.disabled=eligible.length===0;
  if(mode==='unit'&&ui.unit.value==='all'){
    const first=ui.unit.querySelector('option[value^="UD"]');
    if(first)ui.unit.value=first.value;
  }
  pool=filteredEtyma(eligible,progress,{
    mode,unit:mode==='unit'?ui.unit.value:'all'
  });
  if(ui.activity.value==='writing')pool=pool.filter(e=>engine.isEligible(e.id));
  if(ui.activity.value==='inverse'&&quizController){
    const available=new Set(quizController.inverseEligibleIds);
    pool=pool.filter(e=>available.has(e.id));
  }
  ui.etymon.replaceChildren(...pool.map(e=>option(e.id,e.lemma)));
  ui.etymon.disabled=pool.length===0;
  ui.random.disabled=ui.activity.value==='decomposition'
    ? !decompositionController?.availableCount({mode,unit:ui.unit.value,pool})
    :pool.length===0;
  if(selected&&pool.some(e=>e.id===selected))ui.etymon.value=selected;
  ui.poolSize.textContent=ui.activity.value==='decomposition'
    ?decompositionController.availableCount({mode,unit:ui.unit.value,pool})+
      ' palabras descomponibles en esta selección'
    :pool.length+' étimos disponibles en esta selección';
  renderEtymon();
}
function nextRandom(){
  if(ui.activity.value==='matching'||ui.activity.value==='decomposition'){
    updateEtymonChoices({preserve:false});
    return;
  }
  const previous=ui.etymon.value;
  updateEtymonChoices({preserve:false});
  if(!pool.length)return;
  const chosen=chooseAdaptive(pool,progress,{excludeId:previous});
  if(!chosen)return;
  ui.etymon.value=chosen.id;
  renderEtymon();
  if(ui.activity.value==='mcq'){
    document.querySelector('#mcq-options button')?.focus();
  }else if(ui.activity.value==='inverse'){
    document.querySelector('#inverse-answer')?.focus();
  }else if(ui.activity.value==='cards'){
    document.querySelector('#flashcard-reveal')?.focus();
  }else ui.first.focus();
}
function showProgressStatus(message){
  ui.progressStatus.textContent=message;
}
function renderStatistics(){
  if(!eligible.length)return;
  const stats=progressSummary(progress,eligible);
  ui.exercises.textContent=String(stats.exercises);
  ui.average.textContent=stats.exercises?fmt.format(stats.average):'—';
  ui.exact.textContent=String(stats.exact);
  ui.typo.textContent=String(stats.typo);
  ui.wrong.textContent=String(stats.incorrect);
  ui.pending.textContent=String(stats.needingReview);
  ui.cards.textContent=String(stats.cardsReviewed);
  ui.cardsForgotten.textContent=String(stats.cardsForgotten);
  ui.pairs.textContent=String(stats.pairsPracticed);
  ui.pairsCorrect.textContent=String(stats.pairsFirstTry);
  ui.mcq.textContent=String(stats.mcqAttempted);
  ui.mcqCorrect.textContent=String(stats.mcqCorrect);
  ui.inverse.textContent=String(stats.inverseAttempted);
  ui.inverseCorrect.textContent=String(stats.inverseCorrect);
  ui.decomposition.textContent=String(stats.decompositionAttempted);
  ui.decompositionPerfect.textContent=String(stats.decompositionPerfect);
  ui.unitStats.replaceChildren(...stats.byUnit.map(({unit,exercises,average})=>{
    const tr=document.createElement('tr');
    for(const value of [unit,String(exercises),exercises?fmt.format(average):'—']){
      const cell=document.createElement('td');
      cell.textContent=value;
      tr.append(cell);
    }
    return tr;
  }));
}
function text(parent,value){
  parent.append(document.createTextNode(value));
}
function lexicalTerm(value,lang='es'){
  const term=document.createElement('i');
  term.className='etym-term';
  term.lang=lang;
  term.textContent=value;
  return term;
}
function tag(parent,name,content,className){
  const el=document.createElement(name);
  if(className)el.className=className;
  el.textContent=content;
  parent.append(el);
  return el;
}
const titles={
  exact:'Respuesta correcta',
  orthographic_error:'Falta ortográfica',
  duplicate:'Derivado repetido',
  other_etymon:'Derivado de otro étimo',
  excluded:'Derivado excluido',
  unlisted:'Respuesta fuera del repertorio',
  ambiguous:'Corrección no inequívoca',
  blank:'Sin respuesta',
  not_eligible:'Ejercicio no disponible'
};
function comparison(parent,answer){
  if(!answer.highlight||!answer.correctForm)return;
  const h=answer.highlight;
  const submitted=tag(parent,'p','','comparison-line');
  text(submitted,'Has escrito: ');
  const submittedWord=lexicalTerm('');
  submitted.append(submittedWord);
  text(submittedWord,h.before);
  if(h.submittedError)tag(submittedWord,'mark',h.submittedError);
  text(submittedWord,h.after);
  const corrected=tag(parent,'p','','corrected');
  text(corrected,'Grafía correcta: ');
  const correctedWord=lexicalTerm('');
  corrected.append(correctedWord);
  text(correctedWord,h.before);
  if(h.correctSpelling)tag(correctedWord,'mark',h.correctSpelling);
  text(correctedWord,h.after);
  // La representación completa evita perder espacios, mayúsculas y variantes.
  tag(parent,'p','Forma autorizada: ','canonical').append(lexicalTerm(answer.correctForm));
}
function drawAnswer(answer,index){
  const li=document.createElement('li');
  li.className='feedback feedback--'+(answer.points===1?'exact':
    answer.points===0.5?'orthographic_error':'zero');
  tag(li,'h4',(index===0?'Primer derivado':'Segundo derivado')+
    ' · '+(titles[answer.status]||'Resultado')+' · '+fmt.format(answer.points)+' punto'+(answer.points===1?'':'s'));
  const submitted=answer.submitted.trim();
  tag(li,'p','Tu respuesta: ','written').append(submitted?lexicalTerm(submitted):'—');
  const explanation=tag(li,'p','','explanation');
  const mention=answer.status==='orthographic_error'&&answer.correctForm
    ?answer.message.lastIndexOf(answer.correctForm):-1;
  if(mention>=0)explanation.append(answer.message.slice(0,mention),
    lexicalTerm(answer.correctForm),answer.message.slice(mention+answer.correctForm.length));
  else explanation.textContent=answer.message;
  if(answer.status==='orthographic_error')comparison(li,answer);
  return li;
}
function displayResult(result){
  ui.items.replaceChildren(...result.answers.map(drawAnswer));
  ui.total.textContent=fmt.format(result.total)+' / '+fmt.format(result.maximum)+' puntos';
  ui.results.hidden=false;
  // Refuerzo semántico tras reconocer al menos una respuesta (incluye 0,5 por falta).
  if(result.total>0)revealGreekMeaning();
  ui.total.focus();
}
ui.form.addEventListener('submit',event=>{
  event.preventDefault();
  const item=currentEtymon();
  if(!engine||!item||graded)return;
  const result=engine.grade(item.id,[ui.first.value,ui.second.value]);
  progress=recordExercise(progress,eligible,result);
  const saved=storageLocked
    ?{saved:false,warning:'Los datos antiguos no se han sobrescrito porque no pudieron leerse. Exporta tu sesión y usa la importación o el borrado voluntario para resolverlo.'}
    :saveProgress(storage,progress,eligible);
  showProgressStatus(saved.saved?'Progreso guardado en este dispositivo.':saved.warning);
  graded=true;
  displayResult(result);
  renderStatistics();
});
ui.form.addEventListener('input',hideResults);
ui.clear.addEventListener('click',()=>clearAnswers({focus:true}));
ui.next.addEventListener('click',nextRandom);
ui.random.addEventListener('click',nextRandom);
ui.etymon.addEventListener('change',renderEtymon);
ui.mode.addEventListener('change',()=>{
  // Al cambiar a general/errores, el selector debe mostrar el alcance real.
  if(ui.mode.value!=='unit')ui.unit.value='all';
  updateEtymonChoices({preserve:false});
});
ui.activity.addEventListener('change',()=>updateEtymonChoices({preserve:false}));
ui.unit.addEventListener('change',()=>{
  // Elegir una UD activa su filtro. «Todas» restaura el repaso general.
  if(ui.unit.value==='all'){
    if(ui.mode.value==='unit')ui.mode.value='general';
  }else{
    ui.mode.value='unit';
  }
  updateEtymonChoices({preserve:false});
});

async function loadCatalog(){
  ui.loadState.hidden=false;
  ui.loadState.textContent='Preparando los ejercicios de Griego I…';
  ui.error.hidden=true;
  ui.content.hidden=true;
  ui.unit.disabled=true;
  ui.etymon.disabled=true;
  ui.random.disabled=true;
  try{
    const [response,secondary,lexiconResponse]=await Promise.all([
      fetch('./data/gr1.json'),fetch('./data/gr1-decomposition.json'),
      fetch('./data/gr1-study.json')
    ]);
    if(!response.ok||!secondary.ok||!lexiconResponse.ok)
      throw new Error('No se han cargado los bancos académicos y el glosario');
    const [data,decompositionData,lexicon]=await Promise.all([
      response.json(),secondary.json(),lexiconResponse.json()
    ]);
    if(lexicon.schema!=='etymologicon-study-catalog/v1'||lexicon.course!=='gr1'||
       !Array.isArray(lexicon.words)||lexicon.words.length!==487)
      throw new Error('Glosario de significados no verificado');
    const meaningByDerivative=new Map(lexicon.words.map(w=>[w.id,w.reviewedDefinition||w.definition]));
    const corrector=createWriteTwoCorrector(data);
    const accepted=data.etymons.filter(e=>e.editorialStatus==='approved_for_documented_derivatives');
    if(accepted.length!==108)throw new Error('Se esperaba el banco auditado de 108 étimos elegibles');
    catalog=data;
    engine=corrector;
    eligible=accepted;
    studyController=createStudyController({
      catalog:data,etymons:accepted,
      commitProgress:update=>{
        progress=update(progress);
        const saved=storageLocked
          ?{saved:false,warning:'No se han sobrescrito los datos dañados. Exporta una copia de tu sesión antes de restablecerlos.'}
          :saveProgress(storage,progress,eligible);
        showProgressStatus(saved.saved?'Progreso guardado en este dispositivo.':saved.warning);
        renderStatistics();
      }
    });
    decompositionController=createDecompositionController({
      data:decompositionData,etymons:accepted,commitProgress:update=>{
        progress=update(progress);
        const saved=storageLocked
          ?{saved:false,warning:'No se han sobrescrito los datos dañados. Exporta primero el progreso.'}
          :saveProgress(storage,progress,eligible);
        showProgressStatus(saved.saved?'Progreso guardado en este dispositivo.':saved.warning);
        renderStatistics();
      }
    });
    quizController=createQuizController({
      catalog:data,etymons:accepted,onRevealMeaning:revealGreekMeaning,
      lookupDefinition:id=>meaningByDerivative.get(id)||'',commitProgress:update=>{
        progress=update(progress);
        const saved=storageLocked
          ?{saved:false,warning:'No se han sobrescrito los datos dañados. Exporta una copia de tu sesión antes de restablecerlos.'}
          :saveProgress(storage,progress,eligible);
        showProgressStatus(saved.saved?'Progreso guardado en este dispositivo.':saved.warning);
        renderStatistics();
      }
    });
    const loaded=loadProgress(storage,eligible);
    progress=loaded.state;
    storageLocked=!loaded.persisted;
    showProgressStatus(loaded.warning||'El progreso se guarda solo en este dispositivo, sin cuentas ni servidor.');
    renderStatistics();
    const units=[...new Set(eligible.flatMap(e=>e.units))].sort((a,b)=>
      Number(a.slice(2))-Number(b.slice(2)));
    ui.unit.replaceChildren(option('all','Todas las unidades'),...units.map(u=>option(u,u)));
    ui.unit.value='all';
    ui.mode.value='general';
    ui.activity.value='writing';
    ui.unit.disabled=false;
    ui.loadState.hidden=true;
    ui.content.hidden=false;
    updateEtymonChoices({preserve:false});
  }catch(error){
    catalog=null;engine=null;studyController=null;quizController=null;decompositionController=null;eligible=[];pool=[];
    ui.loadState.hidden=true;
    ui.error.hidden=false;
    console.error('Etymologicon: no se pudo preparar la actividad',error);
  }
}
ui.retry.addEventListener('click',loadCatalog);

function cancelImport(){
  pendingImport=null;
  ui.importPreview.hidden=true;
  ui.importFile.value='';
}
ui.exportProgress.addEventListener('click',()=>{
  if(!eligible.length)return;
  const json=exportProgress(progress,eligible);
  const blob=new Blob([json],{type:'application/json;charset=utf-8'});
  const url=URL.createObjectURL(blob);
  const a=document.createElement('a');
  a.href=url;
  a.download='etymologicon-progreso-'+new Date().toISOString().slice(0,10)+'.json';
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(()=>URL.revokeObjectURL(url),2000);
  showProgressStatus('Archivo de progreso preparado para descargar. Consérvalo en un lugar seguro.');
});
ui.importFile.addEventListener('change',async()=>{
  cancelImportExceptFile();
  if(!eligible.length)return;
  const file=ui.importFile.files?.[0];
  if(!file)return;
  if(file.size>250000){
    showProgressStatus('No se ha importado: el archivo supera el límite de 250 KB.');
    ui.importFile.value='';
    return;
  }
  try{
    pendingImport=importProgress(await file.text(),eligible);
    const summary=progressSummary(pendingImport,eligible);
    ui.importDescription.textContent='Archivo válido: '+summary.exercises+
      ' ejercicios de Griego I, '+summary.needingReview+
      ' étimos pendientes. ¿Quieres reemplazar tus estadísticas actuales?';
    ui.importPreview.hidden=false;
    showProgressStatus('Archivo comprobado. Confirma expresamente para reemplazar el progreso.');
  }catch(error){
    pendingImport=null;
    ui.importFile.value='';
    showProgressStatus('Importación rechazada: '+error.message+' Tus estadísticas no han cambiado.');
  }
});
function cancelImportExceptFile(){
  pendingImport=null;
  ui.importPreview.hidden=true;
}
ui.confirmImport.addEventListener('click',()=>{
  if(!pendingImport||!eligible.length)return;
  const checked=pendingImport;
  const saved=saveProgress(storage,checked,eligible);
  if(!saved.saved){
    showProgressStatus(saved.warning+' No se ha reemplazado el progreso actual.');
    return;
  }
  progress=checked;
  storageLocked=false;
  cancelImport();
  renderStatistics();
  updateEtymonChoices({preserve:false});
  showProgressStatus('Progreso importado y guardado. Las estadísticas anteriores han sido reemplazadas.');
});
ui.cancelImport.addEventListener('click',()=>{
  cancelImport();
  showProgressStatus('Importación cancelada; tus estadísticas no han cambiado.');
});
ui.resetProgress.addEventListener('click',()=>{
  if(!eligible.length)return;
  const accepted=window.confirm('¿Borrar todas las estadísticas de Griego I en este dispositivo? Esta acción no se puede deshacer. Puedes exportarlas antes.');
  if(!accepted)return;
  if(!removeProgress(storage)){
    showProgressStatus('No ha sido posible borrar el progreso almacenado.');
    return;
  }
  progress=emptyProgress();
  storageLocked=false;
  cancelImport();
  renderStatistics();
  updateEtymonChoices({preserve:false});
  showProgressStatus('Estadísticas borradas de este dispositivo. El tema y otras aplicaciones no se han modificado.');
});

loadCatalog();

// La instalación es opcional: la actividad sigue funcionando aunque el
// navegador no admita service workers o bloquee la instalación.
const offlineStatus=$('offline-status');
const installButton=$('install-button');
const checkUpdate=$('check-update');
const applyUpdate=$('apply-update');
let installPrompt=null;
let registration=null;
let activationRequested=false;
let checking=false;
const standalone=()=>window.matchMedia('(display-mode: standalone)').matches||
  window.navigator.standalone===true;

function reportOfflineState(){
  if(!navigator.onLine){
    offlineStatus.textContent=navigator.serviceWorker?.controller
      ?'Sin conexión: puedes estudiar con los contenidos descargados.'
      :'Sin conexión: primero debes abrir los ejercicios con internet.';
    return;
  }
  if(registration?.waiting){
    offlineStatus.textContent='Hay una nueva versión preparada. Aplícala cuando termines el ejercicio.';
  }else if(registration?.active){
    offlineStatus.textContent='Recursos guardados: podrás practicar sin conexión.';
  }else{
    offlineStatus.textContent='La instalación requiere HTTPS o localhost.';
  }
}
function showWaitingWorker(){
  const waiting=registration?.waiting;
  applyUpdate.hidden=!waiting;
  reportOfflineState();
}
function observeInstallingWorker(worker){
  if(!worker)return;
  worker.addEventListener('statechange',()=>{
    if(worker.state==='installed')showWaitingWorker();
    if(worker.state==='activated')reportOfflineState();
  });
}
async function setupOffline(){
  if(!('serviceWorker' in navigator)){
    offlineStatus.textContent='Este navegador no admite el funcionamiento sin conexión.';
    checkUpdate.disabled=true;
    return;
  }
  try{
    registration=await navigator.serviceWorker.register('./sw.js',{scope:'./',updateViaCache:'none'});
    observeInstallingWorker(registration.installing);
    registration.addEventListener('updatefound',()=>observeInstallingWorker(registration.installing));
    showWaitingWorker();
    navigator.serviceWorker.ready.then(()=>reportOfflineState()).catch(()=>{});
  }catch(error){
    offlineStatus.textContent='No se ha podido preparar la instalación offline. El ejercicio online sigue disponible.';
    checkUpdate.disabled=true;
    console.warn('Etymologicon: registro de PWA no disponible',error);
  }
}
window.addEventListener('beforeinstallprompt',event=>{
  event.preventDefault();
  installPrompt=event;
  installButton.hidden=standalone();
});
installButton.addEventListener('click',async()=>{
  if(!installPrompt)return;
  const prompt=installPrompt;
  installPrompt=null;
  installButton.hidden=true;
  await prompt.prompt();
  // El navegador decide si el usuario acepta; no afirmar instalación
  // hasta recibir 'appinstalled'.
});
window.addEventListener('appinstalled',()=>{
  installPrompt=null;
  installButton.hidden=true;
  offlineStatus.textContent='Etymologicon se ha instalado correctamente.';
});
checkUpdate.addEventListener('click',async()=>{
  if(!registration||checking)return;
  checking=true;
  checkUpdate.disabled=true;
  offlineStatus.textContent='Buscando una versión nueva…';
  try{
    await registration.update();
    showWaitingWorker();
    if(!registration.waiting)reportOfflineState();
  }catch{
    offlineStatus.textContent=navigator.onLine
      ?'No se ha podido comprobar la actualización.'
      :'Sin conexión: sigues usando la versión guardada.';
  }finally{
    checking=false;
    checkUpdate.disabled=false;
  }
});
applyUpdate.addEventListener('click',()=>{
  const waiting=registration?.waiting;
  if(!waiting)return;
  activationRequested=true;
  applyUpdate.disabled=true;
  offlineStatus.textContent='Aplicando la nueva versión…';
  waiting.postMessage({type:'ETYM_ACTIVATE_UPDATE'});
});
navigator.serviceWorker?.addEventListener('controllerchange',()=>{
  if(activationRequested){
    activationRequested=false;
    location.reload();
  }else{
    reportOfflineState();
  }
});
window.addEventListener('online',reportOfflineState);
window.addEventListener('offline',reportOfflineState);
if(standalone())installButton.hidden=true;
setupOffline();

