/* DOM adaptation of the GlassPopover morph mode, MIT. Uses the original
   MORPH constants, spring integrator and WebGL lens; no React or UI SDK. */
const clamp=(v,lo,hi)=>Math.max(lo,Math.min(hi,v));
const currentViewport=()=>{
  const v=window.visualViewport;
  return {left:v?.offsetLeft||0,top:v?.offsetTop||0,width:v?.width||innerWidth,height:v?.height||innerHeight};
};
export function detailLayout(a,v,contentHeight){
  const margin=8,right=v.left+v.width,bottom=v.top+v.height;
  if(v.width<176||v.height<144||a.bottom<=v.top||a.top>=bottom||a.right<=v.left||a.left>=right)return null;
  const width=Math.min(320,v.width-2*margin),height=Math.min(contentHeight,v.height-2*margin);
  if(height<96)return null;
  // The card lies over its trigger, flipping towards the available space.
  const left=clamp(a.right-width,v.left+margin,right-margin-width);
  const top=clamp(a.top+a.height/2-height/2,v.top+margin,bottom-margin-height);
  const panel={left,top,width,height,right:left+width,bottom:top+height};
  const l=Math.max(v.left,Math.min(a.left,panel.left)-20);
  const t=Math.max(v.top,Math.min(a.top,panel.top)-68);
  const r=Math.min(right,Math.max(a.right,panel.right)+20);
  const b=Math.min(bottom,Math.max(a.bottom,panel.bottom)+68);
  return {panel,box:{left:l,top:t,width:r-l,height:b-t}};
}
export function mountDetailPopover({trigger,toast,status,overlay,engine,api,snapshot,onFailure}){
  const panel=overlay?.querySelector('.portal-detail-panel');
  const message=overlay?.querySelector('#portal-detail-message');
  const closeButton=overlay?.querySelector('#portal-detail-close');
  const jumpButton=overlay?.querySelector('#portal-detail-jump');
  if(!trigger||!toast||!status||!panel||!message||!closeButton||!jumpButton)return null;
  const {MORPH,stepSpring,lerp,smooth,surfaceColorOf,rgbCss,DESIGN_HEIGHT}=api;
  if(!MORPH)return null;
  const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d');
  if(!ctx)return null;
  canvas.dataset.scholaOpticsCanvas='';canvas.setAttribute('aria-hidden','true');overlay.prepend(canvas);
  const oldPopup=trigger.getAttribute('aria-haspopup'),oldExpanded=trigger.getAttribute('aria-expanded'),oldControls=trigger.getAttribute('aria-controls');
  trigger.setAttribute('aria-haspopup','dialog');trigger.setAttribute('aria-expanded','false');trigger.setAttribute('aria-controls',panel.id);
  const abort=new AbortController(),signal=abort.signal;
  const on=(el,type,fn,opts={})=>el?.addEventListener(type,fn,{...opts,signal});
  const springs=Array.from({length:4},()=>({x:0,v:0}));
  let view=null,anchor=null,layout=null,goal=0,waited=0,out=0,paintKey='',frame=0,disposed=false;
  const color=value=>engine.resolveColor(value).slice(0,3);
  const clearPanel=()=>{panel.style.removeProperty('opacity');panel.style.removeProperty('filter');panel.style.removeProperty('clip-path');};
  const restore=(key,value)=>value===null?trigger.removeAttribute(key):trigger.setAttribute(key,value);
  function position(){
    if(toast.hidden)return false;
    const a=trigger.getBoundingClientRect(),v=currentViewport();
    panel.style.width=Math.min(320,v.width-16)+'px';panel.style.height='auto';
    const next=detailLayout(a,v,panel.scrollHeight+2);
    if(!next)return false;
    anchor=a;layout=next;
    const {box,panel:p}=layout;
    Object.assign(overlay.style,{left:box.left+'px',top:box.top+'px',width:box.width+'px',height:box.height+'px'});
    Object.assign(panel.style,{left:(p.left-box.left)+'px',top:(p.top-box.top)+'px',width:p.width+'px',height:p.height+'px'});
    paintKey='';if(view){view.dirty=true;engine.wake();}
    return true;
  }
  function schedulePosition(){
    if(!goal||!view||frame)return;
    frame=requestAnimationFrame(()=>{frame=0;if(goal&&!disposed&&!position())close(false,true);});
  }
  function finish(){
    if(frame){cancelAnimationFrame(frame);frame=0;}
    if(view){engine.remove(view);view=null;}
    overlay.hidden=true;panel.inert=true;delete overlay.dataset.phase;delete overlay.dataset.ready;
    delete trigger.dataset.scholaDetailOpen;trigger.setAttribute('aria-expanded','false');
    clearPanel();for(const s of springs)s.x=s.v=0;
    goal=0;waited=out=0;paintKey='';
    trigger.dispatchEvent(new CustomEvent('schola-detail-closed'));
  }
  function close(returnFocus=false,immediate=false){
    if(!view&&!goal)return;
    goal=0;trigger.setAttribute('aria-expanded','false');panel.inert=true;
    overlay.dataset.phase='closing';
    if(returnFocus&&!toast.hidden)trigger.focus({preventScroll:true});
    if(immediate||!view){finish();return;}
    engine.wake();
  }
  function makeView(){
    const skip=el=>el===overlay||el===trigger||el.hasAttribute('data-glass-skip')||el.hasAttribute('data-schola-optics-canvas');
    const own={canvas,ctx,visible:true,dirty:true,button:false,pull:false,
      step(dt,still){
        if(disposed||view!==own)return false;
        waited+=dt;
        const [lead,cross,calm,drop]=springs;
        const back={omega:MORPH.closeSpeed,zeta:1};
        let moving=false;
        if(still){for(const s of springs){s.x=goal;s.v=0;}}
        else{
          const held=goal&&waited<MORPH.openDelay,falls=goal&&waited>=MORPH.dropDelay;
          const target=held?0:goal;
          const tunes=[{omega:MORPH.openSpeed,zeta:MORPH.openDamping},{omega:MORPH.crossSpeed,zeta:MORPH.crossDamping},{omega:MORPH.calmSpeed,zeta:1},{omega:MORPH.dropSpeed,zeta:MORPH.dropDamping}];
          for(let i=0;i<4;i++)if(stepSpring(springs[i],i===3?(falls?1:0):target,goal?tunes[i]:back,dt))moving=true;
          moving=Boolean(moving||held||goal&&!falls);
        }
        const follows=smooth(0,MORPH.contentFade,clamp(calm.x,0,1));
        out=still?goal:goal?follows:Math.min(follows,Math.max(0,out-dt/MORPH.closeFade));
        panel.style.opacity=String(out);panel.style.filter=out>0&&out<1?'blur('+((1-out)*MORPH.contentBlur)+'px)':'';
        if(!moving&&goal){overlay.dataset.phase='open';clearPanel();}
        if(!moving&&!goal)queueMicrotask(()=>{if(view===own&&!goal)finish();});
        return moving;
      },
      lens(){
        if(disposed||!layout||toast.hidden)return null;
        const {box,panel:p}=layout;
        const [lead,cross,calm,drop]=springs;
        const tall=Math.abs(p.height-anchor.height)>=Math.abs(p.width-anchor.width);
        const px=tall?cross.x:lead.x,py=tall?lead.x:cross.x;
        const hx=Math.max(1,lerp(anchor.width/2,p.width/2,px)),hy=Math.max(1,lerp(anchor.height/2,p.height/2,py));
        const cx=lerp(anchor.left+anchor.width/2,p.left+p.width/2,px);
        const cy=lerp(anchor.top+anchor.height/2,p.top+p.height/2,py)+MORPH.drop*(clamp(lead.x,0,1)-Math.min(drop.x,clamp(lead.x,0,1)));
        const radius=Math.min(hx,hy,lerp(Math.min(hx,hy),26,smooth(MORPH.cornersFrom,1,clamp(calm.x,0,1))));
        if(overlay.dataset.phase!=='open'){
          const inset=[Math.max(0,cy-hy-p.top),Math.max(0,p.right-cx-hx),Math.max(0,p.bottom-cy-hy),Math.max(0,cx-hx-p.left)];
          panel.style.clipPath='inset('+inset.map(v=>v+'px').join(' ')+' round '+radius+'px)';
        }
        const dark=document.documentElement.dataset.theme!=='light';
        const surface=color(surfaceColorOf(toast.parentElement)),tint=color(dark?'#28261e':'#fffdf3');
        const unit=Math.max(1,anchor.height)/DESIGN_HEIGHT,card=smooth(MORPH.frostFrom,MORPH.frostTo,clamp(calm.x,0,1));
        const repaint=()=>{if(view===own){paintKey='';own.repaint=true;engine.wake();}};
        return {left:0,top:0,width:box.width,height:box.height,unit,cx:cx-box.left,cy:cy-box.top,hx,hy,radius,bodyX:0,
          bevel:Math.min(DESIGN_HEIGHT*.42,radius/unit*1.2),shadow:.12,shadowSoftness:34,shadowOffset:14,
          strength:1,color:tint,surface,edgeClear:.2,cursorLight:true,screenX:cx,screenY:cy,scale:1,
          reflection:{height:anchor.height,paint(around,reach){try{snapshot.drawAround(around,document.body,box,reach,{skip,onStale:repaint});}catch{onFailure();}}},
          refraction:{paint(back){
            const key=[back.canvas.width,back.canvas.height,box.left,box.top,document.documentElement.dataset.theme,rgbCss(surface)].join('|');
            if(key===paintKey)return false;paintKey=key;
            back.save();try{
              back.fillStyle=rgbCss(surface);back.fillRect(0,0,box.width,box.height);
              snapshot.drawDom(back,document.body,{origin:box,region:{left:box.left,top:box.top,right:box.left+box.width,bottom:box.top+box.height},skip,onStale:repaint,cacheKey:document.documentElement.dataset.theme});
            }catch{onFailure();}finally{back.restore();}
          },refract:44,magnify:0,dispersion:.12,blurCenter:.35,blurEdge:2.2,frost:lerp(dark?.72:.52,dark?.94:.92,card),blur:lerp(1.5,3,card)}
        };
      },
      drawn(){if(view===own&&!disposed){overlay.dataset.ready='';trigger.dataset.scholaDetailOpen='';}},
      lost(){onFailure();}
    };return own;
  }
  function open(event){
    if(disposed||toast.hidden||!status.textContent.trim())return;
    if(goal){event.preventDefault();close(true);return;}
    message.textContent=status.textContent;
    overlay.hidden=false;panel.inert=false;panel.style.opacity='0';
    if(!position()){finish();return;}
    goal=1;waited=0;overlay.dataset.phase='opening';trigger.setAttribute('aria-expanded','true');
    try{if(!view){view=makeView();engine.add(view);}else{view.dirty=true;engine.wake();}}
    catch{finish();onFailure();return;}
    event.preventDefault();panel.focus({preventScroll:true});
  }
  on(trigger,'schola-detail-request',open);
  on(closeButton,'click',()=>close(true));
  on(jumpButton,'click',()=>{
    close(false,true);toast.hidden=true;status.scrollIntoView({block:'center',behavior:'auto'});status.focus({preventScroll:true});
  });
  on(document,'keydown',event=>{
    if(goal&&event.key==='Escape'){event.preventDefault();event.stopPropagation();close(true);}
  },{capture:true});
  on(document,'pointerdown',event=>{if(goal&&!panel.contains(event.target)&&!trigger.contains(event.target))close(false);},{capture:true});
  on(document,'focusin',event=>{if(goal&&event.target!==document.body&&!panel.contains(event.target)&&!trigger.contains(event.target))close(false);});
  on(window,'scroll',event=>{if(!panel.contains(event.target instanceof Node?event.target:null))schedulePosition();},{capture:true,passive:true});
  on(window,'resize',schedulePosition,{passive:true});on(window.visualViewport,'resize',schedulePosition,{passive:true});on(window.visualViewport,'scroll',schedulePosition,{passive:true});
  on(document,'visibilitychange',()=>{if(document.hidden&&view)close(false,true);});
  const observer=new MutationObserver(()=>{
    if(toast.hidden){close(false,true);return;}
    if(goal&&message.textContent!==status.textContent){message.textContent=status.textContent;schedulePosition();}
  });
  observer.observe(toast,{attributes:true,attributeFilter:['hidden']});
  observer.observe(status,{childList:true,subtree:true,characterData:true});
  return {dispose(){
    if(disposed)return;disposed=true;const focused=panel.contains(document.activeElement);
    abort.abort();observer.disconnect();finish();canvas.remove();
    restore('aria-haspopup',oldPopup);restore('aria-expanded',oldExpanded);restore('aria-controls',oldControls);
    if(focused&&!toast.hidden)trigger.focus({preventScroll:true});
  }};
}
