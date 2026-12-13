/* Native resource links: CSS-only optical echo. No navigation interception,
   no added canvas, storage, text inspection or synthetic activation. */
import {createTouchTap,TOUCH_PULSE} from './surface.js';

export const RESOURCE_LINKS='.portal .resource-links > a[href]';
export const RESOURCE_ECHO_MS=Math.round(TOUCH_PULSE*1000);
export const MAX_RESOURCE_TAP_MS=500;
const EXCLUDED='[hidden],[inert],dialog,[aria-disabled="true"],[aria-busy="true"],[data-schola-optics-host],[data-schola-optics-ready]';
const OPEN='dialog[open],.schola-course-popup:not([hidden]),#portal-detail-popover:not([hidden])';
const EDITING='input,textarea,select,[contenteditable="true"]';

export function resourceEchoBounds(r){
 return Boolean(r&&[r.width,r.height].every(Number.isFinite)&&r.width>=2&&r.height>=2&&r.width<=760&&r.height<=400&&r.width*r.height<=160000);
}
export function allowsResourceEcho(node){
 return Boolean(node?.matches?.(RESOURCE_LINKS)&&!node.closest(EXCLUDED)&&
  !node.querySelector('input,textarea,select,button,a[href],iframe,[contenteditable],canvas,[data-schola-optics-host]'));
}
export function resourceEchoFrames(){
 return [{offset:0,opacity:.72,transform:'scale(.985)'},{offset:.18,opacity:.85,transform:'scale(1.015)'},
  {offset:.50,opacity:.42,transform:'scale(1.005)'},{offset:1,opacity:0,transform:'none'}];
}
export function mountResourceTouch(doc=document){
 const root=doc.documentElement,win=doc.defaultView;
 if(!win)return ()=>{};
 const controller=new AbortController(),signal=controller.signal;
 const preferences=['(prefers-reduced-motion: reduce)','(prefers-reduced-transparency: reduce)','(prefers-contrast: more)','(forced-colors: active)'].map(q=>win.matchMedia(q));
 const tap=createTouchTap();let pending=null,echo=null;
 const theme=()=>root.dataset.theme;
 const eligible=node=>root.dataset.portalStyle==='glass'&&!doc.hidden&&!preferences.some(q=>q.matches||win.matchMedia(q.media).matches)&&
  !doc.querySelector(OPEN)&&!doc.activeElement?.matches(EDITING)&&node?.isConnected&&allowsResourceEcho(node);
 function cancelTap(){pending=null;tap.cancel();}
 function clearEcho(){
  const item=echo;echo=null;if(!item)return;
  item.animation?.cancel();item.clip.remove();
  if(item.positioned)delete item.node.dataset.portalResourceStatic;
 }
 function clear(){cancelTap();clearEcho();}
 function box(node){
  const r=node.getBoundingClientRect(),css=win.getComputedStyle(node);
  return resourceEchoBounds(r)&&r.bottom>0&&r.right>0&&r.left<win.innerWidth&&r.top<win.innerHeight&&
   css.visibility==='visible'&&!['none','inline','contents'].includes(css.display)?r:null;
 }
 function pulse(node){
  if(!eligible(node)||!node.animate)return;
  const r=box(node);if(!r)return;
  const css=win.getComputedStyle(node),positioned=css.position==='static';
  if(positioned&&[...node.querySelectorAll('*')].some(n=>['absolute','fixed','sticky'].includes(win.getComputedStyle(n).position)))return;
  clearEcho();
  if(positioned){
   node.dataset.portalResourceStatic='';
   const after=node.getBoundingClientRect();
   if(['left','top','width','height'].some(k=>Math.abs(r[k]-after[k])>.5)){delete node.dataset.portalResourceStatic;return;}
  }
  const clip=doc.createElement('span'),ring=doc.createElement('span');
  clip.dataset.portalResourceClip='';ring.dataset.portalResourceRing='';
  clip.inert=true;clip.setAttribute('aria-hidden','true');clip.setAttribute('data-glass-skip','');
  clip.append(ring);node.append(clip);
  const item={node,clip,positioned,animation:null};echo=item;
  try{
   const animation=ring.animate(resourceEchoFrames(),{duration:RESOURCE_ECHO_MS,easing:'linear',fill:'none'});
   item.animation=animation;
   animation.finished.catch(()=>{}).finally(()=>{if(echo===item)clearEcho();});
  }catch{clearEcho();}
 }
 function down(event){
  clear();
  if(event.pointerType!=='touch'||!event.isPrimary||event.button!==0)return;
  const node=event.target?.closest?.(RESOURCE_LINKS);
  if(!eligible(node))return;
  const r=box(node);if(!r)return;
  tap.begin(event.pointerId,event.clientX,event.clientY,r);
  pending={node,id:event.pointerId,theme:theme(),started:win.performance.now()};
 }
 function move(event){if(pending?.id===event.pointerId)tap.move(event.pointerId,event.clientX,event.clientY);}
 function up(event){
  const item=pending;if(!item||item.id!==event.pointerId)return;
  pending=null;
  const node=item.node,r=eligible(node)&&box(node);
  const valid=event.pointerType==='touch'&&event.isPrimary&&r&&node.contains(event.target)&&item.theme===theme()&&
   win.performance.now()-item.started<=MAX_RESOURCE_TAP_MS&&tap.finish(item.id,event.clientX,event.clientY,r);
  tap.cancel();
  if(valid)pulse(node);
 }
 const on=(target,type,fn)=>target.addEventListener(type,fn,{signal,capture:true,passive:true});
 on(doc,'pointerdown',down);on(doc,'pointermove',move);on(doc,'pointerup',up);
 on(doc,'pointercancel',clear);
 on(doc,'pointerout',event=>{if(pending?.id===event.pointerId&&!pending.node.contains(event.relatedTarget))cancelTap();});
 on(doc,'focusin',event=>{if(pending&&!pending.node.contains(event.target)||echo&&!echo.node.contains(event.target))clear();});
 on(doc,'click',event=>{if(pending&&!pending.node.contains(event.target)||echo&&!echo.node.contains(event.target))clear();});
 for(const type of ['scroll','wheel','touchmove','contextmenu','visibilitychange'])on(doc,type,clear);
 for(const type of ['scroll','resize','blur','pagehide'])on(win,type,clear);
 const observer=new MutationObserver(clear);
 observer.observe(root,{attributes:true,attributeFilter:['data-portal-style','data-theme']});
 // Search is native dialog; the detail popover is likewise a fixed host.
 // Observe only their open/hidden state, never search text or result nodes.
 for(const node of doc.querySelectorAll('dialog,#portal-detail-popover'))
  observer.observe(node,{attributes:true,attributeFilter:['open','hidden']});
 for(const query of preferences)query.addEventListener('change',clear,{signal});
 return ()=>{clear();observer.disconnect();controller.abort();};
}
