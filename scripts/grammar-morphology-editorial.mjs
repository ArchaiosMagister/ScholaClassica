// La edición de consulta y la práctica deben mostrar las mismas dos formas
// comprobadas de λιμήν. No cambia IDs, unidad, orden ni formas de otros casos.
import assert from 'node:assert/strict';

export const REVIEWED_LIMEN_ID='griego-ud8-noun-115-0-0';
export const GREEK_REVIEW_SOURCES=Object.freeze([
 Object.freeze({work:'Liddell–Scott–Jones, A Greek–English Lexicon',entry:'λιμήν',
  url:'https://atlas.perseus.tufts.edu/dictionaries/entry/urn%3Acite2%3Ascaife-viewer%3Adictionaries.v1%3Alsj-n63300/'}),
 Object.freeze({work:'Smyth, Greek Grammar',section:'249b',
  url:'https://services.perseids.org/sg/body.1_div1.2_div2.4.html'})
]);

export function correctReviewedGreekMorphology(records){
 assert.ok(Array.isArray(records),'Se requiere el banco morfológico compilado');
 const matches=records.filter(record=>record.id===REVIEWED_LIMEN_ID);
 assert.equal(matches.length,1,'Debe existir un único paradigma de λιμήν');
 const original=matches[0];
 assert.equal(original.language,'griego');assert.equal(original.unit,8);
 assert.equal(original.kind,'sustantivo');assert.equal(original.forms.length,11);
 const oldParadigm='λίμην, λιμένος · tercera declinación (nasales)';
 const newParadigm='λιμήν, λιμένος · tercera declinación (nasales)';
 const alreadyReviewed=original.paradigm===newParadigm;
 assert.ok(alreadyReviewed||original.paradigm===oldParadigm,'Cambió el enunciado fuente de λιμήν');
 for(const [cas,oldForm] of [['nominativo','λίμην'],['vocativo','λίμεν']]){
  const cells=original.forms.filter(form=>form.case===cas&&form.number==='singular');
  assert.equal(cells.length,1,'Casilla única requerida: '+cas+' de λιμήν');
  assert.equal(cells[0].form,alreadyReviewed?'λιμήν':oldForm,
   'La forma fuente de λιμήν requiere nuevo cotejo: '+cas);
 }
 const reviewed=structuredClone(original);
 reviewed.paradigm=newParadigm;
 for(const form of reviewed.forms)if(form.number==='singular'&&['nominativo','vocativo'].includes(form.case))
  form.form='λιμήν';
 reviewed.evidence={...reviewed.evidence,editorialReview:{
  date:'2026-12-04',scope:'Enunciado y nominativo/vocativo singular de λιμήν',
  sourceForms:{nominative:'λίμην',vocative:'λίμεν'},
  correctedForms:{nominative:'λιμήν',vocative:'λιμήν'},
  reason:'El lema es oxítono; en este tema nasal el vocativo coincide con el nominativo.',
  references:GREEK_REVIEW_SOURCES.map(source=>({...source}))
 }};
 return records.map(record=>record.id===REVIEWED_LIMEN_ID?reviewed:record);
}
