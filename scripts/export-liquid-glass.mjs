import assert from 'node:assert/strict';
import {readFile,writeFile,mkdir,mkdtemp,copyFile,rename,rm,stat} from 'node:fs/promises';
import {dirname,join,resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {createHash} from 'node:crypto';
import {buildPortalGlass} from './build-portal-glass.mjs';

const projectRoot=resolve(import.meta.dirname,'..');
const wrappers=['index.js','runtime.js','styles.css','README.md','package.json','demo.html'];
const shared=['surface.js','touch-activation.js'];
export async function exportGlassPackage({root=projectRoot,out=join(root,'build/schola-glass-dom')}={}){
  const target=resolve(out),parent=dirname(target);
  await mkdir(parent,{recursive:true});
  // A new directory is required. Never overwrite an existing integration.
  const exists=await stat(target).then(()=>true,error=>{if(error.code==='ENOENT')return false;throw error;});
  assert.equal(exists,false,'El destino ya existe; elige un directorio nuevo: '+target);
  const stage=await mkdtemp(join(parent,'.schola-glass-'));
  const dest=join(stage,'package');
  try{
    await mkdir(dest);
    await buildPortalGlass(stage,root);
    const compiled=join(stage,'portal/glass');
    const lock=JSON.parse(await readFile(join(compiled,'upstream.json'),'utf8'));
    const engineFiles=lock.files.map(e=>{
      assert.match(e.name,/^(?:[a-z-]+\.ts|LICENSE)$/,'Nombre de fuente no admitido');
      return e.name==='LICENSE'?'LICENSE.txt':e.name.replace(/\.ts$/,'.js');
    });
    engineFiles.push('upstream.json');
    const all=[...engineFiles,...shared,...wrappers];
    assert.equal(new Set(all).size,all.length,'Nombres duplicados');
    for(const name of engineFiles)await copyFile(join(compiled,name),join(dest,name));
    for(const name of shared)await copyFile(join(root,'public/portal/glass',name),join(dest,name));
    for(const name of wrappers)await copyFile(join(root,'packages/schola-glass-dom',name),join(dest,name));
    const packageData=JSON.parse(await readFile(join(dest,'package.json'),'utf8'));
    const files=[];
    for(const path of all.sort()){
      const data=await readFile(join(dest,path));
      files.push({path,bytes:data.length,sha256:createHash('sha256').update(data).digest('hex')});
    }
    const manifest={schema:1,name:packageData.name,version:packageData.version,
      upstream:{repository:lock.repository,revision:lock.revision},files,
      cacheFiles:[...files.map(e=>e.path).filter(name=>name.endsWith('.js')||name.endsWith('.css')||['LICENSE.txt','upstream.json'].includes(name)),'manifest.json']};
    await writeFile(join(dest,'manifest.json'),JSON.stringify(manifest,null,2)+'\n');
    await rename(dest,target);
    return {path:target,manifest};
  }finally{await rm(stage,{recursive:true,force:true});}
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
  const result=await exportGlassPackage(process.argv[2]?{out:process.argv[2]}:{});
  console.log('Paquete local '+result.manifest.version+': '+result.path);
}
