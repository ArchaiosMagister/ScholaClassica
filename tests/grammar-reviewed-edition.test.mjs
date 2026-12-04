import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,readdirSync} from 'node:fs';
import {join,resolve} from 'node:path';
import {reviewGrammarHTML,reviewGrammarCurriculum,reviewGrammarSearchIndex}
 from '../scripts/grammar-reviewed-edition.mjs';
import {grammarPracticeTarget,grammarHeadingId} from '../scripts/grammar-reviewed-client.js';
import {makeLatin1Curriculum} from '../scripts/adapt-appendix-latin1.mjs';
import {makeGreek1TypographyCurriculum} from '../scripts/grammar-bilingual-editorial.mjs';
import {availableRecords} from '../public/morfologia/engine.mjs';
const root=resolve(import.meta.dirname,'..'),source=join(root,'vendor/appendix');
const read=(locale,file)=>readFileSync(join(source,locale==='val'?'val':'',file),'utf8');
const count=(html,tag)=>(html.match(new RegExp('<'+tag+'\\b','gu'))||[]).length;
const cells=html=>[...html.matchAll(/<td\b[^>]*>([\s\S]*?)<\/td>/gu)]
 .map(x=>x[1].replace(/<[^>]+>/gu,'').replace(/\s+/gu,' ').trim().normalize('NFC'));

test('Cursivas por función: latín y menciones ES/VAL; traducciones y metalenguaje en redonda',()=>{
 const before='<h3>Adjetivos en -er</h3><p class="formula">ante · antes de</p>'+
  '<p>a <i lang="la">causa</i> de; Ablativo de <i lang="la">causa</i>; '+
  'la palabra <i lang="es">causa</i>; la paraula <i lang="ca-valencia">causa</i>; '+
  '<em>énfasis deliberado</em>; <i lang="la">causa</i>.</p>'+
  '<p>Español: “lo bueno” / “las cosas buenas”. El artículo neutro \'lo\'.</p>'+
  '<p>Valencià: “allò bo” / “les coses bones”.</p>';
 const after=reviewGrammarHTML(before);
 assert.ok(after.includes('Adjetivos en <i lang="la">-er</i>'));
 assert.ok(after.includes('<i lang="la">ante</i> · antes de'));
 assert.ok(after.includes('a causa de; Ablativo de causa;'));
 for(const keep of ['<i lang="es">causa</i>','<i lang="ca-valencia">causa</i>',
  '<em>énfasis deliberado</em>','<i lang="la">causa</i>'])assert.ok(after.includes(keep));
 assert.ok(after.includes('“<i lang="es">lo bueno</i>”'));
 assert.ok(after.includes('“<i lang="ca-valencia">allò bo</i>”'));
 assert.ok(after.includes("artículo neutro '<i lang=\"es\">lo</i>'"));
 assert.equal(reviewGrammarHTML(after),after,'Edición repetible sin cursivas anidadas');
 assert.equal(reviewGrammarHTML('<th scope="col"><i lang="la">4.ª · audio</i></th>',{locale:'val'}),
  '<th scope="col">4a · <i lang="la">audio</i></th>');
});

test('Todas las páginas ES/VAL mantienen sus tablas y celdas, salvo las erratas griegas enumeradas',()=>{
 const allowed=new Map([
  ['λίμην, λιμένος (λιμεν–)','λιμήν, λιμένος (λιμεν–)'],
  ['λίμην','λιμήν'],['λίμεν','λιμήν'],['ἡγεμόν','ἡγεμών'],
  ['πάτηρ, πατρός (πατρ–)','πατήρ, πατρός (πατρ–)'],['πάτηρ','πατήρ'],
  ['μέγα–ς','μεγάλ–ε']
 ].map(([a,b])=>[a.normalize('NFC'),b.normalize('NFC')]));
 let reviewed=0,corrected=0;
 for(const locale of ['es','val'])for(const file of readdirSync(join(source,locale==='val'?'val':'' )).filter(x=>x.endsWith('.html'))){
  const before=read(locale,file),after=reviewGrammarHTML(before,{locale});
  for(const tag of ['table','tr','td','th'])assert.equal(count(after,tag),count(before,tag),locale+'/'+file+'/'+tag);
  const old=cells(before),now=cells(after);assert.equal(now.length,old.length);
  now.forEach((value,i)=>{if(value!==old[i]){assert.equal(value,allowed.get(old[i]),'Cambio de forma no revisado: '+locale+'/'+file+' '+old[i]);corrected++;}});
  assert.equal(reviewGrammarHTML(after,{locale}),after,'No idempotente: '+locale+'/'+file);
  assert.equal(read(locale,file),before,'Fuente inmutable alterada');reviewed++;
 }
 assert.equal(reviewed,90);assert.equal(corrected,14);
});

test('Consulta completa y currículos comparten correcciones sin cambiar orden ni elegibilidad',()=>{
 for(const locale of ['es','val']){
  const input=JSON.parse(read(locale,locale==='es'?'assets/curriculum.json':'curriculum.json'));
  const raw=JSON.stringify(input);
  const latin=makeLatin1Curriculum({curriculum:input,locale,
   nouns:read(locale,'sustantivos.html'),adjectives:read(locale,'adjetivos.html'),indicative:read(locale,'indicativo.html')});
  const greek=makeGreek1TypographyCurriculum(input,locale);
  for(const data of [input,latin,greek]){
   const after=reviewGrammarCurriculum(data,{locale});
   for(const language of ['latin','griego']){
    assert.deepEqual(after[language].units.map(u=>[u.number,u.topics.map(t=>[t.title,t.group])]),
     data[language].units.map(u=>[u.number,u.topics.map(t=>[t.title,t.group])]),'Se alteró el itinerario');
   }
   const text=after.griego.units[7].topics[2].html;
   assert.ok(text.includes('μήτηρ, μητρός'));
   assert.ok(text.includes('πατήρ, πατρός'));
   assert.ok(!text.includes('μετρός')&&!text.includes('πάτηρ')&&!text.includes('λίμην'));
  }
  assert.equal(JSON.stringify(input),raw);
  const adjectives=reviewGrammarHTML(read(locale,'adjetivos.html'),{locale});
  assert.ok(adjectives.includes(locale==='es'?'nominativo, vocativo y acusativo plurales':'nominatiu, vocatiu i acusatiu plurals'));
  assert.ok(adjectives.includes(locale==='es'?'Entre los modelos de estudio':'Entre els models d\'estudi'));
 }
});

test('El buscador incorpora las enmiendas sin corromper otros casos de ἡγεμών',()=>{
 for(const locale of ['es','val']){
  const index=JSON.parse(read(locale,locale==='es'?'assets/search-data.json':'search-data.json'));
  const after=reviewGrammarSearchIndex(index,{locale});
  assert.deepEqual(after.map(x=>[x.title,x.url,x.language]),index.map(x=>[x.title,x.url,x.language]));
  const greek=after.find(x=>x.url==='griego-sustantivos.html').text;
  assert.ok(greek.includes('μήτηρ, μητρός'));
  assert.ok(greek.includes('ἡγεμών ἡγεμόν ες'));
  assert.ok(greek.includes('ἡγεμόν α ἡγεμόν ας'));
  assert.ok(greek.includes('ἡγεμόν ος ἡγεμόνων'));
  assert.ok(!greek.includes('πάτηρ')&&!greek.includes('μετρός'));
 }
});

test('Enlaces a práctica acotados por lengua, curso, unidad y categoría real',()=>{
 assert.deepEqual(grammarPracticeTarget({language:'latin',year:'4',unit:3,title:'Adjetivos de primera clase y concordancia',group:'Morfología'}),
  {subject:'lat4',unit:3,kind:'adjetivo'});
 assert.deepEqual(grammarPracticeTarget({language:'latin',year:'1',unit:4,title:'Tercera declinación',group:'Morfología'}),
  {subject:'lat1',unit:4,kind:'sustantivo'});
 assert.deepEqual(grammarPracticeTarget({language:'griego',year:'1',unit:8,title:'Tercera declinació: consonants',group:'Morfologia'}),
  {subject:'gr1',unit:8,kind:'sustantivo'});
 assert.deepEqual(grammarPracticeTarget({language:'latin',year:'2',page:'adjetivos.html'}),{subject:'lat2',kind:'adjetivo'});
 assert.deepEqual(grammarPracticeTarget({language:'latin',year:'1',unit:9,title:'Participio de perfecto y tiempos compuestos pasivos',group:'Morfología'}),
  {subject:'lat1',unit:9,kind:'verbo'});
 for(const request of [
  {language:'griego',year:'2',page:'griego-adjetivos.html'},
  {language:'latin',year:'4',unit:9,title:'Adjetivos'},
  {language:'latin',year:'1',unit:0,title:'Adjetivos'},
  {language:'latin',year:'1',unit:8,title:'Oraciones de infinitivo',group:'Sintaxis'},
  {language:'latin',year:'1',unit:2,title:'El locativo',group:'Sintaxis'}
 ])assert.equal(grammarPracticeTarget(request),null);
 assert.equal(grammarHeadingId('Tercera declinación: temas en -i'),'tercera-declinacion-temas-en-i');
});

test('Cada enlace curricular ofrece ejercicios reales de esa categoría hasta la unidad indicada',()=>{
 const bank=JSON.parse(readFileSync(join(root,'dist/apps/morfologia/data/paradigmas.json'),'utf8'));
 const languageOf={lat1:'latin',lat4:'latin4',gr1:'griego',lat2:'latin2'};
 let checked=0;
 for(const locale of ['es','val'])for(const [name,language,year] of [
  ['latin1','latin','1'],['latin4','latin','4'],['griego1','griego','1']
 ]){
  const file=join(root,'dist/apps/gramatica',locale==='es'?'assets':'val','curriculum-'+name+'.json');
  const data=JSON.parse(readFileSync(file,'utf8'));
  for(const unit of data[language].units)for(const topic of unit.topics){
   const target=grammarPracticeTarget({language,year,unit:unit.number,title:topic.title,group:topic.group});
   if(!target)continue;
   const records=availableRecords(bank,{language:languageOf[target.subject],unit:target.unit})
    .filter(record=>record.kind===target.kind);
   assert.ok(records.length,locale+'/'+name+'/'+topic.title+': categoría sin ejercicios');
   assert.ok(records.every(record=>record.unit<=unit.number),'Se adelantan formas de otra unidad');
   checked++;
  }
 }
 assert.ok(checked>=90,'Faltan enlaces a categorías curriculares existentes');
});
