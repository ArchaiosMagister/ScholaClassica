import {SEARCH_OPENING} from '../public/portal/glass/search-growth.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import {popupLayout} from '../public/portal/glass/course-popup.js';
import {TILE_SPRING} from '../public/portal/glass/help-accordion.js';
import {detailLayout} from '../public/portal/glass/detail-popover.js';
import {RESOURCE_LINKS,RESOURCE_ECHO_MS,MAX_RESOURCE_TAP_MS,allowsResourceEcho,resourceEchoBounds,resourceEchoFrames} from '../public/portal/glass/resource-touch.js';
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
test('los recursos de portada se mantienen separados de la óptica autónoma de los módulos',()=>{
 const html=read('index.html'),sw=read('sw.js'),css=read('schola-glass.css');
 assert.match(html,/id="portal-style"/);
 for(const path of ['schola-glass.js','schola-glass.css']){
  assert.ok(html.includes('./'+path));assert.ok(sw.includes("'./"+path+"'"));
  assert.ok(read(path).length>100);
 }
 assert.match(css,/html\[data-portal-style="glass"\] \.portal/);
 assert.doesNotMatch(read('apps/gramatica/index.html'),/schola-glass\.(?:js|css)|portal\/glass\/adapter/);
 assert.match(read('apps/gramatica/index.html'),/schola-glass\/client\.js/);
});

test('óptica original fijada y local, compilada como JS y fuera de las aplicaciones hijas',()=>{
 const lock=JSON.parse(read('portal/glass/upstream.json'));
 assert.equal(lock.revision,'bd3f6213581817b8f376e4183882c1b5e5683b1c');
 assert.equal(lock.license,'MIT');
 assert.match(read('portal/glass/LICENSE.txt'),/Bilal Abdullah/);
 const worker=read('sw.js'),html=read('index.html');
 for(const path of ['adapter.js','resource-touch.js','surface.js','search-growth.js','course-popup.js','touch-activation.js','help-accordion.js','button-group.js','detail-popover.js','engine.js','dom-snapshot.js','LICENSE.txt','upstream.json']){
   assert.ok(read('portal/glass/'+path).length>100,path);
   assert.ok(worker.includes("'./portal/glass/"+path+"'"),path);
 }
 assert.match(html,/src="\.\/portal\/glass\/adapter\.js"/);
 assert.match(read('portal/glass/engine.js'),/export function getGlassEngine/);
 assert.match(read('portal/glass/dom-snapshot.js'),/export function drawDom/);
 assert.match(read('portal/glass/surface.js'),/refract:lerp\(44,37,pc\)/);
 assert.match(read('portal/glass/adapter.js'),/mountGlassSurface\(host,kind/);
 assert.doesNotMatch(read('apps/gramatica/index.html'),/portal\/glass\/adapter/);
});

test('el menú líquido cabe en móvil, iPad y viewport desplazado; se abre hacia arriba si hace falta',()=>{
 for(const [width,height] of [[320,760],[390,844],[820,1180],[1180,820]]){
  for(const top of [50,height-70]){
   const w=Math.min(260,width-70),anchor={left:35,top,width:w,height:44,right:35+w,bottom:top+44};
   const result=popupLayout(anchor,{left:0,top:0,width,height},278);
   assert.ok(result);
   const {panel,box,above}=result;
   assert.ok(panel.left>=8&&panel.right<=width-8&&panel.top>=8&&panel.bottom<=height-8);
   assert.ok(box.left>=0&&box.top>=0&&box.left+box.width<=width&&box.top+box.height<=height);
   assert.equal(above,top>100);
  }
 }
 const shifted=popupLayout({left:110,top:240,width:220,height:44,right:330,bottom:284},
  {left:100,top:200,width:320,height:320},278);
 assert.ok(shifted&&shifted.panel.left>=108&&shifted.panel.right<=412&&shifted.panel.bottom<=512);
 assert.equal(popupLayout({left:0,top:0,width:100,height:44,right:100,bottom:44},
  {left:0,top:0,width:150,height:100},278),null);
});

test('GlassAccordion conserva los tres detalles nativos y el muelle tiles del original',()=>{
 const html=read('index.html');
 assert.equal([...html.matchAll(/class="portal-help-tile"/g)].length,3);
 assert.equal([...html.matchAll(/class="help-tile-answer"/g)].length,3);
 assert.match(html,/<details id="trasladar-progreso" class="install-help">\s*<summary>/);
 assert.match(html,/<details id="enlaces-historicos" class="install-help">\s*<summary>/);
 assert.equal(TILE_SPRING.omega,Math.sqrt(300));
 assert.equal(TILE_SPRING.zeta,20/(2*Math.sqrt(300)));
 assert.match(read('portal/glass/adapter.js'),/mountHelpTile\(detail,api\)/);
});

test('GlassPopover stays within the visual viewport, even with a long status message',()=>{
 for(const [width,height] of [[320,760],[390,844],[820,1180],[1180,820],[1280,900]]){
  for(const length of [140,320,height*2]){
   const anchor={left:width-140,top:height-100,width:110,height:44,right:width-30,bottom:height-56};
   const result=detailLayout(anchor,{left:0,top:0,width,height},length);
   assert.ok(result);
   const {panel,box}=result;
   assert.ok(panel.left>=8&&panel.right<=width-8&&panel.top>=8&&panel.bottom<=height-8);
   assert.ok(box.left>=0&&box.top>=0&&box.left+box.width<=width&&box.top+box.height<=height);
  }
 }
 assert.equal(detailLayout({left:0,top:0,right:44,bottom:44,width:44,height:44},{left:0,top:0,width:150,height:100},200),null);
 const shifted=detailLayout({left:200,top:350,right:300,bottom:394,width:100,height:44},
  {left:100,top:200,width:320,height:300},700);
 assert.ok(shifted&&shifted.panel.left>=108&&shifted.panel.right<=412&&shifted.panel.bottom<=492);
 const html=read('index.html');
 assert.match(html,/id="portal-detail-popover"[^>]+hidden/);
 assert.match(html,/id="portal-detail-panel"[^>]+role="dialog"/);
 assert.match(read('portal/glass/adapter.js'),/mountButtonGroup\(group\)/);
 assert.match(read('portal/glass/detail-popover.js'),/MORPH\.openSpeed/);
 assert.match(read('portal/notices.js'),/schola-detail-request/);
});

test('el toque no depende del click de compatibilidad ni de mutaciones incidentales',()=>{
 const source=read('portal/glass/touch-activation.js'),popup=read('portal/glass/course-popup.js');
 assert.match(source,/pointerup/);assert.match(source,/pointercancel/);
 assert.match(source,/stopImmediatePropagation/);
 assert.match(popup,/bindTouchActivation\(\{/);
 assert.match(popup,/value\.textContent!==next/);
 assert.match(popup,/optionSignature!==next/);
});

test('GlassSearch abre la lista con el muelle quick, conservando el diálogo nativo',()=>{
 assert.deepEqual(SEARCH_OPENING,{mass:1,stiffness:545,damping:47});
 const source=read('portal/glass/search-growth.js');
 assert.match(source,/engine\.drive/);
 assert.match(source,/stepSpring\(spring,goal,tune/);
 assert.match(read('portal/search.js'),/schola-search-open/);
 assert.match(read('portal/search.js'),/schola-search-rendered/);
 assert.match(read('index.html'),/<dialog id="portal-search-dialog"/);
});

test('eco táctil de accesos rápidos: alcance, dimensiones, duración y recursos offline',()=>{
 assert.equal(RESOURCE_LINKS,'.portal .resource-links > a[href]');
 assert.equal(RESOURCE_ECHO_MS,160);assert.equal(MAX_RESOURCE_TAP_MS,500);
 const node={matches:s=>s===RESOURCE_LINKS,closest:()=>null,querySelector:()=>null};
 assert.equal(allowsResourceEcho(node),true);
 assert.equal(allowsResourceEcho({...node,matches:()=>false}),false);
 assert.equal(allowsResourceEcho(null),false);
 for(const selector of ['[hidden]','[inert]','[aria-busy="true"]','[data-schola-optics-host]','[data-schola-optics-ready]','dialog']){
  assert.equal(allowsResourceEcho({...node,closest:s=>s.includes(selector)?{}:null}),false);
 }
 for(const selector of ['button','input','canvas','a[href]']){
  assert.equal(allowsResourceEcho({...node,querySelector:s=>s.includes(selector)?{}:null}),false);
 }
 for(const r of [{width:381,height:321.46875},{width:400,height:400},{width:760,height:200}])assert.equal(resourceEchoBounds(r),true);
 for(const r of [null,{width:0,height:50},{width:NaN,height:50},{width:761,height:100},{width:200,height:401},{width:401,height:400}])assert.equal(resourceEchoBounds(r),false);
 const frames=resourceEchoFrames();
 assert.deepEqual(frames.map(f=>f.offset),[0,.18,.50,1]);
 assert.ok(frames.every(f=>f.opacity>=0&&f.opacity<=.85));
 assert.deepEqual(frames.at(-1),{offset:1,opacity:0,transform:'none'});
 assert.match(read('schola-glass.css'),/\[data-portal-resource-clip\]\{[^}]*contain:paint;pointer-events:none/);
 assert.match(read('schola-glass.css'),/\[data-portal-resource-ring\]\{[^}]*opacity:0;transform-origin:center;pointer-events:none/);
 assert.ok(read('sw.js').includes("'./portal/glass/resource-touch.js'"));
});
