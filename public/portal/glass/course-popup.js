import {bindTouchActivation} from './touch-activation.js';
/* Adaptacion DOM del modo grow de GlassPopup. MIT: ver LICENSE.txt.
   Conserva el shader, MENU y stepSpring del motor original, sin React. */
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const MARGIN=8;
export function popupWidth(anchor,viewport){
  return Math.min(viewport.width-2*MARGIN,Math.max(240,anchor.width));
}
export function popupLayout(anchor,viewport,contentHeight){
  const {left:x,top:y,width:vw,height:vh}=viewport;
  const right=x+vw,bottom=y+vh,width=popupWidth(anchor,viewport);
  if(width<160||vh<120||anchor.bottom<=y||anchor.top>=bottom)return null;
  const left=clamp(anchor.left,x+MARGIN,right-MARGIN-width);
  const topStart=clamp(anchor.top,y+MARGIN,bottom-MARGIN);
  const bottomStart=clamp(anchor.bottom,y+MARGIN,bottom-MARGIN);
  const down=bottom-MARGIN-topStart,up=bottomStart-y-MARGIN;
  const above=down<contentHeight&&up>down;
  const height=Math.min(contentHeight,above?up:down);
  if(height<88)return null;
  const top=above?bottomStart-height:topStart;
  const panel={left,top,width,height,right:left+width,bottom:top+height};
  const L=Math.max(x,Math.min(anchor.left,panel.left)-12);
  const T=Math.max(y,Math.min(anchor.top,panel.top)-12);
  const R=Math.min(right,Math.max(anchor.right,panel.right)+12);
  const B=Math.min(bottom,Math.max(anchor.bottom,panel.bottom)+28);
  return {panel,box:{left:L,top:T,width:R-L,height:B-T},above};
}
const viewport=()=>{
  const v=window.visualViewport;
  return {left:v?.offsetLeft||0,top:v?.offsetTop||0,width:v?.width||innerWidth,height:v?.height||innerHeight};
};
const fold=value=>value.normalize('NFD').replace(/\p{Diacritic}/gu,'').toLocaleLowerCase('es');
export function mountCoursePopup({host,engine,api,snapshot,onFailure}){
  const select=host.querySelector('select');
  if(!select||select.multiple||select.disabled)return null;
  const label=select.labels?.[0],labelId=label?.getAttribute('id'),oldFor=label?.getAttribute('for');
  const oldHidden=select.hidden;
  const {MENU,stepSpring,lerp,smooth,surfaceColorOf,rgbCss,DESIGN_HEIGHT}=api;
  const trigger=document.createElement('button'),value=document.createElement('span');
  trigger.type='button';trigger.id=select.id+'-glass-trigger';trigger.className='schola-course-trigger';
  trigger.setAttribute('role','combobox');trigger.setAttribute('aria-haspopup','listbox');
  trigger.setAttribute('aria-expanded','false');
  value.id=select.id+'-glass-value';value.className='schola-course-value';trigger.append(value);
  if(label){if(!label.id)label.id=select.id+'-label';label.htmlFor=trigger.id;trigger.setAttribute('aria-labelledby',label.id+' '+value.id);}
  else trigger.setAttribute('aria-label',select.getAttribute('aria-label')||'Asignatura y curso');
  const overlay=document.createElement('div'),canvas=document.createElement('canvas'),list=document.createElement('div');
  overlay.className='schola-course-popup';overlay.hidden=true;overlay.setAttribute('data-glass-skip','');
  canvas.dataset.scholaOpticsCanvas='';canvas.setAttribute('aria-hidden','true');
  const ctx=canvas.getContext('2d');
  if(!ctx){if(label){if(labelId===null)label.removeAttribute('id');else label.id=labelId;if(oldFor===null)label.removeAttribute('for');else label.htmlFor=oldFor;}return null;}
  list.id=select.id+'-glass-options';list.className='schola-course-options';list.setAttribute('role','listbox');
  if(label)list.setAttribute('aria-labelledby',label.id);else list.setAttribute('aria-label','Asignatura y curso');
  list.setAttribute('aria-hidden','true');trigger.setAttribute('aria-controls',list.id);
  overlay.append(canvas,list);document.body.append(overlay);host.append(trigger);select.hidden=true;
  const abort=new AbortController(),signal=abort.signal;
  const on=(el,type,fn,opts={})=>el?.addEventListener(type,fn,{...opts,signal});
  let disposed=false,goal=0,view=null,layout=null,anchor=null,items=[],active=-1,search='',typedAt=0,paintKey='',contentHeight=0,layoutWidth=0,positionFrame=0;
  const spring={x:0,v:0};
  const color=css=>engine.resolveColor(css).slice(0,3);
  const available=i=>i>=0&&i<select.options.length&&!select.options[i].disabled&&!select.options[i].hidden&&!select.options[i].parentElement?.disabled;
  const first=(reverse=false)=>{const a=[...select.options].map((_,i)=>i).filter(available);return (reverse?a.at(-1):a[0])??-1;};
  function syncValue(){
    const next=select.selectedOptions[0]?.textContent?.trim()||'Elige una asignatura';
    // Safari can suppress a compatibility click if a focused touch target
    // changes its descendants. Do not write identical text or attributes.
    if(value.textContent!==next)value.textContent=next;
    if(trigger.disabled!==select.disabled)trigger.disabled=select.disabled;
    for(const item of items){
      const selected=String(Number(item.dataset.index)===select.selectedIndex);
      if(item.getAttribute('aria-selected')!==selected)item.setAttribute('aria-selected',selected);
    }
    if(select.disabled&&goal)close(true,'disabled');
  }
  function mark(i){
    if(!available(i))return;
    active=i;
    for(const item of items)item.toggleAttribute('data-active',Number(item.dataset.index)===active);
    const item=items.find(n=>Number(n.dataset.index)===active);
    if(!item)return;
    trigger.setAttribute('aria-activedescendant',item.id);
    if(item.offsetTop<list.scrollTop)list.scrollTop=item.offsetTop;
    else if(item.offsetTop+item.offsetHeight>list.scrollTop+list.clientHeight)list.scrollTop=item.offsetTop+item.offsetHeight-list.clientHeight;
  }
  function finish(){
    if(positionFrame){cancelAnimationFrame(positionFrame);positionFrame=0;}
    if(view){engine.remove(view);view=null;}
    overlay.hidden=true;delete overlay.dataset.phase;delete overlay.dataset.ready;delete host.dataset.scholaPopupOpen;
    spring.x=spring.v=0;paintKey='';
  }
  function close(immediate=false,reason='request'){
    overlay.dataset.lastClose=reason;
    goal=0;trigger.setAttribute('aria-expanded','false');trigger.removeAttribute('aria-activedescendant');
    list.setAttribute('aria-hidden','true');overlay.dataset.phase='closing';
    if(immediate||!view){finish();return;}
    engine.wake();
  }
  function choose(index){
    if(!available(index))return;
    const changed=select.selectedIndex!==index;select.selectedIndex=index;syncValue();close(false,'selection');
    if(changed){select.dispatchEvent(new Event('input',{bubbles:true}));select.dispatchEvent(new Event('change',{bubbles:true}));paintKey='';}
    trigger.focus({preventScroll:true});
  }
  function nativeFallback(){dispose();select.focus({preventScroll:true});try{select.showPicker?.();}catch{} }
  function drawShape(){
    // Formula de crecimiento del modo grow de GlassPopup: el eje vertical
    // precede al horizontal y las esquinas permanecen curvas durante el viaje.
    const p=spring.x,t=clamp(p,0,1),{panel,box}=layout;
    const ease=leads=>p>=1?p:leads?1-(1-Math.max(p,0))**MENU.lead:Math.max(p,0)**MENU.follow;
    const px=ease(false),py=ease(true);
    const hx=Math.max(.5,lerp(anchor.width/2,panel.width/2,px)),hy=Math.max(.5,lerp(anchor.height/2,panel.height/2,py));
    const cx=lerp(anchor.left+anchor.width/2,panel.left+panel.width/2,px),cy=lerp(anchor.top+anchor.height/2,panel.top+panel.height/2,py);
    const half=Math.min(hx,hy),own=lerp(Math.min(anchor.width,anchor.height)/2,Math.min(22,half),t);
    const round=Math.min(half,Math.max(own,2*MENU.round*half));
    const radius=Math.min(half,lerp(own,round,1-smooth(MENU.roundFrom,MENU.roundUntil,t)));
    const inset=[Math.max(0,cy-hy-panel.top),Math.max(0,panel.right-cx-hx),Math.max(0,panel.bottom-cy-hy),Math.max(0,cx-hx-panel.left)];
    list.style.clipPath=t>=1?'none':'inset('+inset.map(n=>n+'px').join(' ')+' round '+radius+'px)';
    return {cx:cx-box.left,cy:cy-box.top,hx,hy,radius,t};
  }
  function makeView(){
    let out=0;
    const skip=el=>el===overlay||el===host||el.hasAttribute('data-glass-skip')||el.hasAttribute('data-schola-optics-canvas');
    const own={canvas,ctx,visible:true,dirty:true,button:false,pull:false,
      step(dt,still){
        if(disposed||view!==own)return false;
        if(still){spring.x=goal;spring.v=0;}
        const moving=!still&&stepSpring(spring,goal,{omega:2*Math.PI/(goal?MENU.open:MENU.close),zeta:1-(goal?MENU.openBounce:MENU.closeBounce)},dt);
        const follows=smooth(MENU.contentFrom,MENU.contentTo,clamp(spring.x,0,1));
        out=still?goal:goal?follows:Math.min(follows,Math.max(0,out-dt/MENU.closeFade));
        list.style.opacity=String(out);list.style.filter=out>0&&out<1?'blur('+((1-out)*MENU.contentBlur)+'px)':'';
        if(!moving&&goal)overlay.dataset.phase='open';
        if(!moving&&!goal)queueMicrotask(()=>{if(view===own&&!goal)finish();});
        return moving;
      },
      lens(){
        if(disposed||!layout)return null;
        const {box}=layout,shape=drawShape(),{cx,cy,hx,hy,radius,t}=shape;
        const card=smooth(MENU.frostFrom,MENU.frostTo,t),dark=document.documentElement.dataset.theme!=='light';
        const surface=color(surfaceColorOf(host.parentElement)),tint=color(dark?'#28261e':'#fffdf3');
        const unit=anchor.height/DESIGN_HEIGHT;
        const repaint=()=>{if(view===own){paintKey='';own.repaint=true;engine.wake();}};
        return {left:0,top:0,width:box.width,height:box.height,unit,cx,cy,hx,hy,radius,bodyX:0,
          bevel:Math.min(DESIGN_HEIGHT*.42,radius/unit*1.2),shadow:.12,shadowSoftness:34,shadowOffset:14,
          strength:1,color:tint,surface,edgeClear:.2,cursorLight:true,
          screenX:box.left+cx,screenY:box.top+cy,scale:1,
          reflection:{height:anchor.height,paint(around,reach){try{snapshot.drawAround(around,document.body,box,reach,{skip,onStale:repaint});}catch{onFailure();}}},
          refraction:{paint(back){
            const key=[back.canvas.width,back.canvas.height,box.left,box.top,document.documentElement.dataset.theme,rgbCss(surface)].join('|');
            if(key===paintKey)return false;paintKey=key;
            back.save();try{back.fillStyle=rgbCss(surface);back.fillRect(0,0,box.width,box.height);
              snapshot.drawDom(back,document.body,{origin:box,region:{left:box.left,top:box.top,right:box.left+box.width,bottom:box.top+box.height},skip,onStale:repaint,cacheKey:document.documentElement.dataset.theme});
            }catch{onFailure();}finally{back.restore();}
          },refract:44,magnify:0,dispersion:.12,blurCenter:.35,blurEdge:2.2,frost:lerp(dark?.72:.52,dark?.94:.92,card),blur:lerp(1.5,3,card)}
        };
      },
      drawn(){if(view===own&&!disposed){overlay.dataset.ready='';host.dataset.scholaPopupOpen='';}},
      lost(){onFailure();}
    };return own;
  }
  function position(){
    const nextAnchor=trigger.getBoundingClientRect(),v=viewport(),width=popupWidth(nextAnchor,v);
    if(width<160)return false;
    if(width!==layoutWidth||!contentHeight){
      const offset=list.scrollTop;
      list.style.width=width+'px';list.style.height='auto';
      contentHeight=list.scrollHeight+2;layoutWidth=width;list.scrollTop=offset;
    }
    const next=popupLayout(nextAnchor,v,contentHeight);
    if(!next)return false;
    const previous=layout;
    const unchanged=previous&&anchor&&['left','top','width','height'].every(k=>Math.abs(nextAnchor[k]-anchor[k])<.25)&&
      ['left','top','width','height'].every(k=>Math.abs(next.box[k]-previous.box[k])<.25)&&
      ['left','top','width','height'].every(k=>Math.abs(next.panel[k]-previous.panel[k])<.25);
    if(unchanged)return true;
    anchor=nextAnchor;layout=next;
    const {box,panel}=layout;
    Object.assign(overlay.style,{left:box.left+'px',top:box.top+'px',width:box.width+'px',height:box.height+'px'});
    Object.assign(list.style,{left:(panel.left-box.left)+'px',top:(panel.top-box.top)+'px',width:panel.width+'px',height:panel.height+'px'});
    paintKey='';
    if(view){view.dirty=true;engine.wake();}
    return true;
  }
  // Safari puede emitir scroll/resize al terminar la pulsación que abrió el
  // menú (incluido un scrollIntoView previo). No cerrar por el mero evento:
  // seguir la geometría real del control y cerrar si deja de ser visible.
  function schedulePosition(){
    if(!goal||!view||positionFrame)return;
    positionFrame=requestAnimationFrame(()=>{
      positionFrame=0;
      if(goal&&!disposed&&!position())close(true,'viewport');
    });
  }
  function open(){
    if(disposed||trigger.disabled||goal)return;
    anchor=trigger.getBoundingClientRect();layout=null;layoutWidth=0;contentHeight=0;
    list.replaceChildren();items=[];
    [...select.options].forEach((option,i)=>{
      if(option.hidden)return;
      const item=document.createElement('div');item.id=list.id+'-'+i;item.dataset.index=String(i);item.setAttribute('role','option');
      item.textContent=option.textContent.trim();item.setAttribute('aria-selected',String(i===select.selectedIndex));
      if(!available(i))item.setAttribute('aria-disabled','true');
      items.push(item);list.append(item);
    });
    overlay.hidden=false;list.style.clipPath='none';
    list.style.opacity='0';list.scrollTop=0;
    if(!position()){nativeFallback();return;}
    goal=1;overlay.dataset.phase='opening';list.removeAttribute('aria-hidden');trigger.setAttribute('aria-expanded','true');
    paintKey='';mark(available(select.selectedIndex)?select.selectedIndex:first());
    try{if(!view){view=makeView();engine.add(view);}else{view.dirty=true;engine.wake();}}catch{onFailure();}
  }
  function move(delta){
    const next=[...select.options].map((_,i)=>i).filter(available),pos=next.indexOf(active);
    mark(next[clamp(pos+delta,0,next.length-1)]);
  }
  function toggle(origin){
    overlay.dataset.lastActivation=origin;
    if(goal)close(false,'trigger');
    else{trigger.focus({preventScroll:true});open();}
  }
  bindTouchActivation({
    resolve:target=>{
      if(trigger.contains(target))return trigger;
      const option=target?.closest?.('[role="option"]');
      return goal&&option&&list.contains(option)?option:null;
    },
    activate:target=>{
      if(target===trigger)toggle('touch');
      else if(goal){overlay.dataset.lastActivation='touch-option';choose(Number(target.dataset.index));}
    },
    signal
  });
  on(trigger,'click',()=>toggle('click'));
  on(trigger,'focus',syncValue);on(select,'change',syncValue);on(window,'pageshow',syncValue);
  on(trigger,'keydown',event=>{
    const k=event.key;
    if(k==='Tab'){if(goal)close(false,'tab');return;}
    if(k==='Escape'){if(goal){event.preventDefault();event.stopPropagation();close(false,'escape');}return;}
    if(k==='Enter'||k===' '){event.preventDefault();overlay.dataset.lastActivation='keyboard';if(goal)choose(active);else open();return;}
    if(['ArrowDown','ArrowUp','Home','End'].includes(k)){
      event.preventDefault();const was=goal;if(!was)open();if(!goal)return;
      if(k==='Home'||k==='End')mark(first(k==='End'));else if(was)move(k==='ArrowDown'?1:-1);return;
    }
    if(k.length===1&&!event.ctrlKey&&!event.altKey&&!event.metaKey){
      event.preventDefault();if(!goal)open();if(!goal)return;
      const now=performance.now();search=(now-typedAt<700?search:'')+fold(k);typedAt=now;
      let i=[...select.options].findIndex((option,i)=>available(i)&&fold(option.textContent.trim()).startsWith(search));
      if(i<0){search=fold(k);i=[...select.options].findIndex((option,i)=>available(i)&&fold(option.textContent.trim()).startsWith(search));}
      if(i>=0)mark(i);
    }
  });
  on(list,'click',event=>{const option=event.target.closest('[role="option"]');if(goal&&option)choose(Number(option.dataset.index));});
  on(list,'mousedown',event=>{if(event.target.closest('[role="option"]'))event.preventDefault();});
  on(list,'pointermove',event=>{if(event.pointerType==='mouse'&&goal){const option=event.target.closest('[role="option"]');if(option)mark(Number(option.dataset.index));}});
  on(document,'pointerdown',event=>{if(goal&&!trigger.contains(event.target)&&!list.contains(event.target))close(false,'outside-pointer');},{capture:true});
  on(document,'focusin',event=>{
    if(goal&&event.target!==document.body&&!trigger.contains(event.target)&&!list.contains(event.target))close(false,'outside-focus');
  });
  on(window,'scroll',event=>{
    if(event.target!==list&&!list.contains(event.target instanceof Node?event.target:null))schedulePosition();
  },{capture:true,passive:true});
  on(window,'resize',schedulePosition,{passive:true});
  on(window.visualViewport,'resize',schedulePosition,{passive:true});
  on(window.visualViewport,'scroll',schedulePosition,{passive:true});
  on(document,'visibilitychange',()=>{if(document.hidden&&view)close(true,'hidden');});
  // Ignore incidental attribute writes to the hidden native select. Only
  // a changed list of actual choices requires rebuilding the menu.
  const signature=()=>JSON.stringify([select.disabled,[...select.options].map(o=>[
    o.value,o.textContent,o.disabled,o.hidden,Boolean(o.parentElement?.disabled)
  ])]);
  let optionSignature=signature();
  const observer=new MutationObserver(()=>{
    const next=signature(),changed=optionSignature!==next;optionSignature=next;syncValue();
    if(goal&&changed)close(true,'options-changed');
  });
  observer.observe(select,{subtree:true,attributes:true,attributeFilter:['disabled','hidden','label','value','selected'],childList:true,characterData:true});
  function dispose(){
    if(disposed)return;disposed=true;const focused=document.activeElement===trigger;
    abort.abort();observer.disconnect();finish();trigger.remove();overlay.remove();select.hidden=oldHidden;
    if(label){if(labelId===null)label.removeAttribute('id');else label.id=labelId;if(oldFor===null)label.removeAttribute('for');else label.htmlFor=oldFor;}
    if(focused&&!oldHidden)select.focus({preventScroll:true});
  }
  syncValue();return {dispose};
}
