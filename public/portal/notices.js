/* Presentación de estados reales de la actualización. La fuente de verdad
   continúa siendo app.js y el mensaje completo, accesible, de la cabecera. */
const root=document.documentElement,status=document.getElementById('portal-pwa-status'),toast=document.getElementById('portal-toast');
if(status&&toast){
 const title=toast.querySelector('#portal-toast-title'),message=toast.querySelector('#portal-toast-message');
 const close=toast.querySelector('#portal-toast-close'),detail=toast.querySelector('#portal-toast-detail');
 const labels={
  success:['ScholaClassica está al día','La comprobación de la portada y sus módulos ha terminado.'],
  pending:['Actualización pendiente','Consulta el estado de la actualización en la cabecera.'],
  error:['No se completó la actualización','Consulta los módulos pendientes o el motivo en la cabecera.'],
  offline:['Sin conexión','La portada sigue disponible sin conexión.']
 };
 let last='',timer=0,phase='';
 function stop(){clearTimeout(timer);timer=0;}
 function dismiss(){stop();toast.hidden=true;}
 function arm(){
  stop();
  if(!toast.hidden&&['success','offline'].includes(phase)&&detail.getAttribute('aria-expanded')!=='true'&&!toast.matches(':hover')&&!toast.contains(document.activeElement))
    timer=setTimeout(dismiss,6500);
 }
 function sync(){
  const next=status.dataset.feedback;
  if(root.dataset.portalStyle!=='glass'||!Object.hasOwn(labels,next)){
   dismiss();last='';return;
  }
  const key=next+'|'+status.textContent;
  if(last===key)return;
  last=key;phase=next;title.textContent=labels[next][0];message.textContent=labels[next][1];
  toast.dataset.feedback=next;toast.hidden=false;arm();
 }
 close.addEventListener('click',()=>{
  dismiss();
  const button=document.getElementById('portal-update');
  if(button&&!button.hidden&&!button.disabled)button.focus({preventScroll:true});
 });
 detail.addEventListener('click',()=>{
  // The optional optical layer may handle the request. Otherwise preserve
  // the existing jump to the complete accessible status message.
  if(!detail.dispatchEvent(new CustomEvent('schola-detail-request',{cancelable:true}))){stop();return;}
  dismiss();status.scrollIntoView({block:'center',behavior:'auto'});status.focus({preventScroll:true});
 });
 detail.addEventListener('schola-detail-closed',arm);
 toast.addEventListener('mouseenter',stop);toast.addEventListener('mouseleave',arm);
 toast.addEventListener('focusin',stop);toast.addEventListener('focusout',()=>queueMicrotask(arm));
 new MutationObserver(sync).observe(status,{attributes:true,attributeFilter:['data-feedback'],childList:true,characterData:true,subtree:true});
 new MutationObserver(sync).observe(root,{attributes:true,attributeFilter:['data-portal-style']});
 sync();
}
