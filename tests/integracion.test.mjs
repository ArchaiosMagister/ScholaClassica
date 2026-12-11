import {MODULE_GLASS_FILES} from '../scripts/build-module-glass.mjs';
import {correctCastilianSourceWords} from '../scripts/evolutio-castellano-lote100.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,existsSync,readdirSync,statSync} from 'node:fs';
import {resolve,join,sep} from 'node:path';
import {createHash} from 'node:crypto';
import {reviewGrammarHTML,reviewGrammarCurriculum,reviewGrammarSearchIndex,
 addReviewedGrammarResources} from '../scripts/grammar-reviewed-edition.mjs';
import {adaptSharedNavigationHtml,SHARED_NAVIGATION_FILES} from '../scripts/build-shared-navigation.mjs';
const root=resolve(import.meta.dirname,'..'),out=join(root,'dist');
const hash=file=>createHash('sha256').update(readFileSync(file)).digest('hex');
const locks=JSON.parse(readFileSync(join(root,'config/sources.lock.json'),'utf8'));
test('se integran tres fuentes fijadas; Etymologicon es nativo y los exámenes siguen fuera',()=>{
  assert.deepEqual(Object.entries(locks.sources).filter(([,item])=>item.integrated).map(([key])=>key).sort(),['appendix','evolutio','vocabula']);
  assert.equal(existsSync(join(out,'apps/examenes')),false);
});
function crawl(dir,prefix=''){
  return readdirSync(dir,{withFileTypes:true}).flatMap(e=>e.name==='.git'||e.name==='.github'?[]:
    e.isDirectory()?crawl(join(dir,e.name),prefix+e.name+'/'):[prefix+e.name]);
}
function compareApp(source,target,exceptions=[],extras=[]){
  const expected=crawl(source).sort(),actual=crawl(target).sort();
  assert.deepEqual(actual,[...expected,...extras].sort());
  for(const file of expected){
    if(exceptions.includes(file))continue;
    assert.equal(hash(join(source,file)),hash(join(target,file)),'Copia alterada: '+file);
  }
}
test('Appendix ES/VAL conserva fuentes y reproduce las enmiendas editoriales autorizadas en dist',()=>{
  const appendixSource=join(root,'vendor/appendix'),appendixTarget=join(out,'apps/gramatica');
  const pages=crawl(appendixSource).filter(path=>path.endsWith('.html'));
  const editorialData=['assets/curriculum.json','val/curriculum.json',
    'assets/search-data.json','val/search-data.json'];
  const adapted=['assets/style.css','assets/language-colors.css','assets/theme.js',...editorialData,
    'assets/app.js','val/app.js',...pages];
  const extra=['assets/curriculum-latin1.json','val/curriculum-latin1.json',
    'assets/curriculum-griego1.json','val/curriculum-griego1.json',
    'assets/curriculum-latin4.json','val/curriculum-latin4.json',
    'assets/gramatica-offline.js','assets/grammar-reviewed.js','assets/grammar-reviewed.css',
    ...SHARED_NAVIGATION_FILES,...MODULE_GLASS_FILES,'sw.js'];
  compareApp(appendixSource,appendixTarget,adapted,extra);
  const curriculumFiles=['assets/curriculum.json','val/curriculum.json'];
  for(const name of editorialData){
    const locale=name.startsWith('val/')?'val':'es';
    const original=JSON.parse(readFileSync(join(appendixSource,name),'utf8'));
    const actual=JSON.parse(readFileSync(join(appendixTarget,name),'utf8'));
    const reviewed=curriculumFiles.includes(name)?reviewGrammarCurriculum(original,{locale}):
      reviewGrammarSearchIndex(original,{locale});
    assert.deepEqual(actual,reviewed,'Datos de consulta fuera de la edición autorizada: '+name);
    if(curriculumFiles.includes(name))for(const language of ['latin','griego'])
      assert.deepEqual(actual[language].units.map(unit=>[unit.number,unit.topics.map(t=>t.title)]),
        original[language].units.map(unit=>[unit.number,unit.topics.map(t=>t.title)]),
        'La revisión no puede cambiar la progresión de las unidades');
  }
  const coursePages=new Set(['index.html','curso.html','val/index.html','val/curso.html']);
  for(const page of pages){
    const original=readFileSync(join(appendixSource,page),'utf8');
    const locale=page.startsWith('val/')?'val':'es';
    const oled=original.replace(/(assets\/(?:theme\.js|style\.css|language-colors\.css)\?v=[a-zA-Z0-9-]+)(?=["'])/g,'$1-oled1');
    const expected=adaptSharedNavigationHtml(addReviewedGrammarResources(
      reviewGrammarHTML(oled,{locale}),{locale}),{moduleId:'gramatica',path:page});
    const actual=readFileSync(join(appendixTarget,page),'utf8');
    const script=page.startsWith('val/')
      ?'../assets/gramatica-offline.js':'assets/gramatica-offline.js';
    assert.ok(actual.includes('<script src="'+script+'" defer></script>'),
      'La página no registra la PWA de Appendix: '+page);
    // Reproducir la edición contextual y la navegación, sin permitir cambios
    // HTML arbitrarios al retirar únicamente el registro local de la PWA.
    const withoutOffline=actual.replace(
      /<script src="(?:\.\.\/)?assets\/gramatica-offline\.js" defer><\/script>/u,'');
    if(coursePages.has(page)){
      assert.ok(actual.includes('<option value="4">'),'Falta opción curricular en '+page);
      assert.ok(actual.includes('curso=4&amp;unidad=1')||page.endsWith('curso.html'),
        'Falta el enlace directo a 4.º: '+page);
      // El selector de 4.º precede a esta revisión: restaurarlo permite
      // comparar el resto con las mismas transformaciones puras.
      const withoutOption=withoutOffline.replace(/<option value="4">[^<]*<\/option>/u,'');
      const reverted=page.endsWith('index.html')?withoutOption.replace(
        /<p class="course-note"><a href="curso.html\?lengua=latin&amp;curso=4&amp;unidad=1">[^<]*<\/a><\/p>/u,''):withoutOption;
      assert.equal(reverted,expected,'HTML de Appendix sufrió cambios inesperados: '+page);
    }else assert.equal(withoutOffline,expected,'HTML de Appendix: '+page);
  }
  for(const file of ['index.html','curso.html','val/index.html','val/curso.html','assets/curriculum.json','val/curriculum.json'])
    assert.ok(existsSync(join(out,'apps/gramatica',file)),file);
});
test('Evolutio conserva el banco y el motor; ajusta dificultad solo en copia y mantiene SW aislado',()=>{
  const source=join(root,'vendor/evolutio'),target=join(out,'apps/evolucion-fonetica');
  const adapted=['index.html','sw.js','src/app.mjs','src/difficulty.mjs','data/difficulty.json','data/pilot.json','style.css'];
  compareApp(source,target,adapted,['src/result-difficulty.mjs','src/practice-eligibility.mjs',
    'schola-navigation.js','schola-navigation.css',...MODULE_GLASS_FILES]);
  for(const file of adapted)assert.notEqual(hash(join(source,file)),hash(join(target,file)),'Adaptación no aplicada: '+file);
  for(const file of ['src/engine.mjs','src/rules.mjs','src/latin.mjs','manifest.webmanifest'])
    assert.equal(hash(join(source,file)),hash(join(target,file)),'Original alterado: '+file);
  const originalBank=JSON.parse(readFileSync(join(source,'data/pilot.json'),'utf8'));
  const integratedBank=JSON.parse(readFileSync(join(target,'data/pilot.json'),'utf8'));
  assert.equal(originalBank.words.length,522);
  assert.equal(integratedBank.words.length,622);
  assert.deepEqual(integratedBank.words.slice(0,522),correctCastilianSourceWords(originalBank.words),'Cambios no autorizados en las fichas integradas');
  assert.equal(new Set(integratedBank.words.map(w=>w.id)).size,622);
  const sw=readFileSync(join(target,'sw.js'),'utf8');
  assert.match(sw,/const CACHE_PREFIX='schola-evolutio-';/);
  assert.match(sw,/keys\.filter\(key=>key\.startsWith\(CACHE_PREFIX\)&&key!==VERSION\)/);
  assert.match(sw,/src\/result-difficulty\.mjs/);
  assert.match(sw,/lote100-v7/);
  const original=JSON.parse(readFileSync(join(source,'data/difficulty.json'),'utf8'));
  const reclassified=JSON.parse(readFileSync(join(target,'data/difficulty.json'),'utf8'));
  assert.equal(original.method,'criterio-didactico-v1');
  assert.equal(reclassified.method,'criterio-deducibilidad-v3');
  assert.deepEqual(Object.keys(reclassified.assignments).slice(0,522),Object.keys(original.assignments));
  assert.equal(Object.keys(reclassified.assignments).length,622);
  assert.ok(Object.keys(reclassified.assignments).some(id=>original.assignments[id].level!==reclassified.assignments[id].level));
});
test('Etymologicon se construye con su pantalla, corrector y banco ampliado y cerrado, sin publicar material docente interno',()=>{
  const dir=join(out,'apps/etymologicon');
  for(const file of ['index.html','practicar.html','portada.css','portada.mjs','style.css','app.mjs','study.mjs','activities-ui.mjs','quiz.mjs','quiz-ui.mjs','decomposition.mjs','decomposition-ui.mjs','greek-keyboard.mjs','corrector/write-two.mjs','data/gr1.json',
    'estudio.html','estudio.mjs','study-update.mjs','estudio.css','data/gr1-study.json',
    'manifest.webmanifest','sw.js','icons/icon.svg','icons/icon-192.png','icons/icon-512.png',
    'icons/icon-maskable-512.png','icons/apple-touch-icon.png'])
    assert.ok(existsSync(join(dir,file)),'Archivo faltante: '+file);
  const learner=JSON.parse(readFileSync(join(dir,'data/gr1.json'),'utf8'));
  assert.equal(learner.schema,'etymologicon-audited-catalog/v1');
  assert.equal(learner.course,'gr1');
  assert.equal(learner.etymons.length,111);
  assert.ok(learner.extension&&learner.extension.newDerivatives>=100);
  assert.equal(learner.etymons.filter(x=>x.editorialStatus==='approved_for_documented_derivatives').length,108);
  assert.ok(!('editorialDecisions' in learner));
  assert.ok(!('definitions' in learner.derivatives[0]));
  const study=JSON.parse(readFileSync(join(dir,'data/gr1-study.json'),'utf8'));
  assert.equal(study.schema,'etymologicon-study-catalog/v1');
  assert.equal(study.words.length,487);
  assert.equal(study.words.length,201+learner.extension.newDerivatives);
  assert.equal(learner.derivatives.length,484);
  for(const form of ['neumonía','neumología']){
    const word=study.words.find(w=>w.form===form);
    assert.ok(word?.admission.practiceEligible,form);
    assert.ok(learner.relations.some(rel=>rel.etymonId==='grc:πνευμα'&&rel.derivativeId===word.id),form);
  }
  assert.deepEqual(learner.derivatives.map(d=>d.id),
    study.words.filter(w=>w.admission.practiceEligible).map(w=>w.id));
  assert.equal(learner.relations.length,study.words.filter(w=>w.admission.practiceEligible)
    .reduce((total,word)=>total+word.etymonIds.length,0));
  assert.equal(study.etymons.length,111);
  assert.ok(study.words.every(w=>w.definition&&w.components?.length&&w.dleUrl));
  assert.ok(study.words.find(w=>w.form==='filosofía').components.length>=2);
  assert.ok(!('source' in learner.etymons[0]));
  assert.ok(!JSON.stringify(learner).includes('originalWorkbook'));
  const html=readFileSync(join(dir,'index.html'),'utf8');
  assert.match(html,/href="\.\/practicar\.html"/);
  assert.match(html,/href="\.\/estudio\.html"/);
  const practiceHtml=readFileSync(join(dir,'practicar.html'),'utf8');
  assert.ok(practiceHtml.includes('id="answer-1"'));
  assert.ok(practiceHtml.includes('id="answer-2"'));
  assert.ok(practiceHtml.includes('id="result-total"'));
  assert.ok(practiceHtml.includes('id="unit-select"'));
});
test('el portal ofrece dos tipos de navegación y no expone el generador',()=>{
  const html=readFileSync(join(out,'index.html'),'utf8');
  for(const name of ['Por lengua','Por herramienta','Latín I','Latín II','Griego I','Griego II','Evolución fonética','Abrir Evolutio','Etymologicon','Profesorado'])
    assert.ok(html.includes(name),name);
  assert.ok(!/href=["'][^"']*(GeneradorExamenes|apps\/examenes)/i.test(html));
  assert.ok(!html.includes('serviceWorker.register('));
});
test('enlaces y recursos del portal apuntan a ficheros presentes en el artefacto',()=>{
  const html=readFileSync(join(out,'index.html'),'utf8');
  const matches=[...html.matchAll(/\b(?:href|src)="([^"]+)"/g)];
  for(const [,value] of matches){
    if(value.startsWith('#')||/^[a-z]+:\/\//i.test(value))continue;
    const url=new URL(value,'http://localhost/');
    const target=resolve(out,decodeURIComponent(url.pathname.slice(1)));
    assert.ok(target.startsWith(out+sep)||target===out,'Fuera de directorio: '+value);
    const final=existsSync(target)&&statSync(target).isDirectory()?join(target,'index.html'):target;
    assert.ok(existsSync(final),'No existe recurso '+value);
  }
});
