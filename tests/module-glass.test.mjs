import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {join,resolve} from 'node:path';
import {MODULE_GLASS_FILES,GLASS_MODULES} from '../scripts/build-module-glass.mjs';
import {readStyle,wantsGlass,cardFrames,CARD_CONTOUR_LINKS,CARD_LIGHT_TARGETS,COMMAND_LIGHT_TARGETS,SELECTOR_LIGHT_TARGETS,allowsCardLight,allowsSelectorLight,BACK_TOUCH_TARGET,allowsBackTouch,allowsTouchEcho,touchEchoBounds,touchPulseMs,touchRimFrames,cardLightOffsets,CARD_CONTOUR_STUDY,isStudyContour,studyContourSafe,CARD_CONTOUR_MS,CARD_CONTOUR_STAGGER,cardContourFrames,faceFrames,accordionEasing,ACCORDION_SPRING,ACCORDION_MS,readOnlyAccordion,selectionEasing,localSelectionBox,SELECTION_MS,selectionTransform,checkFrames,SWITCH_TARGETS,SWITCH_SPRING,SWITCH_MS,switchCurve,fieldLightOffsets,parseComputedColor,contrastRatio,safeOpticalOpacity,allowsOpticalPull,CSS_ONLY_COMMANDS,TOAST_ARRIVE,DIALOG_ARRIVE,dialogRimFrames,popoverRimFrames,MAX_UI_DECORATIONS,MAX_SURFACES,MAX_CARDS} from '../dist/apps/etymologicon/schola-glass/client.js';
import {stepSpring,SPRINGS,PULL,MORPH,rubberBand} from '../dist/apps/etymologicon/schola-glass/engine.js';
import {glassCardMaterial,readCardCorners,createOpticalPull,createTouchTap,TOUCH_PULSE} from '../dist/apps/etymologicon/schola-glass/surface.js';
const dist=resolve(import.meta.dirname,'../dist');
const read=path=>readFile(join(dist,path),'utf8');
test('un estilo compartido, reversible y accesible, independiente de los datos',()=>{
  assert.equal(readStyle(null),'classic');
  assert.equal(readStyle({getItem:key=>{assert.equal(key,'scholaclassica-estilo-portada-v1');return 'glass'}}),'glass');
  assert.equal(readStyle({getItem:()=>{throw Error('blocked')}}),'classic');
  assert.equal(wantsGlass('auto',{motion:true}),false);
  assert.equal(wantsGlass('glass',{motion:true}),true);
  for(const key of ['transparency','contrast','forced'])assert.equal(wantsGlass('glass',{[key]:true}),false);
  assert.equal(wantsGlass('glass',{supported:false}),false);
  assert.equal(MAX_SURFACES,6);assert.equal(MAX_CARDS,2);
});
test('la entrada de tarjeta usa muestras del muelle original, termina sin transformaciones',()=>{
  const frames=cardFrames(stepSpring,SPRINGS.press);
  assert.equal(frames[0].opacity,.76);assert.deepEqual(frames.at(-1),{transform:'none',opacity:1});
  assert.ok(frames.every(frame=>!frame.transform.includes('NaN')&&frame.opacity>=.76&&frame.opacity<=1));
  assert.ok(frames.some(frame=>frame.transform.includes('scale(1.00')),'El resorte debe sobrepasar suavemente su equilibrio');
});
test('el giro de las tarjetas y el despliegue muestrean los resortes sin invertir ni ocultar la respuesta',()=>{
  for(const kind of ['face','reveal','result','accordion']){
    const frames=faceFrames(stepSpring,SPRINGS.press,kind);
    assert.ok(frames.every(frame=>frame.opacity>=.86&&frame.opacity<=1&&JSON.stringify(frame).includes('NaN')===false));
    assert.deepEqual(frames.at(-1),kind==='accordion'?{clipPath:'none',opacity:1}:{transform:'none',opacity:1});
    if(kind==='reveal')assert.match(frames[0].transform,/rotateY\(-14\.000deg\)/);
    if(kind==='accordion')assert.match(frames[0].clipPath,/22\.000%/);
  }
  const curve=accordionEasing(stepSpring);
  assert.match(curve,/^linear\(0\.0000,/);assert.match(curve,/,1\)$/);
  const samples=curve.slice(7,-1).split(',').map(Number);
  assert.equal(ACCORDION_MS,650);
  assert.deepEqual(ACCORDION_SPRING,{omega:Math.sqrt(300),zeta:20/(2*Math.sqrt(300))});
  assert.equal(samples.length,34);assert.ok(samples.every(x=>x>=0&&x<=1.11));assert.ok(Math.max(...samples)>1.05);assert.equal(samples.at(-1),1);
  const text={matches:s=>s==='details',textContent:'Explicación',querySelector:()=>null};
  assert.equal(readOnlyAccordion(text),true);
  assert.equal(readOnlyAccordion({...text,querySelector:()=>({})}),false);
  assert.equal(readOnlyAccordion({...text,textContent:'x'.repeat(2800)}),false);
  assert.equal(readOnlyAccordion(null),false);
});
test('cada módulo posee el motor original, licencia, recursos locales y precaché propio',async()=>{
  for(const id of GLASS_MODULES){
    const dir='apps/'+id+'/';
    const html=await read(dir+'index.html'),sw=await read(dir+'sw.js');
    assert.match(html,/id="schola-module-style"/,id);
    assert.ok(html.includes('schola-glass/client.js'),id);
    assert.doesNotMatch(html,/portal\/glass\/adapter/);
    for(const path of MODULE_GLASS_FILES){
      const content=await read(dir+path);
      assert.ok(content.length>100,path);
      assert.ok(sw.includes('./'+path),id+' no precarga '+path);
    }
    assert.equal(await read(dir+'schola-glass/engine.js'),await read('portal/glass/engine.js'));
    assert.equal(await read(dir+'schola-glass/dom-snapshot.js'),await read('portal/glass/dom-snapshot.js'));
  }
  const val=await read('apps/gramatica/val/curso.html');
  assert.match(val,/\.\.\/schola-glass\/client\.js/);
  assert.match(val,/Estil de la interfície/);
  assert.doesNotMatch(await read('docente/index.html'),/schola-glass\/client/);
});

test('la lente de selección de compatibilidad usa coordenadas locales y el resorte original',()=>{
  const group={left:40,top:25},button={left:90,top:30,width:130,height:44};
  assert.deepEqual(localSelectionBox(group,button,{clientLeft:1,clientTop:2,scrollLeft:10,scrollTop:3}),{x:59,y:6,w:130,h:44});
  assert.equal(localSelectionBox(group,{...button,width:0}),null);
  assert.equal(localSelectionBox(group,{...button,left:Infinity}),null);
  const curve=selectionEasing(stepSpring,SPRINGS.slide);
  assert.match(curve,/^linear\(0\.00000,/);assert.match(curve,/,1\)$/);
  assert.ok(curve.split(',').some(value=>parseFloat(value)>1),'Conservar el leve rebote del muelle de desplazamiento');
});

test('los controles de configuración usan el muelle original sin cambiar valor, foco ni geometría final',()=>{
  const frames=checkFrames(stepSpring,SPRINGS.press);
  assert.equal(MAX_UI_DECORATIONS,48);
  assert.equal(frames[0].scale,'0.94000');
  assert.deepEqual(frames.at(-1),{scale:'1'});
  assert.ok(frames.every(frame=>Object.keys(frame).length===1&&Number.isFinite(Number(frame.scale))));
  assert.ok(frames.some(frame=>Number(frame.scale)>1));
});

test('el relieve del campo aparece sin esperar una transición desde none',async()=>{
  const css=await read('apps/vocabulario/schola-glass/module.css');
  assert.match(css,/\[data-schola-module-ui="field"\]\{[^}]*box-shadow:inset[^}]*!important/);
  assert.match(css,/\[data-schola-module-ui="field"\]:not\(:disabled\):focus\{[^}]*outline-offset:3px/);
  assert.match(css,/\[data-schola-module-ui="field"\]\{\s*transition:outline-offset/);
});

test('la opacidad del cristal no reduce el contraste de la tinta por debajo de 4.5:1',()=>{
  const pairs=[['rgb(255,255,255)','rgb(20,65,112)'],['rgb(32,61,55)','rgb(255,254,249)'],['rgb(240,245,249)','rgb(15,24,31)']];
  for(const [a,b] of pairs){
    const ink=parseComputedColor(a),background=parseComputedColor(b),alpha=safeOpticalOpacity(ink,background);
    assert.ok(alpha>0&&alpha<=.72);
    for(const extreme of [0,255]){
      const blend=background.slice(0,3).map(v=>v*(1-alpha)+extreme*alpha);
      assert.ok(contrastRatio(ink,blend)>=4.5);
    }
  }
  assert.equal(safeOpticalOpacity([128,128,128,1],[140,140,140,1]),0);
  assert.equal(safeOpticalOpacity(null,[255,255,255,1]),0);
  assert.deepEqual(parseComputedColor('rgba(10,20,30,.5)'),[10,20,30,.5]);
  assert.deepEqual(parseComputedColor('rgb(100% 0% 50% / 25%)'),[255,0,127.5,.25]);
  assert.deepEqual(parseComputedColor('color(srgb 0.8 0.4 1 / 50%)'),[204,102,255,.5]);
  assert.deepEqual(parseComputedColor('color(srgb 100% 0% 50%)'),[255,0,127.5,1]);
  for(const invalid of ['color(display-p3 1 1 1)','color(srgb 1.1 0 0)','rgb(0 0)','rgba(0 0 0 / 2)'])assert.equal(parseComputedColor(invalid),null);
  assert.ok(safeOpticalOpacity(parseComputedColor('rgb(32,61,55)'),parseComputedColor('color(srgb .98 .98 .96)'))>0);
});
test('la capa óptica no elimina el fondo ni el color de la selección nativa',async()=>{
  const css=await read('apps/etymologicon/schola-glass/module.css');
  assert.match(css,/opacity:var\(--schola-module-optical-opacity,0\)/);
  assert.doesNotMatch(css,/\[data-schola-optics-ready="surface"\]\{[^}]*background:transparent/);
  assert.doesNotMatch(css,/\[data-schola-optics-ready="tabs"\][^{]*\{[^}]*background:transparent/);
  assert.match(css,/select\[data-schola-module-ui="field"\]:not\(\[multiple\]\):not\(\[size\]\)\{\s*-webkit-appearance:none;appearance:none/);
  assert.match(css,/\.schola-module-style select#schola-module-style\[data-schola-module-ui="field"\]\{[^}]*min-inline-size:max\(9\.5em,140px\);[^}]*padding-inline-end:30px;[^}]*background-position:right 15px center,right 10px center/);
  assert.match(css,/\.theme-choice:has\(> select#portal-theme\[data-schola-module-ui="field"\]\)::after\{\s*content:none/);
  assert.match(css,/\.theme-choice > select#portal-theme\[data-schola-module-ui="field"\]\{[^}]*min-inline-size:max\(9\.5em,128px\);[^}]*padding-inline-end:30px/);
});

test('las lentes de navegación se recortan sin recortar el foco ni las etiquetas',async()=>{
  const css=await read('apps/repaso-gramatica/schola-glass/module.css'),client=await read('apps/repaso-gramatica/schola-glass/client.js');
  assert.match(client,/a\[aria-current="page"\]:not\(\[hidden\]\)/);
  assert.match(client,/clip\.inert=true/);
  assert.match(client,/item\.clip\.remove\(\)/);
  assert.match(css,/\[data-schola-module-rim\]>\[data-schola-rim-clip\]\{[^}]*contain:paint;pointer-events:none/);
  assert.match(css,/header \.topnav \.study-tab\{[^}]*white-space:normal/);
  assert.doesNotMatch(client,/startViewTransition\(/);
});

test('GlassCard uses the pinned radial material, not the button material',()=>{
  const light=glassCardMaterial(),dark=glassCardMaterial(true);
  for(const material of [light,dark]){
    assert.deepEqual(material.tune,{bendCurve:12,bendDepth:.7,saturation:1.5,frostEdge:1});
    assert.equal(material.refraction.radial,.065);assert.equal(material.refraction.blur,3);
    assert.equal(material.refraction.dispersion,0);assert.equal(material.refraction.blurMix,1);
    assert.equal(material.cursorLight,false);assert.equal(material.pointerLight,false);assert.equal(material.shadow,0);
  }
  assert.equal(light.refraction.frost,.85);assert.equal(dark.refraction.frost,.62);
  assert.equal(light.borderAlpha,0);assert.equal(dark.borderAlpha,.45);
  assert.deepEqual(dark.outline,{color:[0,0,0],alpha:.17,width:.1});
});
test('only module cards request the radial glass material',async()=>{
  const js=await read('apps/etymologicon/schola-glass/client.js'),css=await read('apps/etymologicon/schola-glass/module.css');
  assert.match(js,/cardMaterial:kind==='card'/);
  assert.match(css,/0 16\.5px 36px rgb\(0 0 0 \/ \.08\),0 26\.4px 55\.9px/);
});

test('native card corner radii retain order, zero and bounded geometry',()=>{
 const css={borderTopLeftRadius:'12px',borderTopRightRadius:'20px',borderBottomRightRadius:'24px',borderBottomLeftRadius:'16px'};
 assert.deepEqual(readCardCorners(css,240,120,12),[12,20,24,16]);
 assert.deepEqual(readCardCorners({...css,borderTopLeftRadius:'0px',borderTopRightRadius:'80px',borderBottomRightRadius:'50%',borderBottomLeftRadius:'30px 8px'},240,120,12),[0,60,60,8]);
 assert.deepEqual(readCardCorners({},240,120,10),[10,10,10,10]);
});

test('the original PULL spring deforms only eligible optical button lenses',()=>{
 const gel=createOpticalPull({PULL,stepSpring,rubberBand});
 const step=(w,h)=>{for(let i=0;i<120;i++)gel.step(1/60,false,w,h);};
 gel.begin(1,20,20,{left:0,top:0,width:44,height:44});
 assert.equal(gel.move(2,100,20),false);
 assert.equal(gel.move(1,100,20),true);step(44,44);
 const drawn=gel.shape(44,44);
 assert.ok(drawn.x>1&&drawn.x<PULL.smallReach+44*PULL.smallReachPerPx&&drawn.sx>1&&drawn.sy<1);
 assert.equal(gel.release(2),false);assert.equal(gel.release(1),true);assert.equal(gel.release(1),false);step(44,44);
 assert.deepEqual(gel.shape(44,44),{x:0,y:0,sx:1,sy:1});
 gel.begin(1,20,20,{left:0,top:0,width:200,height:44});gel.move(1,100,20);step(200,44);
 assert.deepEqual(gel.shape(200,44),{x:0,y:0,sx:1,sy:1});
 gel.move(1,260,20);step(200,44);assert.ok(gel.shape(200,44).x>1);
 gel.step(1/60,true,200,44);assert.deepEqual(gel.shape(200,44),{x:0,y:0,sx:1,sy:1});
 assert.deepEqual(TOAST_ARRIVE,{omega:16,zeta:.6});
 const host={matches:selector=>selector==='button,a[href]',closest:()=>null};
 assert.equal(allowsOpticalPull(host,'button'),true);assert.equal(allowsOpticalPull(host,'card'),false);
 assert.equal(allowsOpticalPull({...host,matches:()=>true},'button'),false);
 assert.equal(allowsOpticalPull({...host,closest:()=>({})},'button'),false);
});

test('header update and reporting commands keep their native ink and CSS finish',async()=>{
 assert.equal(CSS_ONLY_COMMANDS,'#refresh-app,#open-report,.preverbial-modes>a');
 const header={matches:s=>s===CSS_ONLY_COMMANDS||s==='button,a[href]',closest:()=>null};
 assert.equal(allowsOpticalPull(header,'button'),false);
 const js=await read('apps/evolucion-fonetica/schola-glass/client.js');
 assert.match(js,/host\.matches\('details,summary,'\+CSS_ONLY_COMMANDS\)/);
});


test('short touch feedback is cancelled by movement or cancellation',()=>{
assert.equal(TOUCH_PULSE,.16);
const tap=createTouchTap(),tapRect={left:0,top:0,right:44,bottom:44};
tap.begin(1,20,20,tapRect);tap.move(2,100,100);assert.equal(tap.finish(2,20,20,tapRect),false);assert.equal(tap.finish(1,21,21,tapRect),true);
assert.equal(tap.finish(1,21,21,tapRect),false);
tap.begin(1,20,20,tapRect);tap.move(1,20,40);assert.equal(tap.finish(1,20,20,tapRect),false);
tap.begin(1,20,20,tapRect);tap.cancel(1);assert.equal(tap.finish(1,20,20,tapRect),false);
tap.begin(1,43,20,tapRect);assert.equal(tap.finish(1,45,20,tapRect),false);
tap.begin(1,20,20,tapRect);tap.cancel();assert.equal(tap.finish(1,20,20,tapRect),false);
});

test('GlassDialog original: solo el contorno decorativo recorre la escala de entrada',async()=>{
  assert.deepEqual(DIALOG_ARRIVE,[0,.094,.303,.54,.752,.914,1.02,1.076,1.094,1.089,1.07,1.048,1.027,1.011,1,.993,.991,.991,.993,.995,1]);
  const frames=dialogRimFrames();assert.equal(frames.length,21);
  assert.deepEqual(frames[0],{transform:'scale(0.92000)',opacity:0});
  assert.deepEqual(frames.at(-1),{transform:'scale(1.00000)',opacity:0});
  assert.ok(frames.some(f=>f.transform==='scale(1.00752)'));
  assert.ok(frames.every(f=>f.opacity>=0&&f.opacity<=1&&Number.isFinite(Number(f.transform.slice(6,-1)))));
  const css=await read('apps/vocabulario/schola-glass/module.css');
  assert.match(css,/\[data-schola-dialog-clip\]\{[^}]*contain:paint;pointer-events:none/);
  assert.doesNotMatch(css,/dialog#report-dialog\[open\]\{[^}]*animation:/);
});

test('GlassInput and GlassSearch: directional rim is bounded to native field geometry',async()=>{
 const rect={left:10,top:20,width:200,height:40};
 assert.deepEqual(fieldLightOffsets(rect,10,20),{x:3,y:2});
 assert.deepEqual(fieldLightOffsets(rect,210,60),{x:-3,y:-2});
 assert.deepEqual(fieldLightOffsets(rect,110,40),{x:0,y:0});
 for(const [x,y] of [[9,40],[211,40],[110,19],[110,61],[NaN,40],[110,Infinity]])assert.equal(fieldLightOffsets(rect,x,y),null);
 assert.equal(fieldLightOffsets({...rect,width:0},10,40),null);assert.equal(fieldLightOffsets(null,10,20),null);
 const css=await read('apps/etymologicon/schola-glass/module.css');
 assert.match(css,/--schola-field-hairline:rgb\(0 0 0 \/ \.13\)/);
 assert.match(css,/--schola-field-face-light:rgb\(255 255 255 \/ \.25\)/);
 assert.match(css,/--schola-field-rim-light:rgb\(255 255 255 \/ \.75\)/);
 assert.match(css,/\[data-schola-field-glint\]\{[^}]*--schola-field-light:inset/);
});

test('GlassPopover: independent bounded axes and inert final rim',()=>{
  const anchor={width:160,height:24},panel={width:320,height:200};
  const frames=popoverRimFrames(stepSpring,MORPH,panel,anchor);
  assert.equal(frames.length,41);
  assert.deepEqual(frames[0],{transform:'scale(0.50000,0.12000)',opacity:0});
  assert.deepEqual(frames.at(-1),{transform:'scale(1,1)',opacity:0});
  assert.ok(frames.some(f=>f.opacity>0));
  for(const f of frames){
    const m=f.transform.match(/^scale\(([\d.]+),([\d.]+)\)$/);
    assert.ok(m&&+m[1]>=.5&&+m[1]<=1&&+m[2]>=.12&&+m[2]<=1);
    assert.ok(f.opacity>=0&&f.opacity<=.8);
  }
  assert.deepEqual(popoverRimFrames(stepSpring,MORPH,{width:0,height:200},anchor),[]);
  assert.deepEqual(popoverRimFrames(stepSpring,null,panel,anchor),[]);
  const tall=popoverRimFrames(stepSpring,MORPH,{width:200,height:320},anchor);
  assert.equal(tall[0].transform,'scale(0.80000,0.07500)');
});

test('GlassSwitch: exact spring and strictly limited binary settings',async()=>{
  assert.deepEqual(SWITCH_SPRING,{omega:15,zeta:.7});
  assert.equal(SWITCH_MS,650);
  assert.deepEqual(Object.keys(SWITCH_TARGETS).sort(),['latinismos','repaso-gramatica','vocabulario']);
  assert.ok(Object.values(SWITCH_TARGETS).every(s=>s.includes('label.check>input')&&s.includes('type="checkbox"')&&!s.includes('#units')));
  const curve=switchCurve(stepSpring),values=curve.slice(7,-1).split(',').map(Number);
  assert.equal(values.length,34);assert.equal(values[0],0);assert.equal(values.at(-1),1);
  assert.ok(Math.max(...values)>1.04&&Math.max(...values)<1.05);assert.ok(Math.abs(values.at(-2)-1)<.01);
  const css=await read('apps/vocabulario/schola-glass/module.css');
  assert.match(css,/background-position 650ms var\(--schola-switch-spring/);
  assert.match(css,/\[data-schola-module-ui="switch"\]:not\(:indeterminate\)/);
  assert.doesNotMatch(css,/\[data-schola-module-ui="switch"\][^\n{]*::(?:before|after)/);
});

test('GlassTabs: la nueva trayectoria parte de la geometría pintada',()=>{
  const from={x:20,y:10,w:80,h:44},to={x:110,y:10,w:100,h:44};
  assert.equal(SELECTION_MS,440);
  assert.equal(selectionTransform(from,to),'translate(-90px,0px) scale(0.8,1)');
  assert.equal(selectionTransform(to,to),'translate(0px,0px) scale(1,1)');
  for(const invalid of [null,{}, {...from,w:0},{...from,h:Infinity},{...from,x:NaN}])assert.equal(selectionTransform(invalid,to),null);
  assert.equal(selectionTransform(from,{...to,w:1}),null);
});

test('GlassCard: llegada elástica limitada al borde decorativo de enlaces públicos',async()=>{
 assert.deepEqual(CARD_CONTOUR_LINKS,{gramatica:'a.path[href]',etymologicon:'a.home-choice[href]'});
 assert.equal(CARD_CONTOUR_MS,520);assert.equal(CARD_CONTOUR_STAGGER,55);
 const frames=cardContourFrames(stepSpring,SPRINGS.press);
 assert.equal(frames[0].opacity,0);
 assert.deepEqual(frames.at(-1),{transform:'none',opacity:0});
 assert.ok(frames.every(f=>f.opacity>=0&&f.opacity<=.85&&!f.transform.includes('NaN')));
 assert.ok(frames.some(f=>f.opacity>.6)&&frames.some(f=>f.transform.startsWith('scale(1.00')));
 const js=await read('apps/etymologicon/schola-glass/client.js'),css=await read('apps/etymologicon/schola-glass/module.css');
 assert.match(js,/startMotion\(ring,cardContourFrames/);
 assert.match(css,/\[data-schola-card-arrival-clip\]\{[^}]*contain:paint;pointer-events:none/);
 assert.match(css,/\[data-schola-card-arrival-ring\]\{[^}]*opacity:0;pointer-events:none/);
});

test('GlassCard: fichas de consulta explícitas y sin acceso a respuestas o marcas de estudio',()=>{
 assert.deepEqual(Object.keys(CARD_CONTOUR_STUDY).sort(),['etymologicon','evolucion-fonetica','latinismos']);
 const make=(moduleId,inputs=[],forbidden=false)=>{
   const node={matches:s=>s===CARD_CONTOUR_STUDY[moduleId],querySelector:()=>forbidden?{}:null,querySelectorAll:s=>s==='input'?inputs:[]};
   return node;
 };
 for(const id of Object.keys(CARD_CONTOUR_STUDY)){
   assert.equal(isStudyContour(id,make(id)),true);
   assert.equal(studyContourSafe(id,make(id)),true);
   assert.equal(studyContourSafe(id,make(id,[],true)),false);
 }
 const latin=make('latinismos'),label={matches:s=>s==='label.check',parentElement:latin};
 const checkbox={matches:s=>s==='input[type="checkbox"]',parentElement:label};
 latin.querySelectorAll=()=>[checkbox];
 assert.equal(studyContourSafe('latinismos',latin),true);
 latin.querySelectorAll=()=>[checkbox,checkbox];
 assert.equal(studyContourSafe('latinismos',latin),false);
 assert.equal(studyContourSafe('etymologicon',make('etymologicon',[checkbox])),false);
 assert.equal(isStudyContour('vocabulario',make('latinismos')),false);
 assert.equal(isStudyContour('etymologicon',{matches:()=>false}),false);
});

test('GlassCard: reflejo direccional acotado y solo en comandos nativos de consulta',()=>{
 assert.deepEqual(Object.keys(CARD_LIGHT_TARGETS).sort(),['etymologicon','evolucion-fonetica','gramatica']);
 const rect={left:10,top:20,width:200,height:100};
 assert.deepEqual(cardLightOffsets(rect,10,20),{x:5,y:4});
 assert.deepEqual(cardLightOffsets(rect,210,120),{x:-5,y:-4});
 assert.deepEqual(cardLightOffsets(rect,110,70),{x:0,y:0});
 for(const [x,y] of [[9,70],[211,70],[110,19],[110,121],[NaN,70]])assert.equal(cardLightOffsets(rect,x,y),null);
 assert.equal(cardLightOffsets({...rect,width:0},10,20),null);
 const card=(id,disabled=false,nested=false)=>({matches:s=>s===CARD_LIGHT_TARGETS[id]||disabled&&s===':disabled,[aria-disabled="true"]',querySelector:()=>nested?{}:null});
 for(const id of Object.keys(CARD_LIGHT_TARGETS)){
   assert.equal(allowsCardLight(id,card(id)),true);
   assert.equal(allowsCardLight(id,card(id,true)),false);
   assert.equal(allowsCardLight(id,card(id,false,true)),false);
 }
 assert.equal(allowsCardLight('latinismos',card('latinismos')),false);
});

test('CSS-only commands retain their role and receive bounded card light without WebGL',()=>{
 assert.deepEqual(Object.keys(COMMAND_LIGHT_TARGETS).sort(),['evolucion-fonetica','modificacion-preverbial','repaso-gramatica','vocabulario']);
 for(const id of Object.keys(COMMAND_LIGHT_TARGETS)){
   const mock=(disabled=false,nested=false)=>({matches:s=>s===COMMAND_LIGHT_TARGETS[id]||disabled&&s===':disabled,[aria-disabled="true"]',querySelector:()=>nested?{}:null});
   assert.equal(allowsCardLight(id,mock(),'button'),true);
   assert.equal(allowsCardLight(id,mock(),'card'),false);
   assert.equal(allowsCardLight(id,mock(),'filters'),false);
   assert.equal(allowsCardLight(id,mock(true),'button'),false);
   assert.equal(allowsCardLight(id,mock(false,true),'button'),false);
 }
});

test('Fixed navigation and study selectors have a separate CSS fallback allowlist',()=>{
 assert.deepEqual(Object.keys(SELECTOR_LIGHT_TARGETS).sort(),['etymologicon','evolucion-fonetica','gramatica','latinismos','repaso-gramatica','vocabulario']);
 for(const id of Object.keys(SELECTOR_LIGHT_TARGETS)){
   const mock=(disabled=false,nested=false)=>({matches:s=>s===SELECTOR_LIGHT_TARGETS[id]||disabled&&s===':disabled,[aria-disabled="true"]',querySelector:()=>nested?{}:null});
   assert.equal(allowsSelectorLight(id,mock(),'button'),true);
   assert.equal(allowsSelectorLight(id,mock(),'card'),false);
   assert.equal(allowsSelectorLight(id,mock(),'filters'),false);
   assert.equal(allowsSelectorLight(id,mock(true),'button'),false);
   assert.equal(allowsSelectorLight(id,mock(false,true),'button'),false);
   assert.equal(allowsCardLight(id,mock(),'button'),false);
 }
 for(const id of ['modificacion-preverbial','morfologia','unknown']){
   assert.equal(allowsSelectorLight(id,{matches:()=>true,querySelector:()=>null},'button'),false);
 }
 assert.equal(allowsSelectorLight('latinismos',null,'button'),false);
});

test('CSS touch echo only for the existing native selectors and commands',async()=>{
  for(const [id,selector] of [...Object.entries(SELECTOR_LIGHT_TARGETS),...Object.entries(COMMAND_LIGHT_TARGETS)]){
    const mock={matches:s=>s===selector,querySelector:()=>null};
    assert.equal(allowsTouchEcho(id,mock,'button'),true);
    for(const kind of ['card','filters'])assert.equal(allowsTouchEcho(id,mock,kind),false);
    assert.equal(allowsTouchEcho(id,{...mock,matches:s=>s===selector||s==='[aria-busy="true"]'},'button'),false);
  }
  assert.equal(allowsTouchEcho('morfologia',{matches:()=>true,querySelector:()=>null},'button'),false);
  assert.equal(touchPulseMs(TOUCH_PULSE),160);
  const frames=touchRimFrames();
  assert.deepEqual(frames.map(f=>f.offset),[0,.18,.50,1]);
  assert.ok(frames.every(f=>f.opacity>=0&&f.opacity<=.85));
  assert.deepEqual(frames.at(-1),{offset:1,opacity:0,transform:'none'});
  const css=await read('apps/latinismos/schola-glass/module.css');
  assert.match(css,/\[data-schola-touch-clip\]\{[^}]*contain:paint;pointer-events:none/);
  assert.match(css,/\[data-schola-touch-ring\]\{[^}]*opacity:0;transform-origin:center;pointer-events:none/);
});

test('CSS card echo is limited to native public navigation and consultation cards',()=>{
  assert.deepEqual(Object.keys(CARD_LIGHT_TARGETS).sort(),['etymologicon','evolucion-fonetica','gramatica']);
  for(const [id,selector] of Object.entries(CARD_LIGHT_TARGETS)){
    const card={matches:s=>s===selector,querySelector:()=>null};
    assert.equal(allowsTouchEcho(id,card,'card'),true);
    assert.equal(allowsTouchEcho(id,card,'button'),false);
    assert.equal(allowsTouchEcho(id,card,'filters'),false);
    assert.equal(allowsTouchEcho(id,{...card,querySelector:()=>({})},'card'),false);
    for(const blocker of [':disabled,[aria-disabled="true"]','[aria-busy="true"]']){
      assert.equal(allowsTouchEcho(id,{...card,matches:s=>s===selector||s===blocker},'card'),false);
    }
  }
  assert.equal(allowsTouchEcho('latinismos',{matches:()=>true,querySelector:()=>null},'card'),false);
  assert.equal(allowsTouchEcho('morfologia',{matches:()=>true,querySelector:()=>null},'card'),false);
  assert.equal(touchEchoBounds({width:400,height:200},'card'),true);
  assert.equal(touchEchoBounds({width:400,height:200},'button'),false);
  assert.equal(touchEchoBounds({width:420,height:100},'button'),true);
  assert.equal(touchEchoBounds({width:760,height:200},'card'),true);
  // The actual Etymologicon navigation card recorded in both CI runs.
  assert.equal(touchEchoBounds({width:381,height:321.46875},'card'),true);
  assert.equal(touchEchoBounds({width:400,height:400},'card'),true);
  for(const rect of [{width:761,height:100},{width:200,height:401},{width:401,height:400},{width:760,height:300},{width:0,height:30},{width:NaN,height:100},null]){
    assert.equal(touchEchoBounds(rect,'card'),false);
  }
  assert.equal(touchEchoBounds({width:100,height:50},'filters'),false);
});


test('common portal return: touch echo only on the native anchor in the eight modules',()=>{
 assert.equal(BACK_TOUCH_TARGET,'a.schola-back[href]');
 const back={matches:s=>s===BACK_TOUCH_TARGET,querySelector:()=>null};
 const modules=['gramatica','vocabulario','repaso-gramatica','evolucion-fonetica','morfologia','etymologicon','modificacion-preverbial','latinismos'];
 for(const id of modules){
   assert.equal(allowsBackTouch(id,back,'button'),true);
   assert.equal(allowsTouchEcho(id,back,'button'),true);
   assert.equal(allowsBackTouch(id,back,'card'),false);
   assert.equal(allowsBackTouch(id,back,'filters'),false);
   assert.equal(allowsBackTouch(id,{...back,matches:s=>s===BACK_TOUCH_TARGET||s.includes('aria-busy')},'button'),false);
   assert.equal(allowsBackTouch(id,{...back,querySelector:()=>({})},'button'),false);
   assert.equal(allowsBackTouch(id,{...back,matches:s=>s==='#submit'},'button'),false);
 }
 assert.equal(allowsBackTouch('portal',back,'button'),false);
 assert.equal(allowsBackTouch('toString',back,'button'),false);
 assert.equal(allowsBackTouch('morfologia',null,'button'),false);
});
