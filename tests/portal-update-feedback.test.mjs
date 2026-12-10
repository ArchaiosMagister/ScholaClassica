import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {runInNewContext} from 'node:vm';
import {MessageChannel} from 'node:worker_threads';

const source=await readFile(new URL('../public/app.js',import.meta.url),'utf8');
const revision='1234567890abcdef1234';
const base='https://example.test/ScholaClassica/';
function storage(initial=[]){
 const data=new Map(initial);
 return {data,getItem:key=>data.get(key)??null,setItem:(key,value)=>data.set(key,String(value)),
  removeItem:key=>data.delete(key)};
}
function reply(port,value){port.postMessage(value);port.close();}

// Ejecuta la aplicación completa con los dos registros PWA de un navegador.
// Solo se simulan las respuestas de los workers: el aviso, el bloqueo y el
// reintento recorren el mismo manejador del botón que usa la portada.
async function portal({open=false,mismatch=false,pendingPortal=false}={}){
 const status={textContent:'',dataset:{}};
 let click;
 const button={disabled:false,dataset:{},addEventListener:(type,handler)=>{if(type==='click')click=handler;}};
 const progress=storage([['schola-test-update-progress','conservar'],
  ['latinismos-progress-v1','{"aciertos":7}']]);
 const session=storage();
 const calls={portalUpdates:0,confirm:0,reload:0,close:0,activation:[],messages:[]};
 const modules=[{id:'repaso-gramatica',revision},{id:'modificacion-preverbial',revision}];
 const registrations=new Map();
 const openModule={value:open};
 for(const module of modules){
  const active={state:'activated',postMessage:({type},ports)=>{
   calls.messages.push({id:module.id,type});
   reply(ports[0],mismatch&&module.id==='modificacion-preverbial'?'0'.repeat(20):revision);
  }};
  const reg={scope:base+'apps/'+module.id+'/',active,waiting:null,installing:null,update:async()=>{}};
  if(open&&module.id==='modificacion-preverbial'){
   reg.waiting={state:'installed',postMessage:({type},ports)=>{
    calls.messages.push({id:module.id,type});
    if(openModule.value){reply(ports[0],'busy');return;}
    reg.waiting=null;
    reply(ports[0],'ok');
   }};
  }
  registrations.set(module.id,reg);
 }
 const listeners=new Set();
 const portalWorker={state:'installed',
  addEventListener:(_type,listener)=>listeners.add(listener),
  removeEventListener:(_type,listener)=>listeners.delete(listener),
  postMessage:message=>{
   calls.activation.push(message.type);
   portalWorker.state='activated';
   for(const listener of listeners)listener();
  }
 };
 const portalRegistration={scope:base,waiting:pendingPortal?portalWorker:null,installing:null,
  addEventListener:()=>{},update:async()=>{calls.portalUpdates++;}};
 let acceptPortal=false;
 const location={href:base,origin:new URL(base).origin,reload:()=>{calls.reload++;}};
 runInNewContext(source,{
  document:{querySelectorAll:()=>[],addEventListener:()=>{},
   getElementById:id=>id==='portal-update'?button:id==='portal-pwa-status'?status:null},
  window:{location,isSecureContext:true,addEventListener:()=>{},
   confirm:()=>{calls.confirm++;return acceptPortal;},close:()=>{calls.close++;}},
  location,localStorage:progress,sessionStorage:session,URL,MessageChannel,setTimeout,clearTimeout,
  navigator:{onLine:true,serviceWorker:{register:async url=>{
   if(String(url)==='./sw.js')return portalRegistration;
   return registrations.get(new URL(url).pathname.split('/').at(-2));
  }}},
  fetch:async()=>({ok:true,json:async()=>({schema:1,modules})})
 },{filename:'public/app.js'});
 await new Promise(resolve=>setImmediate(resolve));
 return {status,button,progress,session,calls,registrations,portalWorker,click:()=>click(),
  closeModule:()=>{openModule.value=false;},acceptPortal:()=>{acceptPortal=true;}};
}

test('el módulo abierto se nombra, permanece pendiente y se actualiza al reintentar sin perder progreso',async()=>{
 const app=await portal({open:true});
 const originalProgress=[...app.progress.data];
 const pendingWorker=app.registrations.get('modificacion-preverbial').waiting;
 const first=app.click();
 assert.equal(app.button.disabled,true);
 assert.equal(app.button.dataset.updateState,'busy');
 assert.equal(app.status.dataset.feedback,'busy');
 await first;
 assert.equal(app.status.dataset.feedback,'error');
 const message=app.status.textContent;
 assert.match(message,/Módulos al día: 1\/2/);
 assert.match(message,/Quedan pendientes: Modificación preverbial/);
 assert.doesNotMatch(message,/modificacion-preverbial|repaso-gramatica/);
 assert.match(message,/Cuando termines de usar Modificación preverbial/);
 assert.match(message,/pestañas y ventanas/);
 assert.match(message,/aplicación instalada/);
 assert.match(message,/Mantén abierta esta portada/);
 assert.match(message,/pulsa «Actualizar ScholaClassica» de nuevo/);
 assert.match(message,/comprobación de la portada queda pendiente/);
 assert.equal(app.button.disabled,false);
 assert.equal(app.registrations.get('modificacion-preverbial').waiting,pendingWorker);
 assert.equal(app.calls.portalUpdates,0);
 assert.equal(app.calls.confirm,0);
 assert.equal(app.calls.close,0);
 assert.equal(app.calls.reload,0);
 assert.deepEqual([...app.progress.data],originalProgress);
 app.closeModule();
 await app.click();
 assert.match(app.status.textContent,/ScholaClassica y sus 2 módulos tienen la última versión disponible/);
 assert.equal(app.status.dataset.feedback,'success');
 assert.equal(app.button.dataset.updateState,'success');
 assert.equal(app.registrations.get('modificacion-preverbial').waiting,null);
 assert.equal(app.calls.portalUpdates,1);
 assert.equal(app.calls.messages.filter(message=>message.type==='SCHOLA_GLOBAL_ACTIVATE').length,2);
 assert.equal(app.button.disabled,false);
 assert.deepEqual([...app.progress.data],originalProgress);
});

test('un fallo de versión explica el módulo y el motivo sin pedir que se cierren sesiones',async()=>{
 const app=await portal({mismatch:true});
 await app.click();
 assert.match(app.status.textContent,/Modificación preverbial: La versión activa no coincide con la publicación/);
 assert.doesNotMatch(app.status.textContent,/cierra|pestañas|ventanas/);
 assert.match(app.status.textContent,/comprobación de la portada queda pendiente/);
 assert.equal(app.calls.portalUpdates,0);
 assert.equal(app.calls.close,0);
 assert.equal(app.button.disabled,false);
});

test('posponer la portada conserva el aviso y activar después sigue requiriendo confirmación',async()=>{
 const app=await portal({pendingPortal:true});
 const originalProgress=[...app.progress.data];
 await app.click();
 assert.match(app.status.textContent,/Módulos actualizados.*actualización de la portada está pendiente/);
 assert.equal(app.status.dataset.feedback,'pending');
 assert.equal(app.button.dataset.updateState,'pending');
 assert.match(app.status.textContent,/cuando puedas recargar esta portada/);
 assert.equal(app.calls.confirm,1);
 assert.deepEqual(app.calls.activation,[]);
 assert.equal(app.calls.reload,0);
 app.acceptPortal();
 await app.click();
 assert.equal(app.calls.confirm,2);
 assert.deepEqual(app.calls.activation,['SCHOLA_ACTIVATE_PORTAL_UPDATE']);
 assert.equal(app.calls.reload,1);
 assert.equal(app.calls.close,0);
 assert.match(app.session.getItem('schola-global-update-status'),/última versión disponible/);
 assert.deepEqual([...app.progress.data],originalProgress);
});
