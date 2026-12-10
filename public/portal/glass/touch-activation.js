/* Activate a touch at pointerup without relying on WebKit's compatibility
   click. Preserve native keyboard/mouse clicks and vertical touch scrolling. */
export function bindTouchActivation({resolve,activate,signal}){
  let touch=null,compat=null;
  const listen=(type,fn)=>document.addEventListener(type,fn,{capture:true,signal});
  const distance=(a,b)=>Math.hypot(a.x-b.clientX,a.y-b.clientY);
  listen('pointerdown',event=>{
    if(!event.isPrimary)return;
    compat=null;touch=null;
    if(event.pointerType!=='touch'||event.button!==0)return;
    const target=resolve(event.target);
    if(target)touch={id:event.pointerId,target,x:event.clientX,y:event.clientY};
  });
  listen('pointermove',event=>{
    if(touch?.id===event.pointerId&&distance(touch,event)>12)touch=null;
  });
  listen('pointercancel',event=>{if(touch?.id===event.pointerId)touch=null;});
  listen('pointerup',event=>{
    if(touch?.id!==event.pointerId)return;
    const start=touch;touch=null;
    if(distance(start,event)>12)return;
    const hit=document.elementFromPoint(event.clientX,event.clientY);
    if(!hit||resolve(hit)!==start.target)return;
    // The following synthetic click can be retargeted to the newly opened
    // list. Suppress only this gesture, never the next independent press.
    compat={x:event.clientX,y:event.clientY,time:performance.now()};
    activate(start.target);
  });
  listen('click',event=>{
    if(!compat)return;
    const generated=event.detail>0||event.pointerType==='touch'||event.sourceCapabilities?.firesTouchEvents;
    if(performance.now()-compat.time>750){compat=null;return;}
    if(!generated||distance(compat,event)>32)return;
    compat=null;event.preventDefault();event.stopImmediatePropagation();
  });
}
