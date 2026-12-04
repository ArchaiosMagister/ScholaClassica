import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,mkdir,readFile,writeFile,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join,resolve} from 'node:path';
import {adaptSharedNavigationHtml,buildSharedNavigation,SHARED_NAVIGATION_FILES} from '../scripts/build-shared-navigation.mjs';
import {normalizeSubject,grammarContext,validUnit,contextualHref,unitRange,
 initialTheme,saveSharedTheme,readStudyContext,saveStudyContext,
 SHARED_THEME_KEY,PORTAL_THEME_KEY,STUDY_CONTEXT_KEY} from '../scripts/shared-navigation-client.js';

const root=resolve(import.meta.dirname,'..');
function storage(initial={}){
 const values=new Map(Object.entries(initial)),writes=[];
 return {values,writes,getItem:key=>values.get(key)??null,setItem(key,value){values.set(key,value);writes.push(key)}};
}
const route=(href,extra={})=>contextualHref(href,{
 pageUrl:'https://example.test/ScholaClassica/apps/morfologia/index.html',
 portalUrl:'../../',moduleId:'morfologia',subject:'gr1',unit:5,...extra
});

test('return is a real local link on every module page, including Valencian chapters',async()=>{
 const paths=[
  ['gramatica','vendor/appendix/adjetivos.html','adjetivos.html'],
  ['gramatica','vendor/appendix/val/griego-participios.html','val/griego-participios.html'],
  ['vocabulario','vendor/vocabula/index.html','index.html'],
  ['evolucion-fonetica','vendor/evolutio/index.html','index.html'],
  ['morfologia','public/morfologia/index.html','index.html'],
  ['etymologicon','apps/etymologicon/estudio.html','estudio.html'],
  ['etymologicon','apps/etymologicon/practicar.html','practicar.html'],
  ['modificacion-preverbial','public/apps/modificacion-preverbial/index.html','index.html'],
  ['modificacion-preverbial','public/apps/modificacion-preverbial/estudio.html','estudio.html'],
  ['latinismos','public/apps/latinismos/index.html','index.html'],
  ['docente','public/docente/index.html','index.html']
 ];
 for(const [moduleId,source,path] of paths){
  const original=await readFile(join(root,source),'utf8');
  const html=adaptSharedNavigationHtml(original,{moduleId,path});
  const href=/class="schola-back" href="([^"]+)"/.exec(html)?.[1];
  const page='https://example.test/ScholaClassica/'+(moduleId==='docente'?'docente/':'apps/'+moduleId+'/')+path;
  assert.equal(new URL(href,page).href,'https://example.test/ScholaClassica/#itinerario',source);
  assert.match(html,path.startsWith('val/')?/Tornar a ScholaClassica/:/Volver a ScholaClassica/);
  const script=/src="([^"]+schola-navigation\.js)"/.exec(html)?.[1];
  assert.equal(new URL(script,page).pathname,'/ScholaClassica/'+(moduleId==='docente'?'docente/':'apps/'+moduleId+'/')+'schola-navigation.js');
  assert.throws(()=>adaptSharedNavigationHtml(html,{moduleId,path}),/duplicada/);
 }
});

test('separate teacher hosting uses an absolute portal link and local CSP-compatible resources',async()=>{
 const html=adaptSharedNavigationHtml(await readFile(join(root,'public/docente/index.html'),'utf8'),{
  moduleId:'docente',portalUrl:'https://archaiosmagister.github.io/ScholaClassica/'
 });
 assert.match(html,/class="schola-back" href="https:\/\/archaiosmagister\.github\.io\/ScholaClassica\/#itinerario"/);
 assert.match(html,/type="module" src="\.\/schola-navigation\.js"/);
 assert.doesNotMatch(html,/<script[^>]*data-schola-navigation[^>]*>\s*[^<\s]/);
 assert.throws(()=>adaptSharedNavigationHtml('<html><body><header></header></body></html>',{
  moduleId:'docente',portalUrl:'javascript:alert(1)'
 }),/no admitido/);
});

test('module resources are copied locally before offline inventories and no return is added to the portal',async()=>{
 const dir=await mkdtemp(join(tmpdir(),'schola-navigation-'));
 try{
  await mkdir(join(dir,'val'));
  const source='<html lang="es"><head></head><body><header>Gramática</header></body></html>';
  await writeFile(join(dir,'index.html'),source);
  await writeFile(join(dir,'val/index.html'),source.replace('lang="es"','lang="ca-valencia"'));
  const report=await buildSharedNavigation({root,destination:dir,moduleId:'gramatica'});
  assert.equal(report.pages,2);
  for(const name of SHARED_NAVIGATION_FILES)assert.ok((await readFile(join(dir,name))).length>100);
  const portal=adaptSharedNavigationHtml(source,{moduleId:'portal'});
  assert.match(portal,/data-schola-home="\.\/"/);
  assert.doesNotMatch(portal,/class="schola-back"/);
 }finally{await rm(dir,{recursive:true,force:true})}
});

test('course and unit survive local cross-tool navigation and a return from deep Valencian pages',()=>{
 assert.equal(route('../gramatica/index.html'),'../gramatica/curso.html?lengua=griego&curso=1&unidad=5');
 assert.equal(route('../gramatica/val/'),'../gramatica/val/curso.html?lengua=griego&curso=1&unidad=5');
 assert.equal(route('../vocabulario/index.html'),'../vocabulario/index.html?subject=gr1&unit=5');
 assert.equal(route('../../#itinerario'),'../../?subject=gr1&unit=5#itinerario');
 assert.equal(route('../../../#itinerario',{
  pageUrl:'https://example.test/ScholaClassica/apps/gramatica/val/curso.html',
  portalUrl:'../../../',moduleId:'gramatica',subject:'lat4',unit:7
 }),'../../../?subject=lat4&unit=7#itinerario');
 assert.equal(route('../gramatica/index.html',{subject:'lat2',unit:8}),
  '../gramatica/curso.html?lengua=latin&curso=2');
});

test('specific teacher links, unsupported courses, external destinations and local anchors stay intact',()=>{
 for(const href of ['#adjetivos','https://outside.test/apps/gramatica/','../gramatica/adjetivos.html',
  '../gramatica/curso.html?lengua=latin&curso=1&unidad=2',
  '../morfologia/index.html?subject=lat4&unit=3','../latinismos/index.html','../../docente/index.html',
  'javascript:alert(1)','../../../OtherSite/apps/gramatica/','../__proto__/index.html'])
  assert.equal(route(href),href);
 const specific='../morfologia/index.html?subject=gr1&unit=3&kind=adjetivo';
 assert.equal(route(specific),specific);
 assert.equal(route('../vocabulario/index.html',{subject:'gr2'}),'../vocabulario/index.html');
 assert.equal(route('./estudio.html?subject=lat1&unit=3&family=duco',{
  moduleId:'modificacion-preverbial',subject:'lat1',unit:8,
  pageUrl:'https://example.test/ScholaClassica/apps/modificacion-preverbial/'
 }),'./estudio.html?subject=lat1&unit=3&family=duco');
 assert.equal(route('./estudio.html',{
  moduleId:'etymologicon',subject:'gr1',unit:null,
  pageUrl:'https://example.test/ScholaClassica/apps/etymologicon/'
 }),'./estudio.html');
});

test('only generic portal itinerary links resume the remembered grammar unit',()=>{
 const href='apps/gramatica/curso.html?lengua=latin&curso=1&unidad=1';
 const options={pageUrl:'https://example.test/ScholaClassica/',portalUrl:'./',moduleId:'portal',subject:'lat1',unit:6};
 assert.equal(contextualHref(href,options),href);
 assert.equal(contextualHref(href,{...options,portalDefault:true}),
  'apps/gramatica/curso.html?lengua=latin&curso=1&unidad=6');
 assert.equal(contextualHref(href,{...options,subject:'gr1',portalDefault:true}),href);
});

test('unit mapping excludes ambiguous named blocks and never invents units for second year',()=>{
 assert.deepEqual(unitRange('UD 1–4'),{from:1,to:4});
 assert.deepEqual(unitRange('UD5'),{from:5,to:5});
 for(const value of ['Básicas','UD 4–1','UD 0','UD 3 y 7','Núcleo frecuente','UD 99'])assert.equal(unitRange(value),null);
 assert.equal(validUnit('lat4',9),null);assert.equal(validUnit('lat1',10),10);
 assert.equal(validUnit('gr1',14),14);assert.equal(validUnit('lat2',1),null);
 assert.equal(normalizeSubject('constructor'),null);assert.equal(normalizeSubject('__proto__'),null);
 assert.deepEqual(grammarContext('griego','2',5),{subject:'gr2',unit:null});
 assert.deepEqual(grammarContext('latin','4',8),{subject:'lat4',unit:8});
 assert.deepEqual(grammarContext('latin','__proto__',8),{subject:null,unit:null});
});

test('existing local themes are respected until an explicit new choice enables sharing',()=>{
 const s=storage({[PORTAL_THEME_KEY]:'dark','appendix-color-mode':'light',
  'scholaclassica-etymologicon-theme-v1':'auto','classics-progress-v1':'answers-untouched'});
 assert.equal(initialTheme(s,'gramatica'),'light');
 assert.equal(initialTheme(s,'etymologicon'),'system');
 assert.equal(initialTheme(s,'morfologia'),'dark');
 assert.deepEqual(s.writes,[],'Visiting a module must not overwrite a saved preference');
 saveSharedTheme(s,'oled');
 for(const id of ['portal','gramatica','etymologicon','vocabulario','evolucion-fonetica'])
  assert.equal(initialTheme(s,id),'oled');
 assert.equal(s.getItem('appendix-color-mode'),'light','Legacy preference is not erased');
 assert.equal(s.getItem('classics-progress-v1'),'answers-untouched');
 assert.deepEqual([...new Set(s.writes)].sort(),[PORTAL_THEME_KEY,SHARED_THEME_KEY].sort());
});

test('storage failures and corrupted preferences do not stop navigation or theme selection',()=>{
 const broken={getItem(){throw Error('disabled')},setItem(){throw Error('disabled')}};
 assert.equal(initialTheme(broken,'gramatica'),'system');
 assert.equal(saveSharedTheme(broken,'dark'),false);
 assert.deepEqual(readStudyContext(broken),{subject:null,units:{}});
 assert.doesNotThrow(()=>saveStudyContext(broken,{subject:'lat1',unit:4},'morfologia'));
 const s=storage({[SHARED_THEME_KEY]:'not-json',[PORTAL_THEME_KEY]:'oled'});
 assert.equal(initialTheme(s,'portal'),'oled');
 assert.equal(saveSharedTheme(s,'invalid'),false);
});

test('return memory only stores course, unit and tool, retaining existing histories and progress',()=>{
 const original={course:'lat1',last:{lat1:'vocabulario',gr1:'etymologicon'}};
 const s=storage({'scholaclassica-itinerario-v1':JSON.stringify(original),
  'classics-grammar-v1':'answers','appendix-selection':'original-selection'});
 saveStudyContext(s,{subject:'gr1',unit:6},'morfologia');
 assert.deepEqual(JSON.parse(s.getItem('scholaclassica-itinerario-v1')),
  {course:'gr1',last:{lat1:'vocabulario',gr1:'morfologia'}});
 assert.deepEqual(readStudyContext(s),{subject:'gr1',units:{gr1:6}});
 saveStudyContext(s,{subject:'lat1',unit:4},'portal');
 assert.deepEqual(readStudyContext(s),{subject:'lat1',units:{lat1:4,gr1:6}});
 assert.equal(s.getItem('classics-grammar-v1'),'answers');
 assert.equal(s.getItem('appendix-selection'),'original-selection');
 assert.deepEqual([...new Set(s.writes)].sort(),[STUDY_CONTEXT_KEY,'scholaclassica-itinerario-v1'].sort());
});
