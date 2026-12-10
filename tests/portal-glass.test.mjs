import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
const source=readFileSync(new URL('../public/schola-glass.js',import.meta.url),'utf8');
const read=path=>readFileSync(new URL('../dist/'+path,import.meta.url),'utf8');
function boot({stored,support=true,prefixed=false,broken=false,preferences={}}={}){
 const key='scholaclassica-estilo-portada-v1';
 const data=new Map([['scholaclassica-aspecto-v1','oled'],['student-progress','conservar']]);
 if(stored!==undefined)data.set(key,stored);
 const label={hidden:true},root={dataset:{theme:'oled'}},listeners={},media=new Map();
 const picker={value:'classic',closest:()=>label,addEventListener:(type,fn)=>listeners[type]=fn};
 const document={documentElement:root,getElementById:()=>picker,addEventListener:(type,fn)=>listeners[type]=fn};
 const window={CSS:{supports:name=>support&&(prefixed?name.startsWith('-webkit-'):name==='backdrop-filter')},
  localStorage:{getItem:k=>{if(broken)throw Error('disabled');return data.get(k)??null;},
   setItem:(k,v)=>{if(broken)throw Error('disabled');data.set(k,v);}},
  matchMedia:query=>{
   const m={matches:Boolean(preferences[query]),addEventListener:(_type,fn)=>m.change=fn};
   media.set(query,m);return m;
  }};
 runInNewContext(source,{window,document});
 listeners.DOMContentLoaded();
 return {root,picker,label,data,key,choose:value=>{picker.value=value;listeners.change();},
  changePreference:(query,value)=>{const m=media.get(query);m.matches=value;m.change();}};
}
test('ScholaGlass optativo, persistente e independiente del tema y el progreso',()=>{
 const app=boot();
 assert.equal(app.label.hidden,false);
 assert.equal(app.root.dataset.portalStyle,'classic');
 assert.equal(app.data.has(app.key),false);
 app.choose('glass');
 assert.equal(app.root.dataset.portalStyle,'glass');
 assert.equal(app.data.get(app.key),'glass');
 assert.equal(app.root.dataset.theme,'oled');
 assert.equal(app.data.get('scholaclassica-aspecto-v1'),'oled');
 assert.equal(app.data.get('student-progress'),'conservar');
 assert.equal(boot({stored:'glass'}).picker.value,'glass');
 app.choose('invalid');assert.equal(app.picker.value,'glass');
 app.choose('classic');assert.equal(app.root.dataset.portalStyle,'classic');
});
test('fallback por capacidades y preferencias, sin perder la elección guardada',()=>{
 assert.equal(boot({stored:'glass',support:false}).root.dataset.portalStyle,'classic');
 assert.equal(boot({stored:'glass',prefixed:true}).root.dataset.portalStyle,'glass');
 for(const query of ['(prefers-reduced-transparency: reduce)','(prefers-contrast: more)','(forced-colors: active)']){
  const app=boot({stored:'glass',preferences:{[query]:true}});
  assert.equal(app.root.dataset.portalStyle,'classic');assert.equal(app.picker.value,'glass');
  app.changePreference(query,false);assert.equal(app.root.dataset.portalStyle,'glass');
 }
 const auto=boot({stored:'auto'});
 auto.changePreference('(prefers-reduced-motion: reduce)',true);
 assert.equal(auto.root.dataset.portalStyle,'classic');
 auto.choose('glass');assert.equal(auto.root.dataset.portalStyle,'glass');
 assert.equal(boot({stored:'garbage'}).root.dataset.portalStyle,'classic');
 const blocked=boot({broken:true});blocked.choose('glass');
 assert.equal(blocked.root.dataset.portalStyle,'glass');
});
test('los recursos del piloto se compilan y se precachean únicamente en la portada',()=>{
 const html=read('index.html'),sw=read('sw.js'),css=read('schola-glass.css');
 assert.match(html,/id="portal-style"/);
 for(const path of ['schola-glass.js','schola-glass.css']){
  assert.ok(html.includes('./'+path));assert.ok(sw.includes("'./"+path+"'"));
  assert.ok(read(path).length>100);
 }
 assert.match(css,/html\[data-portal-style="glass"\] \.portal/);
 assert.doesNotMatch(read('apps/gramatica/index.html'),/schola-glass/);
});

test('óptica original fijada y local, compilada como JS y fuera de las aplicaciones hijas',()=>{
 const lock=JSON.parse(read('portal/glass/upstream.json'));
 assert.equal(lock.revision,'bd3f6213581817b8f376e4183882c1b5e5683b1c');
 assert.equal(lock.license,'MIT');
 assert.match(read('portal/glass/LICENSE.txt'),/Bilal Abdullah/);
 const worker=read('sw.js'),html=read('index.html');
 for(const path of ['adapter.js','engine.js','dom-snapshot.js','LICENSE.txt','upstream.json']){
   assert.ok(read('portal/glass/'+path).length>100,path);
   assert.ok(worker.includes("'./portal/glass/"+path+"'"),path);
 }
 assert.match(html,/src="\.\/portal\/glass\/adapter\.js"/);
 assert.match(read('portal/glass/engine.js'),/export function getGlassEngine/);
 assert.match(read('portal/glass/dom-snapshot.js'),/export function drawDom/);
 assert.match(read('portal/glass/adapter.js'),/refract:lerp\(44,37,pc\)/);
 assert.doesNotMatch(read('apps/gramatica/index.html'),/portal\/glass\/adapter/);
});
