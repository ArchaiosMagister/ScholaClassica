/* UI enhancement of the eight public study modules. No academic imports,
   storage of answers, event interception, or replacements of native controls. */
import {createGlassSession} from './runtime.js';
export const STYLE_KEY='scholaclassica-estilo-portada-v1';
export const MAX_SURFACES=6;
export const MAX_CARDS=2;
const MODES=new Set(['classic','glass','auto']);
const RULES=Object.freeze({
  gramatica:{
    buttons:'#unit-buttons button,#unit-buttons a,.paradigm-controls button',
    cards:'a.path,.lesson > summary',groups:'#unit-buttons'
  },
  vocabulario:{
    buttons:'#start,#reveal,#next,#again,#retry,#yes,#no,.study-tab',
    cards:'#practice,.original',groups:''
  },
  'repaso-gramatica':{
    buttons:'.grammar-actions button,#grammar-start,.study-tab',
    cards:'.grammar-practice,.grammar-result,.grammar-question',groups:''
  },
  'evolucion-fonetica':{
    buttons:'.button-primary,.button-secondary,.back-button,.study-more',
    cards:'.study-word-button,.study-rule-button,.study-word-card,.practice-card',
    groups:'.experience-tabs,.study-change-tabs'
  },
  morfologia:{
    buttons:'#start,#next,#new,#repeat,#check-written,#check-table',
    cards:'#session,#summary',groups:''
  },
  etymologicon:{
    buttons:'.primary-button,.secondary-button,.header-update,.header-link',
    cards:'.home-choice,.lexical-word,.lexicon-group > summary,.flashcard-back',
    groups:''
  },
  'modificacion-preverbial':{
    buttons:'.actions .primary,.actions .secondary,.preverbial-modes>a',
    cards:'.practice-card,.study-family > summary,.pau-card',groups:'.study-views'
  },
  latinismos:{
    buttons:'#start,#submit,#next,#retry,#again,#self-review button',
    cards:'.study-grid > article,#round',groups:'.mode-nav'
  }
});
const INPUTS='input,textarea,select,table,[contenteditable="true"],iframe,video';
const BLOCKED='[hidden],[inert],dialog,.virtual-keyboard,.greek-keyboard,.answer-grid,.choices,.grammar-choices,.matching-columns';
export function readStyle(storage){
  try{const value=storage?.getItem(STYLE_KEY);return MODES.has(value)?value:'classic';}
  catch{return 'classic';}
}
export function wantsGlass(choice,{supported=true,motion=false,transparency=false,contrast=false,forced=false}={}){
  return MODES.has(choice)&&choice!=='classic'&&supported&&!transparency&&!contrast&&!forced&&(choice==='glass'||!motion);
}
// Real spring from the pinned engine; Web Animations only samples the curve.
// A new card enters once, never a repeated flash on every answer or re-render.
export function cardFrames(step,spring,count=28){
  const state={x:0,v:0},frames=[];
  for(let i=0;i<count;i++){
    const x=state.x,opacity=Math.min(1,.76+Math.max(0,x)*.24);
    frames.push({transform:'translateY('+((1-x)*7).toFixed(3)+'px) scale('+(.975+.025*x).toFixed(5)+')',opacity});
    step(state,1,spring,.46/(count-1));
  }
  frames.push({transform:'none',opacity:1});
  return frames;
}
export function collectModuleSurfaces(doc,moduleId){
  const rules=RULES[moduleId];if(!rules)return new Map();
  const candidates=new Map();
  const add=(selector,kind)=>{
    if(!selector)return;
    for(const node of doc.querySelectorAll(selector)){
      if(!(node instanceof HTMLElement)||node.closest(BLOCKED)||node.matches(':disabled,[aria-disabled="true"]'))continue;
      if(kind==='button'&&node.matches('input,select,textarea,summary'))continue;
      // Only a group with one native selection may get a travelling lens.
      if(kind==='filters'&&node.querySelectorAll('button[aria-pressed="true"]:not([hidden])').length!==1)continue;
      candidates.set(node,kind);
    }
  };
  add('.schola-back','button');add(rules.buttons,'button');
  add(rules.cards,'card');add(rules.groups,'filters');
  return candidates;
}
const visibleRect=host=>{
  if(!host.isConnected||host.closest('[hidden],[inert]'))return null;
  const r=host.getBoundingClientRect(),s=getComputedStyle(host);
  return r.width>=2&&r.height>=2&&r.bottom>0&&r.right>0&&r.left<innerWidth&&r.top<innerHeight&&s.visibility!=='hidden'&&s.display!=='none'?r:null;
};
const transparent=value=>!value||value==='transparent'||/^rgba\([^)]*,\s*0(?:\.0+)?\s*\)$/.test(value);
function backdropColor(element,dark){
  for(let node=element;node&&node instanceof HTMLElement;node=node.parentElement){
    const value=getComputedStyle(node).backgroundColor;
    if(!transparent(value))return value;
  }
  return dark?'#172b2b':'#f6f7f3';
}
function captureRoot(host){
  const parent=host.parentElement;
  // Do not sample entered answers or large grammatical tables; a local
  // neutral lens still has the original refraction and edge shader.
  return parent&&!parent.querySelector(INPUTS)?parent:host;
}
export function mountModuleGlass({doc=document,moduleId}={}){
  const picker=doc.querySelector('#schola-module-style');
  if(!picker||!RULES[moduleId])return null;
  const root=doc.documentElement;
  const controller=new AbortController(),signal=controller.signal;
  const motion=matchMedia('(prefers-reduced-motion: reduce)'),transparency=matchMedia('(prefers-reduced-transparency: reduce)'),contrast=matchMedia('(prefers-contrast: more)'),forced=matchMedia('(forced-colors: active)');
  const supported=Boolean(window.CSS?.supports?.('backdrop-filter','blur(1px)')||window.CSS?.supports?.('-webkit-backdrop-filter','blur(1px)'));
  let choice='classic';try{choice=readStyle(localStorage);}catch{}
  let active=false,disposed=false,session=null,frame=0,dirty=false,theme='',engineModule=null,enginePromise=null;
  const marked=new Map(),intersecting=new Set(),records=new Map(),animations=new Map();
  const seen=new WeakMap(),recent=new Set();
  const report=status=>root.dataset.moduleOptics=status;
  const eligible=()=>active&&!doc.hidden&&!doc.querySelector('dialog[open]');
  const relevant=changes=>changes.some(change=>change.type==='attributes'||
    [...change.addedNodes,...change.removedNodes].some(node=>!(node.nodeType===1&&node.hasAttribute('data-schola-optics-canvas'))));
  const observer=new MutationObserver(changes=>{if(relevant(changes))schedule(true);});
  const intersection=typeof IntersectionObserver==='function'?new IntersectionObserver(entries=>{
    for(const entry of entries){
      if(entry.isIntersecting&&marked.has(entry.target))intersecting.add(entry.target);
      else intersecting.delete(entry.target);
    }
    schedule(false);
  }):null;
  function release(host){
    const record=records.get(host);if(!record)return;
    record.stop();
    if(record.tint)host.style.setProperty('--glass-selected',record.tint,record.priority);
    else host.style.removeProperty('--glass-selected');
    delete host.dataset.scholaModuleStatic;
    records.delete(host);
  }
  function stopOptics(){
    if(records.size)for(const host of [...records.keys()])release(host);
    session?.setEnabled(false);
    report(active?'fallback':'classic');
  }
  function stopAnimations(){for(const animation of animations.values())animation.cancel();animations.clear();}
  function unmark(host){release(host);intersection?.unobserve(host);intersecting.delete(host);delete host.dataset.scholaModuleGlass;marked.delete(host);}
  function clear(){
    observer.disconnect();intersection?.disconnect();
    stopAnimations();stopOptics();
    for(const host of [...marked.keys()])unmark(host);
    intersecting.clear();
  }
  function refresh(){
    const next=collectModuleSurfaces(doc,moduleId);
    for(const [host,kind] of [...marked])if(next.get(host)!==kind)unmark(host);
    for(const [host,kind] of next)if(!marked.has(host)){
      marked.set(host,kind);host.dataset.scholaModuleGlass=kind;
      intersection?.observe(host);
    }
  }
  function loadEngine(){
    if(!enginePromise)enginePromise=import('./engine.js').then(api=>{engineModule=api;schedule(false);return api;},()=>null);
    return enginePromise;
  }
  function animationKey(host){
    const title=host.querySelector('h2,h3,h4,summary')?.textContent||host.textContent||'';
    return [host.id,host.getAttribute('class'),host.getAttribute('href'),title.trim().replace(/\s+/g,' ').slice(0,120)].join('|');
  }
  function animateCard(host,r){
    if(!engineModule||!host.animate||host.matches('summary')||host.querySelector(INPUTS)||host.contains(doc.activeElement)||r.height>500||animations.has(host))return false;
    const key=animationKey(host);
    if(seen.get(host)===key||recent.has(key))return false;
    seen.set(host,key);recent.add(key);
    if(recent.size>128)recent.delete(recent.values().next().value);
    const animation=host.animate(cardFrames(engineModule.stepSpring,engineModule.SPRINGS.press),{duration:480,easing:'linear',fill:'none'});
    animations.set(host,animation);
    animation.finished.catch(()=>{}).finally(()=>{
      if(animations.get(host)===animation)animations.delete(host);
      schedule(false);
    });
    return true;
  }
  function register(host,kind){
    const selected=kind==='filters'?host.querySelector('button[aria-pressed="true"]'):host;
    const dark=root.dataset.theme!=='light';
    const face=backdropColor(selected||host,dark);
    const neutral=backdropColor(host,dark);
    const tint=host.style.getPropertyValue('--glass-selected'),priority=host.style.getPropertyPriority('--glass-selected');
    host.style.setProperty('--glass-selected',face);
    if(getComputedStyle(host).position==='static')host.dataset.scholaModuleStatic='';
    try{
      const stop=session.register(host,kind==='card'?'panel':kind,{
        captureRoot:captureRoot(host),
        theme:()=>root.dataset.theme||'light',
        palette:{lightNeutral:neutral,darkNeutral:neutral,lightAccent:face,darkAccent:face,
          lightBorder:'#7b9788',darkBorder:'#b8cbd0'}
      });
      records.set(host,{stop,tint,priority});
    }catch{
      if(tint)host.style.setProperty('--glass-selected',tint,priority);
      else host.style.removeProperty('--glass-selected');
      delete host.dataset.scholaModuleStatic;
    }
  }
  function render(){
    frame=0;if(!active||disposed)return;
    if(dirty){dirty=false;refresh();}
    if(!eligible()||motion.matches){stopAnimations();stopOptics();return;}
    if(!intersection){report('fallback');return;}
    if(theme!==root.dataset.theme){theme=root.dataset.theme;for(const host of [...records.keys()])release(host);}
    void loadEngine();
    const available=[];
    for(const host of intersecting){
      const kind=marked.get(host),rect=kind&&visibleRect(host);
      if(rect)available.push({host,kind,rect});
    }
    // A restrained entry animation on at most three cards per batch.
    // Avoid animating an optical canvas and its host at the same time.
    let animated=0;
    for(const {host,kind,rect} of available){
      if(animated>=3)break;
      if(kind==='card'&&!records.has(host)&&animateCard(host,rect))animated++;
    }
    const selected=[];
    const order={filters:0,card:1,button:2};
    available.sort((a,b)=>order[a.kind]-order[b.kind]||a.rect.top-b.rect.top);
    let cards=0;
    for(const {host,kind,rect} of available){
      if(selected.length>=MAX_SURFACES)break;
      if(host.matches('summary')||host.querySelector(INPUTS)||animations.has(host)||rect.height>500||rect.width*rect.height>280000)continue;
      if(kind==='card'&&cards>=MAX_CARDS)continue;
      if(kind==='card'&&host.matches('details')&&host.open)continue;
      if(selected.some(x=>x.host.contains(host)||host.contains(x.host)))continue;
      selected.push({host,kind});if(kind==='card')cards++;
    }
    const keep=new Set(selected.map(x=>x.host));
    for(const host of [...records.keys()])if(!keep.has(host))release(host);
    if(!selected.length){report('fallback');return;}
    session??=createGlassSession({onStatus:report});
    const oldSize=records.size;
    for(const {host,kind} of selected)if(!records.has(host))register(host,kind);
    if(records.size&&(!oldSize||oldSize!==records.size||session.getStatus()==='classic'))session.setEnabled(true);
    // Fallback status is intentionally sticky when WebGL context is unavailable.
  }
  function schedule(rescan=false){
    if(disposed||!active)return;
    if(rescan)dirty=true;
    if(!frame)frame=requestAnimationFrame(render);
  }
  function apply(){
    if(disposed)return;
    picker.value=choice;root.dataset.moduleStyleChoice=choice;
    const next=wantsGlass(choice,{supported,motion:motion.matches,transparency:transparency.matches,contrast:contrast.matches,forced:forced.matches});
    root.dataset.moduleStyle=next?'glass':'classic';
    if(!next){active=false;if(frame)cancelAnimationFrame(frame);frame=0;clear();return;}
    if(!active){
      active=true;
      observer.observe(doc.body,{subtree:true,childList:true,attributes:true,attributeFilter:['hidden','open','class','disabled','aria-pressed','aria-selected','aria-current']});
      observer.observe(root,{attributes:true,attributeFilter:['data-theme']});
    }
    schedule(true);
  }
  const sync=()=>{try{choice=readStyle(localStorage);}catch{}apply();};
  picker.addEventListener('change',()=>{
    if(MODES.has(picker.value)){choice=picker.value;try{localStorage.setItem(STYLE_KEY,choice);}catch{}}
    apply();
  },{signal});
  for(const query of [motion,transparency,contrast,forced])query.addEventListener('change',apply,{signal});
  window.addEventListener('storage',event=>{if(event.key===STYLE_KEY)sync();},{signal});
  window.addEventListener('pageshow',sync,{signal});
  window.addEventListener('pagehide',()=>{stopAnimations();stopOptics();},{signal});
  window.addEventListener('resize',()=>schedule(false),{signal,passive:true});
  doc.addEventListener('visibilitychange',()=>schedule(false),{signal});
  apply();
  return {dispose(){disposed=true;controller.abort();if(frame)cancelAnimationFrame(frame);clear();session?.dispose();delete root.dataset.moduleStyle;delete root.dataset.moduleStyleChoice;delete root.dataset.moduleOptics;}};
}
if(typeof document!=='undefined'){
  const ready=()=>mountModuleGlass({moduleId:document.querySelector('script[data-schola-glass-module]')?.dataset.scholaGlassModule});
  if(document.readyState==='complete')ready();
  else document.addEventListener('DOMContentLoaded',ready,{once:true});
}
