import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {testThemeSweep} from './portal-sweep-browser.mjs';
import {testPortableGlass} from './portal-glass-package-browser.mjs';
import {testPortableOffline} from './portal-glass-offline-browser.mjs';


// The actual native link must keep its grid, accent, label, focus and hit
// area. Synthetic pointer pairs test the otherwise sub-frame CSS echo
// without asking the app to delay or synthesize the native click.
async function testResourceEcho(page,{navigate=false}={}){
 const card=page.locator('.resource-links > a[href="#palabra-del-dia"]');
 await card.scrollIntoViewIfNeeded();
 await card.blur();await page.mouse.move(1,1);
 const result=await card.evaluate(n=>{
  const r=n.getBoundingClientRect();
  const state=()=>{const q=n.getBoundingClientRect(),s=getComputedStyle(n),label=n.querySelector('strong').getBoundingClientRect();
   return {geometry:[q.x,q.y,q.width,q.height],label:[label.x-q.x,label.y-q.y,label.width,label.height],text:n.textContent,href:n.getAttribute('href'),fill:s.backgroundColor,image:s.backgroundImage,ink:s.color,shadow:s.boxShadow,transform:s.transform,focus:document.activeElement===n};};
  const event=(type,id,dx=0,primary=true,target=n)=>target.dispatchEvent(new PointerEvent(type,{bubbles:true,pointerType:'touch',pointerId:id,isPrimary:primary,button:0,clientX:r.left+r.width/2+dx,clientY:r.top+r.height/2}));
  const before=state();let clicks=0;const listener=()=>clicks++;n.addEventListener('click',listener);
  try{
   event('pointerdown',101);event('pointerup',101);
   const clip=n.querySelector(':scope > [data-portal-resource-clip]'),ring=clip?.firstElementChild,a=ring?.getAnimations()[0];
   if(!a)return {missing:true,before,style:document.documentElement.dataset.portalStyle,optics:document.documentElement.dataset.portalOptics,focus:document.activeElement?.tagName};
   a.pause();a.currentTime=55;
   const hit=document.elementFromPoint(r.left+r.width/2,r.top+r.height/2);
   return {before,after:state(),duration:a.effect.getTiming().duration,opacity:Number(getComputedStyle(ring).opacity),inert:clip.inert,aria:clip.getAttribute('aria-hidden'),pointer:getComputedStyle(clip).pointerEvents,contained:getComputedStyle(clip).contain.includes('paint'),hit:n.contains(hit)&&!hit?.closest('[data-portal-resource-clip]'),clicks,count:document.querySelectorAll('[data-portal-resource-clip]').length};
  }finally{n.removeEventListener('click',listener);}
 });
 assert.ok(!result.missing,JSON.stringify(result));assert.deepEqual(result.after,result.before);
 assert.equal(result.duration,160);assert.ok(result.opacity>.2);
 assert.deepEqual([result.inert,result.aria,result.pointer,result.contained,result.hit,result.clicks,result.count],[true,'true','none',true,true,0,1]);
 await card.evaluate(n=>n.querySelector('[data-portal-resource-ring]')?.getAnimations()[0]?.play());
 await page.waitForFunction(()=>!document.querySelector('[data-portal-resource-clip],[data-portal-resource-static]'));
 const negative=await card.evaluate(n=>{
  const r=n.getBoundingClientRect(),out=[];
  const event=(type,id,dx=0,primary=true,target=n)=>target.dispatchEvent(new PointerEvent(type,{bubbles:true,pointerType:'touch',pointerId:id,isPrimary:primary,button:0,clientX:r.left+r.width/2+dx,clientY:r.top+r.height/2}));
  const check=()=>out.push(document.querySelectorAll('[data-portal-resource-clip]').length);
  event('pointerdown',102);event('pointermove',102,15);event('pointermove',102);event('pointerup',102);check();
  event('pointerdown',103);event('pointercancel',103);event('pointerup',103);check();
  event('pointerdown',104);event('pointerdown',105,0,false);event('pointerup',104);check();
  event('pointerdown',106);event('pointerup',106,r.width,true,document.body);check();
  for(const target of [window,document,n]){event('pointerdown',107);target.dispatchEvent(new Event('scroll'));event('pointerup',107);check();}
  n.setAttribute('aria-busy','true');try{event('pointerdown',108);event('pointerup',108);check();}finally{n.removeAttribute('aria-busy');}
  n.setAttribute('data-schola-optics-host','test');try{event('pointerdown',109);event('pointerup',109);check();}finally{n.removeAttribute('data-schola-optics-host');}
  return out;
 });
 assert.deepEqual(negative,[0,0,0,0,0,0,0,0,0]);
 // Live accessibility preference: even before its observer's next frame,
 // no decorative node may be created.
 await page.emulateMedia({reducedMotion:'reduce'});
 const reduced=await card.evaluate(n=>{
  const r=n.getBoundingClientRect();
  for(const type of ['pointerdown','pointerup'])n.dispatchEvent(new PointerEvent(type,{bubbles:true,pointerType:'touch',pointerId:110,isPrimary:true,button:0,clientX:r.left+r.width/2,clientY:r.top+r.height/2}));
  return {motion:matchMedia('(prefers-reduced-motion: reduce)').matches,count:document.querySelectorAll('[data-portal-resource-clip]').length};
 });
 assert.deepEqual(reduced,{motion:true,count:0});
 await page.emulateMedia({reducedMotion:'no-preference'});
 await page.waitForFunction(()=>document.documentElement.dataset.portalStyle==='glass'&&['fallback','webgl'].includes(document.documentElement.dataset.portalOptics));
 if(navigate){await card.press('Enter');await page.waitForURL(/#palabra-del-dia$/);}
}

// Se usa el motor real con rasterizador por software en CI; no se simula el éxito.
export async function testPortalOptics(base){
 const browser=await chromium.launch({headless:true,args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});
 try{
  const page=await browser.newPage({viewport:{width:1024,height:900}});
  const errors=[];page.on('pageerror',err=>errors.push(err.message));
  await page.addInitScript(()=>{
   const original=HTMLCanvasElement.prototype.getContext;
   HTMLCanvasElement.prototype.getContext=function(type,...args){
    const ctx=original.call(this,type,...args);
    if(type==='webgl2'&&ctx)window.__scholaTestGL=ctx;
    return ctx;
   };
  });
  await page.goto(base+'/',{waitUntil:'networkidle'});
  const style=page.locator('#portal-style');
  assert.equal(await style.inputValue(),'classic');
  await style.selectOption('glass');
  await page.evaluate(()=>window.scrollTo(0,0));
  await page.waitForFunction(()=>document.documentElement.dataset.portalOptics==='webgl',null,{timeout:15000});
  await page.waitForFunction(()=>document.querySelectorAll('[data-schola-optics-ready]').length>=3);
  assert.equal(await page.evaluate(()=>!!window.__scholaTestGL),true);
  const painted=await page.locator('.site-head nav canvas').evaluate(canvas=>{
   const ctx=canvas.getContext('2d'),d=ctx.getImageData(0,0,canvas.width,canvas.height).data;
   let pixels=0;for(let i=3;i<d.length;i+=4)if(d[i]>16)pixels++;
   return pixels;
  });
  assert.ok(painted>100,'El motor no pintó la lente');
  // Buscador global: índice público real y superficie del mismo shader.
  const search=page.locator('#portal-search-open'),dialog=page.locator('#portal-search-dialog');
  const group=page.locator('.portal-hero-actions'),course=group.locator('.cta');
  await page.waitForFunction(()=>document.querySelector('.portal-hero-actions').dataset.scholaOpticsReady==='surface');
  assert.equal(await group.getAttribute('role'),'toolbar');
  assert.equal(await group.locator('canvas').count(),1);
  assert.equal(await course.locator('canvas').count(),0);
  assert.equal(await course.getAttribute('href'),'#itinerario');
  assert.equal(await search.getAttribute('tabindex'),'-1');
  await course.focus();await course.press('ArrowRight');
  assert.equal(await search.evaluate(el=>el===document.activeElement),true);
  await search.press('Home');assert.equal(await course.evaluate(el=>el===document.activeElement),true);
  await course.press('End');assert.equal(await search.evaluate(el=>el===document.activeElement),true);
  // Inspect the first synchronous frame, then let the actual engine drive
  // the quick spring. No timer or CSS-only approximation substitutes the lens.
  const growth=await search.evaluate(el=>{
   el.click();
   const d=document.querySelector('#portal-search-dialog'),list=document.querySelector('#portal-search-results');
   return {phase:d.dataset.searchGrowth,height:list.offsetHeight,full:list.scrollHeight,focus:document.activeElement?.id};
  });
  assert.equal(await dialog.evaluate(el=>el.open),true);
  assert.equal(growth.phase,'opening');
  assert.ok(growth.full>growth.height);
  assert.equal(growth.focus,'portal-search-input');
  await page.waitForFunction(()=>!document.querySelector('#portal-search-dialog').hasAttribute('data-search-growth'));
  assert.equal(await page.locator('#portal-search-results').evaluate(el=>el.style.height),'');
  const query=page.locator('#portal-search-input');
  await query.fill('aoristo');
  assert.equal(await dialog.getAttribute('data-search-growth'),null,'No se anima cada pulsación');
  await dialog.locator('[data-search-filter="grammar"]').click();
  await page.waitForFunction(()=>document.querySelector('.portal-search-filters [role="group"]').dataset.scholaOpticsReady==='tabs');
  await page.waitForFunction(()=>!document.querySelector('.portal-search-filters [role="group"]').hasAttribute('data-schola-tabs-moving'));
  assert.equal(await dialog.locator('[data-search-filter="grammar"]').getAttribute('aria-pressed'),'true');
  await dialog.locator('#portal-search-language').selectOption('griego');
  await page.waitForFunction(()=>[...document.querySelectorAll('#portal-search-results a')].some(a=>a.getAttribute('href').includes('griego-aoristos.html')));
  assert.ok(await dialog.locator('#portal-search-results a[data-search-language="griego"]').count()>0);
  assert.equal(await dialog.locator('#portal-search-results a:not([data-search-language="griego"])').count(),0);
  await page.waitForFunction(()=>document.querySelector('.portal-search-sheet').dataset.scholaOpticsReady==='surface');
  const searchPixels=await dialog.locator('.portal-search-sheet > canvas').evaluate(canvas=>{
   const d=canvas.getContext('2d').getImageData(0,0,canvas.width,canvas.height).data;
   return d.some((v,i)=>i%4===3&&v>16);
  });
  assert.equal(searchPixels,true);
  await query.focus();await query.press('ArrowDown');
  assert.equal(await page.evaluate(()=>document.activeElement?.tagName),'A');
  await page.keyboard.press('Escape');
  await page.waitForFunction(()=>!document.querySelector('#portal-search-dialog').open);
  // Acordeón: la superficie real acompaña la altura, y el summary mantiene
  // su comportamiento de teclado incluso al invertir la animación.
  const tile=page.locator('.portal-help-tile').first(),help=tile.locator('details'),summary=help.locator('summary');
  await summary.scrollIntoViewIfNeeded();await summary.click();
  await page.waitForFunction(()=>{const d=document.querySelector('.portal-help-tile details');return d.open&&d.dataset.helpMotion==='ready';});
  await summary.scrollIntoViewIfNeeded();
  await page.waitForFunction(()=>document.querySelector('.portal-help-tile').dataset.scholaOpticsReady==='surface');
  const accordionPixels=await tile.locator(':scope > canvas').evaluate(canvas=>{
   const d=canvas.getContext('2d').getImageData(0,0,canvas.width,canvas.height).data;
   return d.some((v,i)=>i%4===3&&v>16);
  });
  assert.equal(accordionPixels,true);
  assert.ok(await help.locator('.help-tile-inner p').first().isVisible());
  await summary.press('Escape');
  await page.waitForFunction(()=>!document.querySelector('.portal-help-tile details').open);
  assert.equal(await help.getAttribute('data-help-motion'),'ready');
  await summary.evaluate(el=>{el.click();el.click();el.click();});
  await page.waitForFunction(()=>{const d=document.querySelector('.portal-help-tile details');return d.open&&d.dataset.helpMotion==='ready';});
  await summary.press('Enter');
  await page.waitForFunction(()=>!document.querySelector('.portal-help-tile details').open);
  // La lente móvil mantiene los botones y semántica de la portada.
  const tabs=page.locator('.tabs');
  await page.locator('#tab-lenguas').scrollIntoViewIfNeeded();
  await page.waitForFunction(()=>document.querySelector('.tabs').dataset.scholaOpticsReady==='tabs');
  await page.locator('#tab-lenguas').click();
  await page.waitForFunction(()=>document.querySelector('.tabs').hasAttribute('data-schola-tabs-moving'));
  await page.waitForFunction(()=>!document.querySelector('.tabs').hasAttribute('data-schola-tabs-moving'));
  assert.equal(await page.locator('#tab-lenguas').getAttribute('aria-selected'),'true');
  assert.equal(await page.locator('#panel-lenguas').isVisible(),true);
  await page.locator('#tab-herramientas').click();

  // El mismo motor original debe pintar el menú, sin sustituir el valor del select.
  const combo=page.locator('#study-course-glass-trigger'),native=page.locator('#study-course');
  await combo.scrollIntoViewIfNeeded();
  await page.evaluate(()=>{
   window.__courseChanges=0;
   document.querySelector('#study-course').addEventListener('change',()=>window.__courseChanges++);
  });
  await combo.click();
  await page.waitForFunction(()=>document.querySelector('.schola-course-popup')?.dataset.phase==='open');
  assert.equal(await combo.getAttribute('aria-expanded'),'true');
  const menuPixels=await page.locator('.schola-course-popup canvas').evaluate(canvas=>{
   const d=canvas.getContext('2d').getImageData(0,0,canvas.width,canvas.height).data;
   return d.some((v,i)=>i%4===3&&v>16);
  });
  assert.equal(menuPixels,true,'El menú debe usar la lente WebGL real');
  await combo.press('End');
  await combo.press('Enter');
  assert.equal(await native.inputValue(),'gr2');
  assert.equal(await page.evaluate(()=>window.__courseChanges),1);
  assert.equal(await page.locator('.path-links a').count(),1);
  await page.waitForFunction(()=>document.querySelector('.schola-course-popup')?.hidden);
  await combo.press('Enter');
  await page.waitForFunction(()=>document.querySelector('.schola-course-popup')?.dataset.phase==='open');
  await combo.press('Home');await combo.press('Escape');
  assert.equal(await native.inputValue(),'gr2');
  assert.equal(await page.evaluate(()=>window.__courseChanges),1);
  await page.waitForFunction(()=>document.querySelector('.schola-course-popup')?.hidden);
  await combo.click();
  await page.waitForFunction(()=>document.querySelector('.schola-course-popup')?.dataset.phase==='open');
  await page.locator('#study-course-glass-options-4').click();
  assert.equal(await native.inputValue(),'gr1');
  assert.equal(await page.locator('.path-links a').count(),7);
  assert.equal(await page.evaluate(()=>window.__courseChanges),2);
  await page.waitForFunction(()=>document.querySelector('.schola-course-popup')?.hidden);
  for(const [width,height] of [[320,760],[390,844],[768,900],[1024,900]]){
   await page.setViewportSize({width,height});
   await page.evaluate(()=>window.scrollTo(0,0));
   await page.waitForTimeout(100);
   assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'Cristal: desborda a '+width);
   assert.ok(await search.isVisible());
   if(width===320){
    await search.click();await query.fill('Vocabula');
    await dialog.locator('[data-search-filter="tool"]').click();
    await dialog.locator('#portal-search-language').selectOption('all');
    assert.ok(await dialog.locator('#portal-search-results a').count()>0);
    const dimensions=await dialog.boundingBox();
    assert.ok(dimensions&&dimensions.x>=0&&dimensions.x+dimensions.width<=width+.5,'Buscador fuera de viewport');
    await dialog.locator('#portal-search-close').click();
    await page.evaluate(()=>window.scrollTo(0,0));
   }
   const quick=await page.locator('.resource-links [data-quick-tool="modificacion-preverbial"]').boundingBox();
   assert.ok(quick&&quick.y+quick.height<=height,'Acceso rápido fuera de pantalla en cristal a '+width+': '+JSON.stringify(quick));
   if(width===320||width===390){
    await combo.scrollIntoViewIfNeeded();await combo.click();
    await page.waitForFunction(()=>document.querySelector('.schola-course-popup')?.dataset.phase==='open');
    const menu=await page.locator('.schola-course-options').boundingBox();
    assert.ok(menu&&menu.x>=0&&menu.y>=0&&menu.x+menu.width<=width+.5&&menu.y+menu.height<=height+.5,'Menú fuera de viewport: '+JSON.stringify(menu));
    await combo.press('Escape');
    await page.waitForFunction(()=>document.querySelector('.schola-course-popup')?.hidden);
   }
  }
  await page.locator('#portal-theme').selectOption('oled');
  assert.equal(await page.evaluate(()=>getComputedStyle(document.documentElement).backgroundColor),'rgb(0, 0, 0)');
  assert.equal(await style.inputValue(),'glass');
  await page.waitForFunction(async()=>!!(await navigator.serviceWorker.getRegistration())?.active);
  await page.reload({waitUntil:'networkidle'});
  await page.context().setOffline(true);
  await page.reload({waitUntil:'load'});
  await page.waitForFunction(()=>document.documentElement.dataset.portalOptics==='webgl',null,{timeout:15000});
  await page.locator('#portal-search-open').click();
  await page.locator('#portal-search-input').fill('participios');
  await page.waitForFunction(()=>[...document.querySelectorAll('#portal-search-results a')].some(a=>a.getAttribute('href').includes('participios.html')));
  await page.locator('#portal-search-close').click();
  await page.context().setOffline(false);
  await page.waitForFunction(()=>navigator.onLine);
  // Fallo HTTP controlado: no mostrar éxito mientras el servidor responde.
  // El service worker de portada no intercepta global-updates.json.
  let intercepted;
  await page.route('**/global-updates.json',route=>{intercepted=route;});
  const update=page.locator('#portal-update');
  await update.click();
  await page.waitForFunction(()=>document.querySelector('#portal-update').dataset.updateState==='busy');
  assert.equal(await update.isDisabled(),true);
  assert.equal(await update.getAttribute('aria-busy'),'true');
  for(let i=0;i<100&&!intercepted;i++)await page.waitForTimeout(20);
  assert.ok(intercepted,'No se inició la comprobación HTTP');
  await intercepted.fulfill({status:503,body:'Unavailable'});
  await page.waitForFunction(()=>document.querySelector('#portal-update').dataset.updateState==='error');
  assert.equal(await update.isEnabled(),true);
  await page.waitForFunction(()=>!document.querySelector('#portal-toast').hidden);
  assert.equal(await page.locator('#portal-toast').getAttribute('data-feedback'),'error');
  await page.waitForFunction(()=>document.querySelector('.portal-toast-content').dataset.scholaOpticsReady==='surface');
  const toastPixels=await page.locator('.portal-toast-content canvas').evaluate(canvas=>{
   const d=canvas.getContext('2d').getImageData(0,0,canvas.width,canvas.height).data;
   return d.some((v,i)=>i%4===3&&v>16);
  });
  assert.equal(toastPixels,true);
  // Detail is a second optical surface, anchored to the notification.
  const detail=page.locator('#portal-toast-detail'),popover=page.locator('#portal-detail-popover');
  await detail.click();
  await page.waitForFunction(()=>document.querySelector('#portal-detail-popover').dataset.phase==='open');
  assert.equal(await detail.getAttribute('aria-expanded'),'true');
  assert.equal(await page.locator('#portal-detail-message').textContent(),await page.locator('#portal-pwa-status').textContent());
  await page.waitForFunction(()=>document.querySelector('#portal-detail-popover').hasAttribute('data-ready'));
  const popoverPixels=await popover.locator('canvas').evaluate(canvas=>{
   const d=canvas.getContext('2d').getImageData(0,0,canvas.width,canvas.height).data;
   return d.some((v,i)=>i%4===3&&v>16);
  });
  assert.equal(popoverPixels,true);
  await page.keyboard.press('Escape');
  await page.waitForFunction(()=>document.querySelector('#portal-detail-popover').hidden);
  assert.equal(await detail.evaluate(el=>el===document.activeElement),true);
  await detail.click();
  await page.waitForFunction(()=>document.querySelector('#portal-detail-popover').dataset.phase==='open');
  await page.setViewportSize({width:320,height:760});
  await page.waitForFunction(()=>{
   const r=document.querySelector('#portal-detail-panel').getBoundingClientRect();
   return r.width>0&&r.left>=0&&r.right<=innerWidth+.5&&r.top>=0&&r.bottom<=innerHeight+.5;
  });
  await page.locator('#portal-detail-jump').click();
  assert.ok(await popover.isHidden());
  assert.equal(await page.locator('#portal-toast').isHidden(),true);
  assert.equal(await page.locator('#portal-pwa-status').evaluate(el=>el===document.activeElement),true);
  // A new real error can still be dismissed independently of its popover.
  await page.setViewportSize({width:1024,height:900});
  await page.evaluate(()=>document.querySelector('#portal-pwa-status').textContent+=' ');
  await page.waitForFunction(()=>!document.querySelector('#portal-toast').hidden);
  await page.locator('#portal-toast-close').click();
  assert.ok(await page.locator('#portal-toast').isHidden());
  assert.match(await page.locator('#portal-pwa-status').textContent(),/No se ha podido consultar/);
  await page.unroute('**/global-updates.json');
  await page.emulateMedia({reducedMotion:'reduce'});
  await page.waitForFunction(()=>document.documentElement.dataset.portalOptics==='fallback');
  assert.equal(await page.locator('[data-schola-optics-canvas]').count(),0);
  assert.ok(await native.isVisible(),'El selector nativo reaparece con movimiento reducido');
  assert.equal(await combo.count(),0);
  assert.equal(await group.getAttribute('role'),null);
  assert.equal(await search.getAttribute('tabindex'),null);
  assert.ok(await popover.isHidden());
  await page.emulateMedia({reducedMotion:'no-preference'});
  await page.waitForFunction(()=>document.documentElement.dataset.portalOptics==='webgl');
  const loss=await page.evaluate(()=>{
   const extension=window.__scholaTestGL?.getExtension('WEBGL_lose_context');
   if(!extension)return false;
   extension.loseContext();return true;
  });
  if(loss){
   await page.waitForFunction(()=>document.documentElement.dataset.portalOptics==='fallback');
   assert.equal(await page.locator('[data-schola-optics-canvas]').count(),0);
   assert.ok(await page.locator('#portal-update').isEnabled());
  }
  await style.selectOption('classic');
  await page.waitForFunction(()=>!document.querySelector('[data-schola-optics-canvas]'));
  assert.equal(errors.length,0,errors.join(' | '));
  // Un navegador sin WebGL no pierde controles ni el respaldo CSS.
  const fallback=await browser.newPage();
  await fallback.addInitScript(()=>{
   const original=HTMLCanvasElement.prototype.getContext;
   HTMLCanvasElement.prototype.getContext=function(type,...args){
    return type==='webgl2'?null:original.call(this,type,...args);
   };
  });
  await fallback.goto(base+'/',{waitUntil:'networkidle'});
  await fallback.locator('#portal-style').selectOption('glass');
  await fallback.evaluate(()=>window.scrollTo(0,0));
  await fallback.waitForFunction(()=>document.documentElement.dataset.portalOptics==='fallback');
  assert.equal(await fallback.locator('[data-schola-optics-canvas]').count(),0);
  assert.match(await fallback.locator('.site-head nav').evaluate(n=>getComputedStyle(n).backdropFilter),/blur/);
  assert.equal(await fallback.locator('#portal-update').isEnabled(),true);
  assert.ok(await fallback.locator('#study-course').isVisible());
  await fallback.locator('#portal-search-open').click();
  await fallback.locator('#portal-search-input').fill('aoristo');
  await fallback.waitForFunction(()=>document.querySelector('#portal-search-results a[href*="griego-aoristos.html"]'));
  await fallback.locator('#portal-search-close').click();
  const nativeHelp=fallback.locator('.portal-help-tile details').first();
  await nativeHelp.locator('summary').click();
  assert.ok(await nativeHelp.evaluate(el=>el.open));
  assert.equal(await nativeHelp.getAttribute('data-help-motion'),null);
  await nativeHelp.locator('summary').click();
  assert.equal(await nativeHelp.evaluate(el=>el.open),false);
  await testResourceEcho(fallback,{navigate:true});
  await fallback.locator('#study-course').selectOption('gr1');
  assert.equal(await fallback.locator('#study-course').inputValue(),'gr1');
  assert.ok(await fallback.locator('#portal-sweep-option').isHidden());
  await testThemeSweep(browser,base);
  await testPortableGlass(browser);
  await testPortableOffline(browser);
 }finally{await browser.close();}
}


// WebKit Linux a dimensiones táctiles de iPad: comprobar óptica si el entorno
// tiene WebGL2; si no, comprobar explícitamente el respaldo (sin fingir GPU).
export async function testPortalOpticsWebKit(browser,base){
 for(const [width,height] of [[820,1180],[1180,820],[390,844]]){
  const context=await browser.newContext({viewport:{width,height},deviceScaleFactor:2,isMobile:true,hasTouch:true,locale:'es-ES'});
  try{
   const page=await context.newPage(),errors=[];
   page.on('pageerror',err=>errors.push(err.message));
   await page.addInitScript(()=>{
    window.__courseTouchTrace=[];
    for(const type of ['pointerdown','pointerup','pointercancel','click','focusin'])
     document.addEventListener(type,event=>{
      if(!event.target?.closest?.('.course-control,.schola-course-popup'))return;
      window.__courseTouchTrace.push({type,target:event.target.id||event.target.tagName,
       pointerType:event.pointerType,expanded:document.querySelector('#study-course-glass-trigger')?.getAttribute('aria-expanded')});
      if(window.__courseTouchTrace.length>40)window.__courseTouchTrace.shift();
     },true);
   });
   await page.goto(base+'/',{waitUntil:'load'});
   await page.locator('#portal-style').selectOption('glass');
   await page.evaluate(()=>window.scrollTo(0,0));
   await page.waitForFunction(()=>['webgl','fallback'].includes(document.documentElement.dataset.portalOptics),null,{timeout:20000});
   const renderer=await page.locator('html').getAttribute('data-portal-optics');
   if(renderer==='webgl'){
    await page.waitForFunction(()=>document.querySelector('.site-head nav').dataset.scholaOpticsReady==='surface');
    const pixels=await page.locator('.site-head nav canvas').evaluate(canvas=>{
     const image=canvas.getContext('2d').getImageData(0,0,canvas.width,canvas.height);
     return image.data.some((v,i)=>i%4===3&&v>16);
    });
    assert.equal(pixels,true,'WebKit: lente sin píxeles');
   }else{
    assert.equal(await page.locator('[data-schola-optics-canvas]').count(),0);
   }
   assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'WebKit: desbordamiento '+width);
   await page.locator('#portal-theme').selectOption('oled');
   assert.equal(await page.evaluate(()=>getComputedStyle(document.documentElement).backgroundColor),'rgb(0, 0, 0)');
   await page.locator('#tab-lenguas').tap();
   assert.equal(await page.locator('#tab-lenguas').getAttribute('aria-selected'),'true');
   if(renderer==='webgl'){
    const combo=page.locator('#study-course-glass-trigger');
    await combo.scrollIntoViewIfNeeded();
    await page.evaluate(()=>{window.__courseTouchTrace.length=0;window.__touchCourseChanges=0;
      document.querySelector('#study-course').addEventListener('change',()=>window.__touchCourseChanges++);});
    await combo.tap();
    try{
     await page.waitForFunction(()=>document.querySelector('.schola-course-popup')?.dataset.phase==='open');
    }catch(error){
     const details=await page.evaluate(()=>({
      renderer:document.documentElement.dataset.portalOptics,
      phase:document.querySelector('.schola-course-popup')?.dataset.phase,
      hidden:document.querySelector('.schola-course-popup')?.hidden,
      lastActivation:document.querySelector('.schola-course-popup')?.dataset.lastActivation,
      lastClose:document.querySelector('.schola-course-popup')?.dataset.lastClose,
      touchTrace:window.__courseTouchTrace,
      expanded:document.querySelector('#study-course-glass-trigger')?.getAttribute('aria-expanded'),
      active:document.activeElement?.id,
      anchor:document.querySelector('#study-course-glass-trigger')?.getBoundingClientRect().toJSON(),
      viewport:{width:innerWidth,height:innerHeight,x:scrollX,y:scrollY}
     }));
     throw new Error('WebKit: el menú no terminó de abrirse. '+JSON.stringify({details,errors}),{cause:error});
    }
    assert.equal(await page.evaluate(()=>window.__touchCourseChanges),0,'Tap de apertura no debe seleccionar una opción');
    // Un scroll tardío con el ancla todavía visible no debe cerrar el menú.
    await page.evaluate(()=>window.dispatchEvent(new Event('scroll')));
    await page.waitForFunction(()=>document.querySelector('.schola-course-popup')?.dataset.phase==='open');
    await page.locator('#study-course-glass-options-4').tap();
    await page.waitForFunction(()=>document.querySelector('.schola-course-popup')?.hidden);
    assert.equal(await page.evaluate(()=>window.__touchCourseChanges),1,'La pulsación táctil selecciona una sola vez');
   }else await page.locator('#study-course').selectOption('gr1');
   assert.equal(await page.locator('#study-course').inputValue(),'gr1');
   if(renderer==='webgl'){
    assert.equal(await page.locator('.portal-hero-actions').getAttribute('role'),'toolbar');
    assert.equal(await page.locator('.portal-hero-actions > canvas').count(),1);
   }
   await page.locator('#portal-search-open').tap();
   await page.locator('#portal-search-input').fill('aoristo');
   await page.waitForFunction(()=>document.querySelector('#portal-search-results a[href*="griego-aoristos.html"]'));
   await page.locator('#portal-search-close').tap();
   assert.equal(await page.locator('#portal-search-dialog').evaluate(el=>el.open),false);
   const help=page.locator('.portal-help-tile details').first();
   await help.locator('summary').tap();
   await page.waitForFunction(()=>{const d=document.querySelector('.portal-help-tile details');return d.open&&(!d.dataset.helpMotion||d.dataset.helpMotion==='ready');});
   await help.locator('summary').tap();
   await page.waitForFunction(()=>!document.querySelector('.portal-help-tile details').open);
   await testResourceEcho(page,{navigate:true});
   await page.locator('#portal-style').selectOption('classic');
   await page.waitForFunction(()=>!document.querySelector('[data-schola-optics-canvas],[data-portal-resource-clip],[data-portal-resource-static]'));
   assert.deepEqual(errors,[]);
   console.log('ScholaGlass WebKit '+width+'x'+height+': '+renderer+', controles táctiles y OLED correctos');
  }finally{await context.close();}
 }
}
