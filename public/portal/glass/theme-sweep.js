/* Optional Schola portal adapter for the upstream GlassSweep (MIT).
   The native theme controllers remain the only writers of theme preferences. */
export const SWEEP_PREFERENCE='scholaclassica-transicion-tema-v1';
const MODES=new Set(['system','light','dark','oled']);
const PALETTE=['#6c5926','#b79a44','#e4d28c','#fff4cf'];
const TUNE={gather:120,hold:.12,strike:.24,snap:100,release:220,run:720,letGo:180,
  wave:{travel:.8,linger:0,rimFade:.65,hairlineLinger:.15,hairlineFade:.55,
    particleLife:.8,particleCount:18,amplitude:14,blur:8,strength:.55,rimStrength:.35}};
export function mountThemeSweep({picker,option,toggle,load=()=>import('./glass-sweep.js'),deadline=850}={}){
  if(!picker||!option||!toggle)return null;
  const root=document.documentElement,motion=matchMedia('(prefers-reduced-motion: reduce)');
  const abort=new AbortController(),signal=abort.signal;
  const on=(el,type,fn,opts={})=>el?.addEventListener(type,fn,{...opts,signal});
  let preference=false,api=null,loading=false,failed=false,disposed=false,internal=false,pending=null;
  try{preference=localStorage.getItem(SWEEP_PREFERENCE)==='on';}catch{}
  toggle.checked=preference;
  const capable=()=>root.dataset.portalStyle==='glass'&&root.dataset.portalOptics==='webgl'&&
    typeof document.startViewTransition==='function'&&!motion.matches&&
    (window.visualViewport?.scale||1)<=1.05&&innerWidth*innerHeight*Math.min(2,devicePixelRatio||1)**2<=6500000;
  function cancel(){if(pending){clearTimeout(pending.timer);pending=null;}}
  function commit(ticket){
    if(pending!==ticket)return;
    cancel();internal=true;
    try{picker.value=ticket.next;picker.dispatchEvent(new Event('change',{bubbles:true}));}
    finally{internal=false;}
  }
  function status(){
    option.hidden=!capable();
    option.dataset.sweepState=failed?'unavailable':loading?'loading':api&&preference?'ready':'off';
  }
  function sync(){
    if(disposed)return;
    if(pending&&root.dataset.themeChoice!==pending.previous)cancel();
    else if(pending&&(!capable()||!preference||document.hidden))commit(pending);
    status();
    if(!preference||!capable()||document.hidden||api||loading||failed)return;
    loading=true;status();
    Promise.resolve().then(load).then(module=>{
      if(!disposed){if(typeof module.sweepPage!=='function'||typeof module.sweepFrom!=='function')throw Error('Sweep API');api=module;}
    }).catch(()=>{failed=true;}).finally(()=>{loading=false;if(!disposed)status();});
  }
  on(toggle,'change',()=>{
    preference=toggle.checked;failed=false;
    try{localStorage.setItem(SWEEP_PREFERENCE,preference?'on':'off');}catch{}
    sync();
  });
  on(picker,'change',event=>{
    if(internal||disposed||event.defaultPrevented)return;
    // A second choice wins immediately. A delayed callback from the previous
    // wave must never overwrite that choice, even if a view transition stalls.
    if(pending){cancel();return;}
    const next=picker.value,previous=root.dataset.themeChoice;
    if(!MODES.has(next)||next===previous||!preference||!api||!capable()||document.hidden)return;
    const target=next==='system'?(matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light'):next;
    if(target===root.dataset.theme)return;
    const ticket={next,previous,timer:0};pending=ticket;
    try{
      const {at,span,above,from}=api.sweepFrom(picker,'top');
      // Do not hand over the native select as an inert control to the effect.
      // Its keyboard and touch operations must remain available throughout.
      const played=api.sweepPage({at,span,above,from,under:null,colors:PALETTE,tune:TUNE,
        work:Promise.resolve(),change:()=>commit(ticket)});
      if(!played){cancel();return;}
    }catch{cancel();return;}
    event.stopImmediatePropagation();
    if(pending===ticket)ticket.timer=setTimeout(()=>commit(ticket),deadline);
  },{capture:true});
  const observer=new MutationObserver(sync);
  observer.observe(root,{attributes:true,attributeFilter:['data-portal-style','data-portal-optics','data-theme-choice']});
  on(motion,'change',sync);on(window,'resize',sync,{passive:true});on(window.visualViewport,'resize',sync,{passive:true});
  on(document,'visibilitychange',sync);on(window,'pagehide',()=>{if(pending)commit(pending);});
  sync();
  return {dispose(){if(pending)commit(pending);disposed=true;abort.abort();observer.disconnect();option.hidden=true;}};
}
if(typeof document!=='undefined'){
  mountThemeSweep({picker:document.getElementById('portal-theme'),option:document.getElementById('portal-sweep-option'),
    toggle:document.getElementById('portal-theme-sweep')});
}
