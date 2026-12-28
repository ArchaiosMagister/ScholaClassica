// Ampliación editorial exclusiva de ScholaClassica (no altera EvolucionFonetica).
// Fuente: banco_evolucion_fonetica_PAU_2026_actualizado.xlsx, Banco, filas indicadas.
// SHA-256 del Excel aportado: c9ce2716b1eb68183f20c4bb28615841a6ae9300317ebd6c57d046f0e0cb28be.
// Sólo PATRIMONIAL en el Excel; los cambios concretos se registran por fragmento.
// Cada línea: fila|forma latina original|resultado|código-regla/intervalo/resultado.
// Códigos N01-N20: A abertura, D diptongación, P palatalización,
// S sonorización, I síncopa, C apócope, H aspiración, M monoptongación,
// R prótesis, L simplificación, N consonantización.
// FIX_M se añade automáticamente exclusivamente al acabar en -m.
// -um→-o requiere A en la u final, separado de FIX_M.
// La fuente Excel NO constituye verificación etimológica externa individual.
import {readFileSync} from 'node:fs';
export const APPROVED_ADDITIONS=Object.freeze(JSON.parse(readFileSync(new URL('./evolutio-aprobadas.json',import.meta.url),'utf8')));
import {ruleName} from '../vendor/evolutio/src/rules.mjs';

const RAW=`
49|capram|cabra|S2=b
55|cĕntum|ciento|A4=o,D1=ie,P0=c
57|cĕrvum|ciervo|A4=o,D1=ie,P0=c
79|cultellum|cuchillo|A7=o,P2-4=ch,P5-7=ll
85|dĕcem|diez|C3=∅,D1=ie,P2=z
94|dixi|dije|A3=e,P2=j
95|dixit|dijo|P2=j,C4=∅
100|dubĭtare|dudar|I2-4=∅,S4=d,C7=∅
103|exercere|ejercer|P1=j,C7=∅
107|factum|hecho|A4=o,H0=h,P2-4=ch
108|facturam|hechura|H0=h,P2-4=ch
120|filiam|hija|H0=h,P2-4=j
121|filictum|helecho|A1=e,H0=h,P4-6=ch,A6=o,A3=e
135|frigĭdum|frío|A6=o,I4=∅,I3=∅,I5=∅
139|fustigare|hostigar|A1=o,H0=h,C8=∅
141|gĕlum|hielo|A3=o,D1=ie
142|gemmam|yema|P0=y,L2-4=m
149|heredĭtātem|heredad|I5=∅,S6=d,J4-7=d,S8=d,C9=∅
157|integrum|entero|A0=e,I4=∅,A6=o
166|lacrimam|lágrima|S2=g
167|lactem|leche|P2-4=ch
168|lactucam|lechuga|P2-4=ch,S5=g
178|lego|leo|I2=∅
187|macrum|magro|A4=o,S2=g
195|mascŭlum|macho|A6=o,P2-6=ch,I4=∅
197|materiam|madera|S2=d,T4-6=ir
200|maxillam|mejilla|P2=j,P4-6=ll
224|pacem|paz|C3=∅,P2=z
229|pariētem|pared|C6=∅,I3=∅,S5=d
230|patrem|padre|S2=d
232|pectus|pecho|P2-4=ch,A4=o
233|perdicem|perdiz|C6=∅,P5=z
236|petram|piedra|D1=ie,S2=d
237|pineam|piña|P2-4=ñ
254|quattuor|cuatro|L3-5=t,T6-8=ro
256|radicem|raíz|C5=∅,P4=z,I2=∅
260|rancidum|rancio|A6=o,P3-5=ci,I5=∅
264|recipere|recibir|S4=b,C7=∅
265|regem|rey|I2=∅
269|sacratum|sagrado|A6=o,S2=g,S5=d
276|scutarium|escudero|A7=o,R0-0=e,S3=d,Q4-7=er
292|sitim|sed|A1=e,S2=d,C3=∅
295|sŏlet|suele|D1=ue,C4=∅
310|super|sobre|A1=o,S2=b,T3-5=re
317|tegŭlam|teja|P2-5=j,I3=∅
318|tĕnĕrum|tierno|A5=o,D1=ie,I3=∅,T2-5=rn
324|tingit|tiñe|P2-4=ñ,C5=∅,A4=e
326|tristitiam|tristeza|A5=e,P6-8=z
328|vadeam|vaya|P2-4=y
334|vexare|vejar|P2=j,C5=∅
336|vindĭcāre|vengar|A1=e,I4=∅,S5=g,C8=∅,I3=∅
337|vineam|viña|P2-4=ñ
348|augustum|agosto|A3=o,M0-2=a,A6=o
375|duplare|doblar|A1=o,S2=b,C6=∅
376|duritiam|dureza|A3=e,P4-6=z
378|fluxum|flojo|A2=o,P3=j,A4=o
399|lucrum|logro|A1=o,A4=o,S2=g
413|novitatem|novedad|A3=e,S4=d,S6=d,C7=∅
426|providere|proveer|I5=∅,C8=∅,A4=e
428|puteum|pozo|A1=o,A4=o,P2-4=z
490|comitatum|condado|A7=o,I3=∅,S4=d,S6=d,B2=n
506|semitam|senda|I3=∅,S4=d,B2=n
511|facere|hacer|H0=h,P2=c,C5=∅
512|falconem|halcón|H0=h,C6=∅
513|farturam|hartura|H0=h
515|ferire|herir|H0=h,C5=∅
518|findere|hender|A1=e,H0=h,C6=∅
521|fungum|hongo|A1=o,H0=h,A4=o
522|furonem|hurón|H0=h,C5=∅
523|furtum|hurto|A4=o,H0=h
524|fuscum|hosco|A1=o,H0=h,A4=o
529|iam|ya|N0=y
544|vinum|vino|A3=o
545|vivum|vivo|A3=o
564|equam|yegua|D0=ie,S1-3=gu
768|fœnum|heno|A3=o,H0=h,M1=e
811|cabannam|cabaña|P4-6=ñ
833|folia|hoja|H0=h,P2-4=j
843|luctatorem|luchador|P2-4=ch,S5=d,C8=∅
856|rationem|razón|P2-4=z,C6=∅
859|relaxare|relajar|P4=j,C7=∅
945|amaricare|amargar|I4=∅,S5=g,C8=∅
946|aperire|abrir|C6=∅,I2=∅,S1=b
949|bonitatem|bondad|I3=∅,S4=d,S6=d,C7=∅
953|collocare|colgar|L2-4=l,I4=∅,S5=g,C8=∅
955|consuturam|costura|L2-4=s,I4=∅
959|diabolum|diablo|A6=o,I4=∅
961|eremitam|ermita|I2=∅
965|honorare|honrar|I3=∅,C7=∅
976|litigare|lidiar|S2=d,I4=∅,C7=∅
980|manicam|manga|I3=∅,S4=g
982|nobilem|noble|I3=∅
985|operare|obrar|I2=∅,S1=b,C6=∅
1000|solidare|soldar|I3=∅,C7=∅
1002|stabulum|establo|A6=o,R0-0=e,I4=∅
1003|sucidum|sucio|A5=o,P2-4=ci,I4=∅
1004|tabulam|tabla|I3=∅
1005|traditorem|traidor|S5=d,I3=∅,C8=∅
1006|turbidum|turbio|A6=o,I5=∅
1008|veritatem|verdad|I3=∅,S4=d,S6=d,C7=∅
`.trim();

const RULES=Object.freeze({
 A:['ABER','abertura'],D:['DIPT','diptongación'],P:['PALAT','palatalización'],
 S:['SONOR','sonorización'],I:['SINC','síncopa'],C:['APOC','apócope'],
 H:['ASPIR','aspiración'],M:['MONOP','monoptongación'],R:['PROT','prótesis'],
 L:['SIMPL','simplificación'],N:['CONS','consonantización'],
 T:['METAT','metátesis'],Q:['METAT','metátesis'],B:['ASMIL','asimilación'],J:['SIMPL','simplificación']
});
export const ADDITION_SOURCE=Object.freeze({
 file:'banco_evolucion_fonetica_PAU_2026_actualizado.xlsx',
 sha256:'c9ce2716b1eb68183f20c4bb28615841a6ae9300317ebd6c57d046f0e0cb28be',
 sheet:'Banco',lot:21
});
const comparable=text=>String(text).toLocaleLowerCase('es')
 .replace(/æ/g,'ae').replace(/œ/g,'oe').replace(/v/g,'u')
 .normalize('NFD').replace(/[\u0300-\u036f]/g,'');

// Toda anotación revisada explicita el nombre de la norma del catálogo,
 // sin confundir la pérdida fija de -m con la apócope seleccionable.
function nameChange(change){
 if(change.rule==='FIX_M')return change;
 const name=ruleName(change.rule);
 if(change.note.startsWith(name+':'))return change;
 return {...change,note:name+': '+change.note};
}
function rowToWord(line){
 const [rowText,latinOriginal,answer,annotated,...rest]=line.split('|');
 const row=Number(rowText);
 if(rest.length||!Number.isInteger(row)||row<2||!latinOriginal||!answer||!annotated)
  throw Error('Lote 100: registro malformado: '+line);
 const latin=latinOriginal.replace(/v/gu,'u');
 const letters=[...latin];
 const changes=annotated.split(',').map((token,i)=>{
  const match=/^([A-Z])(\d+)(?:-(\d+))?=(.*)$/u.exec(token);
  if(!match||!RULES[match[1]])throw Error('Lote 100: anotación no válida: '+line+' / '+token);
  const [rule,description]=RULES[match[1]];
  const a=Number(match[2]),b=match[3]===undefined?a+1:Number(match[3]),output=match[4];
  if(!Number.isInteger(b)||a<0||b>letters.length||a>b||(!match[1].includes('R')&&a===b))
   throw Error('Lote 100: intervalo fuera de la forma: '+line+' / '+token);
  const fragment=letters.slice(a,b).join('');
  const insertion=match[1]==='R';
  return {
   id:'t'+(i+1),rule,
   ...(insertion?{spans:[],anchor:a}:['T','J'].includes(match[1])?{spans:[[a,a+1],[b-1,b]]}:{spans:[[a,b]]}),
   output,
   note:match[1]==='J'
    ? 'Tras la sonorización y la síncopa, d y d quedan en contacto y se reducen a una sola d.'
    : match[1]==='Q'
    ? 'El sufijo -arium pasa a -airum por metátesis; tras la evolución de -um, -airo se reduce a -ero. La abertura final se evalúa por separado.'
    : match[1]==='T'&&row===318
    ? 'Tras la síncopa de la e postónica, el grupo -nr- se reordena en -rn-.'
    : insertion
    ? 'Prótesis: se añade «'+output+'» al principio de la palabra.'
    : description.charAt(0).toUpperCase()+description.slice(1)+': «'+fragment+'» → «'+output+'».'
  };
 }).map(nameChange);
 if(latin.endsWith('m')){
  changes.push({id:'t'+(changes.length+1),rule:'FIX_M',
   spans:[[letters.length-1,letters.length]],output:'∅',
   note:'La -m final del acusativo desaparece; es una norma fija, no seleccionable.'});
 }
 if(latin.endsWith('um')&&!changes.some(t=>t.rule==='ABER'&&t.spans[0]?.[0]===letters.length-2&&t.output==='o'))
  throw Error('Lote 100: falta la abertura obligatoria de -um: '+latin);
 const labels=[...new Set(changes.filter(t=>t.rule!=='FIX_M').map(t=>t.rule))];
 return {
  id:'xl-'+row,latin,answers:[answer],
  source:{...ADDITION_SOURCE,row,classification:'PATRIMONIAL',
   legacyRules:labels,originalLatin:latinOriginal,provenance:'selección didáctica; no certificación etimológica independiente'},
  status:'reviewed-pilot',
  changes,
  explanation:latinOriginal+' → '+answer+'. Cambios evaluables del Excel docente: '+
    changes.filter(t=>t.rule!=='FIX_M').map(t=>t.note).join(' ')+
    (latin.endsWith('m')?' La -m final se pierde como regla fija.':'')
 };
}
const ADDITION_NOTES=Object.freeze({
  "529": "Consonantización es la denominación del catálogo docente para i inicial > y; la i de iam ya tenía valor consonántico en latín.",
  "544": "La u consonántica latina (grafía escolar) se escribe v en castellano. No se evalúa como consonantización: la única norma seleccionable aquí es la abertura de u final en o.",
  "545": "Las dos u consonánticas latinas se escriben v en castellano. No se evalúan como consonantización; se evalúa la abertura de u final.",
  "197": "Tras la sonorización de t en d, la yod cambia de posición por metátesis: maderia > madeira. El diptongo romance ei se reduce a e; no se evalúa como monoptongación de un diptongo latino ni como síncopa de i.",
  "833": "La yod del grupo li favorece el mantenimiento de o sin diptongación en ue. Se evalúan aspiración de f y palatalización de li; no se añade una norma vocálica hipotética.",
  "378": "El grupo x latino (/ks/) da lugar a la fricativa palatal medieval que termina en j; la abertura de u en o se evalúa donde está registrada.",
  "232": "Palatalización de ct y abertura de u final. El neutro latino dio el antiguo singular pechos; pecho se creó por analogía al reinterpretarse -s como plural. No se evalúa esa adaptación morfológica como apócope.",
  "265": "Síncopa de g intervocálica tras la pérdida fija de -m: rege > ree > rey. La e final del hiato pasa a semivocal escrita y; no se exige una palatalización del grupo ge.",
  "564": "Diptongación de e tónica y sonorización de qu en gu. La semiconsonante inicial del diptongo pasa a consonante palatal escrita y; no se trata de consonantización de una i latina inicial.",
  "961": "El DLE remite al latín tardío eremīta, con el significado de ermitaño: hubo cambio semántico hacia el lugar habitado. La norma evaluable es la síncopa de e.",
  "276": "El DLE confirma scutarius como étimo de escudero; scutarium es su acusativo masculino.",
  "490": "Asimilación de m en n ante la dental tras la síncopa de i y la sonorización; no se trata de disimilación.",
  "506": "Asimilación de m en n ante la dental tras la síncopa de i y la sonorización.",
  "955": "Simplificación de ns en s y síncopa de la primera u de -suturam; no se pierde la u tónica de costura.",
  "79": "En el resultado actual, e pasa a i ante ll. El cierre vocálico no figura como norma autónoma del catálogo; no se exige diptongación.",
  "95": "Apócope de -t final. La terminación -o de dixo (medieval) y dijo se explica por analogía con los perfectos débiles; no se exige una abertura hipotética de la i de la desinencia.",
  "107": "La yod originada por -ct- cierra la a en e (factu > faito > feito > fecho > hecho); no es la abertura i/u de N01.",
  "108": "La yod del grupo -ct- explica el cambio a > e, además de la palatalización; no es abertura.",
  "141": "La palatalización de g ante ĕ confluye con la semiconsonante de la diptongación; la h de hielo es gráfica, no resultado de f inicial.",
  "149": "La secuencia hered(i)dade se reduce por síncopa y simplificación de las dos dentales sonoras contiguas; no se exige una pérdida independiente de d.",
  "167": "La yod de -ct- provoca el cierre de a > e (lacte > laite > leite > leche); no se etiqueta como abertura.",
  "168": "La yod de -ct- explica a > e en lechuga; este cierre vocálico no corresponde a N01.",
  "195": "Tras síncopa, el grupo secundario -scl- desemboca en ch con pérdida de s integrada en la evolución del grupo; se señala el grupo original completo.",
  "200": "La yod asociada a x provoca el cierre de la a pretónica en e; no es abertura.",
  "254": "Simplificación de tt y metátesis de la r final. La u de la secuencia -uo- no se conserva; el resultado medieval quatro precede a cuatro. No se exige una etapa intermedia reconstruida ni se clasifica automáticamente esta reducción como monoptongación.",
  "264": "El resultado del infinitivo en -ir supone un reajuste de la conjugación; no se presenta e > i como abertura.",
  "292": "Abertura de la primera i, sonorización de t y apócope de la segunda i según el resultado castellano actual; pérdida fija de -m.",
  "324": "La palatalización del grupo -ng- ante i da ñ; la abertura de i final en e sigue a la apócope de t.",
  "336": "La síncopa de ĭ deja el grupo -dc-; se produce asimismo la síncopa de d interior y la sonorización c > g. La pérdida de e final es apócope.",
  "348": "La reducción de au a a en augustum se distingue del resultado habitual au > o; interviene la disimilación vocálica ante la u de la sílaba siguiente.",
  "135": "En frīgĭdum, la primera i es larga y tónica, y se conserva. La segunda ĭ es breve y postónica. Síncopa de g, de ĭ postónica y de d; abertura de u final en o. No se impone un orden cronológico único a las síncopas.",
  "317": "Síncopa de ŭ postónica y palatalización del grupo secundario -gl-, que desemboca en j. La norma específica -CUL- no se aplica a -GUL-.",
  "426": "Abertura de i átona en e, síncopa de d intervocálica y apócope de e final del infinitivo."
});
// Sonorización: contexto latino original, no el grupo secundario resultante.
const SONORIZATION_NOTES=Object.freeze({
  "xl-49": "La p simple del grupo interior pr, precedido de vocal, se sonoriza en b: pr > br; la r se conserva.",
  "xl-166": "La c simple del grupo interior cr, precedido de vocal, se sonoriza en g: cr > gr; la r se conserva.",
  "xl-187": "La c simple del grupo interior cr, precedido de vocal, se sonoriza en g: cr > gr; la r se conserva.",
  "xl-399": "La c simple del grupo interior cr, precedido de vocal, se sonoriza en g: cr > gr; la r se conserva.",
  "xl-230": "La t simple del grupo interior tr se sonoriza en d: tr > dr; no era estrictamente intervocálica.",
  "xl-236": "La t simple del grupo interior tr se sonoriza en d: tr > dr; no era estrictamente intervocálica.",
  "xl-173": "La t simple del grupo interior tr se sonoriza en d: tr > dr; no era estrictamente intervocálica.",
  "xl-198": "La t simple del grupo interior tr se sonoriza en d: tr > dr; no era estrictamente intervocálica.",
  "xl-269": "La primera sonorización afecta a c en el grupo cr > gr; la segunda, a t intervocálica > d.",
  "xl-375": "La p simple del grupo interior pl se sonoriza en b: pl > bl. No es la palatalización de pl inicial.",
  "xl-100": "La t era intervocálica en latín; se distingue su sonorización de la síncopa de b e ĭ.",
  "xl-149": "Las dos t simples eran intervocálicas. La síncopa de ĭ permite el contacto de las dentales sonoras y su simplificación; no se trata de una geminada tt latina.",
  "xl-490": "La dental que queda junto a la nasal era intervocálica en latín; la asimilación nasal explica nd, sin postular una regla general nt > nd.",
  "xl-506": "La dental que queda junto a la nasal era intervocálica en latín; la asimilación nasal explica nd, sin postular una regla general nt > nd.",
  "xl-64": "La dental que queda junto a la nasal era intervocálica en latín; la asimilación nasal explica nd, sin postular una regla general nt > nd.",
  "xl-945": "La c era intervocálica en latín; la síncopa de i da lugar al grupo secundario con g junto a la líquida.",
  "xl-88": "La c era intervocálica en latín; la síncopa de i da lugar al grupo secundario con g junto a la líquida.",
  "xl-946": "La p era intervocálica en latín; la síncopa vocálica origina el grupo secundario br, no un grupo pr originario.",
  "xl-985": "La p era intervocálica en latín; la síncopa vocálica origina el grupo secundario br, no un grupo pr originario.",
  "ge-EVF-0221": "La p era intervocálica en latín; la síncopa vocálica origina el grupo secundario br, no un grupo pr originario.",
  "ge-EVF-0310": "La p era intervocálica en latín; la síncopa vocálica origina el grupo secundario br, no un grupo pr originario.",
  "xl-949": "Las dos t eran intervocálicas en latín; la síncopa de i origina un grupo secundario con dental sonora.",
  "xl-1008": "Las dos t eran intervocálicas en latín; la síncopa de i origina un grupo secundario con dental sonora.",
  "xl-953": "Se distinguen la simplificación de ll, la sonorización de c originalmente intervocálica y la síncopa de o que origina lg.",
  "xl-980": "La c era intervocálica en latín; la síncopa de i origina el grupo secundario ng. No es una sonorización general de nc.",
  "xl-336": "La c era intervocálica en latín; la evolución incluye dos síncopas y no justifica una ley general nc > ng. No se impone un orden único a las etapas.",
  "xl-564": "La sonorización afecta a la labiovelar sorda qu (/kʷ/), cuyo resultado se escribe gu ante a; se selecciona qu completo.",
  "xl-172": "La t del grupo original tr se sonoriza en d; apócope de e final del infinitivo.",
  "xl-246": "La p que se sonoriza es la segunda, originalmente intervocálica; la síncopa de ŭ origina el grupo secundario bl.",
  "xl-720": "Las dos t eran intervocálicas; la primera dental sonora participa después en la metátesis dn > nd.",
  "xl-106": "La b latina ya era sonora; bl es un grupo secundario formado por síncopa, no por sonorización.",
  "xl-213": "La b latina ya era sonora; bl es un grupo secundario formado por síncopa, no por sonorización.",
  "xl-266": "La g latina ya era sonora; el grupo secundario gl no implica sonorización.",
  "xl-182": "La geminada tt se simplifica conservando su carácter sordo; tr se forma tras la síncopa.",
  "xl-920": "La geminada cc se simplifica en c sorda; únicamente la t simple se sonoriza.",
  "xl-354": "La geminada cc pierde la geminación, no se convierte en g.",
  "xl-432": "La geminada cc pierde la geminación, no se convierte en g.",
  "xl-385": "La geminada tt se simplifica en t sorda, no en d.",
  "xl-82": "La geminada pp se simplifica en p sorda; contrástese cupam > cuba.",
  "xl-81": "La p simple intervocálica se sonoriza; contrástese cuppam > copa.",
  "ge-EVF-0001": "La bb geminada ya era sonora y se simplifica; la t simple es la única sonorización."
});
function clarifySonorization(word){
 const note=SONORIZATION_NOTES[word.id];
 if(!note)return word;
 const explanation=word.id==='xl-172'
  ? 'latrare > ladrar: sonorización de t en el grupo original tr > dr y apócope de e final del infinitivo.'
  : word.explanation+' '+note;
 return {...word,explanation,changes:word.changes.map(nameChange)};
}
// La consonantización se exige también cuando la i latina ya tenía valor consonántico.
function clarifyConsonantization(word){
 const cons=word.changes.filter(c=>c.rule==='CONS');
 if(!cons.length)return word;
 return {...word,changes:word.changes.map(c=>c.rule==='CONS'?{...c,note:ruleName('CONS')+': marca la i latina que da '+c.output+' en castellano, aunque ya tenía valor consonántico en latín.'}:c),
  explanation:word.explanation+' Debe seleccionarse la norma de consonantización sobre la i correspondiente, aunque ya tuviera valor consonántico en latín.'};
}
// Criterio uniforme de selección: metátesis en contacto de dos segmentos, disimilación de ambas líquidas.
const LIQUID_REVIEW=Object.freeze({
  "xl-64": "La síncopa de i pone en contacto la nasal y la dental; m se acomoda al punto de articulación de d. Se marca solo la m que cambia.",
  "xl-502": "En el modelo docente, pt se asimila regresivamente en tt y después se simplifica en t; ambas normas recaen sobre el mismo grupo original.",
  "xl-605": "Se seleccionan ambas vibrantes originales: la primera se conserva y la segunda cambia a l. No hay intercambio de posiciones.",
  "xl-606": "Se seleccionan las dos r originales; la segunda pasa a l. La síncopa de o da lugar al grupo secundario br, no a una metátesis.",
  "xl-602": "La disimilación afecta a las dos vibrantes originales: se conserva la primera y cambia la segunda en l.",
  "xl-608": "La primera r cambia a l y la segunda permanece r: se señalan ambas. No es metátesis porque las líquidas no intercambian posiciones.",
  "xl-722": "Metátesis simple a distancia: la r inicial se desplaza detrás de la t, que sirve de referencia; no se trata de intercambio de dos líquidas.",
  "xl-726": "Metátesis en contacto: se marcan e y r por separado (er > re).",
  "xl-732": "Metátesis en contacto: se marcan e y r por separado (er > re).",
  "xl-727": "Metátesis recíproca de r y l: ambas líquidas intercambian posiciones en la etapa romance miraglo.",
  "xl-234": "Metátesis recíproca de r y l: ambas líquidas intercambian posiciones; se mantiene g, resultado de la sonorización.",
  "xl-728": "La síncopa de o da lugar a parabla; después se intercambian las líquidas r y l: palabra.",
  "xl-733": "La síncopa de la segunda i forma el grupo secundario bl, que se reordena en lb por metátesis.",
  "xl-611": "En la etapa antigua hojalde se reordenan d y l; la r de hojaldre es una adición posterior, no una de las consonantes de la metátesis.",
  "xl-716": "La c y la r, separadas en latín por la e que se pierde, se reordenan; se señalan ambos fragmentos originales.",
  "xl-720": "La metátesis se produce en el grupo secundario dn, no en tn latino: la t original ya se ha sonorizado en d.",
  "xl-724": "Se señala el bloque eg y la r que se desplaza ante él; no se omite la g intermedia.",
  "xl-731": "Pro > por: metátesis en contacto, se seleccionan r y o por separado. Pro se conserva también como latinismo.",
  "xl-736": "Metátesis en contacto: se señalan d y u por separado (du > ud), sin confundir la u que se desplaza con la u consonántica inicial.",
  "xl-197": "La metátesis de r e i da lugar a la etapa romance madeira; la reducción posterior de ei no se evalúa como monoptongación de un diptongo latino.",
  "xl-254": "Se seleccionan o y r por separado para la metátesis; se mantiene como norma independiente la simplificación de tt.",
  "xl-276": "En el sufijo -arium se marca el fragmento ari completo: la yod se desplaza (ari > air) y el resultado romance se reduce a er.",
  "xl-310": "Se seleccionan e y r por separado: er > re, independientemente de la sonorización p > b.",
  "xl-318": "La síncopa crea el grupo secundario nr, que se reordena en rn; se marcan n y r originales.",
  "xl-490": "Se marca la m que se asimila ante la dental sonora tras la síncopa; no se marca n como una segunda norma.",
  "xl-506": "La m se asimila a la dental sonora tras la síncopa; se marca solo m.",
  "xl-149": "Las dentales que se simplifican proceden de d y t originales, tras sonorización y síncopa; no eran una geminada latina.",
  "xl-1034": "El fragmento ari de -aria se evalúa como metátesis y reducción posterior a er, sin duplicar la norma específica -MIN- → -MBR-."
});
function clarifyLiquidChanges(word){
 const note=LIQUID_REVIEW[word.id];
 if(!note)return word;
 const contact=word.id==='xl-731'?[[1,2],[2,3]]:word.id==='xl-736'?[[2,3],[3,4]]:null;
 const changes=word.changes.map(c=>contact&&c.rule==='METAT'?{...c,spans:contact,note}:c).map(nameChange);
 return {...word,changes,explanation:word.explanation+' '+note};
}
// Revisión de los helenismos: la grafía de origen y las adaptaciones evaluables son independientes.
const GREEK_GRAPH_REVIEW=new Set(["xl-633","xl-794","xl-58","xl-711","ge-EVF-1076","ge-EVF-1077","ge-EVF-1078","ge-EVF-1079","ge-EVF-1080","ge-EVF-1081","ge-EVF-1082","ge-EVF-1083","ge-EVF-1085","ge-EVF-1086","ge-EVF-1087","ge-EVF-1088","ge-EVF-1090","ge-EVF-1092","ge-EVF-1094","ge-EVF-1095","ge-EVF-1096","ge-EVF-1097","ge-EVF-1098","ge-EVF-1099","ge-EVF-1100","ge-EVF-1104","ge-EVF-1106","ge-EVF-1107","ge-EVF-1108","ge-EVF-1109","ge-EVF-1110","ge-EVF-1111","ge-EVF-1113","ge-EVF-1114","ge-EVF-1115","ge-EVF-1116","ge-EVF-1117","ge-EVF-1118","ge-EVF-1119","ge-EVF-1120","ge-EVF-1121","ge-EVF-1122","ge-EVF-1123","ge-EVF-1124","ge-EVF-1125","ge-EVF-1126","ge-EVF-1127","ge-EVF-1128","ge-EVF-1129","ge-EVF-1130","ge-EVF-1131","ge-EVF-1132","ge-EVF-1133","ge-EVF-1134","ge-EVF-1135","ge-EVF-1136","ge-EVF-1137","ge-EVF-1138","ge-EVF-1140","ge-EVF-1141","ge-EVF-1142","ge-EVF-1143","ge-EVF-1171","ge-EVF-1172","ge-EVF-1181","ge-EVF-1182","ge-EVF-1183","ge-EVF-1185","ge-EVF-1186","ge-EVF-1187","ge-EVF-1188","ge-EVF-1189","ge-EVF-1190","ge-EVF-1191","ge-EVF-1192","ge-EVF-1193","ge-EVF-1194","ge-EVF-1196","ge-EVF-1198","ge-EVF-1199"]);
const PALATAL_REVIEW=Object.freeze({
  "xl-61": "Se marca cl- completo: la lateral palatal histórica /ʎ/ no es la suma de dos l; la u consonántica escrita v no es otra norma.",
  "xl-122": "Se marca li ante u, no una i aislada: la yod participa en la palatalización de l. La consonante medieval palatal acaba en la j moderna.",
  "xl-257": "Se marca di ante u: la yod palataliza la dental, que acaba en y; no se marca consonantización independiente de i.",
  "xl-804": "Se marca nn completo; su resultado es la nasal palatal /ɲ/, no una n simple.",
  "xl-842": "El grupo gn da la nasal palatal /ɲ/. Se señala gn completo y se diferencia de la abertura de i.",
  "xl-851": "Se marca pl- completo; la g latina ya era sonora y permanece, sin sonorización.",
  "xl-46": "La geminada nn da /ɲ/ y no n; se evalúa palatalización, no simplificación.",
  "xl-48": "La grafía ll se conserva, pero el sonido cambia de lateral geminada a lateral palatal histórica; p intervocálica > b es otra norma.",
  "xl-60": "Palatalización de cl- en ll- y apócope de e final del infinitivo; esta última es también seleccionable.",
  "xl-63": "La geminada ll se convierte en una lateral palatal histórica /ʎ/; se marcan también la diptongación de ŏ y la abertura de u final.",
  "xl-69": "Se selecciona li, no la i tónica precedente: esta última experimenta abertura independiente. La j moderna procede de una consonante palatal medieval.",
  "xl-127": "La geminada ll se convierte en /ʎ/ histórica aunque la escritura no cambie; la diptongación es independiente.",
  "xl-183": "El grupo ct desarrolla una yod en su evolución a ch; no se presupone abertura de u tónica ante este grupo.",
  "xl-227": "La geminada nn se palataliza en /ɲ/; no se evalúa además simplificación de nn.",
  "xl-827": "Se señala ct completo: la yod de este grupo favorece la conservación de i; se evalúa también la abertura de u final.",
  "xl-97": "Se marcan m y n por separado porque la i latina se pierde por síncopa. El grupo secundario mn da ñ, no mbr.",
  "xl-98": "Se marcan m y n por separado porque la i latina se pierde por síncopa. El grupo secundario mn da ñ, no mbr.",
  "xl-146": "Se marca nn completo para palatalización y e final del infinitivo para apócope.",
  "xl-192": "Se marca ti ante vocal: la yod origina una sibilante medieval, escrita z en el resultado moderno, no una consonantización independiente.",
  "xl-194": "Ti ante vocal se transforma en una sibilante medieval; la z actual no se interpreta como consonante palatal sincrónica.",
  "xl-209": "Se marca li ante vocal y se evalúa además la apócope de e final, distinta de la pérdida fija de m.",
  "xl-255": "Se marca di ante vocal para palatalización; la i no se evalúa por separado. La e final del infinitivo se pierde por apócope.",
  "xl-273": "Se marca ti, no toda la secuencia tion: su evolución histórica produce una sibilante; apócope de e final tras n.",
  "xl-283": "Se marca ni ante vocal para obtener la nasal palatal ñ; la e final se pierde por apócope.",
  "ge-EVF-0813": "Se marca ll geminada: su resultado es /ʎ/ histórica, no una geminada en castellano. Abertura de u final y pérdida fija de m.",
  "ge-EVF-0817": "Se marca ll para palatalización y e final para apócope; collar no conserva una lateral geminada latina.",
  "ge-EVF-0852": "La ligadura æ representa el diptongo latino ae; su monoptongación se evalúa aparte de gn > ñ y de la apócope de e final.",
  "ge-EVF-0239": "Se marca pl- completo, no solo l; la ā tónica se conserva y la u final se abre en o."
});
const GREEK_GRAPH_NOTES=Object.freeze({ph:'El dígrafo latino ph representa la letra griega φ; en castellano se escribe f. No es aspiración de f.',th:'El dígrafo latino th representa θ; en castellano se escribe t. No es pérdida aislada de h.',ch:'El dígrafo latino ch representa χ; en esta adaptación representa una velar, no la africada castellana ch.',y:'La grafía latina y representa υ griega; se adapta como i, no como consonantización.'});
function clarifyGreekAndPalatal(word){
 if(GREEK_GRAPH_REVIEW.has(word.id)){
  const letters=[...word.latin];
  const changes=word.changes.map(c=>{
   if(c.rule!=='GRIE')return nameChange(c);
   const [a,b]=c.spans[0],fragment=letters.slice(a,b).join('').toLowerCase();
   const note=GREEK_GRAPH_NOTES[fragment]+(fragment==='ch'?' Se escribe '+c.output+' en este contexto.':'');
   return {...c,note:ruleName('GRIE')+': '+note};
  });
  const graphs=changes.filter(c=>c.rule==='GRIE').map(c=>letters.slice(...c.spans[0]).join('')+' → '+c.output);
  const additional=changes.filter(c=>!['GRIE','FIX_M'].includes(c.rule)).map(c=>ruleName(c.rule)+' ('+(c.spans.length?letters.slice(...c.spans[0]).join(''):'inserción')+' → '+c.output+')');
  const final=changes.some(c=>c.rule==='FIX_M')?' Se aplica también la pérdida fija de -m.':'';
  const context=word.explanation.replace(/\s*\(Importación automática con correspondencia ortográfica comprobada; no constituye certificación filológica adicional\.\)$/u,'')
   .replace(/; solo se analiza N10\./u,'.').replace(/Sin cambios populares adicionales exigibles: solo adaptación gráfica N10\./u,'').replace(/; solo se examina y > i\./u,'.');
  return {...word,changes,explanation:context+' Grafías que se seleccionan por separado: '+graphs.join('; ')+'. '+(additional.length?'Otras normas evaluables según el catálogo docente: '+additional.join('; ')+'. ':'')+final+' La adaptación culta, cuando corresponde, no demuestra una transmisión patrimonial continua.'};
 }
 const note=PALATAL_REVIEW[word.id];
 if(note){
  const explanation=word.id==='xl-60'?'clamare > llamar: '+note:word.explanation+' '+note;
  return {...word,changes:word.changes.map(nameChange),explanation};
 }
 if(word.id==='xl-616')return {...word,changes:word.changes.map(nameChange),explanation:'tonare > tronar: epéntesis de r después de t inicial (no prótesis) y apócope de e final del infinitivo. La o pretónica no diptonga.'};
 return word;
}
export function assertCastilianGreekGraphs(words){
 for(const w of words){
  const letters=[...w.latin];
  for(const c of w.changes.filter(c=>c.rule==='GRIE')){
   const [a,b]=c.spans[0]??[];
   const fragment=letters.slice(a,b).join('').toLowerCase();
   const expected={ph:['f'],th:['t'],ch:['c','qu'],y:['i']}[fragment];
   if(c.spans.length!==1||!expected?.includes(c.output))throw Error('Evolutio: grafía griega incoherente '+w.latin);
  }
 }
}
// Vocalismo: correcciones de etapas y de la selección de vocales originales.
const VOCALIC_REVIEW=Object.freeze({
  "xl-26": "La monoptongación afecta al diptongo au completo; la c posterior al diptongo permanece sorda, no se marca sonorización.",
  "xl-40": "La ligadura æ representa ae: primero monoptongación en e abierta, luego diptongación en ie por su carácter tónico. Ambas normas se señalan sobre æ.",
  "xl-245": "La ligadura œ representa oe, cuyo resultado es e cerrada; no se deduce diptongación por el mero acento tónico.",
  "xl-248": "La ŏ es breve aunque la sílaba por sea larga por posición. La coda r no impide la diptongación.",
  "xl-320": "La ĕ es breve aunque la sílaba ter sea larga por posición ante rr. La vibrante geminada se conserva como vibrante múltiple.",
  "xl-567": "La primera o diptonga y la segunda vocal, u final, se abre: se señalan fragmentos distintos. La f se conserva ante ue.",
  "xl-30": "La u de au no se pierde por síncopa: se marca au completo y, por separado, la abertura de u final.",
  "xl-42": "Æ representa ae; la e abierta resultante de la monoptongación tónica diptonga posteriormente. Ambas normas recaen sobre la misma ligadura.",
  "xl-44": "La segunda e es tónica: la sílaba len es larga por posición ante nt, aunque su vocal sea breve.",
  "xl-54": "La u integrada en au no es una vocal postónica independiente; la monoptongación se señala sobre au completo.",
  "xl-110": "El DLE remite a fēnum; faenum es variante latina. El resultado e no diptonga en este caso y la u final se abre en o.",
  "xl-113": "La ĕ tónica es breve y diptonga; la f se conserva ante el diptongo, al igual que en fiesta.",
  "xl-118": "La sílaba fes es larga por posición, pero la ĕ es breve; se evalúa diptongación y no aspiración.",
  "xl-126": "La monoptongación de œ y la síncopa de d son independientes; se conserva el hiato eo resultante y se abre u final.",
  "xl-147": "La h etimológica no se añade por prótesis ni procede de f; se marca solo la ĕ tónica.",
  "xl-151": "Se distingue la diptongación de ŏ tónica de la abertura de u final. La h es etimológica.",
  "xl-175": "La d intervocálica desaparece por síncopa; la e final por apócope. La reducción au > o se marca sobre el diptongo completo.",
  "xl-199": "Se marcan au completo y u final por separado; la terminación -um no se trata como una única abertura.",
  "xl-268": "La t era intervocálica antes de su sonorización; diptongación y sonorización son independientes.",
  "xl-757": "La e final desaparece por apócope después de l; la u de au pertenece al diptongo, no es síncopa.",
  "xl-71": "Cornu es forma de neutro sin -m; se marcan dos cambios vocálicos distintos, no una pérdida fija inexistente.",
  "xl-132": "La primera o tónica diptonga; la u final se abre. Foro no presenta diptongación.",
  "xl-278": "Además de la diptongación y sonorización, se evalúa la apócope de t final de la tercera persona.",
  "xl-313": "La secuencia resultante ee no se presupone: ae > e, síncopa de d y conservación del hiato ea en tea.",
  "xl-315": "La primera u forma parte de au; la segunda es final y se abre en o.",
  "xl-503": "Saeptum presenta ae > e sin diptongación; se evalúan además simplificación de pt y abertura de u final. La variante latina septum ayuda a explicar el resultado.",
  "xl-514": "La f no se conserva en este caso pese a la diptongación; hiel conserva h gráfica de la aspiración histórica. No generalizar la conservación de f ante ie.",
  "xl-576": "El grupo mbr ya existe en latín; no se aplica la norma específica -MIN- → -MBR-. Se distingue la abertura final de la diptongación tónica.",
  "xl-577": "La e final se pierde por apócope tras s; ss se simplifica, no se sonoriza.",
  "xl-582": "La u consonántica latina se escribe v en castellano; no se marca consonantización. La diptongación afecta a o.",
  "xl-747": "Au se monoptonga, d intervocálica se pierde por síncopa y e final por apócope. La tilde de oír señala el hiato oi.",
  "xl-520": "Se evalúa aspiración pese a la diptongación; la conservación de f ante ue no es absoluta. Ss se simplifica.",
  "xl-750": "El infinitivo frecuentativo latino ausare da osar; se evalúan monoptongación y apócope, no abertura de u.",
  "xl-785": "La u de au no es independiente; se marca el diptongo completo y la apócope de e final.",
  "ge-EVF-0008": "Ae es pretónico en aetātem, por lo que no se añade diptongación. Las dos t intervocálicas se sonorizan; la e final sufre apócope.",
  "ge-EVF-0203": "Se marcan ĕ tónica, t intervocálica y u final por separado; no se omite la abertura.",
  "ge-EVF-0230": "La c permanece sorda tras el diptongo au; la monoptongación no implica una sonorización posterior obligatoria.",
  "ge-EVF-0246": "La ŏ tónica diptonga pese a estar en sílaba cerrada; el grupo rc se conserva y u final se abre.",
  "ge-EVF-0562": "Se marca la segunda e (tónica), no la inicial del prefijo des-. La u final se abre.",
  "ge-EVF-0555": "La primera e diptonga y la segunda e, final, sufre apócope; no se marcan ambas como diptongación.",
  "ge-EVF-0572": "La h es etimológica; no representa aspiración de f. La diptongación no exige prótesis.",
  "ge-EVF-0592": "La rr latina se conserva como vibrante múltiple; no hay simplificación ni sonorización.",
  "ge-EVF-1067": "La e tónica diptonga y u final se abre; la a postónica permanece. No toda palabra esdrújula presenta síncopa.",
  "ge-EVF-1074": "La acepción de cuento aquí es contera o puntal; no se deben aplicar al étimo contum las transformaciones de computum."
});
const VOCALIC_SPECIAL=Object.freeze({
  "xl-32": "aut > o: monoptongación de au en o y apócope de t final. La conjunción pierde la consonante final; no es la pérdida fija de -m.",
  "xl-583": "pedem > pie: diptongación de ĕ tónica en ie, síncopa de d intervocálica y apócope de e final según la correspondencia con el resultado actual. Pérdida fija de -m.",
  "xl-585": "pellem > piel: diptongación de ĕ tónica en ie, simplificación de ll en l y apócope de e final. Pérdida fija de -m. Se evalúa la correspondencia con el castellano actual."
});
function clarifyVocalism(word){
 const special=VOCALIC_SPECIAL[word.id],note=VOCALIC_REVIEW[word.id];
 if(!special&&!note)return word;
 let changes=word.changes;
 if(word.id==='xl-32')changes=[...changes.map(c=>c.rule==='MONOP'?{...c,note:'El diptongo au se monoptonga en o.'}:c),{id:'t2',rule:'APOC',spans:[[2,3]],output:'∅',note:'Se pierde la t final de la conjunción.'}];

 return {...word,changes:changes.map(nameChange),explanation:special??word.explanation+' '+note};
}
// Explicaciones directas del resultado castellano actual, sin etapas intermedias evaluables.
const DIRECT_RESULT_REVIEW=Object.freeze({
  "xl-35": "Síncopa de d interior y apócope de e final del infinitivo. La a y la e que quedan en contacto forman el hiato de caer.",
  "xl-52": "Sonorización de t intervocálica en d. La e y las dos a permanecen; pérdida fija de -m.",
  "xl-184": "Dos aberturas distintas: la ŭ tónica y la u final pasan a o. Sonorización de p intervocálica en b y pérdida fija de -m.",
  "xl-342": "Abertura de i en e y simplificación de la geminada tt en t; no se sonoriza esa t. La u consonántica se escribe v. Pérdida fija de -m.",
  "xl-359": "Abertura de ĭ tónica en e y de u final en o. La b ya es sonora en latín; pérdida fija de -m.",
  "xl-915": "Simplificación de ns en s; no se marca síncopa aislada de n. Pérdida fija de -m.",
  "xl-34": "Diptongación de ŏ tónica en ue; se conserva la a final. Pérdida fija de -m.",
  "xl-47": "Sonorización de p intervocálica en b y apócope de la última e, no de la e interior.",
  "xl-74": "Síncopa de d intervocálica y apócope de la última e; las dos e interiores del resultado se conservan en hiato.",
  "xl-84": "Sonorización de t intervocálica en d y abertura de u final en o. La d inicial ya es sonora. Pérdida fija de -m.",
  "xl-99": "Sonorización de c intervocálica en g y apócope de e final tras n. Pérdida fija de -m.",
  "xl-112": "Aspiración de f inicial, sonorización de t intervocálica en d y abertura de u final en o. Pérdida fija de -m.",
  "xl-119": "Aspiración de f inicial, sonorización de c intervocálica en g y abertura de u final en o. La i tónica se conserva. Pérdida fija de -m.",
  "xl-123": "Aspiración de f inicial y abertura de u final en o; se conserva la i tónica. Pérdida fija de -m.",
  "xl-128": "Diptongación de ŏ tónica en ue pese a la sílaba cerrada; se conserva f inicial. Pérdida fija de -m.",
  "xl-169": "Sonorización de c intervocálica en g y abertura de u final en o; la a tónica permanece. Pérdida fija de -m.",
  "xl-177": "Síncopa de g interior y apócope de e final. La secuencia ee de leer no constituye un diptongo latino ni se monoptonga.",
  "xl-180": "Síncopa de g interior y apócope de e final. La i se conserva y no hay consonantización.",
  "xl-181": "Sonorización de t intervocálica en d, apócope de e final y pérdida fija de -m. No se modifica la i.",
  "xl-226": "Abertura de u tónica en o y simplificación de mb en m; la b no se marca como síncopa separada. Pérdida fija de -m.",
  "xl-271": "Sonorización de t intervocálica en d y apócope de e final. La u tónica se conserva. Pérdida fija de -m.",
  "xl-272": "Sonorización de p intervocálica en b y apócope de e final tras r; pérdida fija de -m.",
  "xl-282": "Sonorización de t intervocálica en d y abertura de u final en o. Pérdida fija de -m.",
  "xl-303": "Prótesis de e ante sp- y apócope de e final. Se conserva la i pretónica; no confundir espirar con expirar.",
  "xl-306": "Prótesis de e ante s + consonante y simplificación de qu en c por pérdida de la labialización. Se marca qu completo. Pérdida fija de -m.",
  "xl-422": "Abertura de i tónica en e y de u final en o; se marcan las dos vocales por separado. Pérdida fija de -m.",
  "xl-427": "Abertura de u pretónica en o, sonorización de t intervocálica en d y apócope de e final.",
  "xl-434": "Abertura de i tónica en e y de u final en o. Se conserva n. Pérdida fija de -m.",
  "xl-436": "Prótesis de e ante sp-, abertura de i en e, simplificación de ss en s y abertura de u final en o. Pérdida fija de -m.",
  "xl-443": "Abertura de las dos u en o, tónica y final; se conserva rd. Pérdida fija de -m.",
  "xl-519": "Aspiración de f inicial y sonorización de c intervocálica en g; la i tónica permanece. Pérdida fija de -m.",
  "xl-579": "Diptongación de ŏ tónica en ue; no hay abertura de u ni pérdida de vocal interior. Pérdida fija de -m.",
  "xl-587": "Diptongación de ŏ tónica en ue pese a la coda n; se conserva nt y e final. Pérdida fija de -m.",
  "xl-874": "Prótesis de e ante sc-; no se modifica la c ni se elimina la s. Pérdida fija de -m.",
  "xl-916": "Simplificación de ns en s; la u tónica permanece. Pérdida fija de -m.",
  "xl-50": "Sonorización de p intervocálica en b, abertura de u final del tema en o y apócope de t final. Caput es neutro y no lleva -m.",
  "xl-56": "Sonorización de p en b, abertura de u tónica en o y palatalización de ll en ll. No hay diptongo ae en este étimo; pérdida fija de -m.",
  "xl-83": "Sonorización de t intervocálica en d y apócope de e final del imperativo plural. La d inicial no experimenta sonorización.",
  "xl-117": "Aspiración de f inicial y apócope de e final tras r. La u consonántica se escribe v; pérdida fija de -m.",
  "xl-130": "Diptongación de ŏ tónica en ue en sílaba cerrada; se conserva f inicial y rt. Pérdida fija de -m.",
  "xl-136": "Aspiración de f inicial y abertura de u final en o; la primera u tónica permanece. Pérdida fija de -m.",
  "xl-137": "Aspiración de f inicial y abertura de ambas u en o; se conserva nd. Pérdida fija de -m.",
  "xl-138": "Aspiración de f inicial y abertura de u tónica en o. Se conserva rc, sin sonorización de c. Pérdida fija de -m.",
  "xl-140": "Palatalización de nn en ñ, sonorización de t intervocálica en d y abertura de u final en o. La i tónica permanece. Pérdida fija de -m.",
  "xl-206": "Diptongación de ŏ tónica en ue y palatalización de ll. Se conserva e final; pérdida fija de -m.",
  "xl-214": "Abertura de i tónica en e; gr se conserva y g ya es sonora. Pérdida fija de -m.",
  "xl-217": "Palatalización de ct en ch y abertura de u final en o. La otra u es consonántica y se escribe v. Pérdida fija de -m.",
  "xl-221": "Palatalización de ll en ll, no simplificación en l; pérdida fija de -m.",
  "xl-238": "Abertura de i tónica en e y palatalización de nn en ñ; se señalan i y nn por separado. Pérdida fija de -m.",
  "xl-243": "Palatalización de pl- en ll-. Se conserva la u vocálica y la u consonántica se escribe v. Pérdida fija de -m.",
  "xl-253": "Abertura de ambas u en o y palatalización de ll; tres fragmentos distintos. Pérdida fija de -m.",
  "xl-270": "Síncopa de g interior, abertura de i en e y simplificación de tt en t. Sagitta no contiene -m final.",
  "xl-290": "Abertura de i tónica en e y palatalización de gn en ñ. Signa no contiene -m final.",
  "xl-291": "Abertura de las dos primeras i en e, palatalización de li en j y apócope de e final. La tercera i pertenece al grupo li.",
  "xl-308": "Prótesis de e ante st-, palatalización de gn en ñ y abertura de u final en o. Pérdida fija de -m.",
  "xl-316": "Palatalización de ct en ch y abertura de u final en o; no hay diptongación de e. Pérdida fija de -m.",
  "xl-322": "Palatalización de x en j y apócope de e final. Se marca la x latina completa, que representa /ks/.",
  "xl-341": "Palatalización de ti ante vocal en ci y abertura de u final en o. La u inicial consonántica se escribe v; pérdida fija de -m.",
  "xl-420": "Abertura de i pretónica en e, sonorización de c intervocálica en g y apócope de e final.",
  "xl-433": "Abertura de i tónica en e; la u consonántica se escribe v y no se abre. Pérdida fija de -m.",
  "xl-449": "Abertura de ambas u en o; nc se conserva y no se sonoriza c tras n. Pérdida fija de -m.",
  "xl-452": "Abertura de u en o, simplificación de ss en s y apócope de e final. Pérdida fija de -m.",
  "xl-455": "Abertura de u tónica en o; se conserva nd. Pérdida fija de -m.",
  "xl-489": "Simplificación de pt en t y apócope de e final; se marca pt completo según el catálogo.",
  "xl-517": "Aspiración de f inicial y abertura de i en e; br ya está presente en latín. Pérdida fija de -m.",
  "xl-548": "Palatalización de ll en ll; la u inicial consonántica se escribe v. Pérdida fija de -m.",
  "xl-581": "Diptongación de o tónica en ue y abertura de u final en o; se conservan str. Pérdida fija de -m.",
  "xl-575": "Diptongación de e tónica en ie; la m es inicial y no existe -m final ni vocal final que se pierda.",
  "xl-810": "Palatalización de ll y abertura de u final en o; la b latina permanece. Pérdida fija de -m.",
  "xl-796": "Sonorización de c intervocálica en g, palatalización de ti ante vocal en z y apócope de e final. No se abre la u.",
  "xl-802": "Palatalización de li en j y abertura de u final en o. La i se selecciona con l, no como consonantización. Pérdida fija de -m.",
  "xl-823": "Palatalización de mn en ñ y abertura de u final en o. No hay i entre m y n ni evolución -MIN- a -MBR-. Pérdida fija de -m.",
  "xl-855": "Palatalización de ni en ñ y apócope de e final; se conserva qu inicial. Pérdida fija de -m.",
  "xl-864": "Prótesis de e ante st-, palatalización de nn en ñ y abertura de u final en o. Pérdida fija de -m.",
  "xl-865": "Prótesis de e ante str-, abertura de i tónica en e, palatalización de ct en ch y abertura de u final en o. Pérdida fija de -m.",
  "xl-343": "Sonorización de t intervocálica en d y apócope de e final del imperativo plural. Las dos u consonánticas se escriben v.",
  "ge-EVF-0366": "Abertura de u tónica en o; se conserva mb, a diferencia de palumbam > paloma. Pérdida fija de -m."
});
function clarifyDirectResult(word){
 const note=DIRECT_RESULT_REVIEW[word.id];
 return note?{...word,changes:word.changes.map(nameChange),explanation:word.latin+' > '+word.answers[0]+': '+note}:word;
}
// Último bloque: correspondencia directa, sin postular estadios intermedios.
const FINAL_DIRECT_IDS=new Set(["xl-748","xl-807","xl-812","xl-912","xl-919","ge-EVF-0009","ge-EVF-0016","ge-EVF-0187","ge-EVF-0188","ge-EVF-0201","ge-EVF-0234","ge-EVF-0240","ge-EVF-0258","ge-EVF-0261","ge-EVF-0285","ge-EVF-0320","ge-EVF-0322","ge-EVF-0324","ge-EVF-0326","ge-EVF-0328","ge-EVF-0331","ge-EVF-0332","ge-EVF-0334","ge-EVF-0337","ge-EVF-0338","ge-EVF-0339","ge-EVF-0343","ge-EVF-0345","ge-EVF-0350","ge-EVF-0351","ge-EVF-0359","ge-EVF-0360","ge-EVF-0363","ge-EVF-0365","ge-EVF-0370","ge-EVF-0371","ge-EVF-0372","ge-EVF-0380","ge-EVF-0382","ge-EVF-0383","ge-EVF-0385","ge-EVF-0390","ge-EVF-0391","ge-EVF-0395","ge-EVF-0403","ge-EVF-0404","ge-EVF-0405","ge-EVF-0406","ge-EVF-0408","ge-EVF-0411","ge-EVF-0416","ge-EVF-0443","ge-EVF-0449","ge-EVF-0450","ge-EVF-0452","ge-EVF-0545","ge-EVF-0548","ge-EVF-0556","ge-EVF-0565","ge-EVF-0589","ge-EVF-0596","ge-EVF-0757","ge-EVF-0812","ge-EVF-0814","ge-EVF-0860","ge-EVF-0869","ge-EVF-0882","ge-EVF-0884","ge-EVF-1009","ge-EVF-1010","ge-EVF-1022","ge-EVF-1024","ge-EVF-1025","ge-EVF-0311","ge-EVF-0800","ge-EVF-0818","ge-EVF-0834","ge-EVF-0868","ge-EVF-0278","ge-EVF-0352","ge-EVF-0364","ge-EVF-0379","ge-EVF-0393","ge-EVF-0423","ge-EVF-0437","ge-EVF-0503","ge-EVF-0550","ge-EVF-0837","ge-EVF-1011","ge-EVF-1058","ge-EVF-1060","ge-EVF-1073","ge-EVF-1144","ge-EVF-1145","ge-EVF-1146","ge-EVF-1147","ge-EVF-1148","ge-EVF-1149","ge-EVF-1150","ge-EVF-1151","ge-EVF-1153","ge-EVF-1154","ge-EVF-1155","ge-EVF-1156","ge-EVF-1157","ge-EVF-1158","ge-EVF-1159","ge-EVF-1160","ge-EVF-1161","ge-EVF-1163","ge-EVF-1164","ge-EVF-1165","ge-EVF-1166","ge-EVF-1167","ge-EVF-1168","ge-EVF-1169","ge-EVF-1170","ge-EVF-1173","ge-EVF-1174","ge-EVF-1175","ge-EVF-1176","ge-EVF-1177","ge-EVF-1180","ge-EVF-1201"]);
const FINAL_CULT_IDS=new Set(["ge-EVF-1144","ge-EVF-1145","ge-EVF-1146","ge-EVF-1147","ge-EVF-1148","ge-EVF-1149","ge-EVF-1150","ge-EVF-1151","ge-EVF-1153","ge-EVF-1154","ge-EVF-1155","ge-EVF-1156","ge-EVF-1157","ge-EVF-1158","ge-EVF-1159","ge-EVF-1160","ge-EVF-1161","ge-EVF-1163","ge-EVF-1164","ge-EVF-1165","ge-EVF-1166","ge-EVF-1167","ge-EVF-1168","ge-EVF-1169","ge-EVF-1170","ge-EVF-1173","ge-EVF-1174","ge-EVF-1175","ge-EVF-1176","ge-EVF-1177","ge-EVF-1180"]);
const FINAL_DIRECT_NOTES=Object.freeze({
  "xl-748": "Se conserva la variante aullam del banco docente; no debe confundirse con aula, voz de otro significado.",
  "xl-807": "La ligadura æ representa ae; ll se palataliza, no se simplifica en l.",
  "xl-812": "A diferencia de cepullam, este étimo presenta la ligadura æ y exige monoptongación.",
  "xl-912": "No se elimina la n por síncopa independiente: la norma del catálogo es simplificación de ns.",
  "xl-919": "La geminada ss se simplifica sin sonorización. Se conserva la p inicial.",
  "ge-EVF-0009": "Se selecciona li completo, no la i aislada como consonantización.",
  "ge-EVF-0016": "Se selecciona ns completo, no una síncopa aislada de n.",
  "ge-EVF-0187": "Se conserva el hiato ae del resultado maestra; no se marca monoptongación de un diptongo latino.",
  "ge-EVF-0188": "Se conserva el hiato ae del resultado maestro. No se monoptonga un diptongo latino.",
  "ge-EVF-0201": "La d ya es sonora en latín y se mantiene; la sonorización afecta a c.",
  "ge-EVF-0234": "La sílaba con r es larga por posición, pero su vocal ĕ es breve.",
  "ge-EVF-0240": "Se conserva la g como resultado de c; plegar no comparte exactamente estas marcas.",
  "ge-EVF-0258": "Se trata de rallo, sustantivo; ll no se reduce a l.",
  "ge-EVF-0261": "La p intervocálica da b; la r inicial permanece.",
  "ge-EVF-0285": "La u es consonántica y se escribe v; la diptongación afecta a ĕ.",
  "ge-EVF-0320": "La ĕ es breve aunque la sílaba sea larga por posición ante st.",
  "ge-EVF-0322": "La apócope afecta a la última e del imperativo plural, no a ē tónica.",
  "ge-EVF-0324": "La t inicial no se sonoriza: solo la segunda t.",
  "ge-EVF-0326": "La c es intervocálica; r y t permanecen.",
  "ge-EVF-0328": "La u inicial consonántica se escribe v; la secuencia ai resultante no es diptongación de una vocal breve.",
  "ge-EVF-0331": "La u inicial es consonántica; la e final se conserva.",
  "ge-EVF-0332": "Se conserva la e de la primera sílaba y se pierde solo la última e.",
  "ge-EVF-0334": "La primera u es consonántica; se marca i interior y u final.",
  "ge-EVF-0337": "La u inicial se escribe v; se mantienen i y u vocálicas.",
  "ge-EVF-0338": "Se conserva i tónica; la u inicial se representa con v sin otra norma seleccionable.",
  "ge-EVF-0339": "La e final sufre apócope; la u inicial es consonántica.",
  "ge-EVF-0343": "La primera t se conserva después de n; se sonoriza la segunda t intervocálica.",
  "ge-EVF-0350": "Ambas b ya eran sonoras. La e final del infinitivo desaparece, no la interior.",
  "ge-EVF-0351": "La abertura de i y u se marca en dos lugares; t se sonoriza.",
  "ge-EVF-0359": "Se conservan ambas c; no hay sonorización.",
  "ge-EVF-0360": "El grupo st se conserva y no necesita prótesis.",
  "ge-EVF-0363": "La abertura afecta a i medial, no a o inicial.",
  "ge-EVF-0365": "Se conserva mp: p no era intervocálica.",
  "ge-EVF-0370": "Se mantiene rr; no se señala simplificación de la vibrante.",
  "ge-EVF-0371": "Rt permanece; no se sonoriza t tras r.",
  "ge-EVF-0380": "La b latina no procede de sonorización.",
  "ge-EVF-0382": "Se marca la primera u y la final; la o del sufijo -osum ya estaba presente.",
  "ge-EVF-0385": "Se conserva mp y se sonoriza t intervocálica.",
  "ge-EVF-0390": "Las dos i iniciales cambian a e; la tercera i permanece.",
  "ge-EVF-0391": "El grupo tr se conserva.",
  "ge-EVF-0395": "El grupo ngu se conserva; la u de gu ante a se pronuncia.",
  "ge-EVF-0403": "Se conserva n y o; la e final se pierde tras r.",
  "ge-EVF-0404": "La u interior se conserva y la u final se abre.",
  "ge-EVF-0405": "El grupo sc interior permanece; no hay prótesis.",
  "ge-EVF-0408": "La u consonántica se escribe v; g se conserva sin sonorización.",
  "ge-EVF-0411": "El grupo gr ya estaba en latín.",
  "ge-EVF-0416": "La i pretónica se abre; se conserva d.",
  "ge-EVF-0443": "La e final sufre apócope tras r.",
  "ge-EVF-0449": "La p permanece tras r; no hay sonorización.",
  "ge-EVF-0450": "La rr permanece como vibrante múltiple.",
  "ge-EVF-0452": "El grupo lm se conserva; no confundir la m interior con la final fija.",
  "ge-EVF-0545": "La u inicial es consonántica, la u interior vocálica permanece y rr se conserva.",
  "ge-EVF-0548": "La u inicial se escribe v y la u final se abre; se marca e tónica para diptongación.",
  "ge-EVF-0565": "Se conserva f inicial pese a la diptongación.",
  "ge-EVF-0589": "Se conserva rt; no se sonoriza t después de r.",
  "ge-EVF-0596": "Se conserva rt y e final.",
  "ge-EVF-0757": "Coto en el sentido de terreno delimitado; la t posterior a au se mantiene.",
  "ge-EVF-0812": "Ll se marca completo como palatalización.",
  "ge-EVF-0814": "Cilia es plural neutro latino; no lleva m final.",
  "ge-EVF-0860": "Se selecciona nn completo; no hay simplificación en n.",
  "ge-EVF-0869": "Se distingue ll de t intervocálica y de u final.",
  "ge-EVF-0882": "La e inicial se añade por prótesis, no por abertura.",
  "ge-EVF-0884": "La u tónica se conserva; la e inicial es protética.",
  "ge-EVF-1009": "Se marcan c y t por separado; la primera u permanece.",
  "ge-EVF-1010": "La e final se conserva; no hay apócope.",
  "ge-EVF-1022": "La u interior se conserva; solo se abre la final.",
  "ge-EVF-1024": "La t de st inicial se conserva; solo se sonoriza la intervocálica.",
  "ge-EVF-1025": "La t del grupo str inicial se conserva; solo se sonoriza la intervocálica.",
  "ge-EVF-0311": "La p intervocálica se sonoriza; la b de rb ya era sonora.",
  "ge-EVF-0800": "Se selecciona li completo, no una i aislada; la u final se abre.",
  "ge-EVF-0818": "La primera i se abre; la segunda pertenece al grupo li.",
  "ge-EVF-0834": "Se conserva i tónica; ll se palataliza.",
  "ge-EVF-0868": "El grupo ct da ch; la u permanece.",
  "ge-EVF-0278": "Las dos t y la c son intervocálicas; la u interior y la i se conservan.",
  "ge-EVF-0352": "La u consonántica se escribe v; las dos t se sonorizan.",
  "ge-EVF-0364": "La u consonántica se escribe v y se conserva nc.",
  "ge-EVF-0379": "La u consonántica se escribe v; ambas t intervocálicas dan d.",
  "ge-EVF-0393": "La u consonántica se escribe v; ambas t intervocálicas dan d.",
  "ge-EVF-0423": "Se conserva sc interior; no hay prótesis.",
  "ge-EVF-0437": "Se conserva b latina y el grupo rn.",
  "ge-EVF-0503": "Se marca pt completo como simplificación; la e inicial es protética.",
  "ge-EVF-0550": "La u consonántica se escribe v; se selecciona ll completo.",
  "ge-EVF-0837": "El grupo gr inicial permanece; ll se palataliza.",
  "ge-EVF-1011": "La r y t se conservan; solo p se sonoriza.",
  "ge-EVF-1058": "Se señala g interior como síncopa, i como abertura y tt como simplificación.",
  "ge-EVF-1060": "Trébede es el resultado indicado, relacionado con tripes, tripedis; se conserva d latina y e final.",
  "ge-EVF-1073": "Uirilia es plural neutro latino; verija designa la región inguinal o púbica.",
  "ge-EVF-1154": "Cesura es un cultismo de terminología métrica.",
  "ge-EVF-1173": "Se conserva ct en prefecto; no hay palatalización.",
  "ge-EVF-1176": "Escena exige también prótesis ante sc-.",
  "ge-EVF-1180": "Se marca ss entero para simplificación, y la e final para apócope.",
  "ge-EVF-1201": "Adaptación culta: se conserva l y se simplifica pt en t; no se supone transmisión patrimonial continua."
});
function clarifyFinalDirect(word){
 if(!FINAL_DIRECT_IDS.has(word.id))return word;
 const letters=[...word.latin];
 const marked=word.changes.filter(c=>c.rule!=='FIX_M');
 const changes=word.changes.map(c=>{
  if(c.rule==='FIX_M')return c;
  const fragment=c.spans.map(([a,b])=>letters.slice(a,b).join('')).join(' + ');
  const location=c.spans.length?' (posición '+(c.spans[0][0]+1)+(c.spans[0][1]-c.spans[0][0]>1?'–'+c.spans[0][1]:'')+')':'';
  const desc=c.rule==='PROT'?'e inicial ante s + consonante':fragment+' → '+(c.output||'∅')+location;
  return {...c,note:ruleName(c.rule)+': '+desc+'.'};
 });
 const summary=changes.filter(c=>c.rule!=='FIX_M').map(c=>c.note).join(' ');
 const final=word.changes.some(c=>c.rule==='FIX_M')?' Pérdida fija de -m.':'';
 const cult=FINAL_CULT_IDS.has(word.id)?' Adaptación culta o de tradición escrita: la monoptongación del diptongo representado por la ligadura se evalúa según el catálogo, sin presuponer transmisión patrimonial.':'';
 const detail=FINAL_DIRECT_NOTES[word.id]?' '+FINAL_DIRECT_NOTES[word.id]:'';
 return {...word,changes,explanation:word.latin+' > '+word.answers[0]+': '+summary+final+cult+detail};
}
// En este bloque todas las anotaciones son independientes y reconstruyen el resultado moderno.
export function assertFinalDirectResults(words){
 const normalize=value=>value.toLowerCase().normalize('NFD').replace(/[\u0301\u0304\u0306]/g,'').normalize('NFC').replace(/v/g,'u');
 for(const w of words.filter(w=>FINAL_DIRECT_IDS.has(w.id))){
  const letters=[...w.latin];
  const edits=w.changes.flatMap(c=>c.spans.length?c.spans.map(([a,b])=>[a,b,c.output==='∅'?'':c.output]):[[c.anchor,c.anchor,c.output]]).sort((a,b)=>b[0]-a[0]);
  for(const [a,b,value] of edits)letters.splice(a,b-a,value);
  if(!w.answers.some(answer=>normalize(answer)===normalize(letters.join(''))))throw Error('Evolutio: resultado directo incoherente '+w.latin);
 }
}
const EXCEL_SOURCE={file:'ev fon.xlsx',sheet:'Banco',lot:22,
 sha256:'4906009efe81c7422c5992a8fae7fdf86879b1eca2e724e26589be4f2553d1c3'};
const EXCEL_ROWS=`27|audīte|oíd|M0-2=o,S4=d,C5=∅
28|audītum|oído|M0-2=o,I2=∅,S4=d,A5=o
73|coturnicem|codorniz|S2=d,A3=o,P7=z,C8=∅
93|directum|derecho|A1=e,P4-6=ch,A6=o
101|duplicare|doblegar|A1=o,S2=b,S5=g,C8=∅
104|exitum|ejido|P1=j,S3=d,A4=o
116|fervĕntem|hirviente|H0=h,D4=ie
158|iŏvis|jueves|N0=j,D1=ue,A3=e
159|iudicem|juez|N0=j,I3=∅,P4=z,C5=∅
171|laicum|lego|M1-3=e,S3=g,A4=o
176|legem|ley|P2=y,C3=∅
193|mancipum|mancebo|P3=c,A4=e,S5=b,A6=o
293|sŏcrum|suegro|D1=ue,S2=g,A4=o
429|recuperare|recobrar|I5=∅,S4=b,A3=o,C9=∅
454|umbilicum|ombligo|A0=o,I3=∅,S6=g,A7=o
574|leporem|liebre|D1=ie,S2=b,I3=∅
717|animalia|alimaña|T1-6=l…n,P5-7=ñ
745|æstuarium|estero|M0=e,I3=∅,I6=∅,A7=o
770|lautiam|loza|M1-3=o,P3-5=z
784|pauperem|pobre|M1-3=o,S3=b,I4=∅
860|rixosum|rijoso|P2=j,A5=o
951|carricare|cargar|L2-4=r,I4=∅,S5=g,C8=∅
964|follicare|holgar|H0=h,I4=∅,S5=g,C8=∅
977|litteratum|letrado|A1=e,L2-4=t,I4=∅,S7=d,A8=o
983|nubilum|nublo|I3=∅,A5=o
999|sæcularem|seglar|M1=e,S2=g,I3=∅,C7=∅
1007|venabulum|venablo|I5=∅,A7=o
1009|acetum|acedo|S3=d,A4=o`;
const EXCEL_NOTES={
 "27": "audīte > oíd: au > o, -t- intervocálica > -d- y pérdida de -e final. Es una forma verbal cuyo resultado también pertenece al paradigma morfológico.",
 "28": "audītum > oído: au > o, desaparición de -d- intervocálica y sonorización de -t- > -d-. La síncopa es aquí consonántica.",
 "73": "coturnicem > codorniz: -t- intervocálica > -d-, ŭ de sílaba átona > o; -c- ante e evoluciona a africada/sibilante escrita z y se pierde la -e final. La forma exige distinguir esa palatalización de un cambio puramente gráfico.",
 "93": "directum > derecho: el grupo -ct- > -ch- por evolución con yod. El primer vocalismo se explica mejor a partir de una variante vulgar dērectum, pues el étimo clásico dīrectum contiene ī larga; no marcar N01 como si fuera ĭ breve > e.",
 "101": "duplicare > doblegar: ŭ inicial > o; -p- ante l > -b- y -c- intervocálica > -g-; el vocalismo de la sílaba medial se reajusta en -ble-. «Doblar» procede de duplare y no debe atribuirse a duplicare.",
 "104": "exĭtum > ejido: x > antigua /ʃ/ > j moderna y -t- intervocálica > -d-. «Éxito» es un doblete culto; la forma ejido sigue otra vía fonética.",
 "116": "fervĕntem > hirviente: f- > h-; ĕ tónica en -vent- > ie. La e pretónica inicial pasa a i por ajuste del vocalismo átono, no por N01 (que describe i > e); la forma se relaciona con el paradigma de hervir.",
 "158": "iŏvis (dies) > jueves: resultado del nombre latino del día de Júpiter con i- consonántica > j- y vocalismo ue; explicar el sintagma «dies Iovis», no una palabra aislada equivalente a un día.",
 "159": "iudicem > juez: la secuencia palatal del étimo y la reducción de consonantes y vocales interiores dan el medieval «juez»; el ue de «juez» no debe etiquetarse automáticamente como ŏ > ue.",
 "171": "laicum > lego: el encuentro vocálico lai- se reduce en la tradición romance (atestiguado «leygo») y la -c- intervocálica se sonoriza en -g-. «Laico» es la forma culta.",
 "176": "legem > ley: g ante vocal palatal se debilita y reduce en la secuencia romance que desemboca en -y; la terminación latina se simplifica. Evitar una identificación mecánica de -g- > y sin fases intermedias.",
 "193": "mancipum (vulgar) > mancebo: ĭ > e, c ante vocal anterior pasa a articulación palatal/sibilante y -p- intervocálica > -b-. La etimología requiere la forma vulgar hispánica *mancipum.",
 "293": "La ŏ tónica pasa a ue; el grupo -cr- se reestructura como -gr- (sin atribuirlo a la sonorización estrictamente intervocálica).",
 "429": "Recuperare > recobrar: ŭ > o, -p- > -b-, síncopa de vocal interior en el grupo -br-.",
 "454": "Umbilicum > ombligo: ŭ > o, síncopa de vocal interior (umblicum) y -c- intervocálica > -g-.",
 "574": "Lepŏrem > liebre: pérdida de vocal postónica, -p- > -b- y diptongación de e tras el reajuste acentual. La cadena incluye cambios de acento.",
 "717": "Animalia > alimaña: intercambio de posición de n y l (animália > *alimania) y palatalización de -ni- ante vocal > ñ; se simplifica la cadena para fines didácticos.",
 "745": "Aestuarium > estero: ae > e y contracción del grupo vocálico medial -uario- > -ero; doblete culto: estuario. La reducción no obedece solo a monoptongación.",
 "770": "Lautiam > loza: au > o y -ti- ante vocal > sibilante castellana z; la propuesta etimológica tradicional es objeto de discusión.",
 "784": "Pauperem > pobre: au > o, -p- intervocálica > b y pérdida de la vocal interior pretónica.",
 "860": "Rixosum > rijoso: x (/ks/) > j en voz tradicional; significa 'propenso a riñas' o 'lascivo'.",
 "951": "Carricare > cargar: síncopa de i, simplificación de -rr- intervocálica y sonorización de -c- > g.",
 "964": "Follicare > folgar > holgar: f- > h-, síncopa de i y sonorización -c- > g. La ll latina no produjo ll palatal en este grupo.",
 "977": "Litteratum > letrado: abertura de ĭ > e, síncopa de e, simplificación de -tt- y sonorización de la dental del sufijo -atum.",
 "983": "Nubilum > nublo: síncopa de la vocal postónica. Convivencia con el cultismo nublado de formación derivada diferente.",
 "999": "Sæcularem > seglar: ae > e, -c- intervocálica > g y síncopa de u. Doblete culto: secular.",
 "1007": "Venabulum > venablo: síncopa de u postónica.",
 "1009": "Acetum > acedo: -t- intervocálica > d. El resultado «aceto» es voz culta o préstamo, no el patrimonial."
};
export const EXCEL_ADDITIONS=Object.freeze(EXCEL_ROWS.split('\n').map(line=>{
 const word=rowToWord(line);
 return clarifyConsonantization({...word,source:{...word.source,...EXCEL_SOURCE},
  explanation:EXCEL_NOTES[word.source.row]});
}));
export const CASTILIAN_ADDITIONS=Object.freeze(RAW.split('\n').map(rowToWord).map(word=>{
 const note=ADDITION_NOTES[word.source.row];
 return clarifyLiquidChanges(clarifyConsonantization(clarifySonorization(note?{...word,explanation:word.explanation+' '+note}:word)));
}));
if(CASTILIAN_ADDITIONS.length!==100)throw Error('Lote castellano: deben constar 100 fichas exactas.');

// Correcciones filológicas por ID y cambio; la fuente vendorizada permanece intacta.
const SYNCOPE_FIXES=Object.freeze({
 'xl-29':'auricŭlam',
 'xl-80':'cunicŭlum'
});
// Intervalos documentados por la propia explicación de cada ficha.
const POSITION_FIXES=new Map([["xl-36",["cæcare","t2","SONOR",0,2]],["xl-37",["cæcum","t3","SONOR",0,2]],["xl-78",["cucullum","t2","SONOR",0,2]],["xl-246",["pŏpŭlum","t2","SONOR",0,2]],["xl-87",["decollare","t3","APOC",1,8]],["xl-201",["meliorem","t2","APOC",1,6]],["xl-921",["pensare","t2","APOC",1,6]],["xl-509",["temptare","t2","APOC",1,7]],["xl-825",["despoliare","t2","APOC",1,9]],["xl-285",["serpĕntem","t1","DIPT",1,4]]]);
const EDITORIAL_COMPLETIONS=Object.freeze({
  "xl-196": {
    "latin": "mataxam",
    "note": "La yod del grupo x favorece además el cierre de a pretónica en e. No es una abertura de i/u."
  },
  "xl-1027": {
    "latin": "calcem",
    "change": {
      "rule": "PALAT",
      "spans": [
        [
          3,
          4
        ]
      ],
      "output": "z",
      "note": "La segunda c, ante e, se palataliza históricamente y acaba en la sibilante escrita z."
    },
    "replace": {
      "id": "t2",
      "note": "Apócope: cae la -e final de calce en la forma castellana coz."
    },
    "explanation": "Calcem > coz: vocalización de -al- > au > o, palatalización histórica de la segunda c ante e (z actual), apócope de e y pérdida fija de m. No confundir con cauce (< calicem)."
  },
  "xl-1028": {
    "latin": "falcem",
    "change": {
      "rule": "PALAT",
      "spans": [
        [
          3,
          4
        ]
      ],
      "output": "z",
      "note": "La c ante e se palataliza históricamente y acaba en z."
    },
    "explanation": "Falcem > hoz: aspiración de f inicial, vocalización de -al- > au > o, palatalización histórica de c ante e (z actual), apócope de e y pérdida fija de m."
  },
  "xl-1034": {
    "latin": "luminaria",
    "change": {
      "rule": "METAT",
      "spans": [
        [
          5,
          8
        ]
      ],
      "output": "er",
      "note": "-aria evoluciona por metátesis a -aira y después a -era, según el mismo criterio didáctico que -arium > -ero."
    },
    "replace": {
      "id": "t1",
      "note": "El grupo -min- pasa a -mbr- en lumbrera."
    },
    "explanation": "Luminaria (plural neutro) > lumbrera: transformación -min- > -mbr- y metátesis de -aria > -aira > -era. «Luminaria» es el doblete culto."
  }
});
function completeCastilianSourceWords(words){
 const found=new Set();
 const result=words.map(word=>{
  const entry=EDITORIAL_COMPLETIONS[word.id];
  if(!entry)return word;
  if(word.latin!==entry.latin)throw Error('Evolutio: étimo editorial alterado '+word.id);
  found.add(word.id);
  let changes=word.changes.map(c=>c.id===entry.replace?.id?{...c,note:entry.replace.note}:c);
  if(entry.change){
   const id='t'+(changes.length+1);
   if(changes.some(c=>c.id===id||c.rule===entry.change.rule))throw Error('Evolutio: cambio editorial duplicado '+word.id);
   changes=[...changes,{id,...entry.change}];
  }
  return {...word,changes,explanation:entry.explanation??word.explanation+' '+entry.note};
 });
 if(found.size!==Object.keys(EDITORIAL_COMPLETIONS).length)throw Error('Evolutio: faltan fichas editoriales');
 return result;
}
// Revisión de explicaciones y de las etapas documentadas en el banco histórico.
const HISTORICAL_REVIEW=Object.freeze({
  "xl-289": {
    "latin": "sigĭllum",
    "explanation": "sigĭllum > sello: abertura de i en e, síncopa del fragmento interior gĭ según la correspondencia con el resultado actual, palatalización de ll, abertura de u final y pérdida fija de -m. No se presupone una síncopa postónica.",
    "patches": {
      "t2": {
        "rule": "SINC",
        "spans": [
          [
            2,
            4
          ]
        ],
        "output": "",
        "note": "Desaparición del fragmento interior gĭ en el resultado actual; no se califica de postónico."
      }
    }
  },
  "xl-608": {
    "latin": "temperare",
    "explanation": "Temperare > templar: síncopa de la segunda e (pretónica respecto a la a de -are), disimilación de las dos vibrantes (la primera pasa a l) y apócope de e final del infinitivo.",
    "patches": {
      "t1": {
        "note": "Síncopa de la e pretónica intermedia (temperāre)."
      }
    }
  },
  "xl-145": {
    "latin": "grŏssum",
    "explanation": "grŏssum > grueso: diptongación de ŏ tónica en ue, simplificación de ss, abertura de u final en o y pérdida fija de -m."
  },
  "xl-125": {
    "latin": "flammam",
    "explanation": "flammam > llama: palatalización de fl- inicial en ll-, simplificación de mm y pérdida fija de -m. No hay aspiración de f aislada."
  },
  "xl-156": {
    "latin": "insŭlam",
    "explanation": "insŭlam > isla: simplificación de ns en s, síncopa de ŭ postónica y pérdida fija de -m. No hay diptongación."
  },
  "xl-165": {
    "latin": "labŏrāre",
    "explanation": "labŏrāre > labrar: síncopa de o pretónica y apócope de e final del infinitivo."
  },
  "xl-25": {
    "latin": "asĭnum",
    "explanation": "asĭnum > asno: síncopa de ĭ postónica, abertura de u final en o y pérdida fija de -m."
  },
  "xl-570": {
    "latin": "hederam",
    "explanation": "hederam > hiedra: diptongación de la primera e tónica en ie, síncopa de la segunda e postónica y pérdida fija de -m. La h es etimológica, no aspiración de f."
  },
  "xl-458": {
    "latin": "uiridem",
    "explanation": "uiridem > verde: abertura de la primera i en e, síncopa de la segunda i postónica y pérdida fija de -m."
  },
  "xl-88": {
    "latin": "delĭcātum",
    "explanation": "delĭcātum > delgado: sonorización de c y t en g y d, síncopa de ĭ pretónica, abertura de u final en o y pérdida fija de -m. Delicado es el doblete culto o semiculto."
  },
  "xl-508": {
    "latin": "septem",
    "explanation": "septem > siete: diptongación de e tónica en ie, simplificación de pt en t y pérdida fija de -m."
  },
  "xl-728": {
    "latin": "parabolam",
    "explanation": "parabolam > palabra: síncopa de o postónica, metátesis de r y l y pérdida fija de -m."
  },
  "xl-733": {
    "latin": "sibilare",
    "explanation": "sibilare > silbar: síncopa de la segunda i pretónica, metátesis de b y l y apócope de e final del infinitivo."
  },
  "xl-266": {
    "latin": "regŭlam",
    "explanation": "regŭlam > regla: síncopa de ŭ postónica y pérdida fija de -m; se conserva el grupo -gl- sin palatalización."
  },
  "xl-267": {
    "latin": "rodēre",
    "explanation": "rodēre > roer: síncopa de d intervocálica y apócope de e final del infinitivo. No se trata de sonorización."
  },
  "xl-724": {
    "latin": "integrare",
    "explanation": "integrare > entregar: abertura de i inicial en e, metátesis de r (egr → reg) y apócope de e final. No confundir con el cultismo integrar.",
    "patches": {
      "t2": {
        "spans": [
          [
            3,
            5
          ],
          [
            5,
            6
          ]
        ],
        "output": "reg",
        "note": "Metátesis de r, que pasa delante del grupo eg: egr → reg."
      }
    }
  },
  "xl-502": {
    "latin": "rupturam",
    "explanation": "rupturam > rotura: abertura de la primera u pretónica en o, asimilación de pt en tt y simplificación de tt en t, conforme al modelo oficial. La sílaba tónica es -tū-. Pérdida fija de -m. Ruptura es el doblete culto.",
    "patches": {
      "t1": {
        "note": "Abertura de la primera u pretónica en o; la u de -tū- es tónica y se conserva."
      }
    }
  },
  "xl-64": {
    "latin": "comitem",
    "explanation": "comitem > conde: síncopa de i postónica, sonorización de t en d y asimilación de m en n ante la dental. Pérdida fija de -m."
  },
  "xl-203": {
    "latin": "mensem",
    "explanation": "mensem > mes: simplificación de ns en s, apócope de e final y pérdida fija de -m."
  },
  "xl-605": {
    "latin": "marmorem",
    "explanation": "marmorem > mármol: disimilación de las dos r (la segunda pasa a l), apócope de e final y pérdida fija de -m."
  },
  "xl-606": {
    "latin": "roborem",
    "explanation": "roborem > roble: síncopa de la segunda o postónica, disimilación de las dos r (la segunda pasa a l) y pérdida fija de -m."
  },
  "xl-722": {
    "latin": "crustam",
    "explanation": "crustam > costra: abertura de u en o, metátesis de r desde el grupo inicial cr- hasta detrás de t y pérdida fija de -m."
  },
  "xl-726": {
    "latin": "inter",
    "explanation": "inter > entre: abertura de i inicial en e y metátesis de r final (er → re)."
  },
  "xl-732": {
    "latin": "semper",
    "explanation": "semper > siempre: diptongación de e tónica en ie y metátesis de r final (er → re)."
  },
  "xl-304": {
    "latin": "sponsam",
    "explanation": "sponsam > esposa: prótesis de e, simplificación de ns en s y pérdida fija de -m."
  },
  "xl-305": {
    "latin": "sponsum",
    "explanation": "sponsum > esposo: prótesis de e, simplificación de ns en s, abertura de u final en o y pérdida fija de -m."
  },
  "xl-284": {
    "latin": "sensum",
    "explanation": "sensum > seso: simplificación de ns en s, abertura de u final en o y pérdida fija de -m."
  },
  "xl-239": {
    "latin": "planctum",
    "explanation": "planctum > llanto: palatalización de pl- inicial en ll-, simplificación de nct en nt, abertura de u final en o y pérdida fija de -m. No corresponde la palatalización ct → ch."
  },
  "xl-716": {
    "latin": "acerem",
    "explanation": "acerem > arce: síncopa de la primera e, metátesis de c y r y pérdida fija de -m. No confundir con acre."
  },
  "xl-720": {
    "latin": "catenatum",
    "explanation": "catenatum > candado: sonorización de ambas t en d, síncopa de e pretónica, metátesis del grupo secundario dn → nd, abertura de u final en o y pérdida fija de -m."
  },
  "xl-736": {
    "latin": "uiduam",
    "explanation": "uiduam > viuda: metátesis de d y u (du → ud) y pérdida fija de -m."
  },
  "xl-917": {
    "latin": "monstrare",
    "explanation": "monstrare > mostrar: simplificación de ns en s y apócope de e final."
  },
  "xl-922": {
    "latin": "pinsare",
    "explanation": "pinsare > pisar: simplificación de ns en s y apócope de e final. La base popular puede reconstruirse como *pinsare."
  },
  "xl-927": {
    "latin": "trans",
    "explanation": "trans > tras: simplificación de ns en s. Se conserva también trans- como prefijo culto."
  },
  "ge-EVF-0362": {
    "latin": "committere",
    "explanation": "committere > cometer: simplificación de ambas geminadas mm y tt, abertura de i en e y apócope de e final."
  },
  "ge-EVF-0441": {
    "latin": "supportare",
    "explanation": "supportare > soportar: abertura de u en o, simplificación de pp en p y apócope de e final. No hay sonorización."
  },
  "ge-EVF-0936": {
    "latin": "translatum",
    "explanation": "translatum > traslado: simplificación de ns en s, sonorización de t en d, abertura de u final en o y pérdida fija de -m."
  },
  "xl-33": {
    "latin": "autumnum",
    "explanation": "autumnum > otoño: monoptongación de au en o, abertura de u tónica en o, palatalización de mn en ñ, abertura de u final en o y pérdida fija de -m. La sílaba penúltima -tum- es larga por posición (mn), por lo que lleva el acento.",
    "patches": {
      "t2": {
        "note": "Abertura de la u tónica de la penúltima sílaba en o, no de una vocal postónica."
      }
    }
  },
  "ge-EVF-0367": {
    "latin": "cuminum",
    "explanation": "cuminum > comino: abertura de la primera u pretónica en o y de la u final en o; pérdida fija de -m. La i de cumīnum es larga y tónica, y se conserva. No hay evolución de -MIN- → -MBR-."
  },
  "xl-70": {
    "latin": "cŏrium",
    "explanation": "cŏrium > cuero: diptongación de ŏ tónica en ue, abertura de u final en o y pérdida fija de -m. La i breve de la penúltima sílaba da lugar a una yod que se reestructura; no se exige una síncopa vocálica independiente."
  },
  "xl-134": {
    "latin": "fricāre",
    "explanation": "fricāre > fregar: abertura de i pretónica en e, sonorización de c intervocálica en g y apócope de e final. El acento latino recae en la ā de -āre."
  },
  "xl-65": {
    "latin": "compărāre",
    "explanation": "compărāre > comprar: síncopa de ă pretónica (com-pa-rā-re → com-prā-re) y apócope de e final. La ā larga de la penúltima sílaba es tónica. No hay sonorización de p."
  },
  "xl-106": {
    "latin": "fabŭlam",
    "explanation": "fabŭlam > habla: síncopa de ŭ postónica, aspiración de f inicial y pérdida fija de -m. La penúltima sílaba abierta con ŭ breve es átona. Fábula es el doblete culto."
  },
  "xl-182": {
    "latin": "littĕram",
    "explanation": "littĕram > letra: abertura de i tónica en e, simplificación de tt, síncopa de ĕ postónica y pérdida fija de -m. La ĕ breve en sílaba abierta no lleva el acento."
  },
  "xl-213": {
    "latin": "nĕbŭlam",
    "explanation": "nĕbŭlam > niebla: diptongación de ĕ tónica en ie, síncopa de ŭ postónica y pérdida fija de -m. La penúltima sílaba abierta con vocal breve desplaza el acento a la antepenúltima."
  },
  "xl-307": {
    "latin": "stabĭlem",
    "explanation": "stabĭlem > estable: prótesis de e, síncopa de ĭ postónica del grupo -bĭl- y pérdida fija de -m. La penúltima sílaba abierta con ĭ breve es átona."
  },
  "xl-950": {
    "latin": "calidum",
    "explanation": "calidum > caldo: síncopa de i postónica, abertura de u final en o y pérdida fija de -m. La i de calĭdum es breve en sílaba abierta. Cálido es el doblete culto."
  },
  "ge-EVF-0211": {
    "latin": "mutabĭlem",
    "explanation": "mutabĭlem > mudable: sonorización de t intervocálica en d, síncopa de ĭ postónica del sufijo -bĭl- y pérdida fija de -m. La tónica corresponde a la ā de mutābĭlem."
  },
  "ge-EVF-0221": {
    "latin": "opĕram",
    "explanation": "opĕram > obra: sonorización de p en b, síncopa de ĕ postónica y pérdida fija de -m. La ĕ breve no es tónica y no diptonga."
  },
  "ge-EVF-0295": {
    "latin": "sŏlĭdum",
    "explanation": "sŏlĭdum > sueldo: diptongación de ŏ tónica en ue, síncopa de ĭ postónica, abertura de u final en o y pérdida fija de -m."
  },
  "ge-EVF-0310": {
    "latin": "supĕrāre",
    "explanation": "supĕrāre > sobrar: abertura de u pretónica en o, sonorización de p en b, síncopa de ĕ pretónica y apócope de e final. El acento latino recae en ā."
  },
  "xl-96": {
    "latin": "doctum",
    "explanation": "doctum > ducho: hipótesis etimológica, no derivación segura. El DLE califica el origen de ducho de discutido y remite tanto a doctus como a ductus. Si se parte de doctum, se explica la palatalización de ct, el cierre de o por yod (no abertura ni diptongación), la abertura de u final y la pérdida fija de -m.",
    "patches": {
      "t1": {
        "note": "Palatalización de ct en ch en la hipótesis de doctum; etimología discutida (DLE)."
      }
    }
  },
  "xl-830": {
    "latin": "ductum",
    "explanation": "ductum > ducho: hipótesis etimológica, no derivación segura. El DLE remite tanto a ductus como a doctus. Si se parte de ductum, se explica la palatalización de ct en ch, la abertura de u final y la pérdida fija de -m.",
    "patches": {
      "t1": {
        "note": "Palatalización de ct en ch en la hipótesis de ductum; etimología discutida (DLE)."
      }
    }
  },
  "ge-EVF-0400": {
    "latin": "lutum",
    "explanation": "lutum > lodo: abertura de ambas u en o, sonorización de t en d y pérdida fija de -m. El DLE distingue lodo, de lutum, de luto, de luctus: no son dobletes."
  },
  "ge-EVF-0413": {
    "latin": "nucalem",
    "explanation": "nucalem > nogal: abertura de u en o, sonorización de c en g, apócope de e y pérdida fija de -m. El DLE recoge el étimo tardío nucālis, derivado de nux, nucis; el acusativo nucalem no debe presentarse como mera reconstrucción."
  },
  "xl-82": {
    "latin": "cuppam",
    "explanation": "cuppam > copa: abertura de u en o, simplificación de pp y pérdida fija de -m. El DLE recoge cuppa, distinto de cupa, étimo de cuba."
  },
  "xl-81": {
    "latin": "cupam",
    "explanation": "cupam > cuba: sonorización de p en b y pérdida fija de -m. El DLE distingue cupa de cuppa, étimo de copa."
  },
  "xl-820": {
    "latin": "coxum",
    "explanation": "coxum > cojo: acusativo del latín vulgar coxus, que el DLE relaciona con coxa de manera tentativa. Palatalización histórica de x en j, abertura de u final y pérdida fija de -m."
  },
  "ge-EVF-1200": {
    "latin": "gulam",
    "explanation": "gulam > gola: abertura de u en o y pérdida fija de -m. El DLE recoge gola, incluida la acepción de garganta, a partir del latín gula. No confundir con gula en el sentido de glotonería."
  },
  "xl-309": {
    "latin": "stylum",
    "explanation": "stylum > estilo: adaptación gráfica de y en i a partir de una variante latina de stilus; prótesis de e, abertura final y pérdida fija de -m. El DLE remite a stilus, no a stylus. Se conserva la variante como ejercicio de grafías, no como étimo preferente."
  },
  "ge-EVF-1075": {
    "latin": "stilum",
    "explanation": "stilum > estilo: el DLE recoge stilus como étimo de estilo. Prótesis de e ante st-, adaptación de u final en o y pérdida fija de -m. Tratamiento didáctico de una voz de transmisión culta; no se afirma evolución patrimonial completa."
  },
  "xl-1039": {
    "latin": "acuculam",
    "explanation": "acuculam > aguja: acusativo del latín vulgar acucŭla, diminutivo de acus según el DLE. Sonorización de la primera c, síncopa de u postónica, evolución de -CUL- > -J- y pérdida fija de -m."
  },
  "xl-1031": {
    "latin": "faminem",
    "explanation": "faminem > hambre: acusativo del latín vulgar reconstruido *famen, -ĭnis, a partir de fames (DLE). Aspiración de f, evolución específica de -MIN- → -MBR- y pérdida fija de -m."
  },
  "xl-1032": {
    "latin": "ferruminem",
    "explanation": "ferruminem > herrumbre: acusativo de ferrūmen, -ĭnis, documentado en el DLE. Aspiración de f, evolución específica de -MIN- → -MBR- y pérdida fija de -m."
  },
  "xl-1040": {
    "latin": "annuculum",
    "explanation": "annuculum > añojo: acusativo del latín vulgar annucŭlus, variante de annicŭlus según el DLE. Palatalización de nn, abertura de la primera u, síncopa de u postónica, evolución de -CUL- > -J-, abertura final y pérdida fija de -m. Añejo procede de annicŭlus."
  },
  "xl-1055": {
    "latin": "uinciculum",
    "explanation": "uinciculum > vencejo (ligadura): acusativo del latín reconstruido *vincicŭlum, de vincīre, según el DLE. Abertura de ambas i, síncopa de u postónica, evolución de -CUL- > -J-, abertura de u final y pérdida fija de -m. El ave vencejo procede de oncejo por confusión con el homónimo."
  },
  "xl-862": {
    "latin": "scrinium",
    "explanation": "scrinium > escriño: el DLE confirma scrinium como étimo de la cesta o cofre. Prótesis de e, palatalización de ni en ñ, abertura de u final y pérdida fija de -m."
  },
  "ge-EVF-1179": {
    "latin": "crystallinum",
    "explanation": "crystallinum > cristalino: adaptación culta de y griega en i, simplificación de ll en l, abertura final de u en o según el criterio docente y pérdida fija de -m. El DLE remite al latín crystallĭnus, del griego κρυστάλλινος; la acentuación castellana se explica por analogía con los adjetivos en -ino, no por evolución regular del acento latino."
  },
  "ge-EVF-1102": {
    "latin": "hypogeum",
    "explanation": "hypogeum > hipogeo: adaptación de y en i, abertura final de u en o según el criterio docente y pérdida fija de -m. El DLE registra hypogaeum, del griego ὑπόγαιον. Se conserva provisionalmente la grafía del banco, sin exigir monoptongación de un diptongo que no aparece en ella."
  },
  "ge-EVF-1091": {
    "latin": "epithetum",
    "explanation": "epithetum > epíteto: adaptación de th en t, abertura final de u en o según el criterio docente y pérdida fija de -m. El DLE registra epithĕton, del griego ἐπίθετον. Se conserva provisionalmente la forma latinizada del banco; no se presenta como la forma citada por el DLE."
  },
  "ge-EVF-1103": {
    "latin": "hypotenusam",
    "explanation": "hypotenusam > hipotenusa: adaptación culta de y griega en i y pérdida fija de -m. El DLE documenta el latín tardío hypotenūsa, procedente del griego ὑποτείνουσα."
  },
  "ge-EVF-1195": {
    "latin": "chirurgicum",
    "explanation": "chirurgicum > quirúrgico: adaptación culta de ch en qu ante i, abertura final de u en o según el criterio docente y pérdida fija de -m. El DLE confirma chirurgĭcus, del griego χειρουργικός."
  },
  "ge-EVF-1101": {
    "latin": "hypnoticum",
    "explanation": "hypnoticum > hipnótico: adaptación culta de y en i, abertura final de u en o según el criterio docente y pérdida fija de -m. El DLE recoge hypnotĭcus, del latín tardío, a partir del griego ὑπνωτικός."
  },
  "ge-EVF-1139": {
    "latin": "theurgum",
    "explanation": "theurgum > teúrgo: adaptación culta de th en t, abertura final de u en o según el criterio docente y pérdida fija de -m. El DLE confirma el latín tardío theurgus, del griego θεουργός."
  },
  "ge-EVF-1084": {
    "latin": "citharistam",
    "explanation": "citharistam > citarista: adaptación culta de th en t y pérdida fija de -m. El DLE confirma citharista, del griego κιθαριστής."
  },
  "ge-EVF-1105": {
    "latin": "myopem",
    "explanation": "myopem > miope: adaptación culta de y en i y pérdida fija de -m, sin apócope de e. El DLE recoge el latín tardío myops, myōpis, del griego μύωψ, -ωπος."
  },
  "ge-EVF-1089": {
    "latin": "dyspepsiam",
    "explanation": "dyspepsiam > dispepsia: adaptación culta de y en i y pérdida fija de -m. El DLE confirma dyspepsĭa, del griego δυσπεψία."
  },
  "ge-EVF-1112": {
    "latin": "pharmacum",
    "explanation": "pharmacum > fármaco: adaptación culta de ph en f, abertura final de u en o según el criterio docente y pérdida fija de -m. El DLE confirma pharmăcum, del griego φάρμακον."
  },
  "ge-EVF-1093": {
    "latin": "gryphum",
    "explanation": "gryphum > grifo: adaptación de y en i y ph en f, abertura final de u en o según el criterio docente y pérdida fija de -m. El DLE documenta el latín tardío gryphus, del latín gryps, gryphis y del griego γρύψ. El mismo artículo incluye la llave de las cañerías y el animal fabuloso."
  },
  "ge-EVF-1197": {
    "latin": "chorographiam",
    "explanation": "chorographiam > corografía: adaptación culta de ch en c y ph en f, y pérdida fija de -m. El DLE confirma chorographĭa, del griego χωρογραφία; se refiere a la descripción de una región, no a la coreografía."
  },
  "ge-EVF-1162": {
    "latin": "fœtidum",
    "explanation": "fœtidum > fétido: monoptongación gráfica de œ en e, abertura final de u en o según el criterio docente y pérdida fija de -m. Se conservan f y t en esta voz culta. Hediondo procede del latín vulgar reconstruido *foetibundus, según el DLE; no es doblete directo."
  },
  "ge-EVF-1184": {
    "latin": "æschylum",
    "explanation": "æschylum > Esquilo: adaptación culta de æ en e (monoptongación), ch en qu y y en i (evolución de grafías griegas), abertura final de u en o según el criterio docente y pérdida fija de -m. La e inicial procede de æ, no de prótesis."
  },
  "xl-72": {
    "latin": "cŏrpus",
    "explanation": "cŏrpus > cuerpo: diptongación de ŏ tónica y abertura de u final. El neutro latino dio el antiguo singular cuerpos; cuerpo se creó por analogía al reinterpretarse -s como plural. No se evalúa esa adaptación morfológica como apócope.",
    "patches": {
      "t2": {
        "note": "Abertura de u en o; la desaparición de s en el nuevo singular es analógica, no apócope."
      }
    }
  },
  "xl-210": {
    "latin": "multum",
    "explanation": "multum > mucho: palatalización de lt en ch mediante una etapa con yod (muito), abertura de u final en o y pérdida fija de -m. La yod favorece la conservación de la u tónica; no se añade abertura en esa vocal."
  },
  "xl-215": {
    "latin": "noctem",
    "explanation": "noctem > noche: palatalización de ct en ch mediante yod (noite) y pérdida fija de -m. La yod cierra la vocal tónica procedente de ŏ e impide la diptongación habitual en ue; no es abertura."
  },
  "xl-218": {
    "latin": "octo",
    "explanation": "octo > ocho: palatalización de ct en ch. La yod procedente del grupo ct favorece el cierre de la vocal tónica procedente de ŏ, que no presenta el diptongo ue. No hay abertura."
  },
  "xl-244": {
    "latin": "podium",
    "explanation": "podium > poyo: palatalización de di ante vocal en y, abertura de u final en o y pérdida fija de -m. La yod impide que la ŏ tónica diptongue en ue; no se exige abertura de esa o."
  },
  "xl-252": {
    "latin": "pugnum",
    "explanation": "pugnum > puño: palatalización de gn en ñ, abertura de u final en o y pérdida fija de -m. La yod asociada al grupo gn favorece la conservación de la u tónica. No se marca síncopa de g ni abertura de la primera u."
  },
  "xl-251": {
    "latin": "proximum",
    "explanation": "proximum > prójimo: palatalización histórica de x (/ks/) en la fricativa medieval escrita x y después j, abertura de u final en o y pérdida fija de -m. La yod del grupo x favorece que la vocal tónica no diptongue."
  },
  "xl-249": {
    "latin": "pretium",
    "explanation": "pretium > precio: palatalización histórica de ti ante vocal, con resultado sibilante escrito ci; abertura de u final en o y pérdida fija de -m. La ĕ tónica no presenta diptongación en este caso."
  },
  "xl-131": {
    "latin": "fŏrtia",
    "explanation": "fŏrtia > fuerza: diptongación de ŏ tónica en ue y palatalización histórica de ti ante vocal en la sibilante escrita z. En este caso la yod no impide la diptongación; no se marca sonorización de t."
  },
  "xl-297": {
    "latin": "sŏmnum",
    "explanation": "sŏmnum > sueño: diptongación de ŏ tónica en ue, palatalización de mn en ñ, abertura de u final en o y pérdida fija de -m. La palatalización no implica necesariamente que se bloquee la diptongación."
  },
  "ge-EVF-0840": {
    "latin": "lectum",
    "explanation": "lectum > lecho: palatalización de ct en ch, abertura de u final en o y pérdida fija de -m. La ĕ tónica no diptonga por el efecto de la yod procedente de ct."
  },
  "ge-EVF-0823": {
    "latin": "despectum",
    "explanation": "despectum > despecho: palatalización de ct en ch, abertura de u final en o y pérdida fija de -m. La yod del grupo ct impide la diptongación de ĕ tónica; hay especialización semántica."
  },
  "xl-185": {
    "latin": "luxum",
    "explanation": "luxum > lujo: palatalización histórica de x (/ks/) en la fricativa medieval escrita x y después j, abertura de u final en o y pérdida fija de -m. No corresponde a la evolución de grafías griegas."
  },
  "xl-205": {
    "latin": "milium",
    "explanation": "milium > mijo: palatalización de li ante vocal en j, abertura de u final en o y pérdida fija de -m. La primera i tónica se conserva; no se presupone abertura por el solo hecho de aparecer una i latina."
  },
  "xl-105": {
    "latin": "fabam",
    "explanation": "fabam > haba: aspiración de f inicial, posteriormente enmudecida en castellano estándar, y pérdida fija de -m. La b intervocálica ya existía en latín: no es sonorización."
  },
  "xl-111": {
    "latin": "farinam",
    "explanation": "farinam > harina: aspiración de f inicial, posteriormente enmudecida en castellano estándar, y pérdida fija de -m. La h escrita refleja la historia de la consonante, no una prótesis."
  },
  "xl-143": {
    "latin": "germanum",
    "explanation": "germanum > hermano: aféresis del sonido inicial procedente de g ante e, abertura de u final en o y pérdida fija de -m. La h moderna es gráfica, no procede de la aspiración de f."
  },
  "xl-161": {
    "latin": "iurare",
    "explanation": "iurare > jurar: consonantización (denominación del catálogo docente) de i inicial en j y apócope de e final. La i inicial ya tenía valor consonántico en latín; el resultado j moderno refleja además la evolución de la consonante palatal medieval."
  },
  "xl-190": {
    "latin": "maiorem",
    "explanation": "maiorem > mayor: consonantización (denominación del catálogo docente) de i intervocálica en y, apócope de e final y pérdida fija de -m. La i latina ya tenía valor consonántico."
  },
  "xl-191": {
    "latin": "maium",
    "explanation": "maium > mayo: consonantización (denominación del catálogo docente) de i intervocálica en y, abertura de u final en o y pérdida fija de -m. La i latina ya tenía valor consonántico."
  },
  "xl-533": {
    "latin": "iocum",
    "explanation": "iocum > juego: consonantización (denominación del catálogo docente) de i inicial en j, diptongación de ŏ tónica, sonorización de c, abertura de u final en o y pérdida fija de -m. La i inicial ya tenía valor consonántico en latín."
  },
  "xl-539": {
    "latin": "iuncum",
    "explanation": "iuncum > junco: consonantización (denominación del catálogo docente) de i inicial en j, abertura de u final en o y pérdida fija de -m. Se conserva el grupo nc; la i latina ya era consonántica."
  },
  "xl-527": {
    "latin": "iacere",
    "explanation": "iacere > yacer: consonantización (denominación del catálogo docente) de i inicial en y, palatalización histórica de c ante e y apócope de e final. La i latina ya era consonántica."
  },
  "xl-164": {
    "latin": "iuuentutem",
    "explanation": "iuuentutem > juventud: consonantización (denominación del catálogo docente) de i inicial en j, sonorización de la t final del tema, apócope de e y pérdida fija de -m. La i inicial ya tenía valor consonántico en latín. La u consonántica latina se escribe v en castellano; no se contabiliza como una segunda consonantización. La forma castellana presenta asimismo un reajuste morfológico."
  },
  "xl-274": {
    "latin": "scamnum",
    "explanation": "scamnum > escaño: prótesis de e ante sc-, palatalización de mn en ñ, abertura de u final en o y pérdida fija de -m."
  },
  "xl-277": {
    "latin": "scutum",
    "explanation": "scutum > escudo: prótesis de e ante sc-, sonorización de t en d, abertura de u final en o y pérdida fija de -m."
  },
  "xl-298": {
    "latin": "spartum",
    "explanation": "spartum > esparto: prótesis de e ante sp-, abertura de u final en o y pérdida fija de -m."
  },
  "xl-300": {
    "latin": "spatium",
    "explanation": "spatium > espacio: prótesis de e ante sp-, palatalización histórica de ti ante vocal, abertura de u final en o y pérdida fija de -m."
  },
  "xl-302": {
    "latin": "spicam",
    "explanation": "spicam > espiga: prótesis de e ante sp-, sonorización de c en g y pérdida fija de -m. La ī tónica se conserva."
  },
  "xl-592": {
    "latin": "scholam",
    "explanation": "scholam > escuela: evolución de grafías griegas (ch > c), prótesis de e ante /sk/, diptongación de ŏ tónica y pérdida fija de -m. La e inicial es protética; la u del diptongo ue no es una epéntesis."
  },
  "xl-614": {
    "latin": "stellam",
    "explanation": "stellam > estrella: prótesis de e ante st-, epéntesis de r, palatalización de ll y pérdida fija de -m. La r es una adición interior, distinta de la prótesis inicial."
  },
  "xl-129": {
    "latin": "formam",
    "explanation": "formam > horma: aspiración de f inicial, posteriormente enmudecida, y pérdida fija de -m. La ausencia de diptongación no permite deducir por sí sola la cantidad de la o latina: no se añade una regla vocálica hipotética."
  },
  "xl-115": {
    "latin": "fĕrrum",
    "explanation": "fĕrrum > hierro: diptongación de ĕ tónica, aspiración de f inicial y abertura de u final en o, además de la pérdida fija de -m. Fierro documenta la conservación de f en otra variante. La rr se conserva, no se simplifica."
  }
});
function reviewHistoricalWords(words){
 const seen=new Set();
 const result=words.map(word=>{
  const entry=HISTORICAL_REVIEW[word.id];
  if(!entry)return word;
  if(entry.latin!==word.latin)throw Error('Evolutio: cambió el étimo revisado '+word.id);
  seen.add(word.id);
  const changes=word.changes.map(c=>({...c,...entry.patches?.[c.id]}));
  for(const c of entry.append??[]){
   if(changes.some(old=>old.id===c.id))throw Error('Evolutio: cambio duplicado '+word.id);
   changes.push(c);
  }
  return {...word,explanation:entry.explanation,changes:changes.map(nameChange)};
 });
 if(seen.size!==Object.keys(HISTORICAL_REVIEW).length)throw Error('Evolutio: faltan fichas históricas revisadas');
 return result;
}
export function correctCastilianSourceWords(words){
 const seen=new Set();
 let crucemFound=false;
 const positionSeen=new Set();
 const corrected=words.map(word=>{
  if(POSITION_FIXES.has(word.id)){
   const [latin,id,rule,oldPos,newPos]=POSITION_FIXES.get(word.id);
   const change=word.changes.find(c=>c.id===id);
   if(word.latin!==latin||change?.rule!==rule||JSON.stringify(change.spans)!==JSON.stringify([[oldPos,oldPos+1]])||comparable([...latin][oldPos])!==comparable([...latin][newPos]))
    throw Error('Evolutio: cambió el intervalo fuente '+word.id);
   positionSeen.add(word.id);
   return {...word,changes:word.changes.map(c=>c===change?{...c,spans:[[newPos,newPos+1]]}:c)};
  }
  if(word.id==='xl-75'){
   const change=word.changes.find(c=>c.id==='t1');
   if(word.latin!=='crucem'||change?.rule!=='PALAT'||JSON.stringify(change.spans)!=='[[0,1]]')
    throw Error('Evolutio: cambió la ficha fuente de crucem');
   crucemFound=true;
   return {...word,changes:word.changes.map(c=>c===change?{...c,spans:[[3,4]]}:c)};
  }
  if(!Object.hasOwn(SYNCOPE_FIXES,word.id))return word;
  const change=word.changes.find(c=>c.id==='t3');
  if(word.latin!==SYNCOPE_FIXES[word.id]||change?.rule!=='SINC'||
   JSON.stringify(change.spans)!=='[[1,2]]'||[...word.latin][5]!=='ŭ')
   throw Error('Evolutio: cambió la ficha fuente de síncopa '+word.id);
  seen.add(word.id);
  return {...word,changes:word.changes.map(c=>c===change?{...c,spans:[[5,6]]}:c)};
 });
 if(!crucemFound||positionSeen.size!==POSITION_FIXES.size||seen.size!==Object.keys(SYNCOPE_FIXES).length)throw Error('Evolutio: faltan fichas de corrección');
 const explanations=Object.freeze({
  "xl-29": "auricŭlam > oreja: monoptongación de au en o; abertura de i breve tónica en e; síncopa de la segunda u (ŭ postónica) y evolución de -CUL- > -J-. La -m del acusativo se pierde por la norma fija.",
  "xl-75": "crucem > cruz: palatalización histórica de la segunda c (ante e), que da z; apócope de e final y pérdida fija de -m.",
  "xl-36": "cæcare > cegar: monoptongación de æ en e; sonorización de la segunda c en g y apócope de e final del infinitivo.",
  "xl-37": "cæcum > ciego: monoptongación de æ en e seguida de diptongación en ie; sonorización de la segunda c en g, abertura de u final en o y pérdida fija de -m.",
  "xl-78": "cucullum > cogollo: abertura de las tres u en o; sonorización de la segunda c en g; palatalización de ll y pérdida fija de -m. El cambio de sentido se apoya en el de «capucho» a «parte interior o extrema».",
  "xl-80": "cunicŭlum > conejo: abertura de la primera u en o y de i en e; síncopa de la ŭ postónica, evolución de -CUL- > -J-, abertura de u final en o y pérdida fija de -m.",
  "xl-87": "decollare > degollar: sonorización de c en g, palatalización de ll y apócope de e final del infinitivo.",
  "xl-201": "meliorem > mejor: palatalización de li ante vocal en j; apócope de e final y pérdida fija de -m.",
  "xl-246": "pŏpŭlum > pueblo: diptongación de ŏ en ue, sonorización de la segunda p en b, síncopa de ŭ postónica, abertura de u final en o y pérdida fija de -m.",
  "xl-285": "serpĕntem > serpiente: diptongación de la segunda e (ĕ tónica) en ie y pérdida fija de -m.",
  "xl-509": "temptare > tentar: simplificación del grupo -mpt- > -nt- y apócope de e final del infinitivo.",
  "xl-825": "despoliare > despojar: palatalización de li ante vocal en j y apócope de e final del infinitivo. Distinto del cultismo expoliar.",
  "xl-921": "pensare > pesar: simplificación de -ns- en s y apócope de e final del infinitivo. Pensar es un doblete conservador de la misma familia.",
  "xl-196": "mataxam > madeja: sonorización de t intervocálica en d, palatalización de x (/ks/) en la antigua fricativa que hoy se escribe j y pérdida fija de -m. La yod del grupo x favorece el cierre de a pretónica en e; no es una abertura de i/u.",
  "xl-1027": "Calcem > coz: vocalización de -al- > au > o (una sola norma específica), palatalización histórica de la segunda c ante e (z actual), apócope de e y pérdida fija de -m. No confundir con cauce (< calicem).",
  "xl-1028": "Falcem > hoz: aspiración de f inicial, vocalización de -al- > au > o (una sola norma específica), palatalización histórica de c ante e (z actual), apócope de e y pérdida fija de -m.",
  "xl-1034": "Luminaria (plural neutro) > lumbrera: evolución de -MIN- → -MBR- (una norma específica) y metátesis de -aria > -aira > -era. «Luminaria» es el doblete culto."
});
 return reviewHistoricalWords(completeCastilianSourceWords(corrected)).map(word=>{
  const explanation=explanations[word.id];
  return explanation?{...word,explanation,changes:word.changes.map(nameChange)}:word;
 }).map(explainSpecificRules).map(clarifySonorization).map(clarifyConsonantization).map(clarifyLiquidChanges).map(clarifyGreekAndPalatal).map(clarifyVocalism).map(clarifyDirectResult).map(clarifyFinalDirect);
}

// Las normas específicas no sustituyen indiscriminadamente los fenómenos generales.
function explainSpecificRules(word){
 const special=word.changes.find(c=>['CUL','MIN_MBR','VOC'].includes(c.rule));
 if(!special)return word;
 const policy=special.rule==='MIN_MBR'
  ? 'Criterio de corrección: -MIN- → -MBR- se evalúa como una sola norma específica; la síncopa y la epéntesis internas no se cuentan por separado.'
  : special.rule==='VOC'
  ? 'Criterio de corrección: vocalización al → au → o; no se evalúa una monoptongación adicional del mismo grupo.'
  : special.subtype==='-CUL- > -G-'
  ? 'Criterio de corrección: evolución de -CUL- > -G-, con síncopa, sonorización y metátesis de las líquidas como etapas evaluables según el criterio docente vigente.'
  : 'Criterio de corrección: síncopa de la u postónica y evolución de -CUL- > -J-; no se añade palatalización general del mismo grupo.';
 return {...word,explanation:word.explanation+' '+policy,changes:word.changes.map(nameChange)};
}

export function assertCastilianSpecificRules(words){
 const overlap=(a,b)=>a.spans.some(([i,j])=>b.spans.some(([k,l])=>i<l&&k<j));
 for(const word of words){
  for(const change of word.changes){
   if(!['CUL','MIN_MBR','VOC'].includes(change.rule))continue;
   const [a,b]=change.spans[0]??[];
   const fragment=comparable([...word.latin].slice(a,b).join(''));
   const expected=change.rule==='CUL'?'cul':change.rule==='MIN_MBR'?'min':'al';
   if(change.spans.length!==1||fragment!==expected)
    throw Error('Evolutio: fragmento de norma específica incorrecto '+word.latin);
   if(word.changes.some(c=>c!==change&&c.rule===change.rule&&overlap(c,change)))
    throw Error('Evolutio: norma específica duplicada '+word.latin);
   if(change.rule==='MIN_MBR'){
    if(change.output!=='mbr'||word.changes.some(c=>c!==change&&(
      (['SINC','EPENT','PALAT','ASMIL','DISIMIL','SIMPL'].includes(c.rule)&&overlap(c,change))||
      (c.rule==='EPENT'&&Number.isInteger(c.anchor)&&c.anchor>a&&c.anchor<b))))
     throw Error('Evolutio: duplicación de -MIN- → -MBR- '+word.latin);
   }else if(change.rule==='VOC'){
    if(change.output!=='o'||word.changes.some(c=>c.rule==='MONOP'&&overlap(c,change)))
     throw Error('Evolutio: duplicación de vocalización '+word.latin);
   }else{
    if(word.changes.some(c=>c.rule==='PALAT'&&overlap(c,change)))
     throw Error('Evolutio: duplicación de palatalización y -CUL- '+word.latin);
    const isJ=change.subtype==='-CUL- > -J-'&&change.output==='j';
    const isG=change.subtype==='-CUL- > -G-'&&/^g(?:$| )/.test(change.output);
    if(!isJ&&!isG)throw Error('Evolutio: subtipo de -CUL- incoherente '+word.latin);
    if(isG&&(!word.changes.some(c=>c.rule==='SONOR'&&c.output==='g'&&JSON.stringify(c.spans)===JSON.stringify([[a,a+1]]))||
      !word.changes.some(c=>c.rule==='METAT'&&c.spans.some(([i,j])=>i===b-1&&j===b))))
     throw Error('Evolutio: faltan etapas del subtipo -CUL- > -G- '+word.latin);
   }
  }
 }
}
export function assertCastilianSyncopeSpans(words){
 const overlap=(a,b)=>a.spans.some(([i,j])=>b.spans.some(([k,l])=>i<l&&k<j));
 for(const word of words){
  const syncopes=word.changes.filter(c=>c.rule==='SINC');
  for(const s of syncopes){
   if(word.changes.some(c=>c.rule==='MONOP'&&overlap(c,s)))
    throw Error('Evolutio: síncopa sobre monoptongación '+word.latin);
   if(word.changes.some(c=>c.rule==='ABER'&&overlap(c,s)))
    throw Error('Evolutio: síncopa sobre abertura '+word.latin);
  }
  for(const cul of word.changes.filter(c=>c.rule==='CUL')){
   const [a,b]=cul.spans[0]??[];
   if(b-a===3&&/^c[uŭ]l$/iu.test([...word.latin].slice(a,b).join(''))&&
    !syncopes.some(s=>JSON.stringify(s.spans)===JSON.stringify([[a+1,a+2]])))
    throw Error('Evolutio: síncopa de -cul- mal ubicada '+word.latin);
  }
 }
}

export function assertCastilianInitialRules(words){
 for(const word of words){
  const letters=[...word.latin];
  for(const c of word.changes){
   const fragment=comparable(c.spans.map(([a,b])=>letters.slice(a,b).join('')).join(''));
   if(c.rule==='ASPIR'&&(fragment!=='f'||JSON.stringify(c.spans)!=='[[0,1]]'||c.output!=='h'))
    throw Error('Evolutio: aspiración ajena a f inicial '+word.latin);
   if(c.rule==='AFER'&&(!c.spans.length||c.spans[0][0]!==0))
    throw Error('Evolutio: aféresis no inicial '+word.latin);
   if(c.rule==='PROT'&&(c.output!=='e'||c.anchor!==0||!/^s[^aeiouæœ]/i.test(comparable(word.latin))))
    throw Error('Evolutio: prótesis incoherente '+word.latin);
   if(c.rule==='CONS'&&(fragment!=='i'||!['j','y'].includes(c.output)))
    throw Error('Evolutio: consonantización ajena a i '+word.latin);
  }
 }
}
export function assertCastilianOpeningSpans(words){
 for(const word of words){
  for(const c of word.changes.filter(c=>c.rule==='ABER')){
   const input=comparable(c.spans.map(([a,b])=>[...word.latin].slice(a,b).join('')).join(''));
   if(c.spans.length!==1||!((input==='i'&&c.output==='e')||(input==='u'&&c.output==='o')))
    throw Error('Evolutio: abertura ajena a i/u '+word.latin);
  }
 }
}
export function assertCastilianSonorizationSpans(words){
 for(const word of words){
  const letters=[...word.latin];
  for(const c of word.changes.filter(c=>c.rule==='SONOR')){
   const [a,b]=c.spans[0]??[];
   const fragment=comparable(letters.slice(a,b).join(''));
   const before=comparable(letters[a-1]??'');
   const after=comparable(letters[b]??'');
   const expected={p:'b',t:'d',c:'g',qu:'gu'}[fragment];
   if(c.spans.length!==1||!expected||c.output!==expected||
     !/^(?:[aeiou]|ae|oe)$/.test(before)||!/^(?:[aeioulr]|ae|oe)$/.test(after))
    throw Error('Evolutio: sonorización ajena a oclusiva simple en contexto latino '+word.latin);
  }
 }
}
export function assertCastilianPositionSpans(words){
 for(const word of words){
  const letters=[...word.latin.normalize('NFC')];
  const end=letters.length-(letters.at(-1)?.toLowerCase()==='m'?1:0);
  for(const change of word.changes){
   if(change.rule==='APOC'&&!change.spans.some(([,b])=>b===end))
    throw Error('Evolutio: apócope no final '+word.latin);
   if(change.rule==='SINC'&&change.spans.some(([a,b])=>a===0||b>=end))
    throw Error('Evolutio: síncopa no interior '+word.latin);
   if(change.rule==='SONOR'&&change.spans.some(([a])=>a===0))
    throw Error('Evolutio: sonorización asignada a consonante inicial '+word.latin);
  }
 }
}
export function integrateCastilianAdditions(base){
 if(base?.version!==1||base?.words?.length!==522)
  throw Error('Lote 100: cambió el banco fuente fijado de Evolutio');
 const ids=new Set(base.words.map(w=>w.id));
 const forms=new Set(base.words.map(w=>comparable(w.latin)));
 const answers=new Set(base.words.flatMap(w=>w.answers.map(comparable)));
 const additions=[];
 for(const word of [...CASTILIAN_ADDITIONS,...EXCEL_ADDITIONS,...APPROVED_ADDITIONS]){
  if(ids.has(word.id)||forms.has(comparable(word.latin)))
   throw Error('Lote 100: el étimo ya existe: '+word.id+' / '+word.latin);
  // Dos étimos distintos pueden compartir resultado; el identificador es latino.
  if(!word.answers.every(a=>a===a.toLocaleLowerCase('es')))
   throw Error('Lote 100: se detectó un nombre propio');
  if(!word.changes.some(c=>c.rule!=='FIX_M'))
   throw Error('Lote 100: sin ley fonética seleccionable: '+word.latin);
  if(additions.some(w=>comparable(w.latin)===comparable(word.latin)))
   throw Error('Lote 100: duplicado interno: '+word.latin);
  additions.push(word);
 }
 const words=[...correctCastilianSourceWords(base.words),...additions];
 assertCastilianSyncopeSpans(words);
 assertCastilianPositionSpans(words);
 assertCastilianSpecificRules(words);
 assertCastilianOpeningSpans(words);
 assertCastilianInitialRules(words);
 assertCastilianSonorizationSpans(words);
 assertCastilianGreekGraphs(words);
 assertFinalDirectResults(words);
 return {...base,words};
}
