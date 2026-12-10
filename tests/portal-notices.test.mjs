import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
test('los avisos no sustituyen la región accesible y se precachean solo en portada',()=>{
 const read=p=>readFileSync(new URL('../dist/'+p,import.meta.url),'utf8');
 const html=read('index.html');
 assert.match(html,/id="portal-pwa-status" role="status" aria-live="polite"/);
 assert.match(html,/id="portal-toast"[^>]+hidden/);
 assert.match(html,/id="portal-update"[^>]+data-update-state="idle"/);
 assert.ok(read('sw.js').includes("'./portal/notices.js'"));
 assert.match(read('portal/notices.js'),/status\.dataset\.feedback/);
 assert.doesNotMatch(read('apps/gramatica/index.html'),/portal\/notices\.js/);
});
