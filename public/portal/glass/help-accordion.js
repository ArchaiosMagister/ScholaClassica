/* Adaptacion DOM de GlassAccordion, variante tiles (MIT).
   Conserva <details>/<summary> y la fisica del componente original.
   El motor optico monta la superficie exterior de cada tarjeta. */
export const TILE_SPRING=Object.freeze({omega:Math.sqrt(300),zeta:20/(2*Math.sqrt(300))});
export function mountHelpTile(details,{stepSpring}){
  const summary=details.querySelector(':scope > summary');
  const answer=details.querySelector(':scope > .help-tile-answer');
  const inner=answer?.querySelector(':scope > .help-tile-inner');
  if(!summary||!answer||!inner||typeof stepSpring!=='function')return null;
  const abort=new AbortController(),signal=abort.signal;
  const originalInert=answer.inert;
  const spring={x:details.open?answer.getBoundingClientRect().height:0,v:0};
  let goal=details.open,moving=false,frame=0,lastTime=0,disposed=false;
  const motion=matchMedia('(prefers-reduced-motion: reduce)');
  const fullHeight=()=>inner.getBoundingClientRect().height;
  const paint=()=>{answer.style.height=Math.max(0,spring.x)+'px';};
  function settle(open=goal){
    if(frame)cancelAnimationFrame(frame);
    frame=0;lastTime=0;moving=false;goal=open;
    if(!open&&answer.contains(document.activeElement))summary.focus({preventScroll:true});
    details.open=open;
    answer.style.removeProperty('height');answer.inert=originalInert;
    spring.x=open?fullHeight():0;spring.v=0;
    details.dataset.helpMotion='ready';
  }
  function tick(now){
    frame=0;
    if(disposed||!moving)return;
    if(document.hidden||motion.matches){settle();return;}
    const dt=lastTime?Math.min(1/30,Math.max(0,(now-lastTime)/1000)):1/60;
    lastTime=now;
    const target=goal?fullHeight():0;
    const active=stepSpring(spring,target,TILE_SPRING,dt);
    if(!active||(Math.abs(spring.x-target)<.35&&Math.abs(spring.v)<5)){
      settle();return;
    }
    paint();frame=requestAnimationFrame(tick);
  }
  function animate(open){
    if(disposed)return;
    if(document.hidden||motion.matches){settle(open);return;}
    if(!moving){spring.x=details.open?answer.getBoundingClientRect().height:0;spring.v=0;}
    goal=open;moving=true;details.dataset.helpMotion=open?'opening':'closing';
    paint();
    if(open){details.open=true;answer.inert=originalInert;}
    else{
      if(answer.contains(document.activeElement))summary.focus({preventScroll:true});
      answer.inert=true;
    }
    if(!frame){lastTime=0;frame=requestAnimationFrame(tick);}
  }
  summary.addEventListener('click',event=>{
    if(event.defaultPrevented||event.button!==0)return;
    event.preventDefault();animate(!goal);
  },{signal});
  details.addEventListener('toggle',()=>{
    // Native open changes (find-in-page, deep links, other scripts) win.
    // A closing tile intentionally stays open until its height reaches zero.
    if(details.open===goal||moving&&!goal&&details.open)return;
    settle(details.open);
  },{signal});
  details.addEventListener('keydown',event=>{
    if(event.key!=='Escape'||!goal)return;
    event.preventDefault();event.stopPropagation();
    summary.focus({preventScroll:true});animate(false);
  },{signal});
  answer.addEventListener('focusin',()=>{if(moving&&goal)settle(true);},{signal});
  document.addEventListener('visibilitychange',()=>{if(document.hidden&&moving)settle();},{signal});
  details.dataset.helpMotion='ready';
  return {dispose(){
    if(disposed)return;
    if(moving)settle();
    disposed=true;abort.abort();answer.style.removeProperty('height');answer.inert=originalInert;
    delete details.dataset.helpMotion;
  }};
}
