import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {join,resolve} from 'node:path';
import {scholaStudentVocabularyWords,scholaVocabularyAll} from '../scripts/vocabula-all-model.mjs';
const root=resolve(import.meta.dirname,'..');
const read=p=>readFileSync(join(root,p),'utf8');
const bank=p=>JSON.parse(read(p).replace(/^window\.VOCAB\s*=/,'').replace(/;\s*$/,''));
const historical=bank('build/academic-audits/vocabulario/data.js');
const student=bank('dist/apps/vocabulario/data.js');
test('Reserva docente excluida del artefacto; correcciones e IDs históricos conservados',()=>{
 const snapshot=JSON.stringify(historical);
 const projected=scholaStudentVocabularyWords(historical);
 assert.equal(historical.length,2055);
 assert.equal(projected.length,1924);
 assert.deepEqual(student,projected);
 assert.deepEqual(bank('dist/apps/repaso-gramatica/data.js'),projected);
 assert.equal(JSON.stringify(historical),snapshot);
 const ids=new Set(student.map(e=>e.id));
 assert.equal(historical.filter(e=>e.subject==='lat4'&&!ids.has(e.id)).length,49);
 assert.equal(historical.filter(e=>e.subject==='lat1'&&!ids.has(e.id)).length,82);
 assert.ok(!student.some(e=>e.subject==='lat4'&&e.units.some(u=>['UD 9','UD 10'].includes(u))));
 assert.ok(!student.some(e=>e.subject==='lat1'&&e.units.includes('UD 11–12')));
 assert.deepEqual(JSON.parse(read('dist/docente/vocabula-catalog.json')).words.map(e=>e.id),student.map(e=>e.id));
 assert.equal(scholaVocabularyAll(student,'lat4',['UD 9','UD 10']).length,0);
 assert.equal(scholaVocabularyAll(student,'lat1',['UD 11–12']).length,0);
 assert.doesNotMatch(read('dist/apps/vocabulario/index.html'),/schola-lat4-extra|Mostrar ampliación/);
 assert.match(read('dist/apps/vocabulario/teacher.js'),/scholaStudentVocabularyWords\(r\.words\)/);
 assert.match(read('dist/apps/vocabulario/teacher.js'),/scholaStudentVocabularyWords\(scholaVocabulaOffline\.loadWords\(\)/);
});
test('También se filtran altas docentes y bloques de reserva, sin adelantar fichas',()=>{
 const rows=[
  {id:'a',subject:'lat4',units:['UD 8','UD 9']},
  {id:'b',subject:'lat4',units:['UD9-10']},
  {id:'c',subject:'lat1',units:['UD11–12']},
  {id:'d',subject:'lat1',units:['UD 9–10','UD 11–12']},
  {id:'e',subject:'gr1',units:['UD 10']}
 ];
 assert.deepEqual(scholaStudentVocabularyWords(rows),[
  {...rows[0],units:['UD 8']},{...rows[3],units:['UD 9–10']},rows[4]
 ]);
 assert.equal(rows[0].units.length,2);
});
