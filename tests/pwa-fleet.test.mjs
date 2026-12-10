import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { mkdtemp, mkdir, writeFile, rm } from 'node:fs/promises';
import { join, dirname } from 'node:path';
import { tmpdir } from 'node:os';
import { fileURLToPath } from 'node:url';
const script=fileURLToPath(new URL('../scripts/audit-pwa-fleet.mjs',import.meta.url));
test('el auditor transversal detecta colisiones y ámbitos incorrectos',()=>{
 assert.match(execFileSync(process.execPath,[script,'--self-test'],{encoding:'utf8'}),/5\/5/);
});
test('el auditor verifica la flota completa y falla de forma cerrada',async()=>{
 const root=await mkdtemp(join(tmpdir(),'schola-pwa-fleet-'));
 const paths=[
 ['GeneradorExamenes','manifest.webmanifest',''],
 ['ValentiaEpigraphica','manifest.webmanifest',''],
 ['Palabra-del-dia','manifest.webmanifest',''],
 ['Palabra-del-dia','4eso/manifest.webmanifest','4eso/'],
 ['ThesaurusScriptorumLatinorum','app/manifest.webmanifest',''],
 ['ScholaClassica','public/manifest.webmanifest',''],
 ['ScholaClassica','apps/etymologicon/manifest.webmanifest','apps/etymologicon/'],
 ['examinator2','manifest.webmanifest','']
 ];
 try{
   for(const [repo,source,sub] of paths){
     const file=join(root,repo,source);
     await mkdir(dirname(file),{recursive:true});
     await writeFile(file,JSON.stringify({id:'/'+repo+'/'+sub,start_url:'./',scope:'./'}));
   }
   const run=()=>spawnSync(process.execPath,[script,'--workspace',root],{encoding:'utf8'});
   let result=run();
   assert.equal(result.status,0,result.stderr);
   let report=JSON.parse(result.stdout);
   assert.equal(report.checked,8);assert.equal(report.unique,8);
   await writeFile(join(root,'Palabra-del-dia/4eso/manifest.webmanifest'),JSON.stringify({id:'./',start_url:'./',scope:'./'}));
   result=run();assert.equal(result.status,1);
   report=JSON.parse(result.stdout);assert.equal(report.errors.length,1);
   await rm(join(root,'GeneradorExamenes/manifest.webmanifest'));
   result=run();assert.equal(result.status,1);
   report=JSON.parse(result.stdout);assert.equal(report.unavailable.length,1);
 }finally{await rm(root,{recursive:true,force:true});}
});

test('Las referencias PWA fijadas se preparan y auditan sin acceder a otros repositorios',async()=>{
 const scratch=await mkdtemp(join(tmpdir(),'schola-local-pwa-fleet-'));
 try{
   const workspace=join(scratch,'fleet');
   const {prepareFleet}=await import('../scripts/prepare-pwa-fleet.mjs');
   assert.equal(await prepareFleet(workspace),8);
   const report=JSON.parse(execFileSync(process.execPath,[script,'--workspace',workspace],{encoding:'utf8'}));
   assert.equal(report.checked,8);
   assert.equal(report.unique,8);
   assert.deepEqual(report.unavailable,[]);
   assert.deepEqual(report.errors,[]);
   await assert.rejects(prepareFleet(workspace),{code:'EEXIST'});
 }finally{await rm(scratch,{recursive:true,force:true});}
});
