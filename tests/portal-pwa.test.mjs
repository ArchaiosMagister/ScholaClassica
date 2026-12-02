import {correctCastilianSourceWords} from '../scripts/evolutio-castellano-lote100.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,existsSync,readdirSync} from 'node:fs';
import {join,resolve} from 'node:path';
const root=resolve(import.meta.dirname,'..'),out=join(root,'dist');
const read=path=>readFileSync(join(out,path),'utf8');
test('la portada es instalable y tiene iconos válidos para iPhone/Android',()=>{
 const html=read('index.html'),manifest=JSON.parse(read('manifest.webmanifest'));
 assert.match(html,/rel="manifest" href="\.\/manifest.webmanifest"/);
 assert.match(html,/rel="apple-touch-icon" sizes="180x180"/);
 assert.match(html,/id="portal-update"/);
 assert.equal(manifest.start_url,'./');assert.equal(manifest.scope,'./');
 assert.equal(manifest.display,'standalone');
 assert.equal(manifest.id,'/ScholaClassica/');
 for(const [name,size] of [['icon-192.png',192],['icon-512.png',512],['icon-maskable-512.png',512],['apple-touch-icon.png',180]]){
   const buffer=readFileSync(join(out,'icons',name));
   assert.equal(buffer.subarray(0,8).toString('hex'),'89504e470d0a1a0a');
   assert.equal(buffer.readUInt32BE(16),size);assert.equal(buffer.readUInt32BE(20),size);
   assert.ok(buffer.length>200);
 }
 assert.match(read('icons/icon.svg'),/<svg/);
 assert.ok(manifest.icons.some(i=>i.purpose==='maskable'));
});
test('el worker raíz solo intercepta recursos del propio portal',()=>{
 const sw=read('sw.js'),js=read('app.js');
 assert.match(sw,/const CACHE_PREFIX='schola-portal-'/);
 assert.ok(!sw.includes('__SCHOLA_PORTAL_CACHE_VERSION__'));
 assert.match(sw,/key\.startsWith\(CACHE_PREFIX\)&&key!==VERSION/);
 assert.match(sw,/!OWN_PATHS\.has\(url\.pathname\)/);
 assert.match(sw,/SCHOLA_ACTIVATE_PORTAL_UPDATE/);
 for(const module of ['gramatica','evolucion-fonetica','etymologicon','vocabulario'])
   assert.ok(!sw.includes("'./apps/"+module));
 assert.match(js,/serviceWorker\.register\('\.\/sw\.js',\{scope:'\.\/'/);
 assert.match(js,/portalRegistration\.update\(\)/);
});
test('Evolutio: 522 fichas originales y 100 nuevas, actualización y SW aislado',()=>{
 const lock=JSON.parse(readFileSync(join(root,'config/sources.lock.json'),'utf8'));
 assert.equal(lock.sources.evolutio.sha,'901dacb125ee7894ea9d11faf7b0d0afa7e713b5');
 const data=JSON.parse(read('apps/evolucion-fonetica/data/pilot.json'));
 assert.equal(data.words.length,622);
 const original=JSON.parse(readFileSync(join(root,'vendor/evolutio/data/pilot.json'),'utf8'));
 assert.deepEqual(data.words.slice(0,522),correctCastilianSourceWords(original.words));
 assert.ok(data.words.some(w=>w.latin==='uitam'));
 for(const p of ['src/difficulty.mjs','src/result-difficulty.mjs','src/latin.mjs','src/update.mjs','data/difficulty.json'])
   assert.ok(existsSync(join(out,'apps/evolucion-fonetica',p)),p);
 assert.match(read('apps/evolucion-fonetica/index.html'),/id="refresh-app"/);
 const sw=read('apps/evolucion-fonetica/sw.js');
 assert.match(sw,/CACHE_PREFIX='schola-evolutio-'/);
 assert.match(sw,/key\.startsWith\(CACHE_PREFIX\)&&key!==VERSION/);
 assert.match(sw,/src\/difficulty\.mjs/);
 assert.match(sw,/src\/result-difficulty\.mjs/);
 assert.match(sw,/lote100-v7/);
 assert.match(sw,/data\/difficulty\.json/);
 assert.match(sw,/url\.pathname\.startsWith\(scope\.pathname\)/);
 assert.ok(!sw.includes('keys.filter(key=>key!==VERSION)'));
});
test('Etymologicon mantiene su caché exclusiva y exámenes fuera',()=>{
 const sw=read('apps/etymologicon/sw.js');
 assert.match(sw,/CACHE_PREFIX='schola-etymologicon-'/);
 assert.match(sw,/url\.pathname\.startsWith\(SCOPE\.pathname\)/);
 assert.equal(existsSync(join(out,'apps/examenes')),false);
});


// Auditar el artefacto final completo: los módulos generados también cuentan.
test('todos los manifiestos compilados tienen identidad exclusiva y ámbito propio',()=>{
 const origin='https://example.test';
 const walk=(dir='')=>readdirSync(join(out,dir),{withFileTypes:true}).flatMap(entry=>{
   const path=dir?dir+'/'+entry.name:entry.name;
   return entry.isDirectory()?walk(path):entry.isFile()&&path.endsWith('.webmanifest')?[path]:[];
 });
 const manifests=walk().sort();
 for(const path of ['manifest.webmanifest','apps/etymologicon/manifest.webmanifest','apps/evolucion-fonetica/manifest.webmanifest','apps/vocabulario/manifest.webmanifest'])
   assert.ok(manifests.includes(path),'Falta manifiesto publicado: '+path);
 const ids=new Map();
 for(const path of manifests){
   const m=JSON.parse(read(path)),url=new URL('/ScholaClassica/'+path,origin);
   const start=new URL(m.start_url,url),scope=new URL(m.scope,url);
   const id=m.id===undefined?new URL(start):new URL(m.id,start.origin);
   id.hash='';
   assert.equal(start.origin,origin,path);
   assert.equal(scope.origin,origin,path);
   assert.equal(id.origin,origin,path);
   assert.equal(scope.pathname,new URL('./',url).pathname,path+': ámbito del directorio');
   assert.ok(start.pathname.startsWith(scope.pathname),path+': inicio fuera del ámbito');
   assert.ok(id.pathname.startsWith('/ScholaClassica/'),path+': identidad ajena al repositorio');
   assert.ok(!ids.has(id.href),path+' colisiona con '+ids.get(id.href));
   ids.set(id.href,path);
 }
});
