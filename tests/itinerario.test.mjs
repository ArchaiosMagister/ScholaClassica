import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,existsSync,statSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import {resolve,join,sep} from 'node:path';
const root=resolve(import.meta.dirname,'..'),out=join(root,'dist');
const portal=readFileSync(join(out,'index.html'),'utf8');
const app=readFileSync(join(out,'app.js'),'utf8');
test('el portal presenta selección contextual para los cursos disponibles',()=>{
  for(const id of ['lat4','lat1','lat2','gr1','gr2']){
    assert.match(portal,new RegExp('<option value="'+id+'">'));
    assert.match(app,new RegExp('\\b'+id+':\\['));
  }
  assert.match(portal,/id="study-course"/);
  assert.match(portal,/href="apps\/etymologicon\/estudio\.html">Etymologicon · derivados/);
  assert.match(portal,/href="apps\/etymologicon\/practicar\.html">Practicar etimología griega/);
  assert.match(app,/id:'etymologicon'[^\n]+href:'apps\/etymologicon\/index\.html'/);
  assert.match(portal,/id="study-resume"/);
  assert.match(app,/PATH_STORAGE_KEY='scholaclassica-itinerario-v1'/);
  assert.match(app,/localStorage/);
  assert.ok(!app.includes('innerHTML'));
});
test('los accesos contextuales apuntan exclusivamente a recursos integrados que existen',()=>{
  const links=[...app.matchAll(/href:'(apps\/[^']+)'/g)].map(([,url])=>url);
  assert.equal(links.length,22);
  assert.equal(links.filter(x=>x==='apps/latinismos/index.html').length,2);
  assert.ok(links.includes('apps/modificacion-preverbial/index.html'));
  assert.ok(links.includes('apps/modificacion-preverbial/index.html?subject=lat1'));
  for(const href of links){
    assert.ok(!/GeneradorExamenes|apps\/examenes/i.test(href));
    const parsed=new URL(href,'https://local.test/');
    const target=resolve(out,decodeURIComponent(parsed.pathname.slice(1)));
    assert.ok(target.startsWith(out+sep),href);
    assert.ok(existsSync(target)&&statSync(target).isFile(),href);
  }
  const catalog=app.slice(app.indexOf('const STUDY_CATALOG='),app.indexOf('const PATH_STORAGE_KEY='));
  assert.match(catalog,/gr2:\[\s*\{id:'gramatica'/);
  assert.ok(!/gr2:[\s\S]*etymologicon/.test(catalog.split(/gr2:\[/)[1]||''));
});

test('La portada conserva destinos integrados sin enlazar las webs retiradas',()=>{
 assert.match(portal,/id="enlaces-historicos"/);
 for(const [oldPath,newPath] of [
  ['/Appendix-grammaticae/','apps/gramatica/index.html'],
  ['/EvolucionFonetica/','apps/evolucion-fonetica/index.html'],
  ['/VocabulaLatinaGraecaque/','apps/vocabulario/index.html?subject=lat1'],
  ['/VocabulaLatinaGraecaque/gramatica.html','apps/repaso-gramatica/index.html?subject=lat1']
 ]){
  assert.ok(!portal.includes('href="https://archaiosmagister.github.io'+oldPath),
   'Enlace a sitio retirado '+oldPath);
  assert.ok(portal.includes('href="'+newPath.replaceAll('&','&amp;')+'"'),
   'Falta la ruta integrada '+newPath);
 }
 assert.match(portal,/sitios antiguos se han retirado/);
 assert.match(portal,/instalación antigua que todavía funciona sin conexión/);
 assert.match(portal,/práctica de morfología/);
 assert.match(portal,/Etymologicon/);
 assert.match(portal,/Conservar mi progreso/);
});

test('Latinismos solo está en los itinerarios de Bachillerato latino',()=>{
 const catalog=app.slice(app.indexOf('const STUDY_CATALOG='),app.indexOf('const PATH_STORAGE_KEY='));
 for(const id of ['lat4','lat1','lat2','gr1','gr2']){
  const block=catalog.split(id+':[')[1].split(']')[0];
  assert.equal(block.includes("id:'latinismos'"),['lat1','lat2'].includes(id),id);
 }
});


test('Syntaxis se ofrece únicamente en Latín I y Griego I, con ámbito externo propio',()=>{
 const catalog=app.slice(app.indexOf('const STUDY_CATALOG='),app.indexOf('const PATH_STORAGE_KEY='));
 for(const id of ['lat4','lat1','lat2','gr1','gr2']){
  const block=catalog.split(id+':[')[1].split(']')[0];
  assert.equal(block.includes("id:'syntaxis'"),['lat1','gr1'].includes(id),id);
  if(['lat1','gr1'].includes(id))assert.ok(block.includes("href:'https://archaiosmagister.github.io/Syntaxis/?course="+(id==='lat1'?'la':'grc')+"',external:true"));
 }
 for(const course of ['la','grc'])assert.ok(portal.includes('href="https://archaiosmagister.github.io/Syntaxis/?course='+course+'" target="_blank" rel="noopener noreferrer"'));
 assert.match(portal,/data-quick-tool="syntaxis"/);
 assert.match(portal,/<h3>Syntaxis<\/h3>/);
});

test('el itinerario recupera el último acceso al regresar y no sobrescribe la otra asignatura',()=>{
 const source=app.slice(app.indexOf('const STUDY_CATALOG='),app.indexOf('// Service worker SOLO'));
 const key='scholaclassica-itinerario-v1',listeners={},selectEvents={};
 const store=new Map([[key,JSON.stringify({course:'lat1',last:{lat1:'gramatica',lat2:'modificacion-preverbial'}})]]);
 const make=()=>({children:[],dataset:{},hidden:false,textContent:'',append(child){this.children.push(child);},
  replaceChildren(){this.children=[];},setAttribute(){},addEventListener(){}});
 const subject={value:'',get selectedOptions(){return [{textContent:this.value}];},
  addEventListener(type,fn){selectEvents[type]=fn;}};
 const results=make(),area=make(),resume=make();
 const document={
  documentElement:{dataset:{}},querySelectorAll:()=>[],addEventListener(){},
  getElementById(id){return {'study-course':subject,'study-path-results':results,'study-resume-area':area,'study-resume':resume}[id];},
  createElement:make
 };
 const window={location:{href:'https://example.test/ScholaClassica/?subject=lat2#itinerario'},
  addEventListener(type,fn){listeners[type]=fn;}};
 const localStorage={getItem:k=>store.get(k)??null,setItem:(k,v)=>store.set(k,v)};
 runInNewContext(source,{document,window,localStorage,URL});
 assert.equal(subject.value,'lat2');
 assert.equal(document.documentElement.dataset.portalItineraryReady,'true');
 assert.equal(area.hidden,false);
 assert.match(resume.textContent,/Modificación preverbial/);
 store.set(key,JSON.stringify({course:'gr1',last:{lat1:'syntaxis',lat2:'modificacion-preverbial',gr1:'etymologicon'}}));
 listeners.pageshow({persisted:true});
 assert.equal(subject.value,'gr1');
 assert.match(resume.textContent,/Etymologicon/);
 subject.value='lat1';selectEvents.change();
 assert.match(resume.textContent,/Syntaxis/);
 assert.deepEqual(JSON.parse(store.get(key)).last,{lat1:'syntaxis',lat2:'modificacion-preverbial',gr1:'etymologicon'});
});
