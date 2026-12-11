import {mkdtemp,mkdir,readFile,writeFile,rm,copyFile} from 'node:fs/promises';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {buildPortalGlass} from './build-portal-glass.mjs';

// Each module owns a full offline copy. No service worker, network endpoint
// or optical asset from a sibling module is needed at runtime.
export const MODULE_GLASS_FILES=Object.freeze(["schola-glass/client.js","schola-glass/module.css","schola-glass/runtime.js","schola-glass/surface.js","schola-glass/engine.js","schola-glass/dom-snapshot.js","schola-glass/LICENSE.txt","schola-glass/upstream.json"]);
export const GLASS_MODULES=Object.freeze(['gramatica','vocabulario','evolucion-fonetica','repaso-gramatica','morfologia','etymologicon','modificacion-preverbial','latinismos']);
export const moduleGlassEnabled=id=>GLASS_MODULES.includes(id);
const builds=new Map();
async function compiled(root){
  if(!builds.has(root))builds.set(root,(async()=>{
    const stage=await mkdtemp(join(tmpdir(),'schola-module-optics-'));
    try{
      await buildPortalGlass(stage,root);
      const dir=join(stage,'portal/glass');
      const lock=JSON.parse(await readFile(join(dir,'upstream.json'),'utf8'));
      lock.files=lock.files.filter(row=>['engine.ts','dom-snapshot.ts','LICENSE'].includes(row.name));
      return new Map([
        ...await Promise.all(['engine.js','dom-snapshot.js','LICENSE.txt'].map(async name=>[name,await readFile(join(dir,name))])),
        ['upstream.json',JSON.stringify(lock,null,2)+'\n']
      ]);
    }finally{await rm(stage,{recursive:true,force:true});}
  })());
  return builds.get(root);
}
export async function buildModuleGlass({root,destination}){
  const dir=join(destination,'schola-glass');
  await mkdir(dir,{recursive:true});
  for(const [name,bytes] of await compiled(root))await writeFile(join(dir,name),bytes);
  for(const [source,name] of [
    ['scripts/module-glass-client.js','client.js'],
    ['scripts/module-glass.css','module.css'],
    ['packages/schola-glass-dom/runtime.js','runtime.js'],
    ['public/portal/glass/surface.js','surface.js']
  ])await copyFile(join(root,source),join(dir,name));
}
