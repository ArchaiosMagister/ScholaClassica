import { compounds, derivatives } from './ampliacion-lexica.mjs';
import { additionalCompounds, reservedCompounds } from './cobertura-docente.mjs';
import { latin2Final, latin2FinalModels } from './ampliacion-lat2-final.mjs';
import { latin2Block3, latin2Block3Models } from './ampliacion-lat2-bloque3.mjs';
import { homographFamilies } from './homografos.mjs';
import { latin2Block2, latin2Block2Models } from './ampliacion-lat2-bloque2.mjs';
import { latin2Families, latin2Models } from './ampliacion-lat2.mjs';
import { additionalFamilies, latin1Units } from './ampliacion-lat1.mjs';
import { reviewedPauRounds } from './pau-reviewed.mjs';
import { recentPauRounds, recentPauSources } from './pau-recent.mjs';
export { latin1Units };

// Cada compuesto registra su forma de diccionario, infinitivo, preverbio y glosa.
// Los derivados llevan clase gramatical y grafías equivalentes (es / ca-valencia).
export const families = {
  ...additionalFamilies,
  ...latin2Families,
  ...latin2Block2,
  ...latin2Block3,
  ...latin2Final,
  ...homographFamilies,
  fero: {
    entry: 'fero, ferre, tuli, latum', meaning: 'llevar',
    compounds: [
      ['confero', 'conferre', 'cum', 'reunir, comparar'],
      ['differo', 'differre', 'dis', 'diferir, aplazar'],
      ['praefero', 'praeferre', 'prae', 'preferir'],
      ['offero', 'offerre', 'ob', 'ofrecer'],
      ['refero', 'referre', 're', 'llevar de vuelta, referir'],
      ['transfero', 'transferre', 'trans', 'trasladar'],
      ['profero', 'proferre', 'pro', 'presentar, proferir'],
      ['perfero', 'perferre', 'per', 'llevar hasta el final, soportar'],
      ['aufero', 'auferre', 'ab', 'quitar, llevarse'],
      ['infero', 'inferre', 'in', 'llevar dentro'],
      ['defero', 'deferre', 'de', 'llevar, denunciar'],
      ['effero', 'efferre', 'ex', 'sacar'],
      ['affero', 'afferre', 'ad', 'traer'],
      ['suffero', 'sufferre', 'sub', 'soportar'],
    ],
    derivatives: [
      ['confero', 'verbo', 'conferir', 'conferir'],
      ['confero', 'sustantivo', 'conferencia', 'conferència'],
      ['differo', 'verbo', 'diferir', 'diferir'],
      ['differo', 'sustantivo', 'diferencia', 'diferència'],
      ['differo', 'adjetivo', 'diferente', 'diferent'],
      ['praefero', 'verbo', 'preferir', 'preferir'],
      ['praefero', 'adjetivo', 'preferente', 'preferent'],
      ['offero', 'verbo', 'ofrecer', 'oferir'],
      ['offero', 'sustantivo', 'oferta', 'oferta'],
      ['refero', 'sustantivo', 'referencia', 'referència'],
      ['refero', 'verbo', 'referir', 'referir'],
      ['transfero', 'verbo', 'transferir', 'transferir'],
      ['transfero', 'sustantivo', 'transferencia', 'transferència'],
      ['profero', 'verbo', 'proferir', 'proferir'],
      ['infero', 'verbo', 'inferir', 'inferir'],
    ],
  },
  traho: {
    entry: 'traho, trahere, traxi, tractum', meaning: 'arrastrar, tirar',
    compounds: [
      ['attraho', 'attrahere', 'ad', 'atraer'],
      ['extraho', 'extrahere', 'ex', 'sacar, arrancar'],
      ['abstraho', 'abstrahere', 'ab', 'separar'],
      ['contraho', 'contrahere', 'cum', 'juntar, contraer'],
      ['distraho', 'distrahere', 'dis', 'separar, arrastrar en direcciones distintas'],
      ['retraho', 'retrahere', 're', 'tirar hacia atrás'],
      ['detraho', 'detrahere', 'de', 'quitar'],
    ],
    derivatives: [
      ['traho', 'verbo', 'traer', ''],
      ['traho', 'sustantivo', 'tracción', 'tracció'],
      ['attraho', 'verbo', 'atraer', 'atraure'],
      ['attraho', 'sustantivo', 'atracción', 'atracció'],
      ['attraho', 'adjetivo', 'atractivo', 'atractiu'],
      ['extraho', 'verbo', 'extraer', 'extraure'],
      ['extraho', 'sustantivo', 'extracción', 'extracció'],
      ['abstraho', 'verbo', 'abstraer', 'abstraure'],
      ['abstraho', 'adjetivo', 'abstracto', 'abstracte'],
      ['abstraho', 'sustantivo', 'abstracción', 'abstracció'],
      ['contraho', 'verbo', 'contraer', 'contraure'],
      ['contraho', 'sustantivo', 'contracción', 'contracció'],
      ['distraho', 'verbo', 'distraer', 'distraure'],
      ['distraho', 'sustantivo', 'distracción', 'distracció'],
      ['retraho', 'verbo', 'retraer', 'retraure'],
    ],
  },
  facio: {
    entry: 'facio, facere, feci, factum', meaning: 'hacer',
    compounds: [
      ['perficio', 'perficere', 'per', 'acabar, completar'],
      ['conficio', 'conficere', 'cum', 'confeccionar, acabar'],
      ['efficio', 'efficere', 'ex', 'realizar, producir'],
      ['afficio', 'afficere', 'ad', 'afectar'],
      ['deficio', 'deficere', 'de', 'faltar, fallar'],
      ['inficio', 'inficere', 'in', 'impregnar, teñir'],
      ['interficio', 'interficere', 'inter', 'matar'],
      ['praeficio', 'praeficere', 'prae', 'poner al frente'],
      ['reficio', 'reficere', 're', 'rehacer, reparar'],
      ['sufficio', 'sufficere', 'sub', 'proporcionar, bastar'],
    ],
    derivatives: [
      ['facio', 'verbo', 'hacer', 'fer'],
      ['facio', 'sustantivo', 'hecho', 'fet'],
      ['facio', 'adjetivo', 'factible', 'factible'],
      ['perficio', 'adjetivo', 'perfecto', 'perfecte'],
      ['perficio', 'sustantivo', 'perfección', 'perfecció'],
      ['perficio', 'verbo', 'perfeccionar', 'perfeccionar'],
      ['conficio', 'sustantivo', 'confección', 'confecció'],
      ['conficio', 'verbo', 'confeccionar', 'confeccionar'],
      ['efficio', 'sustantivo', 'efecto', 'efecte'],
      ['efficio', 'adjetivo', 'eficiente', 'eficient'],
      ['deficio', 'sustantivo', 'defecto', 'defecte'],
      ['deficio', 'adjetivo', 'deficiente', 'deficient'],
      ['inficio', 'sustantivo', 'infección', 'infecció'],
      ['inficio', 'verbo', 'infectar', 'infectar'],
      ['sufficio', 'adjetivo', 'suficiente', 'suficient'],
    ],
  },
  capio: {
    entry: 'capio, capere, cepi, captum', meaning: 'tomar, coger',
    compounds: [
      ['accipio', 'accipere', 'ad', 'recibir, aceptar'],
      ['recipio', 'recipere', 're', 'recibir, recobrar'],
      ['concipio', 'concipere', 'cum', 'concebir'],
      ['decipio', 'decipere', 'de', 'engañar'],
      ['excipio', 'excipere', 'ex', 'tomar aparte, exceptuar'],
      ['incipio', 'incipere', 'in', 'comenzar'],
      ['intercipio', 'intercipere', 'inter', 'interceptar'],
      ['percipio', 'percipere', 'per', 'recoger, percibir'],
      ['praecipio', 'praecipere', 'prae', 'tomar de antemano, ordenar'],
      ['suscipio', 'suscipere', 'sub', 'tomar a su cargo'],
    ],
    derivatives: [
      ['capio', 'verbo', 'caber', 'cabre'],
      ['capio', 'sustantivo', 'captura', 'captura'],
      ['accipio', 'verbo', 'aceptar', 'acceptar'],
      ['accipio', 'sustantivo', 'aceptación', 'acceptació'],
      ['accipio', 'adjetivo', 'aceptable', 'acceptable'],
      ['recipio', 'verbo', 'recibir', 'rebre'],
      ['recipio', 'sustantivo', 'recepción', 'recepció'],
      ['concipio', 'verbo', 'concebir', 'concebre'],
      ['concipio', 'sustantivo', 'concepto', 'concepte'],
      ['decipio', 'sustantivo', 'decepción', 'decepció'],
      ['excipio', 'sustantivo', 'excepción', 'excepció'],
      ['incipio', 'adjetivo', 'incipiente', 'incipient'],
      ['intercipio', 'verbo', 'interceptar', 'interceptar'],
      ['percipio', 'verbo', 'percibir', 'percebre'],
      ['percipio', 'sustantivo', 'percepción', 'percepció'],
      ['praecipio', 'sustantivo', 'precepto', 'precepte'],
    ],
  },
  pugno: {
    entry: 'pugno, pugnare, pugnavi, pugnatum', meaning: 'luchar',
    compounds: [
      ['impugno', 'impugnare', 'in', 'atacar, combatir'],
      ['repugno', 'repugnare', 're', 'oponerse, resistir'],
      ['expugno', 'expugnare', 'ex', 'tomar por asalto'],
      ['oppugno', 'oppugnare', 'ob', 'asediar, atacar'],
      ['propugno', 'propugnare', 'pro', 'defender'],
    ],
    derivatives: [
      ['impugno', 'verbo', 'impugnar', 'impugnar'],
      ['impugno', 'sustantivo', 'impugnación', 'impugnació'],
      ['repugno', 'adjetivo', 'repugnante', 'repugnant'],
      ['repugno', 'sustantivo', 'repugnancia', 'repugnància'],
      ['repugno', 'verbo', 'repugnar', 'repugnar'],
      ['expugno', 'verbo', 'expugnar', 'expugnar'],
      ['expugno', 'adjetivo', 'inexpugnable', 'inexpugnable'],
      ['propugno', 'verbo', 'propugnar', 'propugnar'],
    ],
  },
  mitto: {
    entry: 'mitto, mittere, misi, missum', meaning: 'enviar',
    compounds: [
      ['admitto', 'admittere', 'ad', 'dejar entrar, admitir'],
      ['emitto', 'emittere', 'ex', 'enviar fuera, emitir'],
      ['permitto', 'permittere', 'per', 'permitir, confiar'],
      ['committo', 'committere', 'cum', 'juntar, confiar'],
      ['dimitto', 'dimittere', 'dis', 'despedir, dejar ir'],
      ['intermitto', 'intermittere', 'inter', 'interrumpir'],
      ['omitto', 'omittere', 'ob', 'omitir'],
      ['promitto', 'promittere', 'pro', 'prometer'],
      ['remitto', 'remittere', 're', 'enviar de vuelta'],
      ['transmitto', 'transmittere', 'trans', 'enviar al otro lado'],
    ],
    derivatives: [
      ['mitto', 'verbo', 'meter', 'metre'],
      ['mitto', 'sustantivo', 'misión', 'missió'],
      ['admitto', 'verbo', 'admitir', 'admetre'],
      ['admitto', 'adjetivo', 'admisible', 'admissible'],
      ['emitto', 'verbo', 'emitir', 'emetre'],
      ['emitto', 'sustantivo', 'emisión', 'emissió'],
      ['permitto', 'verbo', 'permitir', 'permetre'],
      ['permitto', 'sustantivo', 'permiso', 'permís'],
      ['dimitto', 'verbo', 'dimitir', 'dimitir'],
      ['dimitto', 'sustantivo', 'dimisión', 'dimissió'],
      ['intermitto', 'adjetivo', 'intermitente', 'intermitent'],
      ['omitto', 'verbo', 'omitir', 'ometre'],
      ['promitto', 'verbo', 'prometer', 'prometre'],
      ['remitto', 'verbo', 'remitir', 'remetre'],
      ['transmitto', 'sustantivo', 'transmisión', 'transmissió'],
    ],
  },
  duco: {
    entry: 'duco, ducere, duxi, ductum', meaning: 'guiar, conducir',
    compounds: [
      ['deduco', 'deducere', 'de', 'llevar hacia abajo, retirar'],
      ['conduco', 'conducere', 'cum', 'reunir, contratar'],
      ['traduco', 'traducere', 'trans', 'hacer pasar al otro lado'],
      ['abduco', 'abducere', 'ab', 'apartar, llevarse'],
      ['adduco', 'adducere', 'ad', 'llevar hacia, persuadir'],
      ['induco', 'inducere', 'in', 'llevar dentro, inducir'],
      ['produco', 'producere', 'pro', 'llevar adelante, producir'],
      ['reduco', 'reducere', 're', 'hacer volver'],
      ['subduco', 'subducere', 'sub', 'retirar, sustraer'],
      ['seduco', 'seducere', 'se', 'apartar, seducir'],
    ],
    derivatives: [
      ['duco', 'adjetivo', 'dúctil', 'dúctil'],
      ['deduco', 'verbo', 'deducir', 'deduir'],
      ['deduco', 'sustantivo', 'deducción', 'deducció'],
      ['deduco', 'adjetivo', 'deductivo', 'deductiu'],
      ['conduco', 'verbo', 'conducir', 'conduir'],
      ['conduco', 'sustantivo', 'conducto', 'conducte'],
      ['traduco', 'verbo', 'traducir', 'traduir'],
      ['traduco', 'sustantivo', 'traducción', 'traducció'],
      ['abduco', 'verbo', 'abducir', 'abduir'],
      ['induco', 'verbo', 'inducir', 'induir'],
      ['produco', 'sustantivo', 'producto', 'producte'],
      ['reduco', 'verbo', 'reducir', 'reduir'],
      ['seduco', 'verbo', 'seducir', 'seduir'],
    ],
  },
  pono: {
    entry: 'pono, ponere, posui, positum', meaning: 'colocar, poner',
    compounds: [
      ['compono', 'componere', 'cum', 'juntar, componer'],
      ['impono', 'imponere', 'in', 'poner encima, imponer'],
      ['expono', 'exponere', 'ex', 'exponer, poner a la vista'],
      ['antepono', 'anteponere', 'ante', 'poner delante'],
      ['depono', 'deponere', 'de', 'bajar, deponer'],
      ['dispono', 'disponere', 'dis', 'ordenar, disponer'],
      ['oppono', 'opponere', 'ob', 'poner frente a, oponer'],
      ['praepono', 'praeponere', 'prae', 'poner delante'],
      ['propono', 'proponere', 'pro', 'poner delante, proponer'],
      ['repono', 'reponere', 're', 'volver a poner, guardar'],
      ['suppono', 'supponere', 'sub', 'poner debajo, sustituir'],
    ],
    derivatives: [
      ['pono', 'verbo', 'poner', 'pondre'],
      ['pono', 'sustantivo', 'posición', 'posició'],
      ['compono', 'verbo', 'componer', 'compondre'],
      ['compono', 'sustantivo', 'composición', 'composició'],
      ['impono', 'verbo', 'imponer', ''],
      ['impono', 'sustantivo', 'imposición', 'imposició'],
      ['expono', 'verbo', 'exponer', ''],
      ['expono', 'sustantivo', 'exposición', 'exposició'],
      ['depono', 'verbo', 'deponer', ''],
      ['dispono', 'adjetivo', 'disponible', 'disponible'],
      ['dispono', 'verbo', 'disponer', ''],
      ['oppono', 'sustantivo', 'oposición', 'oposició'],
      ['praepono', 'sustantivo', 'preposición', 'preposició'],
      ['propono', 'sustantivo', 'proposición', 'proposició'],
      ['repono', 'verbo', 'reponer', ''],
      ['suppono', 'verbo', 'suponer', ''],
    ],
  },
  fugio: {
    entry: 'fugio, fugere, fugi, fugitum', meaning: 'huir',
    compounds: [
      ['profugio', 'profugere', 'pro', 'huir, escapar'],
      ['refugio', 'refugere', 're', 'retroceder, buscar refugio'],
      ['confugio', 'confugere', 'cum', 'acogerse, buscar amparo'],
      ['effugio', 'effugere', 'ex', 'escapar de, evitar'],
      ['aufugio', 'aufugere', 'ab', 'escaparse, huir'],
      ['diffugio', 'diffugere', 'dis', 'dispersarse huyendo'],
      ['perfugio', 'perfugere', 'per', 'huir hacia, refugiarse'],
      ['subterfugio', 'subterfugere', 'subter', 'escabullirse, eludir'],
      ['transfugio', 'transfugere', 'trans', 'pasarse al otro bando'],
    ],
    derivatives: [
      ['fugio', 'verbo', 'huir', 'fugir'],
      ['fugio', 'adjetivo', 'fugitivo', 'fugitiu'],
      ['refugio', 'sustantivo', 'refugio', 'refugi'],
      ['refugio', 'verbo', 'refugiar', 'refugiar'],
      ['profugio', 'adjetivo', 'prófugo', 'pròfug'],
      ['subterfugio', 'sustantivo', 'subterfugio', 'subterfugi'],
      ['transfugio', 'sustantivo', 'tránsfuga', 'trànsfuga'],
    ],
  },
};

export const rounds = [
  {
    id: 'pau-cv-2025-junio',
    kind: 'exam',
    exam: { year: 2025, session: 'junio', reserve: false, region: 'Comunitat Valenciana' },
    label: 'Junio 2025',
    source: 'https://aula.academialallibreta.es/pluginfile.php/25647/mod_folder/content/0/016B%20-%20Lat%C3%ADn%20-%20junio%202025.pdf',
    prompts: [
      { form: 'proferunt', lemma: 'profero', base: 'fero', model: ['confero', 'differo', 'praefero'] },
      { form: 'distractae', lemma: 'distraho', base: 'traho', model: ['attraho', 'extraho'] },
    ],
    words: ['conferir', 'diferencia', 'preferente', 'atraure', 'extracció'],
  },
  {
    id: 'pau-cv-2025-julio-reserva',
    kind: 'exam',
    exam: { year: 2025, session: 'julio', reserve: true, region: 'Comunitat Valenciana' },
    label: 'Julio 2025 · reserva',
    source: 'https://aula.academialallibreta.es/pluginfile.php/25647/mod_folder/content/0/016D%20-%20Lat%C3%ADn%20-%20julio%202025%20-%20reserva.pdf',
    prompts: [
      { form: 'acceptis', lemma: 'accipio', base: 'capio', model: ['accipio', 'recipio', 'incipio'] },
      { form: 'pugnatum', lemma: 'pugno', base: 'pugno', model: ['impugno', 'repugno'] },
    ],
    words: ['acceptar', 'recepción', 'incipient', 'impugnar', 'repugnància'],
  },
  {
    id: 'pau-cv-2026-modelo',
    kind: 'model',
    exam: { year: 2026, session: 'modelo', reserve: false, region: 'Comunitat Valenciana' },
    label: 'Modelo PAU 2026',
    source: 'https://aula.academialallibreta.es/pluginfile.php/217651/mod_folder/content/0/LATI%20Model%20dEx%C3%A0men%20PAU%202026.pdf',
    prompts: [
      { form: 'interficiuntur', lemma: 'interficio', base: 'facio', model: ['perficio', 'conficio', 'efficio'] },
      { form: 'recepit', lemma: 'recipio', base: 'capio', model: ['recipio', 'accipio'] },
    ],
    words: ['hacer', 'perfecte', 'confección', 'rebre', 'aceptación'],
  },
  {
    label: 'Práctica · admitteretur y deduxerat',
    prompts: [
      { form: 'admitteretur', lemma: 'admitto', base: 'mitto', model: ['admitto', 'emitto', 'permitto'] },
      { form: 'deduxerat', lemma: 'deduco', base: 'duco', model: ['deduco', 'traduco'] },
    ],
    words: ['permetre', 'emisión', 'admisible', 'deducció', 'traducir'],
  },
  {
    label: 'Práctica · subductis y reponitur',
    prompts: [
      { form: 'subductis', lemma: 'subduco', base: 'duco', model: ['deduco', 'conduco', 'traduco'] },
      { form: 'reponitur', lemma: 'repono', base: 'pono', model: ['compono', 'impono'] },
    ],
    words: ['conduir', 'traducción', 'deductivo', 'composició', 'imponer'],
  },
  {
    label: 'Práctica · composuit y pertulit',
    prompts: [
      { form: 'composuit', lemma: 'compono', base: 'pono', model: ['dispono', 'expono', 'compono'] },
      { form: 'pertulit', lemma: 'perfero', base: 'fero', model: ['offero', 'transfero'] },
    ],
    words: ['disponible', 'exponer', 'composició', 'oferir', 'transferencia'],
  },
  {
    label: 'Práctica · profugerunt y acceptis',
    prompts: [
      { form: 'profugerunt', lemma: 'profugio', base: 'fugio', model: ['profugio', 'refugio', 'confugio'] },
      { form: 'acceptis', lemma: 'accipio', base: 'capio', model: ['accipio', 'recipio'] },
    ],
    words: ['huir', 'refugi', 'prófugo', 'acceptar', 'recepción'],
  },
];

// Rondas didácticas propias, no atribuidas a convocatorias de PAU.
// Se alterna una familia inicial de UD2 con cada nueva familia de la programación.
// Incorporación del inventario docente: cada reserva queda separada del corrector.
for (const [base, rows] of Object.entries(additionalCompounds)) {
  families[base].compounds.push(...rows);
}
for (const [base, rows] of Object.entries(reservedCompounds)) {
  families[base].reservedCompounds = rows;
}

for (const [base, rows] of Object.entries(compounds)) families[base].compounds.push(...rows);
for (const [base, origin, category, word] of derivatives) {
  families[base].derivatives.push([origin, category, word, ""]);
}

// Cotejo individual DLE de las siguientes relaciones nominales y verbales.
// No se añade equivalente valenciano hasta verificarlo.
families.carpo.derivatives.push(['carpo','verbo','carpir','']);
families.caedo.derivatives.push(['praecido','adjetivo','preciso','']);
families.tego.derivatives.push(['tego','sustantivo','techo','']);
families.iungo.derivatives.push(['subiungo','sustantivo','subjuntivo','']);

const introductoryModels = [
  { prompt: { form:'attulerunt', lemma:'affero', base:'fero', model:['confero','differo','praefero'] },
    words:['conferir','diferencia','preferente'] },
  { prompt: { form:'deduxit', lemma:'deduco', base:'duco', model:['deduco','conduco','traduco'] },
    words:['deducir','deducción','deductivo'] },
];
const newModels = [
  ['clamo','exclamavit','exclamo',['acclamo','exclamo'],['aclamar','exclamación']],
  ['tendo','extendit','extendo',['attendo','extendo'],['atender','extensión']],
  ['porto','exportavit','exporto',['exporto','deporto'],['exportar','deportación']],
  ['habeo','prohibuit','prohibeo',['exhibeo','prohibeo'],['exhibir','prohibición']],
  ['iacio','proiecit','proicio',['abicio','proicio'],['abyecto','proyecto']],
  ['cado','accidit','accido',['accido','incido'],['caer','accidente']],
  ['curro','recurrit','recurro',['concurro','excurro'],['concurrir','excursión']],
  ['dico','edixit','edico',['contradico','edico'],['contradecir','edicto']],
  ['gero','gessit','gero',['digero','suggero'],['digerir','sugestión']],
  ['peto','repetivit','repeto',['competo','repeto'],['competente','repetir']],
  ['sedeo','praesidet','praesideo',['praesideo','resideo'],['presidir','residencia']],
  ['sentio','consensit','consentio',['consentio','dissentio'],['disentir','consenso']],
  ['specio','conspexit','conspicio',['conspicio','inspicio'],['conspicuo','inspección']],
  ['gradior','ingressus est','ingredior',['aggredior','ingredior'],['agredir','ingreso']],
  ['sequor','secutus est','sequor',['persequor','prosequor'],['perseguir','persecución']],
  ['verto','convertit','converto',['converto','inverto'],['invertir','conversión']],
  ['video','providit','provideo',['praevideo','provideo'],['prever','provisión']],
  ['cerno','decrevit','decerno',['decerno','discerno'],['decreto','discernir']],
  ['do','tradidit','trado',['perdo','trado'],['perder','tradición']],
  ['eo','exiit','exeo',['exeo','subeo'],['subir','éxito']],
];
for (const [index, [base, form, lemma, model, words]] of newModels.entries()) {
  const first = introductoryModels[index % introductoryModels.length];
  rounds.push({
    label: 'Práctica · UD' + latin1Units[base] + ' · ' + first.prompt.form + ' y ' + form,
    prompts: [first.prompt, { base, form, lemma, model }],
    words: [...first.words, ...words],
  });
}
rounds.push({
  label:'Práctica · UD2 · deduxit y emisit',
  prompts:[
    {form:'deduxit',lemma:'deduco',base:'duco',model:['deduco','conduco','traduco']},
    {form:'emisit',lemma:'emitto',base:'mitto',model:['emitto','permitto']},
  ],
  words:['deducir','deducción','deductivo','emitir','permiso'],
});

rounds.push(
  {
    label:'Práctica · UD3 · perfecit y accepit',
    prompts:[
      {form:'perfecit',lemma:'perficio',base:'facio',model:['perficio','conficio','efficio']},
      {form:'accepit',lemma:'accipio',base:'capio',model:['accipio','recipio']},
    ],
    words:['perfeccionar','perfección','perfecto','aceptar','recepción'],
  },
  {
    label:'Práctica · UD6 · attulerunt y repugnavit',
    prompts:[
      introductoryModels[0].prompt,
      {form:'repugnavit',lemma:'repugno',base:'pugno',model:['impugno','repugno']},
    ],
    words:[...introductoryModels[0].words,'impugnar','repugnancia'],
  },
);

for (const [index,[base,form,lemma,model,words]] of [...latin2Models,...latin2Block2Models,...latin2Block3Models,...latin2FinalModels].entries()) {
  const first = introductoryModels[index % introductoryModels.length];
  rounds.push({
    label:'Práctica · Latín II · '+first.prompt.form+' y '+form,
    prompts:[first.prompt,{base,form,lemma,model}],
    words:[...first.words,...words],
  });
}

rounds.push(...reviewedPauRounds, ...recentPauRounds);

// Los enlaces identifican cada ejercicio por sus formas, no por su posición.
// Solo se atribuyen a la PAU los documentos cotejados y con fuente registrada.
const roundSlug = value => value.normalize('NFD').replace(/\p{M}/gu, '')
  .toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
for (const round of rounds) {
  if (recentPauSources[round.id]) Object.assign(round, recentPauSources[round.id]);
  round.id ??= 'practica-' + round.prompts.map(({ base, form }) => roundSlug(base + '-' + form)).join('--');
  round.kind ??= 'practice';
}
