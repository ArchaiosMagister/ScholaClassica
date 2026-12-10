import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {createHash} from 'node:crypto';
import {mkdtemp,readFile,rm} from 'node:fs/promises';
import {join,extname} from 'node:path';
import {tmpdir} from 'node:os';
import {exportGlassPackage} from '../scripts/export-liquid-glass.mjs';

// Real local HTTP, a real service worker per application, and actual
// offline reload. No Playwright route fulfillment or network mocks here.
export function makeOfflineWorker({name,version,paths}){
 assert.match(name,/^[a-z0-9-]+$/);
 assert.match(version,/^[a-f0-9]{64}$/);
 assert.ok(paths.length&&paths.every(p=>/^\.\/(?:vendor\/glass\/)?[A-Za-z0-9.-]+$/.test(p)&&!p.includes('..')));
 const prefix='glass-integration-'+name+'-',cache=prefix+version;
 return 'const PREFIX='+JSON.stringify(prefix)+',CACHE='+JSON.stringify(cache)+',FILES='+JSON.stringify(paths)+';\n'+
  "self.addEventListener('install',event=>event.waitUntil(caches.open(CACHE).then(cache=>cache.addAll(FILES)).then(()=>self.skipWaiting())));\n"+
  "self.addEventListener('activate',event=>event.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(key=>key.startsWith(PREFIX)&&key!==CACHE).map(key=>caches.delete(key)))).then(()=>self.clients.claim())));\n"+
  "self.addEventListener('fetch',event=>{const url=new URL(event.request.url);if(event.request.method!=='GET'||url.origin!==self.location.origin||!url.href.startsWith(self.registration.scope))return;event.respondWith(caches.open(CACHE).then(cache=>cache.match(event.request)).then(response=>response||fetch(event.request)));});\n";
}
export async function testPortableOffline(browser){
 const work=await mkdtemp(join(tmpdir(),'schola-glass-offline-'));
 let server,context;
 try{
  const {path,manifest}=await exportGlassPackage({out:join(work,'glass')});
  const names=new Set(manifest.files.map(e=>e.path));
  assert.ok(manifest.cacheFiles.includes('engine.js'));
  const version=createHash('sha256').update(JSON.stringify(manifest)).digest('hex');
  const pages=new Map(),types={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.json':'application/json','.txt':'text/plain; charset=utf-8'};
  const demo=(await readFile(join(path,'demo.html'),'utf8')).replace('href="./styles.css"','href="./vendor/glass/styles.css"').replace("from './index.js'","from './vendor/glass/index.js'");
  // Each receiver owns its worker, shell and versioned cache. The library
  // itself contains no service worker or storage logic.
  for(const name of ['a','b']){
   const html=demo.replace('</body>', '<script>navigator.serviceWorker.register("./sw.js").catch(error=>{window.workerError=String(error)});</script></body>');
   const paths=['./index.html',...manifest.cacheFiles.map(p=>'./vendor/glass/'+p)];
   pages.set('/'+name+'/index.html',{body:html,type:types['.html']});
   pages.set('/'+name+'/sw.js',{body:makeOfflineWorker({name,version,paths}),type:types['.js']});
  }
  let onlineRequests=0,unexpected=[],offline=false;
  const offlineAttempts=[];
  server=createServer(async(req,res)=>{
   try{
    const pathname=new URL(req.url,'http://127.0.0.1').pathname;
    // Browser network emulation may not cover a worker's own update check.
    // Refuse EVERY HTTP request after installation, including the SW script.
    // The test must not succeed by fetching a missing module from localhost.
    if(offline){offlineAttempts.push(pathname);res.destroy();return;}
    const direct=pages.get(pathname);
    if(direct){onlineRequests++;res.writeHead(200,{'content-type':direct.type,'cache-control':'no-store'});res.end(direct.body);return;}
    const match=pathname.match(/^\/[ab]\/vendor\/glass\/([A-Za-z0-9.-]+)$/);
    if(match&&(names.has(match[1])||match[1]==='manifest.json')){
     const bytes=await readFile(join(path,match[1]));onlineRequests++;
     res.writeHead(200,{'content-type':types[extname(match[1])]||'application/octet-stream','cache-control':'no-store'});res.end(bytes);return;
    }
    if(pathname!=='/favicon.ico')unexpected.push(pathname);
    res.writeHead(404);res.end('Not found');
   }catch(error){res.writeHead(500);res.end('Fixture error');}
  });
  await new Promise((ok,fail)=>{server.once('error',fail);server.listen(0,'127.0.0.1',ok);});
  const origin='http://127.0.0.1:'+server.address().port;
  context=await browser.newContext({viewport:{width:390,height:844},deviceScaleFactor:1});
  const errors=[],external=[];
  context.on('request',req=>{if(!req.url().startsWith(origin+'/'))external.push(req.url());});
  const a=await context.newPage(),b=await context.newPage();
  for(const page of [a,b])page.on('pageerror',err=>errors.push(err.message));
  // An unrelated cache must survive both installations.
  await a.goto(origin+'/a/index.html',{waitUntil:'load'});
  await a.evaluate(async()=>{const cache=await caches.open('unrelated-app');await cache.put('/sentinel',new Response('intacto'));});
  for(const [name,page] of [['a',a],['b',b]]){
   if(name==='b')await page.goto(origin+'/b/index.html',{waitUntil:'load'});
   await page.waitForFunction(()=>!!navigator.serviceWorker.controller&&window.demoGlass?.session.getStatus()==='classic');
   assert.equal(await page.evaluate(()=>window.workerError||''),'');
   assert.equal(await page.evaluate(()=>navigator.serviceWorker.controller.scriptURL.endsWith('/'+location.pathname.split('/')[1]+'/sw.js')),true);
   assert.equal(await page.evaluate(()=>performance.getEntriesByType('resource').some(e=>e.name.endsWith('/engine.js'))),false,'El motor no debe cargarse en modo clásico');
   const missing=await page.evaluate(async({name,version,files})=>{
    const cache=await caches.open('glass-integration-'+name+'-'+version),missing=[];
    for(const file of files)if(!await cache.match(new URL('./vendor/glass/'+file,location.href)))missing.push(file);
    return missing;
   },{name,version,files:manifest.cacheFiles});
   assert.deepEqual(missing,[]);
  }
  // No network is available for reload, for the lazy dynamic import, or for
  // either application's controls. The request counter must remain stable.
  const before=onlineRequests;
  offline=true;
  await context.setOffline(true);
  for(const page of [a,b]){
   await page.bringToFront();
   await page.reload({waitUntil:'load'});
   await page.waitForFunction(()=>window.demoGlass?.session.getStatus()==='classic');
   assert.equal(await page.evaluate(()=>navigator.onLine),false);
   assert.ok(await page.evaluate(()=>!!navigator.serviceWorker.controller));
   await page.locator('#enable').check();
   await page.waitForFunction(()=>document.querySelector('#increment').dataset.scholaOpticsReady==='surface');
   const pixels=await page.locator('#increment > canvas').evaluate(canvas=>{
    const image=canvas.getContext('2d').getImageData(0,0,canvas.width,canvas.height).data;
    return image.some((v,i)=>i%4===3&&v>12);
   });
   assert.equal(pixels,true);
   await page.locator('#increment').click();
   assert.equal(await page.locator('#count').textContent(),'1');
   await page.getByRole('button',{name:'Latín',exact:true}).click();
   assert.equal(await page.getByRole('button',{name:'Latín',exact:true}).getAttribute('aria-pressed'),'true');
   // Sweep and its dependencies are independently cached, even if not used.
   const sweep=await page.evaluate(async()=>{
    const api=await import(new URL('./vendor/glass/index.js',location.href).href);
    return typeof (await api.loadGlassSweep()).sweepPage;
   });
   assert.equal(sweep,'function');
  }
  assert.equal(onlineRequests,before,'Ningún recurso se sirve por HTTP tras desconectar');
  // SW maintenance and an optional browser favicon may be attempted without
  // a network connection. They have been denied too. Never accept a request
  // for the page or any exported library resource, even if it is denied.
  assert.deepEqual(offlineAttempts.filter(path=>!/^\/[ab]\/sw\.js$/.test(path)&&path!=='/favicon.ico'),[],
   'Peticiones inesperadas durante la recarga offline: '+JSON.stringify(offlineAttempts));
  console.log('Intentos de mantenimiento HTTP rechazados durante el ensayo offline:',JSON.stringify(offlineAttempts));
  assert.deepEqual(await a.evaluate(async()=>{
   const cache=await caches.open('unrelated-app');
   return [await (await cache.match('/sentinel')).text(),...(await caches.keys()).filter(key=>key.startsWith('glass-integration-')).sort()];
  }),['intacto','glass-integration-a-'+version,'glass-integration-b-'+version]);
  assert.deepEqual(errors,[]);assert.deepEqual(external,[]);assert.deepEqual(unexpected,[]);
  console.log('ScholaGlass DOM PWA: dos ámbitos, recarga sin red, importación perezosa, píxeles ópticos y aislamiento de cachés verificados.');
 }finally{
  await context?.close();
  if(server){server.closeAllConnections();await new Promise(ok=>server.close(ok));}
  await rm(work,{recursive:true,force:true});
 }
}
