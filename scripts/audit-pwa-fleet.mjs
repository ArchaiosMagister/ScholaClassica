// Auditoría de la flota PWA. No modifica sitios ni almacenamiento.
// node scripts/audit-pwa-fleet.mjs              (sitios publicados)
// node scripts/audit-pwa-fleet.mjs --workspace /ruta/a/repos (fuentes locales)
// node scripts/audit-pwa-fleet.mjs --self-test
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';

const origin='https://archaiosmagister.github.io';
const registry=[
 ['GeneradorExamenes','manifest.webmanifest','manifest.webmanifest'],
 ['ValentiaEpigraphica','manifest.webmanifest','manifest.webmanifest'],
 ['Palabra-del-dia','manifest.webmanifest','manifest.webmanifest'],
 ['Palabra-del-dia','4eso/manifest.webmanifest','4eso/manifest.webmanifest'],
 ['ThesaurusScriptorumLatinorum','app/manifest.webmanifest','manifest.webmanifest'],
 ['ScholaClassica','public/manifest.webmanifest','manifest.webmanifest'],
 ['ScholaClassica','apps/etymologicon/manifest.webmanifest','apps/etymologicon/manifest.webmanifest'],
 ['examinator2','manifest.webmanifest','manifest.webmanifest'],
];
function identity(m, manifestURL) {
 const start=new URL(m.start_url,manifestURL);
 const scope=new URL(m.scope,manifestURL);
 const id=m.id===undefined?new URL(start):new URL(m.id,start.origin);
 id.hash='';
 const expected=new URL('./',manifestURL);
 assert.equal(start.origin,expected.origin,'Inicio en otro origen');
 assert.equal(scope.href,expected.href,'Ámbito inesperado');
 assert.ok(start.pathname.startsWith(scope.pathname),'Inicio fuera del ámbito');
 assert.equal(id.origin,expected.origin,'ID en otro origen');
 assert.equal(id.pathname,expected.pathname,'Identidad no coincide con la ruta canónica');
 assert.equal(id.search,'','Identidad dependiente de parámetros');
 return id.href;
}
function audit(entries) {
 const seen=new Map(),errors=[];
 for(const {url,manifest} of entries) {
   try {
     const id=identity(manifest,url);
     if(seen.has(id)) throw Error('Colisión con '+seen.get(id));
     seen.set(id,url);
   }catch(error){errors.push({url,error:error.message});}
 }
 return {checked:entries.length,unique:seen.size,errors};
}
if(process.argv.includes('--self-test')){
 const url=origin+'/ScholaClassica/manifest.webmanifest';
 const manifest={id:'/ScholaClassica/',start_url:'./',scope:'./'};
 assert.equal(audit([{url,manifest}]).errors.length,0);
 assert.equal(audit([{url,manifest:{...manifest,id:'./'}}]).errors.length,1);
 assert.equal(audit([{url,manifest:{...manifest,scope:'../'}}]).errors.length,1);
 assert.equal(audit([{url,manifest},{url,manifest}]).errors.length,1);
 assert.equal(audit([{url,manifest:{...manifest,start_url:'../examinator2/'}}]).errors.length,1);
 console.log('Autopruebas: 5/5');
}else{
 const args=process.argv.slice(2);
 if(args.length && (args.length!==2||args[0]!=='--workspace'))throw Error('Uso: --workspace /ruta/a/repos');
 const workspace=args[1];
 const entries=[],unavailable=[];
 for(const [repo,source,publicPath] of registry){
   const url=origin+'/'+repo+'/'+publicPath;
   try{
     let raw;
     if(workspace) raw=await readFile(resolve(workspace,repo,source),'utf8');
     else{
       const response=await fetch(url,{cache:'no-store',redirect:'error',signal:AbortSignal.timeout(15000)});
       if(!response.ok)throw Error('HTTP '+response.status);
       raw=await response.text();
     }
     entries.push({url,manifest:JSON.parse(raw)});
   }catch(error){unavailable.push({url,error:error.message});}
 }
 const result={mode:workspace?'sources':'published',expected:registry.length,...audit(entries),unavailable};
 console.log(JSON.stringify(result,null,2));
 if(result.errors.length||unavailable.length||result.checked!==registry.length)process.exitCode=1;
}
