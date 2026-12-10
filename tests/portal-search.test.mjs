import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';
import {prepareSearchEntries,normalizeSearch,searchEntries} from '../public/portal/search-model.js';
const read=path=>readFileSync(new URL('../dist/'+path,import.meta.url),'utf8');
test('búsqueda acentuada, ligaduras, griego politónico y sigma final',()=>{
 assert.equal(normalizeSearch('Græcæ, Æneās; œ'), 'graecae aeneas oe');
 assert.equal(normalizeSearch('Λύω — λόγος'), 'λυω λογοσ');
 const entries=prepareSearchEntries([
  {kind:'grammar',language:'griego',locale:'es',title:'El aoristo',text:'ἔλυσα, λύω'},
  {kind:'grammar',language:'latin',locale:'es',title:'El sustantivo',text:'Primera y tercera declinación'},
  {kind:'tool',language:'mixed',title:'Vocabula Latinæ',description:'Léxico'}
 ]);
 assert.equal(searchEntries(entries,'λυω')[0].title,'El aoristo');
 assert.equal(searchEntries(entries,'tercera declinacion')[0].title,'El sustantivo');
 assert.equal(searchEntries(entries,'latinae')[0].kind,'tool');
 assert.equal(searchEntries(entries,'aoristo',{language:'latin'}).length,0);
 assert.equal(searchEntries(entries,'declinación',{kind:'tool'}).length,0);
 assert.equal(searchEntries(entries,'qzxwñ').length,0);
});
test('el portal solo indexa la edición pública de Appendix y los recursos existen',()=>{
 const data=JSON.parse(read('portal/search-index.json'));
 assert.equal(data.schema,1);assert.ok(data.entries.length>=36);
 const seen=new Set();
 for(const entry of data.entries){
  assert.match(entry.href,/^apps\/gramatica\/(?:val\/)?[a-z0-9-]+\.html$/i);
  assert.ok(existsSync(new URL('../dist/'+entry.href,import.meta.url)));
  assert.ok(!seen.has(entry.href));seen.add(entry.href);
 }
 assert.ok(data.entries.some(e=>e.locale==='val'));
 const prepared=prepareSearchEntries(data.entries);
 const hits=searchEntries(prepared,'aoristo',{language:'griego',kind:'grammar'});
 assert.ok(hits.some(e=>e.href.endsWith('griego-aoristos.html')));
 assert.ok(hits.every(e=>e.language==='griego'));
 for(const path of ['portal/search.js','portal/search-model.js','portal/search-index.json']){
  assert.ok(read(path).length>100);
  assert.ok(read('sw.js').includes("'./"+path+"'"));
 }
});
