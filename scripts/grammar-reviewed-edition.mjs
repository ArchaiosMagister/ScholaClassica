// Edición de consulta autorizada el 4-12-2026. Solo transforma el artefacto
// publicado; vendor, su lock y las fuentes de los motores permanecen intactos.
import assert from 'node:assert/strict';
import {readFile,writeFile,readdir,copyFile} from 'node:fs/promises';
import {join} from 'node:path';
import {THIRD_DECLENSION_CORRECTION} from './latin-third-declension-editorial.mjs';

const italic=(text,language='la')=>'<i lang="'+language+'">'+text+'</i>';
const space=text=>text.replace(/\s+/gu,' ').trim();
const textOf=html=>space(html.replace(/<[^>]*>/gu,' '));

// Sustituciones contextuales: «causa» es redonda en una traducción o en el
// nombre de una función; sigue en cursiva cuando se menciona la palabra.
// No se eliminan indiscriminadamente i/em, ni las menciones ES/VAL.
function editorialPairs(locale){
 const third=THIRD_DECLENSION_CORRECTION[locale];
 return [
  [third.clueBefore,third.clueAfter],
  [third.endingsBefore,third.endingsAfter],
  ['los tres géneros no se distinguen morfológicamente (salvo el acusativo singular y plural del neutro)',
   'el nominativo singular es común a los tres géneros; el neutro se diferencia del masculino y del femenino en el acusativo singular y en el nominativo, vocativo y acusativo plurales'],
  ["els tres gèneres no es distingixen morfològicament, excepte l'acusatiu singular i plural neutre",
   "el nominatiu singular és comú als tres gèneres; el neutre es diferencia del masculí i del femení en l'acusatiu singular i en el nominatiu, vocatiu i acusatiu plurals"],
  ['Se trata de cuatro:','Entre los modelos de estudio se incluyen:'],
  ['En destaquen quatre:',"Entre els models d'estudi s'inclouen:"],
  ['Igual que los anteriores, no distinguen el género más que en el acusativo del neutro.',
   'Comparten el nominativo singular en los tres géneros. El neutro se diferencia del masculino y del femenino en el acusativo singular y en el nominativo, vocativo y acusativo plurales.'],
  ["Com els anteriors, només distingixen el gènere en l'acusatiu neutre.",
   "Compartixen el nominatiu singular en els tres gèneres. El neutre es diferencia del masculí i del femení en l'acusatiu singular i en el nominatiu, vocatiu i acusatiu plurals."],
  ['μήτηρ, μετρός','μήτηρ, μητρός'],
  ['πάτηρ','πατήρ'],
  ['πάτ<strong>η</strong>ρ','πατ<strong>ή</strong>ρ'],
  // LSJ s.v. λιμήν; Smyth 249b: el vocativo del oxítono coincide con el nominativo.
  ['λίμην','λιμήν'],
  ['λίμ<strong>η</strong>ν','λιμ<strong>ή</strong>ν'],
  ['λίμ<strong>ε</strong>ν','λιμ<strong>ή</strong>ν'],
  ['<td>ἡγεμόν</td>','<td>ἡγεμών</td>'],
  ['ἀγαθός, αγαθή, ἀγαθόν','ἀγαθός, ἀγαθή, ἀγαθόν'],
  ['<th scope="row"><strong>Voc.</strong></th><td>μέγα–<strong>ς</strong> </td><td>μεγάλ–<strong>η</strong> </td>',
   '<th scope="row"><strong>Voc.</strong></th><td>μεγάλ–<strong>ε</strong> </td><td>μεγάλ–<strong>η</strong> </td>'],
  ['a <i lang="la">causa</i> de','a causa de'],
  ['Ablativo de <i lang="la">causa</i>','Ablativo de causa'],
  ['Circunstancial de <i lang="la">causa</i>','Circunstancial de causa'],
  ['verbo <i lang="la">de</i> movimiento','verbo de movimiento'],
  ['por esta <i lang="la">causa</i>','por esta causa'],
  ['que <i lang="la">Roma</i> es una <i lang="la">urbe</i>','que Roma es una urbe'],
  ['“voy a <i lang="la">Roma</i>”','“voy a Roma”'],
  ['“el ejército partió de <i lang="la">Roma</i>”','“el ejército partió de Roma”'],
  ['‘en <i lang="la">Roma</i>’','‘en Roma’'],
  ['GRAMÁTICA <i lang="la">LATINA</i>','GRAMÁTICA LATINA'],
  ['GRAMÀTICA <i lang="la">LLATINA</i>','GRAMÀTICA LLATINA'],
  ['<i lang="la">–us</i>/er','<i lang="la">–us</i>/<i lang="la">–er</i>'],
  ['Español: “El coche rojo es grande” → “El rojo es grande”.',
   'Español: “'+italic('El coche rojo es grande','es')+'” → “'+italic('El rojo es grande','es')+'”.'],
  ['Español: “lo bueno” / “las cosas buenas”.',
   'Español: “'+italic('lo bueno','es')+'” / “'+italic('las cosas buenas','es')+'”.'],
  ["artículo neutro 'lo'","artículo neutro '"+italic('lo','es')+"'"],
  ["normalmente añade 'cosas'","normalmente añade '"+italic('cosas','es')+"'"],
  ['Valencià: “El cotxe roig és gran” → “El roig és gran”.',
   'Valencià: “'+italic('El cotxe roig és gran','ca-valencia')+'” → “'+italic('El roig és gran','ca-valencia')+'”.'],
  ['Valencià: “allò bo” / “les coses bones”.',
   'Valencià: “'+italic('allò bo','ca-valencia')+'” / “'+italic('les coses bones','ca-valencia')+'”.'],
  ["pot utilitzar 'allò'","pot utilitzar '"+italic('allò','ca-valencia')+"'"],
  ["normalment afig 'coses'","normalment afig '"+italic('coses','ca-valencia')+"'"]
 ];
}

// Recorre nodos de texto conservando los bytes de las etiquetas y atributos.
// Las cursivas existentes (también ES/VAL), el código y los controles se respetan.
export function reviewGrammarTypography(html,{locale='es'}={}){
 const stack=[];
 const voidTags=new Set(['area','base','br','col','embed','hr','img','input','link','meta','param','source','track','wbr']);
 return html.split(/(<!--[\s\S]*?-->|<[^>]+>)/gu).map(part=>{
  if(part.startsWith('<')){
   const tag=part.match(/^<\s*(\/?)([a-z][\w:-]*)\b/iu);
   if(tag){
    const name=tag[2].toLowerCase();
    if(tag[1]){const index=stack.map(x=>x.name).lastIndexOf(name);if(index>=0)stack.splice(index);}
    else if(!voidTags.has(name)&&!part.endsWith('/>'))stack.push({name,tag:part});
   }
   return part;
  }
  if(stack.some(x=>['i','em','script','style','title','option','textarea','code','pre','head'].includes(x.name)))return part;
  let text=part;
  const label=stack.some(x=>/^(?:h[1-6]|caption|th)$/u.test(x.name));
  const prose=stack.some(x=>['p','li','td','strong','span'].includes(x.name));
  // Únicamente morfemas latinos explícitos, no guiones del texto ordinario.
  if(label||prose)text=text.replace(/(?<![\p{L}\p{N}])[-–−](?:[a-zæœāēīōūȳ]+)(?:[-–−])?(?![\p{L}\p{N}])/gu,match=>italic(match));
  for(const lemma of ['pauper, pauperis','dives, divitis'])
   text=text.replaceAll(lemma,italic(lemma));
  if(label){
   text=text.replace(/\b(?:acer, acris, acre|audax, audacis|vetus, veteris|sum, esse|sum, fui)\b/gu,match=>italic(match));
   // Evitar reanidar lo que acaba de marcarse.
   text=text.split(/(<i lang="la">[^<]*<\/i>)/gu).map(piece=>piece.startsWith('<i')?piece:
    piece.replace(/\b(?:puer|ager|sum|fui|esse|amo|habeo|duco|audio|capio|ego|nos|vos)\b/gu,match=>italic(match))).join('');
   // Una sola abreviatura de singular en las cabeceras; no cambiar el enunciado.
   text=text.replace(/\bsg\./gu,'sing.');
   if(locale==='val')text=text.replaceAll('una terminación','una terminació')
    .replaceAll('tres terminaciones','tres terminacions')
    .replaceAll('tema consonántico','tema consonàntic')
    .replaceAll('Neutro sing.','Neutre sing.').replaceAll('Neutro pl.','Neutre pl.')
    .replace(/\b([1-4])\.ª/gu,'$1a');
  }
  if(stack.some(x=>x.name==='p'&&/class="formula"/u.test(x.tag)))
   text=text.replace(/^(\s*)(ante|contra|de|in|inter)(\s*·)/u,(_,start,lemma,end)=>start+italic(lemma)+end);
  return text;
 }).join('');
}

export function reviewGrammarHTML(html,{locale='es'}={}){
 assert.ok(locale==='es'||locale==='val','Idioma editorial no reconocido');
 // El ornamento mezcla griego y latín bajo una misma cursiva. bdi conserva
 // su disposición: un span anidado también recibiría .hero-mark span.
 let result=html.replaceAll('<span>λόγος · verbum</span>',
  '<span><bdi lang="grc">λόγος</bdi> · verbum</span>');
 for(const [before,after] of editorialPairs(locale))result=result.replaceAll(before,after);
 // Los números de conjugación y descriptores no son palabras latinas.
 result=result.replace(/<i lang="la">((?:[1-4]\.ª|[1-4]a|Mixta|Irregular) · )([^<]+)<\/i>/gu,
  (_,label,lemma)=>label+italic(lemma));
 const hadMegas=html.includes('<th scope="row"><strong>Voc.</strong></th><td>μέγα–<strong>ς</strong>');
 if(hadMegas&&!result.includes('variante poco frecuente')&&!result.includes('variant poc freqüent')){
  const note='<p class="grammatical-note">'+(locale==='es'?
   'El vocativo masculino singular habitual de <span lang="grc">μέγας</span> es <span lang="grc">μεγάλε</span>. También se documenta <span lang="grc">μέγας</span> como variante poco frecuente.':
   'El vocatiu masculí singular habitual de <span lang="grc">μέγας</span> és <span lang="grc">μεγάλε</span>. També es documenta <span lang="grc">μέγας</span> com a variant poc freqüent.')+'</p>';
  const end=result.indexOf('</table>',result.indexOf('μεγάλ–<strong>ε</strong>'));
  const wrapEnd=result.indexOf('</div>',end);
  if(end>=0&&wrapEnd>=end)result=result.slice(0,wrapEnd+6)+note+result.slice(wrapEnd+6);
 }
 return reviewGrammarTypography(result,{locale});
}

export function reviewGrammarCurriculum(curriculum,{locale='es'}={}){
 const result=structuredClone(curriculum);
 for(const language of ['latin','griego'])for(const unit of result[language]?.units||[])
  for(const topic of unit.topics)if(typeof topic.html==='string')
   topic.html=reviewGrammarHTML(topic.html,{locale});
 return result;
}

export function reviewGrammarSearchIndex(index,{locale='es'}={}){
 return index.map(entry=>{
  let text=space(entry.text);
  for(const [before,after] of editorialPairs(locale)){
   if(before==='<td>ἡγεμόν</td>')continue;
   const plainBefore=textOf(before),plainAfter=textOf(after);
   // Un cambio de marcado sin cambio de texto no necesita alterar el índice.
   if(plainBefore!==plainAfter)text=text.replaceAll(plainBefore,plainAfter);
  }
  // El stem ἡγεμον- aparece también en casos correctos: acotar al vocativo.
  text=text.replace(/((?:Vocativo|Vocatiu) λιμ ή ν λιμέν ες )ἡγεμόν(?= )/gu,'$1ἡγεμών');
  return {...entry,text};
 });
}

export function addReviewedGrammarResources(html,{locale='es'}={}){
 const prefix=locale==='val'?'../assets/':'assets/';
 if(html.includes('grammar-reviewed.js'))return html;
 assert.equal(html.split('</head>').length,2,'Cabecera de gramática no reconocida');
 return html.replace('</head>','<link rel="stylesheet" href="'+prefix+'grammar-reviewed.css">'+
  '<script type="module" src="'+prefix+'grammar-reviewed.js"></script></head>');
}

export async function buildReviewedGrammar({root,destination}){
 const counts={pages:0,curricula:0,indexes:0};
 for(const [locale,folder] of [['es',''],['val','val']]){
  const directory=join(destination,folder);
  for(const file of (await readdir(directory)).filter(x=>x.endsWith('.html'))){
   const path=join(directory,file),original=await readFile(path,'utf8');
   const reviewed=reviewGrammarHTML(original,{locale});
   if(file==='adjetivos.html'){
    assert.ok(reviewed.includes(locale==='es'?'el nominativo singular es común':'el nominatiu singular és comú'));
    assert.ok(!reviewed.includes('Se trata de cuatro:'));
   }
   if(file==='sustantivos.html'){
    assert.ok(reviewed.includes(THIRD_DECLENSION_CORRECTION[locale].clueAfter));
    assert.ok(reviewed.includes(THIRD_DECLENSION_CORRECTION[locale].endingsAfter));
   }
   if(file==='griego-sustantivos.html'){
    assert.ok(reviewed.includes('μήτηρ, μητρός'));
    assert.ok(!reviewed.includes('πάτηρ')&&!reviewed.includes('<td>ἡγεμόν</td>'));
   }
   await writeFile(path,addReviewedGrammarResources(reviewed,{locale}));counts.pages++;
  }
  const assets=join(directory,locale==='es'?'assets':'');
  for(const file of ['curriculum.json','curriculum-latin1.json','curriculum-latin4.json','curriculum-griego1.json']){
   const path=join(assets,file),original=JSON.parse(await readFile(path,'utf8'));
   await writeFile(path,JSON.stringify(reviewGrammarCurriculum(original,{locale})));counts.curricula++;
  }
  const indexPath=join(assets,'search-data.json');
  await writeFile(indexPath,JSON.stringify(reviewGrammarSearchIndex(JSON.parse(await readFile(indexPath,'utf8')),{locale})));counts.indexes++;
 }
 for(const suffix of ['js','css'])await copyFile(join(root,'scripts/grammar-reviewed-client.'+suffix),
  join(destination,'assets/grammar-reviewed.'+suffix));
 console.log('Gramática: edición contextual ES/VAL y ayudas de consulta',counts);
 return counts;
}
