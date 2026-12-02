// Contraste en Chromium de los ocho manifiestos reales de la flota.
// Los documentos HTML son sondas locales, no las aplicaciones completas.
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { readFile, mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { resolve } from 'node:path';
import { chromium } from 'playwright';
const workspace=process.argv[2];
assert.ok(workspace,'Indica la carpeta con los seis repositorios');
const registry=[
 ['GeneradorExamenes','manifest.webmanifest',''],
 ['ValentiaEpigraphica','manifest.webmanifest',''],
 ['Palabra-del-dia','manifest.webmanifest',''],
 ['Palabra-del-dia','4eso/manifest.webmanifest','4eso/'],
 ['ThesaurusScriptorumLatinorum','app/manifest.webmanifest',''],
 ['ScholaClassica','public/manifest.webmanifest',''],
 ['ScholaClassica','apps/etymologicon/manifest.webmanifest','apps/etymologicon/'],
 ['examinator2','manifest.webmanifest','']
];
const manifests=new Map();
for(const [repo,file,sub] of registry){
 const path='/'+repo+'/'+sub;
 const raw=await readFile(resolve(workspace,repo,file),'utf8');
 JSON.parse(raw);
 manifests.set(path,raw);
}
const server=createServer((req,res)=>{
 const path=new URL(req.url,'http://localhost').pathname;
 if(manifests.has(path)){
   res.writeHead(200,{'content-type':'text/html; charset=utf-8','cache-control':'no-store'});
   res.end('<!doctype html><html><head><link rel="manifest" href="./manifest.webmanifest"><title>Probe</title></head><body></body></html>');
 }else if(path.endsWith('manifest.webmanifest')&&manifests.has(path.slice(0,-'manifest.webmanifest'.length))){
   res.writeHead(200,{'content-type':'application/manifest+json','cache-control':'no-store'});
   res.end(manifests.get(path.slice(0,-'manifest.webmanifest'.length)));
 }else{res.writeHead(404);res.end();}
});
await new Promise(ok=>server.listen(0,'127.0.0.1',ok));
const origin='http://127.0.0.1:'+server.address().port;
const profile=await mkdtemp(resolve(tmpdir(),'pwa-fleet-profile-'));
let context;
try{
 // Full Chromium: headless-shell implements Page.getAppId as an empty stub.
 context=await chromium.launchPersistentContext(profile,{headless:false,args:['--enable-features=WebAppEnableManifestId']});
 const pages=[];
 const ids=new Set();
 for(const path of manifests.keys()){
   const page=await context.newPage();
   pages.push(page);
   assert.equal((await page.goto(origin+path)).status(),200);
   const cdp=await context.newCDPSession(page);
   await cdp.send('Page.enable');
   await cdp.send('Page.getAppManifest');
   const {appId}=await cdp.send('Page.getAppId');
   assert.ok(appId,'Full Chromium did not expose a computed PWA identity');
   assert.equal(appId,origin+path,'Identidad calculada por Chromium: '+path);
   assert.ok(!ids.has(appId),'Colisión de identidad: '+appId);
   ids.add(appId);
 }
 assert.equal(ids.size,8);
 // Control negativo: el ID antiguo produce la misma identidad en dos rutas.
 for(const path of [...manifests.keys()].slice(0,2)){
   const old=JSON.parse(manifests.get(path));old.id='./';
   manifests.set(path,JSON.stringify(old));
 }
 const legacy=[];
 for(const page of pages.slice(0,2)){
   await page.reload();
   const cdp=await context.newCDPSession(page);
   await cdp.send('Page.enable');
   await cdp.send('Page.getAppManifest');
   legacy.push((await cdp.send('Page.getAppId')).appId);
 }
 assert.deepEqual(legacy,[origin+'/',origin+'/'],'Reproducción del defecto original');
 console.log('Chromium: 8 identidades únicas; colisión histórica reproducida');
}finally{
 if(context)await context.close();
 await rm(profile,{recursive:true,force:true});
 await new Promise(ok=>server.close(ok));
}
