// Ayudas de consulta: no guardan ni modifican resultados del alumnado.
const norm=text=>String(text).normalize('NFD').replace(/\p{M}/gu,'').toLowerCase();
const chapterKinds=Object.freeze({
 'sustantivos.html':'sustantivo','adjetivos.html':'adjetivo',
 'comparacion.html':'adjetivo','pronombres.html':'pronombre',
 'infinitivo.html':'infinitivo','participios.html':'participio',
 'verbo.html':'verbo','indicativo.html':'verbo','subjuntivo.html':'verbo',
 'paradigmas-verbales.html':'verbo','verbos-irregulares.html':'verbo'
});

/** Enlaces a categorías existentes, siempre limitadas por curso y unidad.
 * No hay equivalencia segura con Griego II ni con una construcción sintáctica.
 */
export function grammarPracticeTarget({language,year,unit,title='',group='',page=''}){
 if(year==='2')return language==='latin'&&chapterKinds[page]?
  {subject:'lat2',kind:chapterKinds[page]}:null;
 const subject=language==='latin'?(year==='4'?'lat4':year==='1'?'lat1':null):
  language==='griego'&&year==='1'?'gr1':null;
 const max=subject==='lat4'?8:subject==='lat1'?10:subject==='gr1'?14:0;
 if(!subject||!Number.isInteger(unit)||unit<1||unit>max||/sintax/u.test(norm(group)))return null;
 const text=norm(title);let kind=null;
 if(/adjetiv|adjectiu|comparativ|superlativ/u.test(text))kind='adjetivo';
 else if(/pronomb|pronom|demostrativ|relatiu|relativo|reflexiv|foric|identidad|identitat/u.test(text))kind='pronombre';
 else if(/tiempos compuestos pasivos|temps compostos passius/u.test(text))kind='verbo';
 else if(/participi/u.test(text))kind='participio';
 else if(/infinitiv|infinitiu/u.test(text))kind='infinitivo';
 else if(/declinaci|sustantiv|substanti/u.test(text))kind='sustantivo';
 else if(/presente|present|imperfect|imperfet|perfect|perfet|futuro|futur|deponent|paradigm|verbo|verb|conjugaci|aorist|subjunti|optatiu|optativo|imperativ|imperatiu/u.test(text))kind='verbo';
 return kind?{subject,unit,kind}:null;
}

export function grammarHeadingId(text){
 return norm(text).replace(/[^\p{L}\p{N}]+/gu,'-').replace(/^-|-$/gu,'')||'apartado';
}

function initializeGrammarReader(){
 const main=document.querySelector('main');if(!main)return;
 const val=document.documentElement.lang.startsWith('ca')||location.pathname.includes('/gramatica/val/');
 const words=val?{
  toc:'En esta pàgina',courseToc:'Índex d’unitats i temes',copy:'Copia l’enllaç',copied:'Enllaç copiat',
  manual:'Copia este enllaç:',practice:'Practica este contingut',through:'fins a la UD',
  scroll:'Desplaça la taula horitzontalment.',fixed:'La columna de casos o persones es manté visible.',
  kinds:{sustantivo:'Substantius',adjetivo:'Adjectius',pronombre:'Pronoms',verbo:'Verbs',infinitivo:'Infinitius',participio:'Participis'},
  subjects:{lat1:'Llatí I',lat2:'Llatí II',lat4:'Llatí · 4t d’ESO',gr1:'Grec I'}
 }:{
  toc:'En esta página',courseToc:'Índice de unidades y temas',copy:'Copiar enlace',copied:'Enlace copiado',
  manual:'Copia este enlace:',practice:'Practicar este contenido',through:'hasta la UD',
  scroll:'Desplaza la tabla horizontalmente.',fixed:'La columna de casos o personas permanece visible.',
  kinds:{sustantivo:'Sustantivos',adjetivo:'Adjetivos',pronombre:'Pronombres',verbo:'Verbos',infinitivo:'Infinitivos',participio:'Participios'},
  subjects:{lat1:'Latín I',lat2:'Latín II',lat4:'Latín · 4.º de ESO',gr1:'Griego I'}
 };
 const grammarRoot=new URL('../',import.meta.url);
 const course=document.getElementById('course-content');
 const page=location.pathname.split('/').pop()||'index.html';
 const tableStates=new WeakMap(),copyFallbacks=new WeakMap();let queued=false,copyNotice;
 let restoredFragmentTarget=null,restoredFragmentHash='';

 function labelOf(element){return element.querySelector('.lesson-title')?.textContent.trim()||
  [...element.childNodes].filter(node=>node.nodeType===3||!node.classList?.contains('grammar-copy-link'))
   .map(node=>node.textContent).join('').trim();}

 function italicLabel(element){
  for(const node of [...element.childNodes]){
   if(node.nodeType!==3)continue;
   const pattern=/(?<![\p{L}\p{N}])(?:[-–−][a-zæœāēīōūȳ]+(?:[-–−])?|sum|fui|esse)(?![\p{L}\p{N}])/gu;
   const text=node.textContent,matches=[...text.matchAll(pattern)];if(!matches.length)continue;
   const fragment=document.createDocumentFragment();let offset=0;
   for(const match of matches){fragment.append(text.slice(offset,match.index));const i=document.createElement('i');
    i.lang='la';i.textContent=match[0];fragment.append(i);offset=match.index+match[0].length;}
   fragment.append(text.slice(offset));node.replaceWith(fragment);
  }
 }

 function stableId(target,label,prefix=''){
  if(target.id)return target.id;
  const base=(prefix?prefix+'-':'')+grammarHeadingId(label);let id=base,n=2;
  while(document.getElementById(id))id=base+'-'+n++;
  target.id=id;return id;
 }

 // Los subapartados reciben su ID después de cargar el currículo: el salto nativo
 // puede haber ocurrido antes. Abrimos los acordeones una vez por destino creado.
 function openFragmentTarget(){
  const hash=location.hash;
  if(!hash){restoredFragmentTarget=null;restoredFragmentHash='';return null;}
  let id;try{id=decodeURIComponent(hash.slice(1));}catch{return null;}
  const target=document.getElementById(id);
  if(!target||!main.contains(target)||
    (target===restoredFragmentTarget&&hash===restoredFragmentHash))return null;
  restoredFragmentTarget=target;restoredFragmentHash=hash;
  for(let ancestor=target;ancestor;ancestor=ancestor.parentElement){
   if(ancestor.matches('details'))ancestor.open=true;
  }
  return target;
 }

 async function copySection(target,button){
  const url=new URL(location.href);url.hash=target.id;
  try{
   if(!navigator.clipboard?.writeText)throw Error('clipboard');
   await navigator.clipboard.writeText(url.href);
   button.textContent=words.copied;
   if(!copyNotice){copyNotice=document.createElement('p');copyNotice.className='grammar-copy-status';
    copyNotice.setAttribute('role','status');main.append(copyNotice);}
   copyNotice.textContent=words.copied;
   setTimeout(()=>{if(button.isConnected)button.textContent=words.copy;},1800);
  }catch{
   let box=copyFallbacks.get(target);
   if(!box){box=document.createElement('label');box.className='grammar-copy-fallback';
    box.append(words.manual+' ');const input=document.createElement('input');input.readOnly=true;
    input.type='text';box.append(input);target.after(box);copyFallbacks.set(target,box);}
   const input=box.querySelector('input');input.value=url.href;input.focus();input.select();
  }
 }

 function copyButton(heading,target,prefix=''){
  italicLabel(heading.querySelector('.lesson-title')||heading);
  if(heading.querySelector(':scope > .grammar-copy-link'))return;
  const label=labelOf(heading);stableId(target,label,prefix);
  const button=document.createElement('button');button.type='button';button.className='grammar-copy-link';
  button.textContent=words.copy;button.setAttribute('aria-label',words.copy+': '+label);
  button.addEventListener('click',event=>{event.preventDefault();event.stopPropagation();void copySection(target,button);});
  heading.classList.add('grammar-section-heading');heading.append(button);
 }

 function practice(container,context){
  if(container.querySelector(':scope > .grammar-practice'))return;
  const target=grammarPracticeTarget(context);if(!target)return;
  const url=new URL('../morfologia/index.html',grammarRoot);
  for(const [key,value] of Object.entries(target))url.searchParams.set(key,String(value));
  const p=document.createElement('p');p.className='grammar-practice';
  const a=document.createElement('a');a.className='grammar-practice-link';a.href=url.href;a.textContent=words.practice+' →';
  const detail=document.createElement('small');detail.textContent=words.kinds[target.kind]+' · '+words.subjects[target.subject]+
   (target.unit?' · '+words.through+target.unit:'');p.append(a,detail);container.append(p);
 }

 function tableHint(wrap){
  let state=tableStates.get(wrap);
  if(!state){
   const hint=document.createElement('p');hint.className='grammar-table-hint';
   const rows=wrap.querySelectorAll('tbody tr');
   const sticky=[...rows].some(row=>row.firstElementChild?.matches('th[scope="row"]'));
   if(sticky)wrap.classList.add('grammar-sticky-case');
   hint.textContent=words.scroll+(sticky?' '+words.fixed:'');hint.hidden=true;
   stableId(hint,'table-help','grammar');wrap.before(hint);
   wrap.setAttribute('aria-describedby',spaceAttribute(wrap.getAttribute('aria-describedby'),hint.id));
   state={hint};tableStates.set(wrap,state);
   if(resize){resize.observe(wrap);const table=wrap.querySelector('table');if(table)resize.observe(table);}
  }
  state.hint.hidden=wrap.scrollWidth<=wrap.clientWidth+2||wrap.clientWidth===0;
 }
 function spaceAttribute(...values){return values.filter(Boolean).join(' ');}

 function buildToc(container,entries,courseMode){
  let toc=container.querySelector(':scope > .grammar-toc');
  if(entries.length<2){toc?.remove();return;}
  const signature=entries.map(x=>x.target.id+'|'+x.label).join('\n');
  if(toc?.dataset.signature===signature)return;
  const open=toc?.open||false;if(toc)toc.remove();
  toc=document.createElement('details');toc.className='grammar-toc';toc.open=open;toc.dataset.signature=signature;
  if(!document.querySelector('.contents'))toc.classList.add('grammar-toc-standalone');
  const summary=document.createElement('summary');summary.textContent=courseMode?words.courseToc:words.toc;
  const nav=document.createElement('nav');nav.setAttribute('aria-label',summary.textContent);
  const list=document.createElement('ol');
  for(const entry of entries){const item=document.createElement('li'),a=document.createElement('a');
   a.href='#'+encodeURIComponent(entry.target.id);a.textContent=entry.label;
   a.addEventListener('click',()=>{let target=entry.target;while(target){if(target.matches?.('details'))target.open=true;target=target.parentElement;}});
   item.append(a);list.append(item);}
  nav.append(list);toc.append(summary,nav);container.prepend(toc);
 }

 function enhance(){
  queued=false;observer?.disconnect();
  if(course){
   const params=new URLSearchParams(location.search),language=params.get('lengua')||document.documentElement.dataset.language;
   const year=params.get('curso')||document.querySelector('[name="curso"]')?.value;
   const entries=[];
   for(const lesson of course.querySelectorAll('.lesson')){
    const summary=lesson.querySelector(':scope > summary'),body=lesson.querySelector('.lesson-body');
    if(!summary||!body)continue;
    const unit=Number(lesson.id.match(/^u(\d+)-/u)?.[1]);
    copyButton(summary,lesson);
    const title=summary.querySelector('.lesson-title')?.textContent||'',group=summary.querySelector('.eyebrow')?.textContent||'';
    entries.push({target:lesson,label:'UD'+unit+' · '+title});
    for(const heading of body.querySelectorAll('h2,h3'))copyButton(heading,heading,lesson.id);
    practice(body,{language,year,unit,title,group});
   }
   buildToc(course,entries,true);
  }else{
   const article=main.querySelector('.article article');
   if(article){
    const headings=[...article.querySelectorAll('h2,h3')];
    for(const heading of headings)copyButton(heading,heading);
    buildToc(article,headings.map(target=>({target,label:labelOf(target)})),false);
    practice(article,{language:document.documentElement.dataset.language||'latin',year:'2',page});
   }
  }
  const fragmentTarget=openFragmentTarget();
  for(const wrap of main.querySelectorAll('.table-wrap'))tableHint(wrap);
  fragmentTarget?.scrollIntoView({block:'start',behavior:'instant'});
  observer?.observe(main,{childList:true,subtree:true});
 }
 function schedule(){if(!queued){queued=true;requestAnimationFrame(enhance);}}
 const resize=typeof ResizeObserver==='function'?new ResizeObserver(schedule):null;
 const observer=typeof MutationObserver==='function'?new MutationObserver(schedule):null;
 window.addEventListener('resize',schedule,{passive:true});
 window.addEventListener('hashchange',()=>{restoredFragmentTarget=null;schedule();});
 main.addEventListener('toggle',schedule,true);
 document.fonts?.ready.then(schedule);
 enhance();
}

if(typeof document!=='undefined'){
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',initializeGrammarReader,{once:true});
 else initializeGrammarReader();
}
