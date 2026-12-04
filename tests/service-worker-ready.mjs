// El sondeo se realiza desde Node: cada consulta asíncrona del navegador debe
// resolverse antes de decidir si existe un worker activado en el ámbito exacto.
export async function waitForActiveRegistration(page,expectedScope,{timeout=18000,pollInterval=100}={}){
 const deadline=Date.now()+timeout;
 const expired=Symbol('deadline');
 let last=null;
 while(Date.now()<deadline){
  let timer;
  let snapshot;
  try{
   snapshot=await Promise.race([
    page.evaluate(async()=>{
     const worker=value=>value?{state:value.state,scriptURL:value.scriptURL}:null;
     const registrations=await navigator.serviceWorker.getRegistrations();
     return {
      registrations:registrations.map(reg=>({scope:reg.scope,
       active:worker(reg.active),waiting:worker(reg.waiting),installing:worker(reg.installing)})),
      controller:worker(navigator.serviceWorker.controller)
     };
    }),
    new Promise(resolve=>{timer=setTimeout(()=>resolve(expired),Math.max(0,deadline-Date.now()));})
   ]);
  }finally{clearTimeout(timer);}
  if(snapshot===expired)break;
  last=snapshot;
  const registration=last.registrations.find(reg=>reg.scope===expectedScope&&reg.active?.state==='activated');
  if(registration)return registration;
  const remaining=deadline-Date.now();
  if(remaining>0)await new Promise(resolve=>setTimeout(resolve,Math.min(pollInterval,remaining)));
 }
 throw Error('No hay un service worker activated en '+expectedScope+' tras '+timeout+' ms. '+
  'Página: '+page.url()+'. Último estado: '+JSON.stringify(last));
}
