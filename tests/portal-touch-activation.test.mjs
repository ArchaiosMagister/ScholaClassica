import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
const source=readFileSync(new URL('../public/portal/glass/touch-activation.js',import.meta.url),'utf8').replace('export function','function');
function fixture(){
 const trigger={},option={},outside={};
 let hit=trigger,now=100;
 const listeners=new Map(),calls=[];
 const document={addEventListener(type,fn){listeners.set(type,fn);},elementFromPoint(){return hit;}};
 const bind=runInNewContext(source+'\nbindTouchActivation',{document,performance:{now:()=>now}});
 bind({resolve:target=>target===trigger||target===option?target:null,activate:target=>calls.push(target)});
 function fire(type,attrs={}){
  const event={target:trigger,pointerType:'touch',pointerId:1,isPrimary:true,button:0,clientX:40,clientY:40,detail:1,
   prevented:false,stopped:false,preventDefault(){this.prevented=true;},stopImmediatePropagation(){this.stopped=true;},...attrs};
  listeners.get(type)?.(event);return event;
 }
 return {trigger,option,outside,calls,fire,hit:value=>{hit=value;},time:value=>{now=value;}};
}
test('touch: one activation; the retargeted compatibility click is swallowed',()=>{
 const f=fixture();
 f.fire('pointerdown');f.fire('pointerup');f.hit(f.option);
 const click=f.fire('click',{target:f.option});
 assert.deepEqual(f.calls,[f.trigger]);assert.equal(click.prevented,true);assert.equal(click.stopped,true);
 f.fire('pointerdown',{target:f.option,pointerId:2});f.fire('pointerup',{target:f.option,pointerId:2});
 assert.deepEqual(f.calls,[f.trigger,f.option]);
 assert.equal(f.fire('click',{target:f.option}).prevented,true);
});
test('touch: swipe, cancellation, changed hit target and secondary finger do not activate',()=>{
 const f=fixture();
 f.fire('pointerdown');f.fire('pointermove',{clientX:75});f.fire('pointerup',{clientX:40});
 f.fire('pointerdown');f.fire('pointercancel');f.fire('pointerup');
 f.fire('pointerdown');f.hit(f.outside);f.fire('pointerup');
 f.hit(f.trigger);f.fire('pointerdown',{isPrimary:false});f.fire('pointerup',{isPrimary:false});
 assert.equal(f.calls.length,0);
});
test('touch: never block keyboard, next mouse gesture, or an expired compatibility click',()=>{
 const f=fixture();f.fire('pointerdown');f.fire('pointerup');
 assert.equal(f.fire('click',{detail:0,pointerType:'',sourceCapabilities:null}).prevented,false);
 f.fire('pointerdown',{pointerType:'mouse'});f.fire('pointerup',{pointerType:'mouse'});
 assert.equal(f.fire('click',{pointerType:'mouse'}).prevented,false);
 f.fire('pointerdown');f.fire('pointerup');f.time(1000);
 assert.equal(f.fire('click').prevented,false);
 assert.equal(f.calls.length,2);
});
