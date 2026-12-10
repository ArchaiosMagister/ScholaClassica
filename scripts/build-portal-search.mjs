import assert from 'node:assert/strict';
import {readFile,writeFile,stat,mkdir} from 'node:fs/promises';
import {join} from 'node:path';

// Solo la edición pública y ya revisada de Appendix. Nunca los originales,
// el catálogo docente, respuestas privadas ni unidades aún no publicadas.
export async function buildPortalSearch(out){
 const entries=[],seen=new Set();
 for(const [locale,folder,indexFile] of [
  ['es','apps/gramatica/','apps/gramatica/assets/search-data.json'],
  ['val','apps/gramatica/val/','apps/gramatica/val/search-data.json']
 ]){
  const source=JSON.parse(await readFile(join(out,indexFile),'utf8'));
  assert.ok(Array.isArray(source)&&source.length>0,'Índice público vacío: '+locale);
  for(const entry of source){
   assert.ok(typeof entry.title==='string'&&entry.title.trim()&&typeof entry.text==='string');
   assert.ok(['latin','griego'].includes(entry.language));
   assert.match(entry.url,/^[a-z0-9-]+\.html$/i,'Ruta de Appendix no admitida');
   const href=folder+entry.url;
   assert.ok((await stat(join(out,href))).isFile(),'Tema no publicado: '+href);
   assert.ok(!seen.has(href),'Tema duplicado: '+href);seen.add(href);
   entries.push({kind:'grammar',locale,language:entry.language,title:entry.title,
    description:'Appendix · '+(entry.language==='latin'?'Latín':'Griego')+' · '+(locale==='es'?'Castellano':'Valencià'),
    href,text:entry.text.replace(/\s+/g,' ').trim()});
  }
 }
 await mkdir(join(out,'portal'),{recursive:true});
 await writeFile(join(out,'portal/search-index.json'),JSON.stringify({schema:1,entries})+'\n');
 console.log('Buscador de portada: '+entries.length+' temas de Appendix público (ES/VAL)');
 return entries.length;
}
