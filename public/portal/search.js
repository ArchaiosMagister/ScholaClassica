import {prepareSearchEntries,searchEntries} from './search-model.js';

function catalogueEntries(){
 const rows=[],seen=new Set();
 const classify=(url,card)=>{
  const subject=url.searchParams.get('subject')||'',lang=url.searchParams.get('lengua')||url.searchParams.get('course')||'';
  if(subject.startsWith('lat')||['latin','la'].includes(lang)||card.classList.contains('latin'))return 'latin';
  if(subject.startsWith('gr')||['griego','grc'].includes(lang)||card.classList.contains('greek'))return 'griego';
  return 'mixed';
 };
 for(const card of document.querySelectorAll('#panel-herramientas .card, #panel-lenguas .card, .linked-project')){
  const name=card.querySelector('h3,h2')?.textContent?.trim()||'';
  const desc=[...card.querySelectorAll('p')].map(p=>p.textContent.trim()).join(' ');
  for(const anchor of card.querySelectorAll('.linkgroup a[href]')){
   const href=anchor.getAttribute('href'),url=new URL(href,location.href);
   if(!['http:','https:'].includes(url.protocol)||seen.has(url.href))continue;
   seen.add(url.href);
   const external=url.origin!==location.origin||anchor.target==='_blank';
   rows.push({kind:'tool',title:anchor.textContent.trim(),description:name+(external?' · Externo':''),
    keywords:name+' '+desc,href,language:classify(url,card),
    locale:url.pathname.includes('/val/')?'val':'es',external});
  }
 }
 return rows;
}
function mountSearch(){
 const trigger=document.getElementById('portal-search-open'),dialog=document.getElementById('portal-search-dialog');
 if(!trigger||!dialog||typeof dialog.showModal!=='function')return;
 const form=dialog.querySelector('form'),input=dialog.querySelector('#portal-search-input');
 const list=dialog.querySelector('#portal-search-results'),status=dialog.querySelector('#portal-search-status');
 const language=dialog.querySelector('#portal-search-language'),more=dialog.querySelector('#portal-search-more');
 const filters=[...dialog.querySelectorAll('[data-search-filter]')];
 const tools=prepareSearchEntries(catalogueEntries());
 let grammar=[],kind='all',limit=24,loaded=false,pending=false,error=false,results=[];
 function syncViewport(){
  const v=window.visualViewport;
  dialog.style.setProperty('--search-viewport-height',Math.max(144,(v?.height||innerHeight)-24)+'px');
  dialog.style.setProperty('--search-viewport-width',Math.max(160,(v?.width||innerWidth)-28)+'px');
  dialog.style.setProperty('--search-viewport-top',((v?.offsetTop||0)+12)+'px');
 }
 function render(){
  const query=input.value.trim();
  results=searchEntries([...tools,...grammar],query,{kind,language:language.value});
  if(!query&&kind==='all')results=results.filter(entry=>entry.kind==='tool');
  // Async index arrival must not throw the reader out of a focused result.
  const active=list.contains(document.activeElement)?document.activeElement.closest('a[href]')?.getAttribute('href'):null;
  list.replaceChildren();
  const fragment=document.createDocumentFragment();
  for(const entry of results.slice(0,limit)){
   const a=document.createElement('a'),strong=document.createElement('strong'),small=document.createElement('small');
   a.href=entry.href;a.dataset.searchKind=entry.kind;a.dataset.searchLanguage=entry.language;
   if(entry.external){a.target='_blank';a.rel='noopener noreferrer';}
   strong.textContent=entry.title;small.textContent=entry.description;
   a.append(strong,small);fragment.append(a);
  }
  list.append(fragment);more.hidden=results.length<=limit;
  status.textContent=(query?(results.length?results.length+' resultados':'Sin resultados'):'Recursos de ScholaClassica')+
    (pending?' · Cargando temas…':error?' · No se pudo cargar el índice gramatical; los accesos siguen disponibles.':'');
  if(active){
   const replacement=[...list.querySelectorAll('a[href]')].find(a=>a.getAttribute('href')===active);
   (replacement||input).focus({preventScroll:true});
  }
  if(dialog.open)dialog.dispatchEvent(new Event('schola-search-rendered'));
 }
 async function load(){
  if(loaded||pending)return;
  pending=true;error=false;render();
  try{
   const response=await fetch(new URL('./portal/search-index.json',document.baseURI));
   if(!response.ok)throw Error('Índice no disponible');
   const data=await response.json();
   if(data.schema!==1||!Array.isArray(data.entries)||!data.entries.every(e=>
     e.kind==='grammar'&&['latin','griego'].includes(e.language)&&['es','val'].includes(e.locale)&&
     typeof e.title==='string'&&typeof e.description==='string'&&typeof e.text==='string'&&
     /^apps\/gramatica\/(?:val\/)?[a-z0-9-]+\.html$/i.test(e.href)))throw Error('Índice no válido');
   grammar=prepareSearchEntries(data.entries);loaded=true;
  }catch{error=true;}finally{pending=false;if(dialog.open)render();}
 }
 function open(event){
  if(event.button!==0||event.metaKey||event.ctrlKey||event.shiftKey||event.altKey)return;
  if(dialog.open){event.preventDefault();return;}
  try{syncViewport();render();dialog.showModal();}catch{return;}
  event.preventDefault();trigger.setAttribute('aria-expanded','true');
  input.focus({preventScroll:true});dialog.dispatchEvent(new Event('schola-search-open'));void load();
 }
 trigger.setAttribute('aria-haspopup','dialog');trigger.setAttribute('aria-expanded','false');
 trigger.addEventListener('click',open);
 dialog.querySelector('#portal-search-close').addEventListener('click',()=>dialog.close());
 dialog.addEventListener('close',()=>{trigger.setAttribute('aria-expanded','false');trigger.focus({preventScroll:true});});
 dialog.addEventListener('click',event=>{if(event.target===dialog)dialog.close();});
 input.addEventListener('input',()=>{limit=24;render();list.scrollTop=0;});
 language.addEventListener('change',()=>{limit=24;render();list.scrollTop=0;});
 for(const filter of filters)filter.addEventListener('click',()=>{
  kind=filter.dataset.searchFilter;limit=24;
  filters.forEach(button=>button.setAttribute('aria-pressed',String(button===filter)));
  render();list.scrollTop=0;
 });
 more.addEventListener('click',()=>{
  const previous=limit;limit+=24;render();
  list.querySelectorAll('a')[previous]?.focus();
 });
 form.addEventListener('submit',event=>{
  event.preventDefault();list.querySelector('a')?.click();
 });
 list.addEventListener('click',event=>{if(event.target.closest('a[href]'))dialog.close();});
 input.addEventListener('keydown',event=>{
  if(event.key==='ArrowDown'&&list.firstElementChild){event.preventDefault();list.firstElementChild.focus();}
 });
 list.addEventListener('keydown',event=>{
  if(!['ArrowDown','ArrowUp','Home','End'].includes(event.key))return;
  const links=[...list.querySelectorAll('a')],at=links.indexOf(document.activeElement);
  if(at<0)return;event.preventDefault();
  const next=event.key==='Home'?0:event.key==='End'?links.length-1:at+(event.key==='ArrowDown'?1:-1);
  if(next<0)input.focus();else links[Math.min(next,links.length-1)]?.focus();
 });
 window.addEventListener('resize',()=>{if(dialog.open)syncViewport();},{passive:true});
 window.visualViewport?.addEventListener('resize',()=>{if(dialog.open)syncViewport();},{passive:true});
 window.visualViewport?.addEventListener('scroll',()=>{if(dialog.open)syncViewport();},{passive:true});
}
mountSearch();
