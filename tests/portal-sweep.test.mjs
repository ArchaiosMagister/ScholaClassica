import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {SWEEP_PREFERENCE} from '../public/portal/glass/theme-sweep.js';
const read=p=>readFileSync(new URL('../dist/'+p,import.meta.url),'utf8');
test('GlassSweep original: cuatro fuentes fijadas, licencia y ESM local',()=>{
 const lock=JSON.parse(read('portal/glass/upstream.json'));
 const hashes={
  'glass-sweep.ts':'03be4609c51ca72f85982a4275be45a9eb4ec404',
  'glass-gather.ts':'7723c112b570cc1b605c1ac25c4d941b2308535e',
  'glass-wave-model.ts':'0f64b0b7c43f0f401d034d818007cc2004268ccf',
  'glass-wave-renderer.ts':'e7731e596e6892683eea238bbe95e086d4e465fd'
 };
 for(const [name,sha] of Object.entries(hashes)){
  assert.equal(lock.files.find(e=>e.name===name)?.gitBlob,sha);
  const bytes=readFileSync(new URL('../vendor/liquid-glass/'+name,import.meta.url));
  assert.equal(createHash('sha1').update('blob '+bytes.length+'\0').update(bytes).digest('hex'),sha);
  const js=name.replace(/\.ts$/,'.js');
  const source=read('portal/glass/'+js);
  for(const match of source.matchAll(/^import\s+[^\n;]+?\s+from\s+['"]([^'"]+)['"]/gm))
   assert.match(match[1],/^\.\/[a-z-]+\.js$/);
  assert.ok(read('sw.js').includes("'./portal/glass/"+js+"'"));
 }
 for(const name of ['glass-wave-model.js','glass-wave-renderer.js'])
  assert.match(read('portal/glass/'+name),/MIT License\. Copyright \(c\) 2026 Jakub Antalik/);
 assert.match(read('portal/glass/glass-gather.js'),/Noman Ijaz/);
 assert.match(read('portal/glass/glass-sweep.js'),/export function sweepPage/);
});
test('Sweep solo en portada, opt-in separado y fallback sin cambiar el tema compartido',()=>{
 const html=read('index.html'),source=read('portal/glass/theme-sweep.js');
 assert.match(html,/id="portal-sweep-option"[^>]+hidden/);
 assert.match(html,/type="checkbox" id="portal-theme-sweep">/);
 assert.doesNotMatch(html,/id="portal-theme-sweep"[^>]+checked/);
 assert.ok(read('sw.js').includes("'./portal/glass/theme-sweep.js'"));
 assert.equal(SWEEP_PREFERENCE,'scholaclassica-transicion-tema-v1');
 assert.match(source,/import\('\.\/glass-sweep\.js'\)/);
 assert.match(source,/prefers-reduced-motion/);
 assert.match(source,/pending!==ticket/);
 assert.doesNotMatch(read('apps/gramatica/index.html'),/theme-sweep\.js/);
});
