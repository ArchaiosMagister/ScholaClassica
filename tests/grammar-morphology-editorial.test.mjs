import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {resolve,join} from 'node:path';
import {compileMorphology} from '../scripts/build-morphology.mjs';
import {correctReviewedGreekMorphology,REVIEWED_LIMEN_ID,GREEK_REVIEW_SOURCES}
 from '../scripts/grammar-morphology-editorial.mjs';

const root=resolve(import.meta.dirname,'..');
const source=join(root,'vendor/appendix');
const read=name=>readFileSync(join(source,name),'utf8');
const appendixSha=JSON.parse(readFileSync(join(root,'config/sources.lock.json'),'utf8')).sources.appendix.sha;
const input=compileMorphology(JSON.parse(read('assets/curriculum.json')),appendixSha,{
 latinNounsHtml:read('sustantivos.html'),latinIndicativeHtml:read('indicativo.html'),
 latinAdjectivesHtml:read('adjetivos.html')
}).records;

test('λιμήν: solo enunciado, dos casillas y procedencia; se conservan IDs, orden y restantes entradas',()=>{
 const snapshot=JSON.stringify(input),after=correctReviewedGreekMorphology(input);
 assert.equal(JSON.stringify(input),snapshot,'El adaptador no muta su entrada');
 assert.deepEqual(after.map(record=>record.id),input.map(record=>record.id));
 for(let i=0;i<input.length;i++){
  const before=input[i],now=after[i];
  if(before.id!==REVIEWED_LIMEN_ID){assert.strictEqual(now,before);continue;}
  const {paradigm:oldParadigm,forms:oldForms,evidence:oldEvidence,...metadata}=before;
  const {paradigm,forms,evidence,...currentMetadata}=now;
  assert.deepEqual(currentMetadata,metadata);
  assert.equal(paradigm,'λιμήν, λιμένος · tercera declinación (nasales)');
  assert.equal(forms.length,oldForms.length);
  let changed=0;
  for(let j=0;j<forms.length;j++){
   const original=oldForms[j],actual=forms[j];
   if(original.number==='singular'&&['nominativo','vocativo'].includes(original.case)){
    assert.deepEqual(actual,{...original,form:'λιμήν'});changed++;
   }else assert.deepEqual(actual,original);
  }
  assert.equal(changed,2);
  const {editorialReview,...preservedEvidence}=evidence;
  assert.deepEqual(preservedEvidence,oldEvidence);
  assert.deepEqual(editorialReview.references,GREEK_REVIEW_SOURCES);
  assert.equal(editorialReview.scope,'Enunciado y nominativo/vocativo singular de λιμήν');
 }
 assert.deepEqual(correctReviewedGreekMorphology(after),after,'No duplicar enmiendas/procedencia');
});

test('Un cambio del origen o un registro ausente exige nuevo cotejo, sin aplicar sustituciones amplias',()=>{
 assert.throws(()=>correctReviewedGreekMorphology(input.filter(record=>record.id!==REVIEWED_LIMEN_ID)),/único paradigma/);
 const changed=structuredClone(input);
 changed.find(record=>record.id===REVIEWED_LIMEN_ID).forms[0].form='otra forma';
 assert.throws(()=>correctReviewedGreekMorphology(changed),/nuevo cotejo/);
});

test('πατήρ, ἡγεμών y el modelo/variante de μέγας ya son coherentes y permanecen intactos',()=>{
 const after=correctReviewedGreekMorphology(input);
 const find=id=>after.find(record=>record.id===id);
 const forms=(record,cas,gender)=>record.forms.filter(form=>form.case===cas&&form.number==='singular'&&(!gender||form.gender===gender)).map(form=>form.form);
 const father=find('griego-ud8-noun-119-1-0');
 assert.deepEqual(forms(father,'nominativo'),['πατήρ']);
 assert.deepEqual(forms(father,'vocativo'),['πάτερ']);
 assert.deepEqual(forms(find('griego-ud8-noun-115-0-1'),'vocativo'),['ἡγεμών']);
 assert.deepEqual(forms(find('griego-adj-megas'),'vocativo','masculino'),['μεγάλε','μέγας']);
 for(const id of ['griego-ud8-noun-119-1-0','griego-ud8-noun-115-0-1','griego-adj-megas'])
  assert.strictEqual(find(id),input.find(record=>record.id===id));
});
