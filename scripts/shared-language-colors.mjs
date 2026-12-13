import {readFile,writeFile} from 'node:fs/promises';
import {join} from 'node:path';

// Estilos exclusivos del artefacto integrado, antes del hash de la PWA.
// No modificar fuentes vendorizadas ni estados de corrección.
async function append(directory,path,css){
 const file=join(directory,path);
 await writeFile(file,(await readFile(file,'utf8'))+'\n'+css+'\n');
}
export async function styleSharedAppendix(destination){
 await append(destination,'assets/style.css',`
 /* VIS-03/04/05: preserve the pinned source and repair only the integrated layout. */
 @media screen {
   header > :is(.brand,nav,.language-picker,.theme-picker){min-width:0;max-width:100%}
   header{flex-wrap:wrap}
   header nav{flex-wrap:wrap;min-width:0}
   header .brand{white-space:normal;overflow-wrap:anywhere}
   header .theme-picker select,header .language-picker select{max-width:100%;min-width:0}
   main .two{grid-template-columns:repeat(2,minmax(0,1fr))}
   main .two > *{min-width:0}
   main .two .path{min-width:0;overflow-wrap:anywhere}
   /* The home page contains two nested two-column grids. At tablet widths
      show one language section per row, retaining two cards within it. */
   @media (max-width:1100px){
     :root:has(#home-language) main .section > .two{grid-template-columns:minmax(0,1fr)}
   }
   @media (max-width:800px){
     header .brand{padding-right:0}
     header .theme-picker:not(.language-picker){position:static;inset:auto;margin:0}
     header .theme-picker:not(.language-picker) label{display:inline}
     header .language-picker{margin-inline:0!important}
   }
   @media (max-width:520px){
     main .two{grid-template-columns:minmax(0,1fr)}
   }
   /* VIS-06: the fixed translation-report link obstructed the course
      selector at narrow widths. Keep the same link, in document flow. */
   @media (max-width:480px){
     body > a.val-error-report{
       position:static;display:flex;width:fit-content;max-width:calc(100% - 2rem);
       margin:0 auto 1rem;min-height:44px;overflow-wrap:anywhere
     }
   }
 }
`);
 await append(destination,'assets/language-colors.css',`
/* Portadas grecolatinas (ES/VAL); no afecta a los capítulos de una lengua. */
@media screen {
 :root:has(#home-language) {
  --paper:#f4f7f2;--green:#265545;--accent:#285e79;
  --language-button:#265545;--language-button-ink:#fff;
  --language-hover:#e5eff5;--language-soft:#e7efe6;
 }
 :root:has(#home-language):is([data-theme=dark],[data-theme=oled]) {
  --paper:#14221e;--ink:#edf6ef;--muted:#b9cec3;--line:#496458;
  --green:#a5dcc3;--accent:#abd7f0;--language-button:#a5dcc3;
  --language-button-ink:#102c21;--language-hover:#192e3b;--language-soft:#233c31;
 }
 :root:has(#home-language)[data-theme=oled]{--paper:#000}
 :root:has(#home-language) .hero {
  border-top:3px solid transparent;
  background:linear-gradient(115deg,#e7efe6,#e5eff5) padding-box,
             linear-gradient(90deg,#265545,#285e79) border-box;
 }
 :root:has(#home-language):is([data-theme=dark],[data-theme=oled]) .hero {
  background:linear-gradient(115deg,#233c31,#192e3b) padding-box,
             linear-gradient(90deg,#a5dcc3,#abd7f0) border-box;
 }
 :root:has(#home-language)[data-theme=oled] .hero {
  background:linear-gradient(115deg,#0c1813,#101b23) padding-box,
             linear-gradient(90deg,#a5dcc3,#abd7f0) border-box;
 }
 :root:has(#home-language) :is(a.path,a[href^="griego-"]):is([href^="griego-"]) {
  --green:#285e79;--accent:#174861;--language-hover:#e5eff5;
 }
 :root:has(#home-language):is([data-theme=dark],[data-theme=oled]) a[href^="griego-"] {
  --green:#abd7f0;--accent:#d7efff;--language-hover:#192e3b;
 }
}`);
}
export async function styleSharedPractice(destination){
 await append(destination,'style.css',`
/* Cabecera común de latín y griego; los controles mantienen su semántica. */
:root{--shared-latin:#265545;--shared-greek:#285e79;--shared-green-wash:#e7efe6;--shared-blue-wash:#e5eff5}
:root:is([data-theme="dark"],[data-theme="oled"]){--shared-latin:#a5dcc3;--shared-greek:#abd7f0;--shared-green-wash:#233c31;--shared-blue-wash:#192e3b}
:root[data-theme="oled"]{--shared-green-wash:#0c1813;--shared-blue-wash:#101b23}
header{
 border-top:3px solid transparent;
 background:linear-gradient(115deg,var(--shared-green-wash),var(--shared-blue-wash)) padding-box,
            linear-gradient(90deg,var(--shared-latin),var(--shared-greek)) border-box;
}
header .header-title{color:var(--ink)}
header .topnav{background:var(--surface)}
header .topnav .study-tab[aria-current="page"]{
 background:linear-gradient(110deg,#265545,#285e79);color:#fff;border-color:#285e79;
}
header .topnav .study-tab[aria-current="page"]:hover{
 background:linear-gradient(110deg,#173f33,#174861);color:#fff;
}
`);
}

/** Expand only the undersized controls measured in the public layout audit.
 * Leave original sources, labels, actions, and desktop pointer layouts intact.
 */
export async function styleAuditedTouchTargets(destination,moduleId){
 const styles={
  vocabulario:`
  @media screen and (max-width:800px), screen and (pointer:coarse){
   :is(#all,#none,#retry-cloud){display:inline-flex;align-items:center;justify-content:center;min-height:44px;min-width:44px;padding:8px}
   details.help > summary{min-height:44px;padding-block:10px;box-sizing:border-box}
  }`,
  'evolucion-fonetica':`
  @media screen and (max-width:800px), screen and (pointer:coarse){
   .rule-reference > summary{min-height:44px;padding-block:10px;box-sizing:border-box}
  }`
 };
 if(!styles[moduleId])throw Error('Touch-target module not audited: '+moduleId);
 await append(destination,'style.css',styles[moduleId]);
}
