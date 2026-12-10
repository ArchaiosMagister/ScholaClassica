import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
const source=readFileSync(new URL('../public/portal/glass/surface.js',import.meta.url),'utf8').replaceAll('export function ','function ');

// Exercise the actual adapter with a minimal DOM/engine double, separately
// from the browser integration that uses the original WebGL renderer.
function fixture({position='static',kind='filters'}={}){
 const callbacks={};
 const root={dataset:{theme:'light'}},canvas={dataset:{},style:{removeProperty(key){delete this[key];}},
  getContext:()=>({}),setAttribute(){},remove(){this.removed=true;}};
 const rect={left:20,top:50,right:220,bottom:94,width:200,height:44};
 const parent={};
 const options=[{getBoundingClientRect:()=>({...rect,right:110,width:90})},
  {getBoundingClientRect:()=>({...rect,left:130,width:90})}];
 const document={documentElement:root,body:parent,createElement:()=>canvas};
 let selected=[options[0]],view;
 const host={ownerDocument:document,parentElement:parent,dataset:{},offsetWidth:200,offsetHeight:44,clientLeft:0,clientTop:0,
  style:{removeProperty(){}},prepend(){},querySelectorAll:()=>selected,
  getBoundingClientRect:()=>rect,addEventListener(){},matches:()=>false};
 class Observer{
  constructor(fn,type){callbacks[type]=fn;}
  observe(){}disconnect(){}
 }
 const engine={resolveColor:()=>[1,1,1,1],wake(){},add(v){view=v;},remove(v){assert.equal(v,view);view=null;}};
 const api={stepSpring:()=>false,SPRINGS:{},clamp:(v,a=0,b=1)=>Math.max(a,Math.min(b,v)),
  lerp:(a,b,t)=>a+(b-a)*t,smooth:()=>0,DESIGN_HEIGHT:48,surfaceColorOf:()=>'',rgbCss:()=>''};
 const snapshot={drawDom(){},drawAround(){}};
 const context={document,window:{devicePixelRatio:1,addEventListener(){}},
  ResizeObserver:class extends Observer{constructor(fn){super(fn,'resize');}},
  IntersectionObserver:class extends Observer{constructor(fn){super(fn,'intersection');}},
  MutationObserver:class extends Observer{constructor(fn){super(fn,'mutation');}},
  AbortController,innerWidth:390,innerHeight:844,scrollY:0,
  getComputedStyle:()=>({position,borderTopLeftRadius:'24px',getPropertyValue:()=>''})};
 const mount=runInNewContext(source+'\nmountGlassSurface',context);
 const record=mount(host,kind,engine,api,snapshot);
 return {host,canvas,record,options,select(items){selected=items;callbacks.mutation();},
  render(){const shape=view.lens(true);if(shape)view.drawn();return shape;}};
}

test('la lente solo representa una opción realmente seleccionada y vuelve al recuperar una selección única',()=>{
 const f=fixture();
 assert.ok(f.render());assert.equal(f.host.dataset.scholaOpticsReady,'tabs');
 for(const choices of [[],f.options]){
  f.select(choices);
  assert.equal(f.render(),null);
  assert.equal(f.host.dataset.scholaOpticsReady,undefined);
  assert.equal(f.canvas.style.visibility,'hidden');
 }
 f.select([f.options[1]]);
 const shape=f.render();
 assert.ok(shape);
 assert.equal(f.host.dataset.scholaOpticsReady,'tabs');
 assert.equal(f.canvas.style.visibility,undefined);
 f.record.dispose();
 assert.equal(f.host.dataset.scholaOpticsHost,undefined);
 assert.equal(f.canvas.removed,true);
});

test('la superficie no sobrescribe la posición de un host sticky, fixed o absolute',()=>{
 for(const position of ['static','sticky','fixed','absolute','relative']){
  const f=fixture({position,kind:'navigation'});
  assert.equal(Object.hasOwn(f.host.dataset,'scholaPositionStatic'),position==='static');
  assert.ok(f.render());
  f.record.dispose();
  assert.equal(Object.hasOwn(f.host.dataset,'scholaPositionStatic'),false);
 }
});
