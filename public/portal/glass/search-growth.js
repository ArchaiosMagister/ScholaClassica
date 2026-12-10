/* Native adaptation of GlassSearch's quick height spring (MIT).
   The input, filters and modal semantics remain HTML. The result area grows
   on opening; while reading or typing, the results take their height at once. */
export const SEARCH_OPENING=Object.freeze({mass:1,stiffness:545,damping:47});
const tune=Object.freeze({omega:Math.sqrt(SEARCH_OPENING.stiffness/SEARCH_OPENING.mass),
  zeta:SEARCH_OPENING.damping/(2*Math.sqrt(SEARCH_OPENING.stiffness*SEARCH_OPENING.mass))});
export function mountSearchGrowth({dialog,list,engine,stepSpring,invalidate=()=>{}}){
  if(!dialog||!list||typeof stepSpring!=='function'||typeof engine?.drive!=='function')return null;
  const abort=new AbortController(),signal=abort.signal;
  let release=null,goal=0,disposed=false;
  const spring={x:0,v:0};
  const motion=matchMedia('(prefers-reduced-motion: reduce)');
  function settle(){
    const stop=release;release=null;stop?.();
    if(dialog.hasAttribute('data-search-growth')){
      list.style.removeProperty('height');delete dialog.dataset.searchGrowth;
      invalidate();
    }
    spring.x=goal;spring.v=0;
  }
  function naturalHeight(){
    const previous=list.style.height;
    list.style.removeProperty('height');
    const height=list.getBoundingClientRect().height;
    if(previous)list.style.height=previous;
    return height;
  }
  function start(){
    settle();
    if(disposed||!dialog.open||motion.matches||document.hidden)return;
    goal=naturalHeight();
    if(goal<24)return;
    spring.x=0;spring.v=0;list.style.height='0px';
    dialog.dataset.searchGrowth='opening';invalidate();
    release=engine.drive(dt=>{
      if(disposed||!dialog.open||motion.matches||document.hidden){settle();return false;}
      const moving=stepSpring(spring,goal,tune,Math.min(dt,1/30));
      if(!moving||(Math.abs(spring.x-goal)<.4&&Math.abs(spring.v)<5)){settle();return false;}
      list.style.height=Math.max(0,Math.min(goal,spring.x)).toFixed(2)+'px';invalidate();return true;
    });
  }
  function rendered(){
    // The local index may arrive mid-opening. Retarget the current spring,
    // never replay the opening for each query or move a focused result.
    if(!release)return;
    goal=naturalHeight();
    if(goal<24||list.contains(document.activeElement))settle();
  }
  dialog.addEventListener('schola-search-open',start,{signal});
  dialog.addEventListener('schola-search-rendered',rendered,{signal});
  for(const type of ['pointerdown','keydown','input','change','cancel','close'])dialog.addEventListener(type,settle,{capture:true,signal});
  list.addEventListener('focusin',settle,{signal});
  window.addEventListener('resize',settle,{signal,passive:true});
  window.visualViewport?.addEventListener('resize',settle,{signal,passive:true});
  window.visualViewport?.addEventListener('scroll',settle,{signal,passive:true});
  document.addEventListener('visibilitychange',settle,{signal});
  motion.addEventListener('change',settle,{signal});
  return {dispose(){if(disposed)return;disposed=true;abort.abort();settle();}};
}
