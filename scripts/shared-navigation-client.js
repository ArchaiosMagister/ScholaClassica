/* Presentation preferences and study context only. Never read or write answers,
 * identities, progress, caches, service workers or another application's data. */
export const SHARED_THEME_KEY='scholaclassica-shared-theme-v1';
export const PORTAL_THEME_KEY='scholaclassica-aspecto-v1';
export const STUDY_CONTEXT_KEY='scholaclassica-study-context-v1';
const ITINERARY_KEY='scholaclassica-itinerario-v1';
const COURSES=Object.freeze(['lat4','lat1','lat2','gr1','gr2']);
const THEMES=Object.freeze(['system','light','dark','oled']);
const LEGACY_THEME_KEYS=Object.freeze({
 gramatica:'appendix-color-mode',vocabulario:'classics-theme',
 'repaso-gramatica':'classics-theme','evolucion-fonetica':'ev_theme',
 etymologicon:'scholaclassica-etymologicon-theme-v1'
});
const MODULE_COURSES=Object.freeze({
 gramatica:COURSES,vocabulario:['lat4','lat1','lat2','gr1'],
 morfologia:['lat4','lat1','lat2','gr1'],'repaso-gramatica':['lat4','lat1','gr1'],
 'modificacion-preverbial':['lat1','lat2'],latinismos:['lat1','lat2'],
 'evolucion-fonetica':['lat1','lat2'],etymologicon:['gr1']
});
const LABELS=Object.freeze({lat4:'Latín · 4.º ESO',lat1:'Latín I',lat2:'Latín II',gr1:'Griego I',gr2:'Griego II'});
const VAL_LABELS=Object.freeze({lat4:'Llatí · 4t ESO',lat1:'Llatí I',lat2:'Llatí II',gr1:'Grec I',gr2:'Grec II'});
const THEME_SELECTOR='#portal-theme,#theme-mode,#theme-select,#home-theme-select,#study-theme,#schola-theme';
const safeGet=(storage,key)=>{try{return storage?.getItem(key)??null}catch{return null}};
const safeSet=(storage,key,value)=>{try{storage?.setItem(key,value);return Boolean(storage)}catch{return false}};
const object=value=>value!==null&&typeof value==='object'&&!Array.isArray(value);
function parseJSON(value){try{return JSON.parse(value)}catch{return null}}
export function normalizeTheme(value){return value==='auto'?'system':THEMES.includes(value)?value:null}
export function normalizeSubject(value){
 const aliases={latin4:'lat4',latin:'lat1',latin2:'lat2',griego:'gr1'};
 return COURSES.includes(value)?value:Object.hasOwn(aliases,value)?aliases[value]:null;
}
export function validUnit(subject,value){
 if(!/^[1-9]\d?$/.test(String(value??'')))return null;
 const number=Number(value),max={lat4:8,lat1:10,gr1:14}[subject];
 return max&&number<=max?number:null;
}
export function grammarContext(language,year,unit){
 const subject=language==='griego'?(year==='2'?'gr2':year==='1'?'gr1':null):
  language==='latin'&&['4','1','2'].includes(year)?({4:'lat4',1:'lat1',2:'lat2'}[year]):null;
 return {subject,unit:validUnit(subject,unit)};
}
export function readSharedTheme(storage){
 const saved=parseJSON(safeGet(storage,SHARED_THEME_KEY));
 return object(saved)&&saved.version===1?normalizeTheme(saved.choice):null;
}
export function initialTheme(storage,moduleId){
 return readSharedTheme(storage)||normalizeTheme(safeGet(storage,LEGACY_THEME_KEYS[moduleId]??PORTAL_THEME_KEY))||
  normalizeTheme(safeGet(storage,PORTAL_THEME_KEY))||'system';
}
export function saveSharedTheme(storage,choice){
 const mode=normalizeTheme(choice);if(!mode)return false;
 const stored=safeSet(storage,SHARED_THEME_KEY,JSON.stringify({version:1,choice:mode}));
 safeSet(storage,PORTAL_THEME_KEY,mode);
 return stored;
}
export function readStudyContext(storage){
 const saved=parseJSON(safeGet(storage,STUDY_CONTEXT_KEY));
 const itinerary=parseJSON(safeGet(storage,ITINERARY_KEY));
 const units={};
 if(object(saved)&&saved.version===1&&object(saved.units)){
  for(const subject of COURSES){const unit=validUnit(subject,saved.units[subject]);if(unit)units[subject]=unit;}
 }
 return {subject:normalizeSubject(itinerary?.course)||normalizeSubject(saved?.subject),units};
}
export function saveStudyContext(storage,{subject,unit},moduleId){
 subject=normalizeSubject(subject);if(!subject)return;
 const previous=readStudyContext(storage),safeUnit=validUnit(subject,unit);
 const units={...previous.units};if(safeUnit)units[subject]=safeUnit;
 safeSet(storage,STUDY_CONTEXT_KEY,JSON.stringify({version:1,subject,units}));
 const saved=parseJSON(safeGet(storage,ITINERARY_KEY));
 const itinerary=object(saved)?saved:{};
 const last=object(itinerary.last)?{...itinerary.last}:{};
 const id=moduleId==='evolucion-fonetica'?'evolutio':moduleId;
 // The portal's Latín II itinerary does not currently list Evolutio.
 if(MODULE_COURSES[moduleId]?.includes(subject)&&!(subject==='lat2'&&id==='evolutio'))last[subject]=id;
 safeSet(storage,ITINERARY_KEY,JSON.stringify({...itinerary,course:subject,last}));
}
/** Largest covered UD; unnamed blocks are deliberately not assigned a unit. */
export function unitRange(value){
 const match=/^UD\s*(\d{1,2})(?:\s*[-–—]\s*(\d{1,2}))?$/i.exec(String(value??'').trim());
 if(!match)return null;
 const from=Number(match[1]),to=Number(match[2]??match[1]);
 return from>=1&&to>=from&&to<=14?{from,to}:null;
}

/** Enrich only known local routes; explicit course/topic links always win. */
export function contextualHref(href,{pageUrl,portalUrl,moduleId,subject,unit,portalDefault=false}={}){
 subject=normalizeSubject(subject);
 if(!subject||!href||href.startsWith('#'))return href;
 let target,portal;
 try{target=new URL(href,pageUrl);portal=new URL(portalUrl,pageUrl)}catch{return href}
 if(!['http:','https:'].includes(target.protocol)||target.origin!==portal.origin)return href;
 const portalPath=portal.pathname.replace(/index\.html$/,'').replace(/\/?$/,'/');
 if(!target.pathname.startsWith(portalPath))return href;
 const original=new URL(target),path=target.pathname.slice(portalPath.length);
 const portalHome=path===''||path==='index.html';
 let changedPath=false;
 if(portalHome){
  if(moduleId==='portal')return href;
  target.searchParams.set('subject',subject);
  const safeUnit=validUnit(subject,unit);
  if(safeUnit)target.searchParams.set('unit',String(safeUnit));else target.searchParams.delete('unit');
  target.hash='itinerario';
 }else{
  const match=/^apps\/([^/]+)\/(.*)$/.exec(path);if(!match)return href;
  const [,destination,subpath]=match;
  if(!Object.hasOwn(MODULE_COURSES,destination)||!MODULE_COURSES[destination].includes(subject))return href;
  // Preverbial owns its richer filter state, including round, family and view.
  if(destination==='modificacion-preverbial'&&moduleId===destination)return href;
  if(destination==='gramatica'){
   if(moduleId===destination)return href;
   if(!/^(?:val\/)?(?:index\.html|curso\.html)?$/.test(subpath))return href;
   if(target.searchParams.has('lengua')||target.searchParams.has('curso')){
    const explicit=grammarContext(target.searchParams.get('lengua'),target.searchParams.get('curso'));
    const remembered=validUnit(subject,unit);
    if(!portalDefault||moduleId!=='portal'||explicit.subject!==subject||!remembered)return href;
    target.searchParams.set('unidad',String(remembered));
   }else{
   if(!subpath.endsWith('curso.html')){
    target.pathname=target.pathname.replace(/index\.html$/,'').replace(/\/?$/,'/')+'curso.html';
    changedPath=true;
   }
   target.searchParams.set('lengua',subject.startsWith('gr')?'griego':'latin');
   target.searchParams.set('curso',subject==='lat4'?'4':subject.endsWith('2')?'2':'1');
   const safeUnit=validUnit(subject,unit);
   if(safeUnit&&!target.searchParams.has('unidad'))target.searchParams.set('unidad',String(safeUnit));
   }
  }else{
   if(!/^(?:index\.html|estudio\.html|practicar\.html)?$/.test(subpath))return href;
   const explicit=target.searchParams.get('subject');
   if(explicit&&explicit!==subject)return href;
   // Griego I is Etymologicon's only course; Latín II is Preverbial's default.
   if(!explicit&&destination!=='etymologicon'&&!(destination==='modificacion-preverbial'&&subject==='lat2'))
    target.searchParams.set('subject',subject);
   const safeUnit=validUnit(subject,unit);
   if(safeUnit&&!target.searchParams.has('unit')&&destination!=='latinismos'&&destination!=='evolucion-fonetica')
    target.searchParams.set('unit',String(safeUnit));
  }
 }
 if(target.href===original.href)return href;
 let relative=href.split(/[?#]/)[0];
 if(changedPath)relative=relative.replace(/index\.html$/,'').replace(/\/?$/,'/')+'curso.html';
 return relative+target.search+target.hash;
}

function startNavigation(){
 const script=document.querySelector('script[data-schola-navigation]');
 if(!script)return;
 const moduleId=script.dataset.scholaModule;
 const portalUrl=new URL(script.dataset.scholaHome,location.href).href;
 let storage;try{storage=window.localStorage}catch{}
 const val=document.documentElement.lang.startsWith('ca');
 const media=window.matchMedia?.('(prefers-color-scheme: dark)');
 let choice=initialTheme(storage,moduleId),incomingUnitApplied=false,queued=false;
 const themeEvents=new WeakMap(),links=new WeakMap();
 const get=id=>document.getElementById(id);
 const knownSelectors=()=>[...document.querySelectorAll(THEME_SELECTOR)];
 function applyTheme(){
  const resolved=choice==='system'?(media?.matches?'dark':'light'):choice;
  // Keep the portal's own controller in sync so its device-theme listener agrees.
  if(window.ScholaPortalTheme&&window.ScholaPortalTheme.get()!==choice)
   window.ScholaPortalTheme.set(choice);
  document.documentElement.dataset.theme=resolved;
  document.documentElement.dataset.themeChoice=choice;
  document.documentElement.style.colorScheme=resolved==='light'?'light':'dark';
  for(const select of knownSelectors()){
   if(![...select.options].some(option=>normalizeTheme(option.value)==='system'))
    select.add(new Option(val?'Automàtic':'Automático','system'),0);
   if(![...select.options].some(option=>option.value==='oled'))select.add(new Option('OLED','oled'));
   const option=[...select.options].find(option=>normalizeTheme(option.value)===choice);
   if(option&&select.value!==option.value)select.value=option.value;
  }
  const meta=document.querySelector('meta[name="theme-color"]');
  if(meta&&document.body){
   const background=getComputedStyle(document.body).backgroundColor;
   if(background&&background!=='rgba(0, 0, 0, 0)')meta.setAttribute('content',background);
  }
 }
 function chooseTheme(mode){
  const valid=normalizeTheme(mode);if(!valid)return;
  choice=valid;saveSharedTheme(storage,choice);applyTheme();
 }
 window.ScholaTheme=Object.freeze({get:()=>choice,set:chooseTheme});
 document.addEventListener('change',event=>{
  if(event.target?.matches?.(THEME_SELECTOR))themeEvents.set(event,normalizeTheme(event.target.value));
 },true);
 document.addEventListener('change',event=>{
  if(themeEvents.has(event)){chooseTheme(themeEvents.get(event));return;}
  refresh();
  if(event.target?.matches?.('#subject,#study-course,#unit,#units input,#practice-unit,#study-unit,#unit-select'))
   saveStudyContext(storage,currentContext(),moduleId);
 });
 // A legacy controller may still hold its previous "system" preference.
 // Reassert explicit shared choices too, after that controller reacts.
 media?.addEventListener?.('change',()=>queueMicrotask(applyTheme));
 window.addEventListener('storage',event=>{
  if([SHARED_THEME_KEY,PORTAL_THEME_KEY,LEGACY_THEME_KEYS[moduleId]].includes(event.key)){
   choice=initialTheme(storage,moduleId);queueMicrotask(applyTheme);
  }
 });
 function currentContext(){
  const url=new URL(location.href),saved=readStudyContext(storage);
  let subject=null,unit=null;
  if(moduleId==='docente')return {subject:null,unit:null};
  if(moduleId==='portal'){
   subject=normalizeSubject(get('study-course')?.value);
   return {subject,unit:validUnit(subject,saved.units[subject])};
  }
  if(moduleId==='gramatica'){
   const form=document.querySelector('.course-selector');
   const coursePage=url.pathname.endsWith('/curso.html');
   // Unsubmitted course-selector edits must not relabel the lesson being read.
   const language=(coursePage?url.searchParams.get('lengua'):null)||form?.elements.lengua?.value;
   const year=(coursePage?url.searchParams.get('curso'):null)||form?.elements.curso?.value;
   const selectedUnit=coursePage?(url.searchParams.get('unidad')||
    document.querySelector('#unit-buttons [aria-pressed="true"]')?.dataset.unit):null;
   const context=grammarContext(language,year,selectedUnit);
   subject=context.subject;
   unit=context.unit;
  }else{
   const ready=moduleId!=='morfologia'||get('unit')?.options.length>0;
   subject=(ready?normalizeSubject(get('subject')?.value):null)||normalizeSubject(url.searchParams.get('subject'));
   if(moduleId==='etymologicon')subject='gr1';
   if(moduleId==='modificacion-preverbial')subject=url.searchParams.get('subject')==='lat1'?'lat1':'lat2';
   if(!subject&&MODULE_COURSES[moduleId]?.includes(saved.subject))subject=saved.subject;
   if(!subject)subject=moduleId==='evolucion-fonetica'?'lat1':moduleId==='latinismos'?'lat1':null;
   if(moduleId==='modificacion-preverbial')unit=validUnit(subject,url.searchParams.get('unit'));
   else if(moduleId==='morfologia')unit=validUnit(subject,get('unit')?.value);
   else if(moduleId==='etymologicon'){
    const control=get('study-unit')||get('unit-select');
    const range=unitRange(control?.value);
    if(range&&(!get('practice-mode')||get('practice-mode').value==='unit'))unit=validUnit(subject,range.to);
   }else if(moduleId==='vocabulario'||moduleId==='repaso-gramatica'){
    const selected=[...document.querySelectorAll('#units input:checked')].map(input=>unitRange(input.value)).filter(Boolean);
    if(selected.length)unit=validUnit(subject,Math.max(...selected.map(range=>range.to)));
   }
  }
  return {subject,unit};
 }
 function updateLink(anchor,context=currentContext()){
  const href=anchor.getAttribute('href');if(!href)return;
  const previous=links.get(anchor);
  const original=previous&&href===previous.applied?previous.original:href;
  const portalDefault=moduleId==='portal'&&anchor.matches('#study-path-results a,#study-resume,#accesos a');
  const applied=contextualHref(original,{pageUrl:location.href,portalUrl,moduleId,...context,portalDefault});
  if(applied!==href)anchor.setAttribute('href',applied);
  links.set(anchor,{original,applied});
 }
 function applyIncomingUnit(){
  if(incomingUnitApplied)return;
  const url=new URL(location.href),context=currentContext();
  const requested=validUnit(context.subject,url.searchParams.get('unit'));
  if(!requested){incomingUnitApplied=true;return;}
  if(moduleId==='vocabulario'||moduleId==='repaso-gramatica'){
   const inputs=[...document.querySelectorAll('#units input[type="checkbox"]')];
   if(!inputs.length)return;
   incomingUnitApplied=true;
   const selected=inputs.filter(input=>{const range=unitRange(input.value);return range&&range.to<=requested});
   // A grouped UD1–4 must not be enabled by an incoming link for UD3.
   if(!selected.length)return;
   for(const input of inputs)input.checked=selected.includes(input);
   get('units')?.dispatchEvent(new Event('change',{bubbles:true}));
  }else if(moduleId==='etymologicon'){
   const select=get('study-unit')||get('unit-select');
   if(!select)return;
   const option=[...select.options].find(option=>unitRange(option.value)?.from===requested&&unitRange(option.value)?.to===requested);
   if(!option){if(select.options.length>1)incomingUnitApplied=true;return;}
   incomingUnitApplied=true;
   const mode=get('practice-mode');
   if(mode){mode.value='unit';mode.dispatchEvent(new Event('change',{bubbles:true}));}
   select.value=option.value;select.dispatchEvent(new Event('change',{bubbles:true}));
  }else incomingUnitApplied=true;
 }
 function refresh(){
  applyIncomingUnit();
  const context=currentContext(),label=document.querySelector('.schola-context');
  if(label){
   const title=(val?VAL_LABELS:LABELS)[context.subject]||'';
   const text=title+(context.unit?' · UD '+context.unit:'');
   if(label.textContent!==text)label.textContent=text;
   label.hidden=!text;
  }
  for(const anchor of document.querySelectorAll('a[href]'))updateLink(anchor,context);
 }
 function scheduleRefresh(){
  if(queued)return;queued=true;
  requestAnimationFrame(()=>{queued=false;refresh()});
 }
 for(const name of ['pointerdown','focusin','contextmenu','click','auxclick'])document.addEventListener(name,event=>{
  const anchor=event.target?.closest?.('a[href]');if(!anchor)return;
  updateLink(anchor);
  if(name==='click'||name==='auxclick'){
   const target=new URL(anchor.href,location.href),portal=new URL(portalUrl);
   if(target.origin===portal.origin&&target.pathname.startsWith(portal.pathname.replace(/index\.html$/,'')))
    saveStudyContext(storage,currentContext(),moduleId);
  }
 },true);
 window.addEventListener('popstate',refresh);
 function ready(){
  if(moduleId==='portal'){
   const subject=normalizeSubject(new URL(location.href).searchParams.get('subject'));
   const control=get('study-course');
   if(subject&&control&&[...control.options].some(option=>option.value===subject)){
    const unit=validUnit(subject,new URL(location.href).searchParams.get('unit'));
    saveStudyContext(storage,{subject,unit},moduleId);
    control.value=subject;control.dispatchEvent(new Event('change',{bubbles:true}));
   }
  }
  applyTheme();refresh();
  requestAnimationFrame(applyTheme);
  // Some modules populate filters after fetching their local bank.
  if(document.body&&typeof MutationObserver!=='undefined')
   new MutationObserver(scheduleRefresh).observe(document.body,{childList:true,subtree:true});
 }
 // Static modules can run while readyState is "interactive" but before later
 // module scripts (Evolutio's is at the end of body). Wait for all of them.
 if(document.readyState==='complete')ready();else document.addEventListener('DOMContentLoaded',ready,{once:true});
}
if(typeof document!=='undefined'&&typeof window!=='undefined')startNavigation();
