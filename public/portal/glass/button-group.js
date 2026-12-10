/* Native toolbar adapter for GlassButtonGroup (MIT). One optical host;
   individual links keep their native actions and accessible names. */
export function mountButtonGroup(host){
  const items=[...host.querySelectorAll(':scope > a[href],:scope > button')];
  if(items.length<2)return null;
  const attrs=items.map(item=>item.getAttribute('tabindex'));
  const role=host.getAttribute('role'),label=host.getAttribute('aria-label');
  const abort=new AbortController(),signal=abort.signal;
  const usable=item=>!item.hidden&&!item.matches(':disabled,[aria-disabled="true"]');
  const activate=item=>{
    if(!item||!usable(item))return;
    for(const node of items)node.tabIndex=node===item?0:-1;
  };
  host.setAttribute('role','toolbar');host.setAttribute('aria-label','Acciones de la portada');
  activate(items.includes(document.activeElement)?document.activeElement:items.find(usable));
  const follow=event=>{const item=items.find(node=>node.contains(event.target));if(item)activate(item);};
  host.addEventListener('focusin',follow,{signal});
  host.addEventListener('pointerdown',follow,{signal});
  host.addEventListener('keydown',event=>{
    if(event.altKey||event.ctrlKey||event.metaKey||!['ArrowLeft','ArrowRight','Home','End'].includes(event.key))return;
    const candidates=items.filter(usable),at=candidates.indexOf(document.activeElement);
    if(at<0||!candidates.length)return;
    event.preventDefault();
    const next=event.key==='Home'?0:event.key==='End'?candidates.length-1:
      (at+(event.key==='ArrowRight'?1:-1)+candidates.length)%candidates.length;
    activate(candidates[next]);candidates[next].focus();
  },{signal});
  const restore=(node,key,value)=>value===null?node.removeAttribute(key):node.setAttribute(key,value);
  return {dispose(){
    abort.abort();restore(host,'role',role);restore(host,'aria-label',label);
    items.forEach((item,i)=>restore(item,'tabindex',attrs[i]));
  }};
}
