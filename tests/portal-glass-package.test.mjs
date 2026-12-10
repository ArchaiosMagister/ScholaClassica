import {fitsGlassTexture} from '../public/portal/glass/surface.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,readFile,rm,readdir} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';
import {createHash} from 'node:crypto';
import {exportGlassPackage} from '../scripts/export-liquid-glass.mjs';
import {makeOfflineWorker} from './portal-glass-offline-browser.mjs';

test('exportación reproducible, autónoma y verificable; no sobrescribe otra instalación',async()=>{
 const work=await mkdtemp(join(tmpdir(),'schola-glass-test-'));
 try{
  const a=await exportGlassPackage({out:join(work,'app-a')});
  const b=await exportGlassPackage({out:join(work,'app-b')});
  assert.deepEqual(a.manifest,b.manifest);
  assert.equal(a.manifest.version,'0.1.0-rc.1');
  const names=new Set(a.manifest.files.map(e=>e.path));
  assert.deepEqual((await readdir(a.path)).sort(),[...names,'manifest.json'].sort());
  for(const {path,bytes,sha256} of a.manifest.files){
   const data=await readFile(join(a.path,path));
   assert.equal(data.length,bytes,path);
   assert.equal(createHash('sha256').update(data).digest('hex'),sha256,path);
   if(path.endsWith('.js')){
    // Every static/dynamic literal local module used by the package must be present.
    const source=data.toString('utf8');
    for(const m of source.matchAll(/(?:^\s*(?:import|export)\s+[^\n;]+?\s+from\s+|\bimport\(\s*)['"]([^'"\n]+)['"]/gm)){
     assert.match(m[1],/^\.\/[a-z-]+\.js$/,path);
     assert.ok(names.has(m[1].slice(2)),path+': '+m[1]);
    }
   }
  }
  for(const path of a.manifest.cacheFiles)assert.ok(names.has(path)||path==='manifest.json');
  // The actual manifest (including LICENSE.txt) must be accepted by the worker fixture.
  const worker=makeOfflineWorker({name:'a',version:'a'.repeat(64),paths:['./index.html',...a.manifest.cacheFiles.map(path=>'./vendor/glass/'+path)]});
  assert.ok(worker.includes('./vendor/glass/LICENSE.txt'));
  for(const path of ['adapter.js','course-popup.js','theme-sweep.js','app.js','sw.js','search-index.json','global-updates.json'])assert.ok(!names.has(path));
  const api=await import(pathToFileURL(join(a.path,'index.js')).href);
  for(const name of ['createGlassSession','mountGlassSurface','bindTouchActivation','loadGlassSweep'])assert.equal(typeof api[name],'function');
  assert.match(await readFile(join(a.path,'LICENSE.txt'),'utf8'),/MIT License/i);
  assert.match(await readFile(join(a.path,'glass-wave-model.js'),'utf8'),/Copyright \(c\) 2026 Jakub Antalik/);
  const before=await readFile(join(a.path,'manifest.json'),'utf8');
  await assert.rejects(exportGlassPackage({out:a.path}),/destino ya existe/);
  assert.equal(await readFile(join(a.path,'manifest.json'),'utf8'),before);
 }finally{await rm(work,{recursive:true,force:true});}
});

test('presupuesto de texturas en píxeles físicos, con límite por lado',()=>{
 assert.equal(fitsGlassTexture(320,760,2),true);
 assert.equal(fitsGlassTexture(1180,820,2),true);
 assert.equal(fitsGlassTexture(2000,1000,2),false);
 assert.equal(fitsGlassTexture(2100,100,2),false);
 assert.equal(fitsGlassTexture(1200,900,3),true);
 assert.equal(fitsGlassTexture(0,20,2),false);
 assert.equal(fitsGlassTexture(NaN,100,2),false);
});
