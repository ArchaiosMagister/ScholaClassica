import {readFile,mkdir,writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {createHash} from 'node:crypto';
import {stripTypeScriptTypes} from 'node:module';
import assert from 'node:assert/strict';

// Copia y verificación exacta del proveedor. Node elimina únicamente la
// sintaxis TypeScript: no se reescriben los shaders, ni la óptica, ni los muelles.
export async function buildPortalGlass(out,root){
  const source=join(root,'vendor/liquid-glass');
  const target=join(out,'portal/glass');
  const lock=JSON.parse(await readFile(join(source,'upstream.json'),'utf8'));
  await mkdir(target,{recursive:true});
  for(const entry of lock.files){
    const data=await readFile(join(source,entry.name));
    const blob=createHash('sha1').update('blob '+data.length+'\0').update(data).digest('hex');
    assert.equal(blob,entry.gitBlob,'Fuente Liquid Glass alterada: '+entry.name);
    if(entry.name.endsWith('.ts')){
      const js=stripTypeScriptTypes(data.toString('utf8'),{mode:'transform'});
      await writeFile(join(target,entry.name.replace(/\.ts$/,'.js')),js);
    }else if(entry.name==='LICENSE'){
      await writeFile(join(target,'LICENSE.txt'),data);
    }
  }
  await writeFile(join(target,'upstream.json'),JSON.stringify(lock,null,2)+'\n');
}
