import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {compileTeacherAudit} from '../scripts/compile-etymologicon-gr1.mjs';
import {createLearnerCatalog} from '../scripts/build-etymologicon.mjs';
import {createWriteTwoCorrector} from '../shared/academic/greek-etymology/corrector/write-two.mjs';

test('el catálogo distribuible solo expone los campos imprescindibles del ejercicio',()=>{
  const original=compileTeacherAudit(),learner=createLearnerCatalog(original);
  assert.equal(learner.schema,'etymologicon-audited-catalog/v1');
  assert.equal(learner.course,'gr1');
  assert.equal(learner.etymons.length,111);
  assert.equal(learner.derivatives.length,201);
  assert.equal(learner.relations.length,217);
  assert.equal(learner.excluded.length,1);
  assert.deepEqual(Object.keys(learner).sort(),
    ['course','derivatives','etymons','excluded','relations','schema'].sort());
  assert.deepEqual(Object.keys(learner.etymons[0]).sort(),
    ['editorialStatus','id','lemma','meaning','teacherApprovedDerivatives','units'].sort());
  assert.deepEqual(Object.keys(learner.derivatives[0]).sort(),
    ['editorialStatus','form','id','officialOrthographicVariants'].sort());
  assert.deepEqual(Object.keys(learner.relations[0]).sort(),
    ['derivativeId','editorialStatus','eligibleFor','etymonId','id'].sort());
  assert.ok(!JSON.stringify(learner).includes('c2f16a97c305120be771e6aff71bf1649ffeee1171669e64660d25481e16adaf'));
  assert.ok(!JSON.stringify(learner).includes('teacher_audit_original'));
  assert.ok(!JSON.stringify(learner).includes('lexicalReview'));
  assert.ok(!JSON.stringify(learner).includes('reviewedBy'));
  assert.ok(!JSON.stringify(learner).includes('editorialDecisions'));
});

test('el motor de navegador puntúa exactamente como la versión de pruebas Node',()=>{
  const catalog=createLearnerCatalog(compileTeacherAudit());
  const corrector=createWriteTwoCorrector(catalog);
  assert.equal(catalog.etymons.filter(e=>corrector.isEligible(e.id)).length,108);
  const r=corrector.grade('grc:προσ',['proselito','prosodia']);
  assert.equal(r.total,1.5);
  assert.deepEqual(r.answers.map(a=>a.points),[0.5,1]);
  assert.equal(r.answers[0].correctForm,'prosélito');
  const bad=corrector.grade('grc:προσ',['heliópolis','ginecólogo']);
  assert.deepEqual(bad.answers.map(a=>a.points),[0,0]);
});

test('la portada ofrece exactamente los dos accesos solicitados',()=>{
  const html=readFileSync(new URL('../apps/etymologicon/index.html',import.meta.url),'utf8');
  assert.match(html,/href="\.\/practicar\.html"/);
  assert.match(html,/href="\.\/estudio\.html"/);
  assert.match(html,/Practicar/);
  assert.match(html,/Estudio del léxico/);
  assert.match(html,/type="module" src="\.\/portada\.mjs"/);
});
test('el glosario enlaza directamente a la práctica sin redirigir a la portada',()=>{
  const html=readFileSync(new URL('../apps/etymologicon/estudio.html',import.meta.url),'utf8');
  assert.match(html,/<a class="lexicon-practice-link" href="\.\/practicar\.html">Ir a practicar<\/a>/);
  assert.doesNotMatch(html,/<a class="lexicon-practice-link" href="\.\/index\.html">/);
});

test('el primer módulo de Etymologicon utiliza imports relativos compatibles con su carpeta',()=>{
  const html=readFileSync(new URL('../apps/etymologicon/practicar.html',import.meta.url),'utf8');
  const ui=readFileSync(new URL('../apps/etymologicon/app.mjs',import.meta.url),'utf8');
  assert.match(html,/type="module" src="\.\/app\.mjs"/);
  assert.match(html,/id="answer-1"/);
  assert.match(html,/id="answer-2"/);
  assert.match(html,/id="result-items"/);
  assert.match(html,/Griego I · Taller de etimología/);
  assert.match(ui,/from '\.\/corrector\/write-two\.mjs'/);
  assert.match(ui,/fetch\('\.\/data\/gr1\.json'\)/);
  assert.match(ui,/engine\.grade\(item\.id,\[ui\.first\.value,ui\.second\.value\]\)/);
});

test('el módulo de progreso tiene conexión con la interfaz y se precarga como PWA',()=>{
  const html=readFileSync(new URL('../apps/etymologicon/practicar.html',import.meta.url),'utf8');
  const app=readFileSync(new URL('../apps/etymologicon/app.mjs',import.meta.url),'utf8');
  for(const id of ['practice-mode','stats-exercises','stats-average','stats-pending',
    'export-progress','import-file','import-preview','confirm-import','reset-progress','stats-units'])
    assert.ok(html.includes('id="'+id+'"'),id);
  assert.match(app,/from '\.\/progress\.mjs'/);
  assert.match(app,/recordExercise\(progress,eligible,result\)/);
  assert.match(app,/saveProgress\(storage,progress,eligible\)/);
  assert.match(app,/filteredEtyma\(eligible,progress/);
  assert.match(app,/chooseAdaptive\(pool,progress/);
  assert.match(app,/importProgress\(await file\.text\(\),eligible\)/);
  assert.match(app,/exportProgress\(progress,eligible\)/);
  assert.match(app,/window\.confirm\(/);
});

test('tarjetas y relación usan el mismo catálogo auditado y conservan estadísticas separadas',()=>{
  const html=readFileSync(new URL('../apps/etymologicon/practicar.html',import.meta.url),'utf8');
  const app=readFileSync(new URL('../apps/etymologicon/app.mjs',import.meta.url),'utf8');
  const ui=readFileSync(new URL('../apps/etymologicon/activities-ui.mjs',import.meta.url),'utf8');
  const study=readFileSync(new URL('../apps/etymologicon/study.mjs',import.meta.url),'utf8');
  for(const id of ['activity-type','flashcard-section','flashcard-back','flashcard-reveal',
    'flashcard-remembered','flashcard-forgotten','matching-section','matching-greek',
    'matching-spanish','matching-score','stats-cards','stats-pairs','stats-pairs-correct'])
    assert.ok(html.includes('id="'+id+'"'),id);
  assert.match(app,/createStudyController/);
  assert.match(app,/studyController\?\.render\(\{kind,item,pool\}\)/);
  assert.match(ui,/recordCardReview\(state,etymons,currentCard.id,remembered\)/);
  assert.match(ui,/recordMatchingRound\(state,etymons,results\)/);
  assert.match(study,/owners\.get\(derivativeId\)\.size===1/);
});

test('opciones múltiples y teclado griego conectados al motor del banco cerrado',()=>{
 const html=readFileSync(new URL('../apps/etymologicon/practicar.html',import.meta.url),'utf8');
 const app=readFileSync(new URL('../apps/etymologicon/app.mjs',import.meta.url),'utf8');
 const controller=readFileSync(new URL('../apps/etymologicon/quiz-ui.mjs',import.meta.url),'utf8');
 for(const id of ['mcq-section','mcq-options','mcq-feedback','inverse-section',
   'inverse-word','inverse-answer','inverse-preview','greek-keyboard','inverse-form',
   'inverse-feedback','stats-mcq','stats-mcq-correct','stats-inverse','stats-inverse-correct'])
   assert.ok(html.includes('id="'+id+'"'),id);
 assert.match(html,/value="mcq"/);
 assert.match(html,/value="inverse"/);
 assert.match(app,/from '\.\/quiz-ui\.mjs'/);
 assert.match(app,/quizController\?\.render\(\{kind,item,pool\}\)/);
 assert.match(controller,/createQuizBank\(catalog\)/);
 assert.match(controller,/bank\.gradeMcq\(currentMcq,opt\.id\)/);
 assert.match(controller,/bank\.gradeInverse\(currentInverse,els\.answer\.value\)/);
 assert.match(controller,/recordQuizAttempt\(state,etymons,'mcq'/);
 assert.match(controller,/recordQuizAttempt\(state,etymons,'inverse'/);
 const keyboard=readFileSync(new URL('../apps/etymologicon/greek-keyboard.mjs',import.meta.url),'utf8');
 assert.match(controller,/attachGreekKeyboard\(els\.keyboard/);
 assert.match(keyboard,/input\.setRangeText\(character,start,end,'end'\)/);
});


test('la interfaz de descomposición reutiliza el teclado y el corrector sin cambiar la escritura',()=>{
 const html=readFileSync(new URL('../apps/etymologicon/practicar.html',import.meta.url),'utf8');
 const app=readFileSync(new URL('../apps/etymologicon/app.mjs',import.meta.url),'utf8');
 const controller=readFileSync(new URL('../apps/etymologicon/decomposition-ui.mjs',import.meta.url),'utf8');
 const keyboard=readFileSync(new URL('../apps/etymologicon/greek-keyboard.mjs',import.meta.url),'utf8');
 for(const id of ['decomposition-section','decomposition-word','decomposition-form',
   'decomposition-first','decomposition-second','decomposition-preview-first',
   'decomposition-preview-second','decomposition-keyboard','decomposition-results',
   'decomposition-score','decomposition-answers','decomposition-source',
   'stats-decomposition','stats-decomposition-perfect'])
   assert.ok(html.includes('id="'+id+'"'),id);
 assert.match(html,/value="decomposition"/);
 assert.match(app,/createDecompositionController/);
 assert.match(app,/fetch\('\.\/data\/gr1-decomposition\.json'\)/);
 assert.match(app,/decompositionController\?\.render/);
 assert.match(controller,/createDecompositionBank\(data\)/);
 assert.match(controller,/recordQuizAttempt\(state,etymons,'decomposition'/);
 assert.match(controller,/attachGreekKeyboard\(els\.keyboard/);
 assert.match(keyboard,/input\.setRangeText\(character,start,end,'end'\)/);
});
