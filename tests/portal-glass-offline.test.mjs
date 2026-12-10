import test from 'node:test';
import assert from 'node:assert/strict';
import {runInNewContext} from 'node:vm';
import {makeOfflineWorker} from './portal-glass-offline-browser.mjs';

test('worker de ensayo: recursos locales, aislamiento de ámbitos y versiones',async()=>{
 const handlers={},deleted=[],saved=[],claimed=[];
 const version='a'.repeat(64),cacheName='glass-integration-a-'+version;
 const cache={addAll:async paths=>saved.push(...paths),match:async request=>({url:request.url})};
 const caches={open:async name=>{assert.equal(name,cacheName);return cache;},
  keys:async()=>['glass-integration-a-old',cacheName,'glass-integration-b-old','unrelated-app'],
  delete:async name=>{deleted.push(name);return true;}};
 const self={location:{origin:'https://test.local'},registration:{scope:'https://test.local/a/'},
  addEventListener:(type,fn)=>handlers[type]=fn,skipWaiting:async()=>{},clients:{claim:async()=>claimed.push(true)}};
 const files=['./index.html','./vendor/glass/engine.js','./vendor/glass/LICENSE.txt','./vendor/glass/manifest.json'];
 const source=makeOfflineWorker({name:'a',version,paths:files});
 runInNewContext(source,{self,caches,URL,fetch:()=>{throw Error('Network fallback unexpected');}});
 const fire=async type=>{let pending;handlers[type]({waitUntil:promise=>pending=promise});await pending;};
 await fire('install');await fire('activate');
 assert.deepEqual(saved,files);assert.deepEqual(deleted,['glass-integration-a-old']);assert.equal(claimed.length,1);
 let pending;
 handlers.fetch({request:{method:'GET',url:'https://test.local/b/index.html'},respondWith:promise=>pending=promise});
 assert.equal(pending,undefined);
 handlers.fetch({request:{method:'GET',url:'https://test.local/a/index.html'},respondWith:promise=>pending=promise});
 assert.equal((await pending).url,'https://test.local/a/index.html');
 for(const path of ['https://foreign.test/engine.js','../engine.js','./vendor/glass/../engine.js']){
  assert.throws(()=>makeOfflineWorker({name:'a',version,paths:[path]}));
 }
});
