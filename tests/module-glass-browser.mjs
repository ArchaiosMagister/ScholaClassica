import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {readFile,stat} from 'node:fs/promises';
import {resolve,extname,sep} from 'node:path';
import {chromium,webkit} from 'playwright';
const root=resolve(import.meta.dirname,'../dist'),prefix='/ScholaClassica/';
const types={'.html':'text/html','.js':'text/javascript','.mjs':'text/javascript','.css':'text/css','.json':'application/json','.svg':'image/svg+xml','.png':'image/png','.webp':'image/webp','.webmanifest':'application/manifest+json'};
const server=createServer(async(req,res)=>{
  try{
    const path=new URL(req.url,'http://localhost').pathname;
    if(!path.startsWith(prefix))throw Error('outside');
    const file=resolve(root,decodeURIComponent(path.slice(prefix.length))+(path.endsWith('/')?'index.html':''));
    if(!file.startsWith(root+sep)||!(await stat(file)).isFile())throw Error('not found');
    res.writeHead(200,{'Content-Type':types[extname(file)]||'application/octet-stream','Cache-Control':'no-store'});
    res.end(await readFile(file));
  }catch{res.writeHead(404);res.end('Not found');}
});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const origin='http://127.0.0.1:'+server.address().port,base=origin+prefix;
const routes=[
  'etymologicon/index.html','gramatica/val/curso.html?lengua=griego&curso=1&unidad=5',
  'vocabulario/index.html','evolucion-fonetica/index.html','repaso-gramatica/index.html',
  'morfologia/index.html','modificacion-preverbial/index.html','latinismos/index.html'
];
try{
 for(const [name,type] of [['chromium',chromium],['webkit',webkit]]){
  const browser=await type.launch({headless:true,...(name==='chromium'?{args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']}: {})});
  try{
   const context=await browser.newContext({viewport:{width:834,height:1194},hasTouch:true,deviceScaleFactor:1});
   await context.route('**/*',route=>new URL(route.request().url()).origin===origin?route.continue():route.abort());
   const page=await context.newPage(),errors=[];
   page.on('pageerror',error=>errors.push(error.message));
   const picker=page.locator('#schola-module-style');
   await page.goto(base+'apps/'+routes[0]);
   await page.waitForFunction(()=>document.documentElement.dataset.moduleStyleChoice==='classic');
   await page.evaluate(()=>localStorage.setItem('module-glass-progress-sentinel','unchanged'));
   await picker.selectOption('glass');
   const verify=async(route)=>{
     await page.waitForFunction(()=>document.documentElement.dataset.moduleStyle==='glass'&&document.querySelector('.schola-back[data-schola-module-glass]'));
     await page.waitForFunction(()=>['webgl','fallback'].includes(document.documentElement.dataset.moduleOptics));
     const result=await page.evaluate(()=>{
       const hosts=[...document.querySelectorAll('[data-schola-optics-host]')],nav=document.querySelector('.schola-navigation').getBoundingClientRect();
       return {count:hosts.length,cards:hosts.filter(x=>x.dataset.scholaModuleGlass==='card').length,invalid:hosts.some(x=>x.matches('input,select,textarea,table,summary')||x.querySelector('input,textarea,select,table,[contenteditable="true"]')),navFits:nav.left>=-1&&nav.right<=innerWidth+1};
     });
     assert(result.count<=6&&result.cards<=2&&!result.invalid&&result.navFits,name+' '+route+' '+JSON.stringify(result));
     assert.equal(await page.evaluate(()=>localStorage.getItem('module-glass-progress-sentinel')),'unchanged');
   };
   await verify(routes[0]);
   assert.equal(await page.locator('.home-choice[data-schola-module-glass="card"]').count(),2);
   if(name==='chromium'){
     await page.waitForFunction(()=>document.documentElement.dataset.moduleOptics==='webgl',null,{timeout:15000});
     await page.waitForFunction(()=>[...document.querySelectorAll('[data-schola-optics-canvas]')].some(c=>{
       if(c.width<2||c.height<2)return false;const ctx=c.getContext('2d');const d=ctx.getImageData(0,0,c.width,c.height).data;
       for(let i=3;i<d.length;i+=4)if(d[i]>16)return true;return false;
     }),null,{timeout:15000});
   }
   await page.setViewportSize({width:390,height:844});await verify(routes[0]);
   for(const route of routes.slice(1)){
     await page.goto(base+'apps/'+route,{waitUntil:'domcontentloaded'});
     assert.equal(await picker.inputValue(),'glass',route);
     await verify(route);
   }
   await page.locator('#practice-tab').click();
   await page.waitForFunction(()=>document.querySelector('#practice-tab').getAttribute('aria-pressed')==='true');
   await verify('latinismos/práctica');
   await page.emulateMedia({reducedMotion:'reduce'});
   await picker.selectOption('auto');
   await page.waitForFunction(()=>document.documentElement.dataset.moduleStyle==='classic'&&!document.querySelector('[data-schola-optics-canvas]'));
   await picker.selectOption('glass');
   await page.waitForFunction(()=>document.documentElement.dataset.moduleStyle==='glass'&&document.documentElement.dataset.moduleOptics==='fallback'&&!document.querySelector('[data-schola-optics-canvas]'));
   await picker.selectOption('classic');
   await page.waitForFunction(()=>document.documentElement.dataset.moduleStyle==='classic'&&!document.querySelector('[data-schola-module-glass]'));
   await page.goto(base,{waitUntil:'domcontentloaded'});
   await page.waitForFunction(()=>document.documentElement.dataset.portalStyleChoice==='classic');
   assert.deepEqual(errors,[]);
   await context.close();
  }finally{await browser.close();}
 }
 // Exact offline resources in a real isolated service worker; optics can be
 // requested for the first time with the network disconnected.
 const browser=await chromium.launch({headless:true,args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});
 try{
   const ctx=await browser.newContext({viewport:{width:834,height:1194}});
   const page=await ctx.newPage();
   await page.goto(base+'apps/etymologicon/index.html');
   await page.evaluate(()=>navigator.serviceWorker.ready);
   await page.waitForFunction(()=>Boolean(navigator.serviceWorker.controller),null,{timeout:20000});
   await ctx.setOffline(true);
   await page.reload({waitUntil:'domcontentloaded'});
   await page.locator('#schola-module-style').selectOption('glass');
   await page.waitForFunction(()=>document.documentElement.dataset.moduleOptics==='webgl',null,{timeout:20000});
   assert.equal(await page.locator('.home-choice[data-schola-module-glass="card"]').count(),2);
   await ctx.close();
 }finally{await browser.close();}
 console.log('Module Glass: eight study modules, real optics, reversible native controls, reduced motion and offline verified.');
}finally{await new Promise(r=>server.close(r));}
