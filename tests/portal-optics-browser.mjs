import assert from 'node:assert/strict';
import {chromium} from 'playwright';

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
  await page.waitForFunction(()=>document.documentElement.dataset.portalOptics==='webgl',null,{timeout:15000});
  await page.waitForFunction(()=>document.querySelectorAll('[data-schola-optics-ready]').length>=3);
  assert.equal(await page.evaluate(()=>!!window.__scholaTestGL),true);
  const painted=await page.locator('.site-head nav canvas').evaluate(canvas=>{
   const ctx=canvas.getContext('2d'),d=ctx.getImageData(0,0,canvas.width,canvas.height).data;
   let pixels=0;for(let i=3;i<d.length;i+=4)if(d[i]>16)pixels++;
   return pixels;
  });
  assert.ok(painted>100,'El motor no pintó la lente');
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
  for(const [width,height] of [[320,760],[390,844],[768,900],[1024,900]]){
   await page.setViewportSize({width,height});
   await page.evaluate(()=>window.scrollTo(0,0));
   await page.waitForTimeout(100);
   assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'Cristal: desborda a '+width);
   const quick=await page.locator('.resource-links [data-quick-tool="modificacion-preverbial"]').boundingBox();
   assert.ok(quick&&quick.y+quick.height<=height,'Acceso rápido fuera de pantalla en cristal a '+width);
  }
  await page.locator('#portal-theme').selectOption('oled');
  assert.equal(await page.evaluate(()=>getComputedStyle(document.documentElement).backgroundColor),'rgb(0, 0, 0)');
  assert.equal(await style.inputValue(),'glass');
  await page.waitForFunction(async()=>!!(await navigator.serviceWorker.getRegistration())?.active);
  await page.reload({waitUntil:'networkidle'});
  await page.context().setOffline(true);
  await page.reload({waitUntil:'load'});
  await page.waitForFunction(()=>document.documentElement.dataset.portalOptics==='webgl',null,{timeout:15000});
  await page.context().setOffline(false);
  await page.emulateMedia({reducedMotion:'reduce'});
  await page.waitForFunction(()=>document.documentElement.dataset.portalOptics==='fallback');
  assert.equal(await page.locator('[data-schola-optics-canvas]').count(),0);
  await page.emulateMedia({reducedMotion:'no-preference'});
  await page.waitForFunction(()=>document.documentElement.dataset.portalOptics==='webgl');
  await style.selectOption('classic');
  assert.equal(await page.locator('[data-schola-optics-canvas]').count(),0);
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
  await fallback.waitForFunction(()=>document.documentElement.dataset.portalOptics==='fallback');
  assert.equal(await fallback.locator('[data-schola-optics-canvas]').count(),0);
  assert.match(await fallback.locator('.site-head nav').evaluate(n=>getComputedStyle(n).backdropFilter),/blur/);
  assert.equal(await fallback.locator('#portal-update').isEnabled(),true);
 }finally{await browser.close();}
}
