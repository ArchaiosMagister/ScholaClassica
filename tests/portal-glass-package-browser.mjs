import assert from 'node:assert/strict';
import {mkdtemp,rm,readFile} from 'node:fs/promises';
import {join,extname} from 'node:path';
import {tmpdir} from 'node:os';
import {exportGlassPackage} from '../scripts/export-liquid-glass.mjs';

// A completely different origin; only exported files, no Schola portal.
// Use the actual original WebGL engine and 2D copies, not a renderer double.
export async function testPortableGlass(browser){
 const work=await mkdtemp(join(tmpdir(),'schola-portable-browser-'));
 let page;
 try{
  const {path,manifest}=await exportGlassPackage({out:join(work,'isolated-app')});
  const files=new Set([...manifest.files.map(e=>e.path),'manifest.json']);
  page=await browser.newPage({viewport:{width:390,height:844},deviceScaleFactor:1});
  const errors=[],external=[];page.on('pageerror',err=>errors.push(err.message));
  await page.route('**/*',async route=>{
   const url=new URL(route.request().url());
   if(url.origin!=='https://portable-glass.test'){external.push(url.href);await route.abort();return;}
   const name=url.pathname==='/'?'demo.html':url.pathname.slice(1);
   if(!files.has(name)){await route.fulfill({status:404,body:'Not found'});return;}
   const types={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.json':'application/json'};
   await route.fulfill({body:await readFile(join(path,name)),contentType:types[extname(name)]||'text/plain'});
  });
  await page.goto('https://portable-glass.test/',{waitUntil:'load'});
  await page.waitForFunction(()=>window.demoGlass?.session.getStatus()==='classic');
  const button=page.locator('#increment'),toggle=page.locator('#enable');
  await button.click();assert.equal(await page.locator('#count').textContent(),'1');
  assert.equal(await page.locator('canvas').count(),0);
  const ownership=await page.evaluate(async()=>{
   const {createGlassSession}=await import(new URL('index.js',location.href).href);
   const other=createGlassSession();let duplicate=false,invalid=false;
   try{other.register(document.querySelector('#increment'));}catch(e){duplicate=/already registered/.test(e.message);}
   try{other.register(document.querySelector('#enable'));}catch(e){invalid=/container/.test(e.message);}
   other.dispose();return {duplicate,invalid};
  });
  assert.deepEqual(ownership,{duplicate:true,invalid:true});
  assert.equal(await page.evaluate(()=>performance.getEntriesByType('resource').some(e=>e.name.endsWith('/engine.js'))),false);
  await toggle.check();
  await page.waitForFunction(()=>window.demoGlass.session.getStatus()==='webgl');
  await page.waitForFunction(()=>document.querySelector('#increment').dataset.scholaOpticsReady==='surface');
  const painted=await button.locator('canvas').evaluate(canvas=>{
   const pixels=canvas.getContext('2d').getImageData(0,0,canvas.width,canvas.height).data;
   return pixels.some((v,i)=>i%4===3&&v>12);
  });
  assert.equal(painted,true);
  // Positions assigned by ordinary host stylesheets, not inline overrides.
  // The old two-attribute selector incorrectly overrode these classes.
  await page.addStyleTag({content:'.glass-check-sticky{position:sticky;top:8px}.glass-check-fixed{position:fixed;top:8px;left:8px}.glass-check-absolute{position:absolute;top:8px;left:8px}'});
  for(const position of ['static','sticky','fixed','absolute']){
   const before=await page.evaluate(position=>{
    const bar=document.createElement('div');bar.id='position-check';bar.className='glass-check-'+position;
    bar.style.cssText='width:120px;height:44px';bar.textContent='Barra';
    document.querySelector('main').append(bar);
    const before=getComputedStyle(bar).position;
    window.removePositionCheck=window.demoGlass.session.register(bar,'navigation');return before;
   },position);
   assert.equal(before,position);
   const bar=page.locator('#position-check');
   await bar.scrollIntoViewIfNeeded();
   await page.waitForFunction(()=>document.querySelector('#position-check').dataset.scholaOpticsReady==='surface');
   assert.equal(await bar.evaluate(el=>getComputedStyle(el).position),position==='static'?'relative':position);
   assert.equal(await bar.evaluate(el=>el.hasAttribute('data-schola-position-static')),position==='static');
   await page.evaluate(()=>window.removePositionCheck());
   assert.equal(await bar.evaluate(el=>getComputedStyle(el).position),position);
   assert.equal(await bar.evaluate(el=>el.hasAttribute('data-schola-position-static')||!!el.querySelector('canvas')),false);
   await bar.evaluate(el=>el.remove());
  }
  // A large panel retains its normal HTML/CSS and recovers when shrunk.
  await page.locator('#panel').evaluate(el=>el.style.minHeight='4400px');
  await page.waitForFunction(()=>!document.querySelector('#panel').hasAttribute('data-schola-optics-ready')&&document.querySelector('#panel > canvas').style.visibility==='hidden');
  await page.locator('#panel').evaluate(el=>el.style.removeProperty('min-height'));
  await page.waitForFunction(()=>document.querySelector('#panel').dataset.scholaOpticsReady==='surface');
  // Simulate a dynamically regenerated component: removal must release its
  // canvas and ownership without requiring the app to change style.
  await page.evaluate(()=>{
   const el=document.createElement('button');el.id='temporary';el.textContent='Temporal';
   document.querySelector('main').append(el);
   window.demoGlass.session.register(el);window.temporaryGlass=el;
  });
  await page.waitForFunction(()=>document.querySelector('#temporary').dataset.scholaOpticsReady==='surface');
  await page.evaluate(()=>window.temporaryGlass.remove());
  await page.waitForFunction(()=>!window.temporaryGlass.hasAttribute('data-schola-optics-host')&&!window.temporaryGlass.querySelector('canvas'));
  await button.click();assert.equal(await page.locator('#count').textContent(),'2');
  await page.getByRole('button',{name:'Griego',exact:true}).click();
  assert.equal(await page.getByRole('button',{name:'Griego',exact:true}).getAttribute('aria-pressed'),'true');
  await page.waitForFunction(()=>document.querySelector('#filters').dataset.scholaOpticsReady==='tabs'&&!document.querySelector('#filters').hasAttribute('data-schola-tabs-moving'));
  // No optical selection is allowed to outlive zero or multiple selections.
  for(const count of [0,2]){
   await page.locator('#filters button').evaluateAll((buttons,count)=>buttons.forEach((b,i)=>b.setAttribute('aria-pressed',String(i<count))),count);
   await page.waitForFunction(()=>{const el=document.querySelector('#filters');return !el.hasAttribute('data-schola-optics-ready')&&!el.hasAttribute('data-schola-tabs-moving')&&el.querySelector('canvas').style.visibility==='hidden';});
   await page.getByRole('button',{name:'Griego',exact:true}).click();
   await page.waitForFunction(()=>document.querySelector('#filters').dataset.scholaOpticsReady==='tabs'&&document.querySelector('#filters > canvas').style.visibility!=='hidden');
  }
  // The same constraint applies to role=tab, independent of filters.
  await page.evaluate(()=>{
   const el=document.createElement('div');el.id='tab-check';el.setAttribute('role','tablist');el.innerHTML='<button role="tab" aria-selected="true">A</button><button role="tab" aria-selected="false">B</button>';
   document.querySelector('main').append(el);
   window.removeTabCheck=window.demoGlass.session.register(el,'tabs');
  });
  const tabGroup=page.locator('#tab-check');
  await tabGroup.scrollIntoViewIfNeeded();
  await page.waitForFunction(()=>document.querySelector('#tab-check').dataset.scholaOpticsReady==='tabs');
  for(const count of [0,2]){
   await tabGroup.locator('[role="tab"]').evaluateAll((tabs,count)=>tabs.forEach((tab,i)=>tab.setAttribute('aria-selected',String(i<count))),count);
   await page.waitForFunction(()=>{const el=document.querySelector('#tab-check');return !el.hasAttribute('data-schola-optics-ready')&&el.querySelector('canvas').style.visibility==='hidden';});
   await tabGroup.locator('[role="tab"]').evaluateAll(tabs=>tabs.forEach((tab,i)=>tab.setAttribute('aria-selected',String(i===1))));
   await page.waitForFunction(()=>document.querySelector('#tab-check').dataset.scholaOpticsReady==='tabs');
  }
  await page.evaluate(()=>{window.removeTabCheck();document.querySelector('#tab-check').remove();});
  await page.locator('#theme').click();
  assert.equal(await page.locator('html').getAttribute('data-theme'),'dark');
  await page.setViewportSize({width:320,height:760});
  await page.waitForFunction(()=>document.documentElement.scrollWidth<=innerWidth+1);
  await page.evaluate(()=>window.demoGlass.removePanel());
  assert.equal(await page.locator('#panel > canvas').count(),0);
  assert.equal(await page.locator('#increment > canvas').count(),1);
  await page.emulateMedia({reducedMotion:'reduce'});
  await page.waitForFunction(()=>window.demoGlass.session.getStatus()==='fallback');
  assert.equal(await page.locator('canvas').count(),0);
  await button.click();assert.equal(await page.locator('#count').textContent(),'3');
  await page.emulateMedia({reducedMotion:'no-preference'});
  await page.waitForFunction(()=>window.demoGlass.session.getStatus()==='webgl');
  await page.emulateMedia({forcedColors:'active'});
  await page.waitForFunction(()=>window.demoGlass.session.getStatus()==='classic');
  assert.equal(await page.locator('[data-schola-glass-active],[data-schola-optics-canvas]').count(),0);
  await page.emulateMedia({forcedColors:'none'});
  await page.waitForFunction(()=>window.demoGlass.session.getStatus()==='webgl');
  await toggle.uncheck();
  await page.waitForFunction(()=>window.demoGlass.session.getStatus()==='classic');
  assert.equal(await page.locator('[data-schola-glass-active],[data-schola-optics-canvas]').count(),0);
  await page.evaluate(()=>window.demoGlass.session.dispose());
  assert.equal(await page.locator('#status').textContent(),'disposed');
  await button.click();assert.equal(await page.locator('#count').textContent(),'4');
  assert.deepEqual(errors,[]);assert.deepEqual(external,[]);
  console.log('ScholaGlass DOM: exportación autónoma, shader WebGL2 real, filtros, acciones nativas, cambio de tema, resize, retirada y fallback correctos.');
 }finally{await page?.close();await rm(work,{recursive:true,force:true});}
}
