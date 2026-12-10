// Prepara los ocho manifiestos de prueba sin descargar repositorios hermanos.
import assert from 'node:assert/strict';
import {readFile,mkdir,writeFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {join,dirname,resolve,sep} from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';
const root=fileURLToPath(new URL('../',import.meta.url));
const snapshot=join(root,'config','pwa-fleet-snapshot');
const expected=[
 'GeneradorExamenes/manifest.webmanifest',
 'ValentiaEpigraphica/manifest.webmanifest',
 'Palabra-del-dia/manifest.webmanifest',
 'Palabra-del-dia/4eso/manifest.webmanifest',
 'ThesaurusScriptorumLatinorum/app/manifest.webmanifest',
 'examinator2/manifest.webmanifest'
];
export async function prepareFleet(output){
 const dest=resolve(output);
 assert.ok(dest!==root&& !dest.startsWith(root+sep),'Usar directorio temporal fuera de las fuentes');
 const lock=JSON.parse(await readFile(join(snapshot,'lock.json'),'utf8'));
 assert.equal(lock.schema,1);
 assert.deepEqual(lock.entries.map(x=>x.name+'/'+x.path),expected);
 const rows=[];
 for(const x of lock.entries){
  assert.match(x.commit,/^[a-f0-9]{40}$/);
  assert.match(x.sha,/^[a-f0-9]{40}$/);
  const rel=x.name+'/'+x.path;
  const bytes=await readFile(join(snapshot,rel));
  assert.equal(createHash('sha1').update('blob '+bytes.length+'\0').update(bytes).digest('hex'),x.sha,'Huella de manifiesto '+rel);
  JSON.parse(bytes.toString('utf8'));
  rows.push([rel,bytes]);
 }
 for(const path of ['public/manifest.webmanifest','apps/etymologicon/manifest.webmanifest']){
  const bytes=await readFile(join(root,path));
  JSON.parse(bytes.toString('utf8'));
  rows.push(['ScholaClassica/'+path,bytes]);
 }
 await mkdir(dest);
 for(const [rel,bytes] of rows){
  const target=join(dest,rel);
  await mkdir(dirname(target),{recursive:true});
  await writeFile(target,bytes,{flag:'wx'});
 }
 return rows.length;
}
if(process.argv[1]&&pathToFileURL(resolve(process.argv[1])).href===import.meta.url){
 if(process.argv.length!==3)throw Error('Uso: node scripts/prepare-pwa-fleet.mjs /ruta/temporal/nueva');
 console.log('Manifiestos verificados localmente: '+await prepareFleet(process.argv[2]));
}
