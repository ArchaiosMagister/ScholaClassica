/* ScholaGlass: preferencia local de la portada, independiente del tema cromático. */
(function(){
  'use strict';
  const KEY='scholaclassica-estilo-portada-v1';
  const allowed=new Set(['classic','glass','auto']);
  const root=document.documentElement;
  const reducedTransparency=window.matchMedia?.('(prefers-reduced-transparency: reduce)');
  const contrast=window.matchMedia?.('(prefers-contrast: more)');
  const forcedColors=window.matchMedia?.('(forced-colors: active)');
  const reducedMotion=window.matchMedia?.('(prefers-reduced-motion: reduce)');
  const supportsGlass=Boolean(window.CSS?.supports?.('backdrop-filter','blur(1px)')||
    window.CSS?.supports?.('-webkit-backdrop-filter','blur(1px)'));
  // Piloto voluntario: conservar la interfaz previa en instalaciones existentes.
  let choice='classic';
  try{
    const stored=window.localStorage.getItem(KEY);
    if(allowed.has(stored))choice=stored;
  }catch{/* La portada funciona sin almacenamiento. */}
  function apply(){
    const accessible=!reducedTransparency?.matches&&!contrast?.matches&&!forcedColors?.matches;
    const enabled=choice!=='classic'&&supportsGlass&&accessible&&
      (choice==='glass'||!reducedMotion?.matches);
    root.dataset.portalStyleChoice=choice;
    root.dataset.portalStyle=enabled?'glass':'classic';
    const picker=document.getElementById('portal-style');
    if(picker)picker.value=choice;
  }
  for(const query of [reducedTransparency,contrast,forcedColors,reducedMotion]){
    if(query?.addEventListener)query.addEventListener('change',apply);
    else query?.addListener?.(apply);
  }
  // The modules use exactly this preference; restore it on BFCache return
  // and synchronize other tabs without changing the existing theme.
  function syncChoice(){try{const stored=window.localStorage.getItem(KEY);choice=allowed.has(stored)?stored:'classic';}catch{}apply();}
  window.addEventListener?.('storage',event=>{if(event.key===KEY)syncChoice();});
  window.addEventListener?.('pageshow',syncChoice);
  document.addEventListener('DOMContentLoaded',()=>{
    const picker=document.getElementById('portal-style');
    if(picker){
      picker.addEventListener('change',()=>{
        if(!allowed.has(picker.value)){apply();return;}
        choice=picker.value;
        try{window.localStorage.setItem(KEY,choice)}catch{}
        apply();
      });
      picker.closest('label').hidden=false;
    }
    apply();
  });
  apply();
})();
