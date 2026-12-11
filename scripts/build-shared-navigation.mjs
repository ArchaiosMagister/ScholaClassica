import {buildModuleGlass,moduleGlassEnabled} from './build-module-glass.mjs';
import assert from 'node:assert/strict';
import {cp,readFile,readdir,writeFile} from 'node:fs/promises';
import {join,posix} from 'node:path';

export const SHARED_NAVIGATION_FILES=Object.freeze(['schola-navigation.js','schola-navigation.css']);
const MODULES=new Set(['portal','docente','gramatica','vocabulario','evolucion-fonetica',
 'repaso-gramatica','morfologia','etymologicon','modificacion-preverbial','latinismos']);
const escape=value=>String(value).replace(/[&<>"']/g,char=>({
 '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'
}[char]));

/** Navigation is added only to the assembled site, never to its frozen sources. */
export function adaptSharedNavigationHtml(html,{moduleId,path='index.html',portalUrl}={}){
 assert.ok(MODULES.has(moduleId),'Módulo desconocido: '+moduleId);
 assert.ok(!path.startsWith('/')&&!path.split('/').includes('..'),'Ruta HTML relativa requerida');
 assert.ok(!html.includes('data-schola-navigation'),'Navegación compartida duplicada: '+path);
 const depth=path.split('/').length-1;
 const resourcePrefix=depth?'../'.repeat(depth):'./';
 const home=portalUrl??('../'.repeat(depth+(moduleId==='portal'?0:moduleId==='docente'?1:2))||'./');
 assert.ok(!/^[a-z][a-z0-9+.-]*:/i.test(home)||/^https?:\/\//i.test(home),'Destino de portada no admitido');
 assert.ok(!/[<>"']/.test(home),'Destino de portada no válido');
 const val=/<html\b[^>]*\blang=["'](?:ca|ca-valencia)["']/i.test(html);
 const label=val?'Tornar a ScholaClassica':'Volver a ScholaClassica';
 const themeLabel=val?'Aspecte':'Aspecto';
 const back=home.split('#')[0]+'#itinerario';
 const glass=moduleGlassEnabled(moduleId);
 const resources='\n<link rel="stylesheet" href="'+resourcePrefix+'schola-navigation.css">'+
  '\n<script type="module" src="'+resourcePrefix+'schola-navigation.js" data-schola-navigation'+
  ' data-schola-module="'+moduleId+'" data-schola-home="'+escape(home)+'"></script>\n'+
  (glass?' <link rel="stylesheet" href="'+resourcePrefix+'schola-glass/module.css">\n<script type="module" src="'+resourcePrefix+'schola-glass/client.js" data-schola-glass-module="'+moduleId+'"></script>\n':'');
 // Vocabula has an implicit head; keep its original valid HTML structure.
 if(html.includes('</head>'))html=html.replace('</head>',resources+'</head>');
 else{
  assert.match(html,/<body\b/i,'Falta body en '+path);
  html=html.replace(/<body\b/i,resources+'<body');
 }
 if(moduleId!=='portal'){
  const hasTheme=/\bid=["'](?:portal-theme|theme-mode|theme-select|home-theme-select|study-theme)["']/i.test(html);
  const theme=hasTheme?'':'<label class="schola-theme-label" for="schola-theme">'+themeLabel+
   '<select id="schola-theme" aria-label="'+themeLabel+'">'+
   '<option value="system">'+(val?'Automàtic':'Automático')+'</option>'+
   '<option value="light">'+(val?'Clar':'Claro')+'</option>'+
   '<option value="dark">'+(val?'Fosc':'Oscuro')+'</option><option value="oled">OLED</option></select></label>';
  const styleLabel=val?'Estil de la interfície':'Estilo de la interfaz';
  const glassPicker=glass?'<label class="schola-module-style" for="schola-module-style">'+(val?'Estil':'Estilo')+' <select id="schola-module-style" aria-label="'+styleLabel+'"><option value="classic">'+(val?'Clàssic':'Clásico')+'</option><option value="glass">'+(val?'Cristall':'Cristal')+'</option><option value="auto">'+(val?'Automàtic':'Automático')+'</option></select></label>':'';
  const nav='<nav class="schola-navigation" aria-label="ScholaClassica">'+
   '<a class="schola-back" href="'+escape(back)+'"><span aria-hidden="true">←</span> '+label+'</a>'+
   '<span class="schola-context" hidden></span>'+theme+glassPicker+'</nav>\n';
  assert.match(html,/<header\b/i,'Falta cabecera en '+path);
  html=html.replace(/<header\b/i,nav+'<header');
 }
 return html;
}

/** Call after the module's HTML adaptations and before generating its PWA hash. */
export async function buildSharedNavigation({root,destination,moduleId,portalUrl}){
 assert.ok(MODULES.has(moduleId),'Módulo desconocido: '+moduleId);
 await cp(join(root,'scripts/shared-navigation-client.js'),join(destination,SHARED_NAVIGATION_FILES[0]));
 await cp(join(root,'scripts/shared-navigation.css'),join(destination,SHARED_NAVIGATION_FILES[1]));
 if(moduleGlassEnabled(moduleId))await buildModuleGlass({root,destination});
 let count=0;
 for(const folder of moduleId==='gramatica'?['','val']:['']){
  for(const entry of await readdir(join(destination,folder),{withFileTypes:true})){
   if(!entry.isFile()||!entry.name.endsWith('.html'))continue;
   const path=posix.join(folder,entry.name),file=join(destination,path);
   await writeFile(file,adaptSharedNavigationHtml(await readFile(file,'utf8'),{moduleId,path,portalUrl}));
   count++;
  }
 }
 assert.ok(count,'No se han encontrado páginas de '+moduleId);
 // Repaso still uses the original three-theme stylesheet. Give the common
 // OLED option its dark palette without touching the vendor copy or answers.
 if(moduleId==='repaso-gramatica'){
  const file=join(destination,'style.css');
  const css=await readFile(file,'utf8');
  await writeFile(file,css.replaceAll(':root[data-theme="dark"]',
   ':root:is([data-theme="dark"],[data-theme="oled"])')+'\n:root[data-theme="oled"]{--paper:#000}\n');
 }
 return {moduleId,pages:count,resources:[...SHARED_NAVIGATION_FILES]};
}
