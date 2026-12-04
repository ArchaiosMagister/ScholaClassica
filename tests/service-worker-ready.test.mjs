import test from 'node:test';
import assert from 'node:assert/strict';
import {runInNewContext} from 'node:vm';
import {waitForActiveRegistration} from './service-worker-ready.mjs';

const root='https://example.test/ScholaClassica/';
const scope=root+'apps/gramatica/';
const worker=state=>({state,scriptURL:scope+'sw.js'});
function pageFor(serviceWorker){
 return {
  url:()=>scope+'griego-sintaxis.html',
  evaluate:probe=>runInNewContext('('+probe.toString()+')()',{
   navigator:{serviceWorker}
  })
 };
}

test('la espera resuelve las consultas asíncronas y exige activated en el ámbito solicitado',async()=>{
 let queries=0;
 const page=pageFor({
  controller:{state:'activated',scriptURL:root+'sw.js'},
  async getRegistrations(){
   const query=++queries;
   await new Promise(resolve=>setTimeout(resolve,10));
   return [
    {scope:root,active:{state:'activated',scriptURL:root+'sw.js'}},
    {scope,active:query===1?null:worker(query===2?'activating':'activated')}
   ];
  }
 });
 const result=await waitForActiveRegistration(page,scope,{timeout:5000,pollInterval:1});
 assert.equal(queries,3,'Ni una promesa ni un worker de otro ámbito deben dar la espera por resuelta');
 assert.equal(result.scope,scope);
 assert.equal(result.active.state,'activated');
});

test('una consulta que no responde respeta el plazo e informa del último estado y controlador',async()=>{
 let queries=0;
 const page=pageFor({
  controller:{state:'activated',scriptURL:root+'sw.js'},
  async getRegistrations(){
   if(++queries>1)return new Promise(()=>{});
   return [{scope,active:worker('activating'),waiting:worker('installed')}];
  }
 });
 await assert.rejects(waitForActiveRegistration(page,scope,{timeout:100,pollInterval:1}),error=>{
  assert.match(error.message,/tras 100 ms/);
  assert.ok(error.message.includes(scope));
  assert.ok(error.message.includes(page.url()));
  assert.match(error.message,/"state":"activating"/);
  assert.match(error.message,/"state":"installed"/);
  assert.ok(error.message.includes('"controller":{"state":"activated","scriptURL":"'+root+'sw.js"}'));
  return true;
 });
});
