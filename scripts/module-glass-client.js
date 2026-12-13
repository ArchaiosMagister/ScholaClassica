/* UI enhancement of the eight public study modules. No academic imports,
   storage of answers, event interception, or replacements of native controls. */
import {createGlassSession} from './runtime.js';
import {createTouchTap,TOUCH_PULSE} from './surface.js';
export const STYLE_KEY='scholaclassica-estilo-portada-v1';
export const MAX_SURFACES=6;
export const MAX_CARDS=2;
const MODES=new Set(['classic','glass','auto']);
const RULES=Object.freeze({
  gramatica:{
    buttons:'#unit-buttons button,#unit-buttons a,.paradigm-controls button',
    cards:'a.path,.lesson > summary',groups:'#unit-buttons'
  },
  vocabulario:{
    buttons:'#start,#reveal,#next,#again,#retry,#yes,#no,.study-tab,#open-report,#all,#none',
    cards:'#practice,.original',groups:'header .topnav'
  },
  'repaso-gramatica':{
    buttons:'.grammar-actions button,#grammar-start,#start,.study-tab,#open-report,#all,#none',
    cards:'.grammar-practice,.grammar-result,.grammar-question',groups:'header .topnav'
  },
  'evolucion-fonetica':{
    buttons:'.button-primary,.button-secondary,.back-button,.study-more,#refresh-app,.experience-tab,.study-change-tab,.study-subtype',
    cards:'.study-word-button,.study-rule-button,.study-word-card,.practice-card',
    groups:'.experience-tabs,.study-change-tabs'
  },
  morfologia:{
    buttons:'#start,#next,#new,#repeat,#check-written,#check-table',
    cards:'#session,#summary',groups:''
  },
  etymologicon:{
    buttons:'.primary-button,.secondary-button,.header-update,.header-link,#flashcard-reveal,#flashcard-known,#flashcard-forgotten,#inverse-next',
    cards:'.home-choice,.lexical-word,.lexicon-group > summary,.flashcard-back',
    groups:'header .header-nav'
  },
  'modificacion-preverbial':{
    buttons:'.actions .primary,.actions .secondary,.preverbial-modes>a',
    cards:'.practice-card,.study-family > summary,.pau-card',groups:'.study-views'
  },
  latinismos:{
    buttons:'#start,#submit,#next,#retry,#again,#self-review button,.mode-nav>button',
    cards:'.study-grid > article,#round',groups:'.mode-nav'
  }
});
// Animate only known presentation nodes; these are not the exercise controls.
const FACE_RULES=Object.freeze({
  vocabulario:[['#practice > .word','face'],['#answerarea > .original','reveal'],['#feedback > .original','result']],
  'repaso-gramatica':[['.grammar-question','face'],['#grammar-feedback','result']],
  'evolucion-fonetica':[['.practice-card .latin-word','face'],['.practice-card .completed-word','result'],['.practice-card .feedback','result']],
  morfologia:[['#question-title','face'],['#feedback','result'],['#final-score','result']],
  etymologicon:[['#exercise-title','face'],['.inverse-card-heading','face'],['#flashcard-back','reveal'],['#inverse-answer','reveal'],['#meaning-card','reveal']],
  latinismos:[['#question','face'],['#explanation','result']],
  'modificacion-preverbial':[['#result','result']]
});
// UI controls are selected by module and role. In particular, never
// decorate an answer text field, answer-choice radio or virtual keyboard.
const UI_RULES=Object.freeze({
  gramatica:{
    panels:'.schola-navigation,.paradigm-controls',
    fields:'#site-language,#theme-mode,#home-language,#home-year,input#search[type="search"]',
    checks:'',notices:''
  },
  vocabulario:{
    panels:'aside.panel,.header-actions',
    fields:'#theme-select,#subject,#corpus,#activity,#length',
    checks:'#errors,#units input[type="checkbox"]',notices:'#cloud-status,#storage'
  },
  'repaso-gramatica':{
    panels:'aside.panel,.header-actions',
    fields:'#theme-select,#subject,#category,#answer-mode,#length',
    checks:'#errors,#units input[type="checkbox"],#include-imported,#include-online',
    notices:'#imported-status,#online-status'
  },
  'evolucion-fonetica':{
    panels:'.side-panel,.study-panel,.experience-tabs',
    fields:'#theme-select,#focus-rule,input#study-search[type="search"]',
    checks:'input[name="practice-scope"][type="radio"],input[name="mode"][type="radio"],input[data-rule][type="checkbox"]',
    notices:''
  },
  morfologia:{
    panels:'section[aria-labelledby="selection-title"],.progress-tools',
    fields:'#subject,#unit,#activity,#kind,#review-mode,#theme-select',
    checks:'',notices:'#network-status'
  },
  etymologicon:{
    panels:'.panel.settings,.lexicon-tools,.progress-panel',
    fields:'#home-theme-select,#activity-type,#practice-mode,#unit-select,#theme-select,#etymon-select,#study-unit,#study-sort,#study-theme,input#study-search[type="search"]',
    checks:'',notices:'#study-update-status,#offline-status,#progress-status'
  },
  'modificacion-preverbial':{
    panels:'.study-filters,.preverbial-modes,.study-views',
    fields:'#portal-theme,#practice-unit,#practice-family,#round,#study-family,#study-prefix,#study-unit,#pau-year,#pau-session,#pau-kind,input#study-search[type="search"]',
    checks:'',notices:'#base-status,#study-action-status'
  },
  latinismos:{
    panels:'.panel[aria-label="Selección de latinismos"],#stats-panel,.mode-nav',
    fields:'#portal-theme,#filter,#kind,input#search[type="search"]',
    checks:'#errors',notices:'#storage-status'
  }
});
export const MAX_UI_DECORATIONS=48;
const UI_CURVE='--schola-ui-spring';
const SWITCH_CURVE='--schola-switch-spring';
// Boolean settings only. A unit, academic response, or multi-selection
// checkbox must retain its authored checkbox appearance and semantics.
export const SWITCH_TARGETS=Object.freeze({
  vocabulario:'label.check>input#errors[type="checkbox"]',
  'repaso-gramatica':'label.check>input:is(#errors,#include-imported,#include-online)[type="checkbox"]',
  latinismos:'label.check>input#errors[type="checkbox"]'
});
// Switch upstream bd3f621, default knobBounce=.3. Use the same position
// spring for the existing single painted knob; no new drag or click logic.
export const SWITCH_SPRING=Object.freeze({omega:15,zeta:.7});
export const SWITCH_MS=650;
export function switchCurve(step,count=33){
 const state={x:0,v:0},samples=[];
 for(let i=0;i<count;i++){
  samples.push(state.x.toFixed(5));step(state,1,SWITCH_SPRING,(SWITCH_MS/1000)/(count-1));
 }
 samples.push('1');return 'linear('+samples.join(',')+')';
}

const ACCORDIONS=Object.freeze({
  gramatica:'details.lesson',
  etymologicon:'details.lexicon-group,details.progress-details,details.unit-progress,details.progress-management,details.lexicon-method',
  'modificacion-preverbial':'details.study-family,details.preverbial-theory',
  'evolucion-fonetica':'details.rule-reference'
});
// Chromium screenshots show native header labels can disappear beneath
// a canvas when the theme changes. Keep the two header commands and both
// preverbial mode links CSS-only; native ink and hit areas always win.
export const CSS_ONLY_COMMANDS='#refresh-app,#open-report,.preverbial-modes>a';
// GlassAccordion tiles: upstream bd3f621, mass 1, stiffness 300,
// damping 20, settling at about 650 ms and 11% overshoot.
export const ACCORDION_SPRING=Object.freeze({omega:Math.sqrt(300),zeta:20/(2*Math.sqrt(300))});
export const ACCORDION_MS=650;
// Never delay the visibility or hit testing of links, form controls,
// nested disclosures, tables, media, custom widgets or status messages.
export function readOnlyAccordion(details){
  return Boolean(details?.matches?.('details')&&details.textContent.length<2800&&
    !details.querySelector('input,textarea,select,button,a[href],form,details,table,canvas,iframe,img,video,audio,svg,[contenteditable],[tabindex],[role="button"],[role="textbox"],[role="link"],[aria-live]'));
}
export const TOAST_ARRIVE=Object.freeze({omega:16,zeta:.6});
// GlassDialog IN, upstream bd3f621, glass-dialog.tsx. The native modal's
// text, focus, scroll and hit area stay still; only its clipped rim grows.
export const DIALOG_ARRIVE=Object.freeze([0,.094,.303,.54,.752,.914,1.02,1.076,1.094,1.089,1.07,1.048,1.027,1.011,1,.993,.991,.991,.993,.995,1]);
// The original GlassPopover MORPH has two independent growth springs and a
// critically damped calm follow. Use them only for a clipped decorative rim;
// the real scrollable settings panel never scales, moves or blurs.
export function popoverRimFrames(step,morph,panel,anchor,count=40){
  const valid=[panel?.width,panel?.height,anchor?.width,anchor?.height].every(n=>Number.isFinite(n)&&n>0);
  if(!valid||!morph||![morph.openSpeed,morph.openDamping,morph.crossSpeed,morph.crossDamping,morph.calmSpeed,morph.openDelay].every(Number.isFinite)||count<2)return [];
  const tall=panel.height>=panel.width;
  const seedX=Math.min(1,anchor.width/panel.width),seedY=Math.min(1,anchor.height/panel.height);
  const lead={x:0,v:0},cross={x:0,v:0},calm={x:0,v:0},frames=[],seconds=.65,dt=seconds/(count-1);
  const smooth=x=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x);};
  for(let i=0;i<count;i++){
    const t=i*dt;
    const x=Math.min(1,Math.max(0,tall?cross.x:lead.x)),y=Math.min(1,Math.max(0,tall?lead.x:cross.x));
    const a=seedX+(1-seedX)*x,b=seedY+(1-seedY)*y;
    frames.push({transform:'scale('+a.toFixed(5)+','+b.toFixed(5)+')',opacity:Math.max(0,Math.min(1,.8*smooth(lead.x)*(1-smooth(calm.x))))});
    if(t>=morph.openDelay){
      step(lead,1,{omega:morph.openSpeed,zeta:morph.openDamping},dt);
      step(cross,1,{omega:morph.crossSpeed,zeta:morph.crossDamping},dt);
      step(calm,1,{omega:morph.calmSpeed,zeta:1},dt);
    }
  }
  frames.push({transform:'scale(1,1)',opacity:0});return frames;
}

export function dialogRimFrames(){
  return DIALOG_ARRIVE.map((x,i)=>{
    const t=i/(DIALOG_ARRIVE.length-1);
    return {transform:'scale('+(.92+.08*x).toFixed(5)+')',opacity:Math.min(1,t*3)*Math.min(1,(1-t)*3)};
  });
}
// Only existing marked navigation and study commands, not assessment
// submission, answer buttons, checkboxes, or controls of the portal shell.
export function allowsOpticalPull(host,kind){
  return kind==='button'&&!host.matches(CSS_ONLY_COMMANDS)&&host.matches('button,a[href]')&&!host.matches('#yes,#no,#submit,#submit-stage,#check-written,#check-table,#flashcard-known,#flashcard-forgotten,#self-review button,#open-report,[type="submit"]')&&!host.closest('form,dialog,.answer-grid,.choices,.grammar-choices,.matching-columns,.virtual-keyboard,.greek-keyboard');
}
const INPUTS='input,textarea,select,table,[contenteditable="true"],iframe,video';
const CONTROLS='button,a,input,textarea,select,summary,[contenteditable="true"],[role="button"],[role="tab"]';
const MAX_MOTIONS=6;
const MAX_FINISH_GROUPS=4;
const MAX_FINISH_SURFACES=24;
const FINISH_VARS=['--schola-finish-x','--schola-finish-y','--schola-finish-w','--schola-finish-h','--schola-finish-curve','--schola-finish-radius'];
const SELECTED_FILTER='button[aria-pressed="true"]:not([hidden]),a[aria-current="page"]:not([hidden])';
function selectedFilter(group){const nodes=group.querySelectorAll(SELECTED_FILTER);return nodes.length===1?nodes[0]:null;}
const GLEAM_VARS=['--schola-gleam-x','--schola-gleam-y'];
const FIELD_GLEAM_VARS=['--schola-field-light-x','--schola-field-light-y'];
const CARD_GLEAM_VARS=['--schola-card-light-x','--schola-card-light-y'];
// GlassInput and GlassSearch share a rim-biased material upstream
// (inner/reflection/caustic .25, rim .75). These are CSS fallback
// offsets, not a reconstruction of the WebGL optics. Native form ink,
// caret, value, picker, clear button and geometry remain untouched.
export function fieldLightOffsets(rect,x,y){
  if(!rect||![rect.left,rect.top,rect.width,rect.height,x,y].every(Number.isFinite)||rect.width<2||rect.height<2||
    x<rect.left||x>rect.left+rect.width||y<rect.top||y>rect.top+rect.height)return null;
  return {x:3*(1-2*(x-rect.left)/rect.width),y:2*(1-2*(y-rect.top)/rect.height)};
}
const FIELD_LIGHT_TARGET='select:not([multiple]):not([size]),input[type="search"]';
const BLOCKED='[hidden],[inert],dialog,table,[contenteditable="true"],.virtual-keyboard,.greek-keyboard,.answer-grid,.choices,.grammar-choices,.matching-columns';
export function readStyle(storage){
  try{const value=storage?.getItem(STYLE_KEY);return MODES.has(value)?value:'classic';}
  catch{return 'classic';}
}
export function wantsGlass(choice,{supported=true,motion=false,transparency=false,contrast=false,forced=false}={}){
  return MODES.has(choice)&&choice!=='classic'&&supported&&!transparency&&!contrast&&!forced&&(choice==='glass'||!motion);
}
// Real spring from the pinned engine; Web Animations only samples the curve.
// A new card enters once, never a repeated flash on every answer or re-render.
export function cardFrames(step,spring,count=28){
  const state={x:0,v:0},frames=[];
  for(let i=0;i<count;i++){
    const x=state.x,opacity=Math.min(1,.76+Math.max(0,x)*.24);
    frames.push({transform:'translateY('+((1-x)*7).toFixed(3)+'px) scale('+(.975+.025*x).toFixed(5)+')',opacity});
    step(state,1,spring,.46/(count-1));
  }
  frames.push({transform:'none',opacity:1});
  return frames;
}
// Decorative GlassCard arrival: reuse the pinned press spring, but
// keep public navigation links, their ink and hit areas stationary.
export const CARD_CONTOUR_LINKS=Object.freeze({gramatica:'a.path[href]',etymologicon:'a.home-choice[href]'});
// Only cards that are themselves public native navigation commands.
// No light tracking over a readable article, word selection or answer.
export const CARD_LIGHT_TARGETS=Object.freeze({...CARD_CONTOUR_LINKS,'evolucion-fonetica':'.study-shell button:is(.study-word-button,.study-rule-button)'});
// The CSS-only controls are an explicit separate allowlist. Do not change
// their optical classification or reintroduce a canvas beneath their ink.
export const COMMAND_LIGHT_TARGETS=Object.freeze({
  vocabulario:'button#open-report',
  'repaso-gramatica':'button#open-report',
  'evolucion-fonetica':'button#refresh-app',
  'modificacion-preverbial':'.preverbial-modes>a[href]'
});
export function allowsCardLight(moduleId,host,kind='card'){
  const selector=(kind==='card'?CARD_LIGHT_TARGETS:kind==='button'?COMMAND_LIGHT_TARGETS:{})[moduleId];
  return Boolean(selector&&host?.matches?.(selector)&&!host.matches(':disabled,[aria-disabled="true"]')&&!host.querySelector(CONTROLS+','+INPUTS));
}
// Already classified native buttons/links in fixed selection groups.
// These do not acquire a new optical classification or a new listener.
export const SELECTOR_LIGHT_TARGETS=Object.freeze({
  gramatica:'#unit-buttons button,#unit-buttons a[href]',
  vocabulario:'header .topnav button.study-tab',
  'repaso-gramatica':'header .topnav button.study-tab',
  'evolucion-fonetica':'.experience-tabs button.experience-tab,.study-change-tabs button.study-change-tab',
  etymologicon:'header .header-nav>a.header-link[href]',
  latinismos:'.mode-nav>button:is(#study-tab,#practice-tab)'
});
export function allowsSelectorLight(moduleId,host,kind){
  const selector=SELECTOR_LIGHT_TARGETS[moduleId];
  return Boolean(kind==='button'&&selector&&host?.matches?.(selector)&&!host.matches(':disabled,[aria-disabled="true"]')&&!host.querySelector(CONTROLS+','+INPUTS));
}
// The common portal return is already a native marked button/link in all
// eight modules. Preserve its existing radial gleam; only add touch echo.
export const BACK_TOUCH_TARGET='a.schola-back[href]';
export function allowsBackTouch(moduleId,host,kind){
  return Boolean(kind==='button'&&Object.prototype.hasOwnProperty.call(RULES,moduleId)&&
    host?.matches?.(BACK_TOUCH_TARGET)&&!host.matches(':disabled,[aria-disabled="true"],[aria-busy="true"]')&&!host.querySelector(CONTROLS+','+INPUTS));
}
// Existing native commands and public navigation/consultation cards only.
// Readable articles, forms, progress checkboxes and answers stay excluded.
export function allowsTouchEcho(moduleId,host,kind){
  return (allowsBackTouch(moduleId,host,kind)||kind==='button'&&allowsSelectorLight(moduleId,host,kind)||allowsCardLight(moduleId,host,kind))&&!host.matches('[aria-busy="true"]');
}
export function touchEchoBounds(rect,kind){
  if(!rect||!['button','card'].includes(kind)||![rect.width,rect.height].every(Number.isFinite)||rect.width<2||rect.height<2)return false;
  // Etymologicon's native two-column navigation card is 381 x 321.47
  // at the audited iPad viewport. Keep the area and width caps unchanged.
  const [w,h,area]=kind==='card'?[760,400,160000]:[420,100,42000];
  return rect.width<=w&&rect.height<=h&&rect.width*rect.height<=area;
}
export function touchPulseMs(seconds){return Math.round(seconds*1000);}
export function touchRimFrames(){
 return [{offset:0,opacity:.72,transform:'scale(.985)'},{offset:.18,opacity:.85,transform:'scale(1.015)'},{offset:.50,opacity:.42,transform:'scale(1.005)'},{offset:1,opacity:0,transform:'none'}];
}
export function cardLightOffsets(rect,x,y){
  const p=fieldLightOffsets(rect,x,y);
  return p?{x:p.x*5/3,y:p.y*2}:null;
}
// Public consultation, not practice or answer feedback. Inverse study
// cards are deliberately excluded; their existing face transition stays.
export const CARD_CONTOUR_STUDY=Object.freeze({
  latinismos:'#study #cards.study-grid > article.entry',
  etymologicon:'#study-entries .lexicon-word-list > article.lexical-word',
  'evolucion-fonetica':'.study-shell button:is(.study-word-button,.study-rule-button),.study-shell article.study-word-card'
});
export function isStudyContour(moduleId,node){
  return Boolean(CARD_CONTOUR_STUDY[moduleId]&&node?.matches?.(CARD_CONTOUR_STUDY[moduleId]));
}
export function studyContourSafe(moduleId,node){
  if(!isStudyContour(moduleId,node)||node.querySelector('textarea,select,table,iframe,video,dialog,form,details,summary,[contenteditable],canvas:not([data-schola-optics-canvas])'))return false;
  const inputs=[...node.querySelectorAll('input')];
  // Latinismos has precisely one native study-progress checkbox.
  // Never read its value or reimplement its interaction.
  return inputs.length===0||moduleId==='latinismos'&&inputs.length===1&&inputs[0].matches('input[type="checkbox"]')&&
    inputs[0].parentElement?.matches('label.check')&&inputs[0].parentElement.parentElement===node;
}
export const CARD_CONTOUR_MS=520;
export const CARD_CONTOUR_STAGGER=55;
export function cardContourFrames(step,spring,count=33){
  const state={x:0,v:0},frames=[];
  for(let i=0;i<count;i++){
    const t=i/(count-1),x=Math.max(0,Math.min(1.12,state.x));
    const opacity=Math.min(.85,.85*Math.sin(Math.PI*t)*Math.min(1,t*5));
    frames.push({transform:'scale('+(.955+.045*x).toFixed(5)+')',opacity:Math.max(0,opacity)});
    step(state,1,spring,(CARD_CONTOUR_MS/1000)/(count-1));
  }
  frames.push({transform:'none',opacity:0});return frames;
}
// The text becomes available at its native time. This is a shallow optical
// turn, not a 180-degree duplicate face that could hide text or focus.
export function faceFrames(step,spring,kind='face',count=26){
  const state={x:0,v:0},frames=[],duration=kind==='accordion'?.42:.38;
  for(let i=0;i<count;i++){
    const x=state.x,tail=1-x,opacity=Math.min(1,.86+Math.max(0,x)*.14);
    if(kind==='accordion'){
      frames.push({clipPath:'inset(0 0 '+(Math.max(0,tail)*22).toFixed(3)+'% 0)',opacity});
    }else{
      const angle=kind==='reveal'?14:kind==='face'?8:0;
      frames.push({transform:'perspective(900px) rotateY('+(-angle*tail).toFixed(3)+'deg) translateY('+(5*tail).toFixed(3)+'px) scale('+(.985+.015*x).toFixed(5)+')',opacity});
    }
    step(state,1,spring,duration/(count-1));
  }
  frames.push(kind==='accordion'?{clipPath:'none',opacity:1}:{transform:'none',opacity:1});
  return frames;
}
export function accordionEasing(step,count=33){
  const state={x:0,v:0},samples=[];
  for(let i=0;i<count;i++){
    samples.push(Math.min(1.11,Math.max(0,state.x)).toFixed(4));
    step(state,1,ACCORDION_SPRING,(ACCORDION_MS/1000)/(count-1));
  }
  samples.push('1');
  return 'linear('+samples.join(',')+')';
}
// A fallback contour follows the same slide spring, but never covers the
// native selected background or its text. On resize it snaps to geometry.
export function selectionEasing(step,spring,count=26){
  const state={x:0,v:0},samples=[];
  for(let i=0;i<count;i++){
    samples.push(state.x.toFixed(5));step(state,1,spring,.44/(count-1));
  }
  samples.push('1');
  return 'linear('+samples.join(',')+')';
}
export function localSelectionBox(group,button,{clientLeft=0,clientTop=0,scrollLeft=0,scrollTop=0}={}){
  const box={x:button.left-group.left-clientLeft+scrollLeft,y:button.top-group.top-clientTop+scrollTop,w:button.width,h:button.height};
  return Object.values(box).every(Number.isFinite)&&box.w>=2&&box.h>=2?box:null;
}
// Measure only the inert ring, never the text or data of the control.
export const SELECTION_MS=440;
export function selectionTransform(from,to){
  if(![from,to].every(b=>b&&[b.x,b.y,b.w,b.h].every(Number.isFinite)&&b.w>=2&&b.h>=2))return null;
  const x=from.x-to.x,y=from.y-to.y,sx=from.w/to.w,sy=from.h/to.h;
  return [x,y,sx,sy].every(Number.isFinite)?'translate('+x+'px,'+y+'px) scale('+sx+','+sy+')':null;
}
// Press spring applied to the native checkbox/radio glyph only. No
// replacement widget, click redirection, delayed state or answer access.
export function checkFrames(step,spring,count=26){
  const state={x:0,v:0},frames=[];
  for(let i=0;i<count;i++){
    const scale=.94+.06*state.x;
    frames.push({scale:scale.toFixed(5)});
    step(state,1,spring,.36/(count-1));
  }
  frames.push({scale:'1'});
  return frames;
}
export function collectModuleUI(doc,moduleId){
  const rules=UI_RULES[moduleId],result=new Map();
  if(!rules)return result;
  const add=(selector,kind)=>{
    if(!selector)return;
    for(const node of doc.querySelectorAll(selector)){
      if(result.size>=MAX_UI_DECORATIONS)break;
      if(!(node instanceof HTMLElement)||node.closest('table,[contenteditable="true"],.answer-grid,.choices,.grammar-choices,.matching-columns,.virtual-keyboard,.greek-keyboard'))continue;
      if(kind==='field'&&!node.matches('select,input[type="search"]'))continue;
      if(kind==='check'&&!node.matches('input[type="checkbox"],input[type="radio"]'))continue;
      if(kind==='switch'&&!node.matches('input[type="checkbox"]'))continue;
      if(kind==='check'&&result.get(node)==='switch')continue;
      result.set(node,kind);
    }
  };
  add('#schola-module-style,.schola-navigation select','field');
  add(rules.fields,'field');add(SWITCH_TARGETS[moduleId],'switch');add(rules.checks,'check');add(rules.panels,'panel');add(rules.notices,'notice');
  return result;
}
export function collectModuleSurfaces(doc,moduleId){
  const rules=RULES[moduleId];if(!rules)return new Map();
  const candidates=new Map();
  const add=(selector,kind)=>{
    if(!selector)return;
    for(const node of doc.querySelectorAll(selector)){
      if(!(node instanceof HTMLElement)||node.closest(BLOCKED)||node.matches(':disabled,[aria-disabled="true"]'))continue;
      if(kind==='button'&&node.matches('input,select,textarea,summary'))continue;
      // Only a group with one native selection may get a travelling lens.
      if(kind==='filters'&&!selectedFilter(node))continue;
      candidates.set(node,kind);
    }
  };
  add('.schola-back','button');add(rules.buttons,'button');
  add(rules.cards,'card');add(rules.groups,'filters');
  return candidates;
}
const visibleRect=host=>{
  if(!host?.isConnected||host.closest('[hidden],[inert]'))return null;
  const r=host.getBoundingClientRect(),s=getComputedStyle(host);
  return r.width>=2&&r.height>=2&&r.bottom>0&&r.right>0&&r.left<innerWidth&&r.top<innerHeight&&s.visibility!=='hidden'&&s.display!=='none'?r:null;
};
const transparent=value=>!value||value==='transparent'||/^rgba\([^)]*,\s*0(?:\.0+)?\s*\)$/.test(value);
function backdropColor(element,dark){
  for(let node=element;node&&node instanceof HTMLElement;node=node.parentElement){
    const value=getComputedStyle(node).backgroundColor;
    if(!transparent(value))return value;
  }
  return dark?'#172b2b':'#f6f7f3';
}
// An optical texture can contain both bright highlights and deep shadows.
// Preserve authored colors and bound its opacity against BOTH extremes in
// sRGB. This prevents a light lens from washing out white navigation labels.
export function parseComputedColor(value){
  if(value==='transparent')return [0,0,0,0];
  const match=/^(rgba?|color)\(([^)]+)\)$/i.exec(String(value).trim());if(!match)return null;
  let body=match[2].trim(),scale=1;
  if(match[1].toLowerCase()==='color'){
    if(!/^srgb\s+/i.test(body))return null;
    body=body.replace(/^srgb\s+/i,'');scale=255;
  }
  const parts=body.split(/[\s,\/]+/).filter(Boolean);
  if(parts.length!==3&&parts.length!==4)return null;
  const component=(v,limit)=>v.endsWith('%')?Number(v.slice(0,-1))*limit/100:Number(v);
  const channels=parts.slice(0,3).map(v=>component(v,scale===255?1:255)*scale);
  const alpha=parts.length===4?component(parts[3],1):1;
  return channels.every(v=>Number.isFinite(v)&&v>=0&&v<=255)&&Number.isFinite(alpha)&&alpha>=0&&alpha<=1?[...channels,alpha]:null;
}
export function contrastRatio(a,b){
  const light=rgb=>rgb.slice(0,3).map(v=>v/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4).reduce((sum,v,i)=>sum+v*[.2126,.7152,.0722][i],0);
  const x=light(a),y=light(b);
  return (Math.max(x,y)+.05)/(Math.min(x,y)+.05);
}
export function safeOpticalOpacity(ink,background,limit=.72){
  if(!ink||!background||ink[3]!==1||contrastRatio(ink,background)<4.5)return 0;
  const mix=(extreme,t)=>background.slice(0,3).map(v=>v*(1-t)+extreme*t);
  // Luminance is monotonic for these extreme RGB colors. Checking the
  // worse extreme on the same side of the ink gives a monotonic bound.
  const lightInk=contrastRatio(ink,[0,0,0])>contrastRatio(background,[0,0,0]);
  const safe=t=>contrastRatio(ink,mix(lightInk?255:0,t))>=4.5&&
    (lightInk?contrastRatio(mix(255,t),[0,0,0])<contrastRatio(ink,[0,0,0]):contrastRatio(mix(0,t),[0,0,0])>contrastRatio(ink,[0,0,0]));
  let lo=0,hi=Math.min(.85,Math.max(0,limit));
  for(let i=0;i<16;i++){const mid=(lo+hi)/2;if(safe(mid))lo=mid;else hi=mid;}
  return Math.floor(lo*100)/100;
}
function solidBackdrop(node,theme){
  let base=theme==='light'?[246,247,243,1]:[23,43,43,1];
  const layers=[];
  for(let current=node;current instanceof HTMLElement;current=current.parentElement){
    const css=getComputedStyle(current);
    // Authored gradients/photographs have no single known background.
    // The local fallback finish keeps those native colors, without optics.
    if(css.backgroundImage!=='none'&&!current.hasAttribute('data-schola-module-finish'))return null;
    const rgba=parseComputedColor(css.backgroundColor);
    if(!rgba)return null;
    if(rgba[3]>0)layers.push(rgba);
    if(rgba[3]>=.999)break;
  }
  for(const layer of layers.reverse())base=[...base.slice(0,3).map((v,i)=>v*(1-layer[3])+layer[i]*layer[3]),1];
  return base;
}
function surfaceOpacity(host,kind,theme){
  const labels=kind==='filters'?[...host.querySelectorAll('button,a[href]')]:
    kind==='card'?[host,...host.querySelectorAll('h2,h3,h4,p,strong,small,a,span')].slice(0,14):[host];
  let opacity=kind==='card'?.52:.72;
  for(const label of labels){
    if(!visibleRect(label))continue;
    const ink=parseComputedColor(getComputedStyle(label).color),background=solidBackdrop(label,theme);
    opacity=Math.min(opacity,safeOpticalOpacity(ink,background,opacity));
    if(opacity<.12)return 0;
  }
  return opacity;
}
function captureRoot(host){
  const parent=host.parentElement;
  // Do not sample entered answers or large grammatical tables; a local
  // neutral lens still has the original refraction and edge shader.
  return parent&&!parent.querySelector(INPUTS)?parent:host;
}
export function mountModuleGlass({doc=document,moduleId}={}){
  const picker=doc.querySelector('#schola-module-style');
  if(!picker||!RULES[moduleId])return null;
  const root=doc.documentElement;
  const controller=new AbortController(),signal=controller.signal;
  const motion=matchMedia('(prefers-reduced-motion: reduce)'),transparency=matchMedia('(prefers-reduced-transparency: reduce)'),contrast=matchMedia('(prefers-contrast: more)'),forced=matchMedia('(forced-colors: active)');
  const supported=Boolean(window.CSS?.supports?.('backdrop-filter','blur(1px)')||window.CSS?.supports?.('-webkit-backdrop-filter','blur(1px)'));
  let choice='classic';try{choice=readStyle(localStorage);}catch{}
  let active=false,disposed=false,session=null,frame=0,dirty=false,theme='',engineModule=null,enginePromise=null;
  const marked=new Map(),intersecting=new Set(),records=new Map(),animations=new Map();
  const seen=new WeakMap(),recent=new Set(),cardArrivals=new Map(),studySeen=new WeakSet();
  const finishes=new Map(),plainFinishes=new Set();let gleam=null,gleamFrame=0,gleamPoint=null,finishTheme='',finishViewport='',sweep=null,sweepTimer=0;
  const finishResize=typeof ResizeObserver==='function'?new ResizeObserver(()=>schedule(false)):null;
  const faceState=new Map(),accordionIntents=new Map(),uiMarked=new Map(),noticeState=new WeakMap();
  const touchTap=createTouchTap();let pendingTap=null,touchEcho=null;
  let uiCurveSaved=null,uiCurveReady=false;
  const reportDialog=['vocabulario','repaso-gramatica'].includes(moduleId)?doc.querySelector('dialog#report-dialog'):null;
  let reportIntent=false,reportRim=null;
  // Only Etymologicon's native preference disclosures, not progress/data,
  // virtual keyboards or academic answers.
  const popupSelector=moduleId==='etymologicon'?'details.preferences:not(.lexicon-method) > .preferences-content':'';
  let popupIntent=null,popupRim=null;
  const faceRules=FACE_RULES[moduleId]||[],faceSelectors=faceRules.map(([selector])=>selector).join(',');
  const noticeSelectors=UI_RULES[moduleId]?.notices||'';
  const accordionSelector=ACCORDIONS[moduleId];
  const nativeAccordion=Boolean(window.CSS?.supports?.('selector(details::details-content)')&&window.CSS?.supports?.('interpolate-size','allow-keywords')&&window.CSS?.supports?.('transition-behavior','allow-discrete'));
  let scanFaces=true,engineFailed=false;
  const report=status=>root.dataset.moduleOptics=status;
  const eligible=()=>active&&!doc.hidden&&!doc.querySelector('dialog[open]');
  const relevant=changes=>changes.some(change=>change.type==='characterData'?
    Boolean(faceSelectors&&change.target.parentElement?.closest(faceSelectors)||noticeSelectors&&change.target.parentElement?.closest(noticeSelectors)):
    change.type==='attributes'||[...change.addedNodes,...change.removedNodes].some(node=>!(node.nodeType===1&&(node.hasAttribute('data-schola-optics-canvas')||node.hasAttribute('data-schola-rim-clip')||node.hasAttribute('data-schola-dialog-clip')||node.hasAttribute('data-schola-popup-clip')||node.hasAttribute('data-schola-card-arrival-clip')||node.hasAttribute('data-schola-touch-clip')))));
  const observer=new MutationObserver(changes=>{if(pendingTap||touchEcho)checkTouchFeedback();if(relevant(changes))schedule(true);});
  const intersection=typeof IntersectionObserver==='function'?new IntersectionObserver(entries=>{
    for(const entry of entries){
      if(entry.isIntersecting&&marked.has(entry.target))intersecting.add(entry.target);
      else intersecting.delete(entry.target);
    }
    schedule(false);
  }):null;
  // Style-only effects do not introduce interactive elements or intercept a
  // click. Keep original inline properties, including their priority.
  function rememberVars(node,names){
    return names.map(name=>[name,node.style.getPropertyValue(name),node.style.getPropertyPriority(name)]);
  }
  function restoreVars(node,values){
    for(const [name,value,priority] of values){
      if(value)node.style.setProperty(name,value,priority);
      else node.style.removeProperty(name);
    }
  }
  function removeGleam(){
    if(gleamFrame)cancelAnimationFrame(gleamFrame);
    gleamFrame=0;gleamPoint=null;
    if(!gleam)return;
    const {host,vars}=gleam;gleam=null;
    restoreVars(host,vars);delete host.dataset.scholaModuleGleam;delete host.dataset.scholaFieldGlint;delete host.dataset.scholaCardGlint;
  }
  function cardLightEligible(host){
    const kind=marked.get(host);
    return (allowsCardLight(moduleId,host,kind)||allowsSelectorLight(moduleId,host,kind))&&
      !host.closest('[data-schola-optics-ready],[data-schola-module-rim-slide],'+BLOCKED)&&!typing()&&!cardArrivals.has(host)&&!hasMotion(host);
  }
  function cancelPendingTap(){pendingTap=null;touchTap.cancel();}
  function clearTouchEcho(){
    const item=touchEcho;touchEcho=null;if(!item)return;
    item.animation?.cancel();item.clip.remove();delete item.host.dataset.scholaTouchStatic;
  }
  function clearTouchFeedback(){cancelPendingTap();clearTouchEcho();}
  function touchEligible(host){
    if(!host||!eligible()||!allowsTouchEcho(moduleId,host,marked.get(host)))return false;
    const back=allowsBackTouch(moduleId,host,marked.get(host));
    if((back?(host.closest('[data-schola-optics-ready],[data-schola-module-rim-slide],'+BLOCKED)||typing()||cardArrivals.has(host)||hasMotion(host)):!cardLightEligible(host))||
      root.dataset.moduleOptics!=='fallback'||choice==='classic'||host.closest('[data-schola-optics-host]')||
      popupRim||reportRim||popupIntent||reportIntent||[motion,transparency,contrast,forced].some(q=>q.matches||matchMedia(q.media).matches)||
      doc.activeElement?.matches('input,textarea,select,[contenteditable]')||
      !touchEchoBounds(visibleRect(host),marked.get(host)))return false;
    for(const [group,item] of finishes)if(group.contains(host)&&
      (item.animation||item.clip.parentNode!==group||item.selected!==selectedFilter(group)))return false;
    return true;
  }
  function animateTouchEcho(host){
    if(!touchEligible(host)||!host.animate)return;
    clearTouchEcho();
    if(animations.size>=MAX_MOTIONS)return;
    const r=visibleRect(host),css=getComputedStyle(host);
    if(!touchEchoBounds(r,marked.get(host))||css.display==='contents'||css.display==='inline')return;
    if(css.position==='static'&&[...host.querySelectorAll('*')].some(n=>['absolute','fixed','sticky'].includes(getComputedStyle(n).position)))return;
    if(css.position==='static'){
      host.dataset.scholaTouchStatic='';
      const after=host.getBoundingClientRect();
      if(['left','top','width','height'].some(k=>Math.abs(r[k]-after[k])>.5)){delete host.dataset.scholaTouchStatic;return;}
    }
    const clip=doc.createElement('span'),ring=doc.createElement('span');
    clip.dataset.scholaTouchClip='';ring.dataset.scholaTouchRing='';
    clip.inert=true;clip.setAttribute('aria-hidden','true');clip.setAttribute('data-glass-skip','');
    clip.append(ring);host.append(clip);
    const item={host,clip,animation:null,theme:root.dataset.theme};touchEcho=item;
    try{
      const animation=ring.animate(touchRimFrames(),{duration:touchPulseMs(TOUCH_PULSE),easing:'linear',fill:'none'});
      item.animation=animation;animation.finished.catch(()=>{}).finally(()=>{if(touchEcho===item)clearTouchEcho();});
    }catch{clearTouchEcho();}
  }
  function startTouchTap(event,host){
    if(event.pointerType!=='touch'||event.type!=='pointerdown'||event.button!==0||!touchEligible(host))return;
    const r=visibleRect(host);if(!r)return;
    touchTap.begin(event.pointerId,event.clientX,event.clientY,r);
    pendingTap={host,id:event.pointerId,theme:root.dataset.theme};
  }
  function finishTouchTap(event){
    const item=pendingTap;if(!item||item.id!==event.pointerId)return;
    pendingTap=null;
    const r=visibleRect(item.host);
    if(event.type==='pointerup'&&event.pointerType==='touch'&&event.isPrimary&&r&&item.theme===root.dataset.theme&&
      item.host.contains(event.target)&&touchEligible(item.host)&&touchTap.finish(item.id,event.clientX,event.clientY,r))animateTouchEcho(item.host);
    touchTap.cancel();
  }
  function checkTouchFeedback(){
    if(pendingTap&&(!visibleRect(pendingTap.host)||!touchEligible(pendingTap.host)||pendingTap.theme!==root.dataset.theme)||
      touchEcho&&(!visibleRect(touchEcho.host)||!touchEligible(touchEcho.host)||touchEcho.theme!==root.dataset.theme||touchEcho.clip.parentNode!==touchEcho.host))clearTouchFeedback();
  }
  function paintGleam(){
    gleamFrame=0;
    if(!gleam||!gleamPoint||!eligible()||motion.matches){removeGleam();return;}
    const {host}=gleam,rect=visibleRect(host);
    if(!rect||host.dataset.scholaOpticsReady){removeGleam();return;}
    if(gleam.card){
      if(!cardLightEligible(host)){removeGleam();return;}
      const light=cardLightOffsets(rect,gleamPoint.x,gleamPoint.y);
      if(!light){removeGleam();return;}
      host.style.setProperty(CARD_GLEAM_VARS[0],light.x.toFixed(2)+'px');
      host.style.setProperty(CARD_GLEAM_VARS[1],light.y.toFixed(2)+'px');
      host.dataset.scholaCardGlint='';return;
    }
    if(gleam.field){
      if(uiMarked.get(host)!=='field'||!host.matches(FIELD_LIGHT_TARGET)||host.matches(':disabled,[aria-disabled="true"]')){removeGleam();return;}
      const light=fieldLightOffsets(rect,gleamPoint.x,gleamPoint.y);
      if(!light){removeGleam();return;}
      host.style.setProperty(FIELD_GLEAM_VARS[0],light.x.toFixed(2)+'px');
      host.style.setProperty(FIELD_GLEAM_VARS[1],light.y.toFixed(2)+'px');
      host.dataset.scholaFieldGlint='';
      return;
    }
    const clamp=n=>Math.min(100,Math.max(0,n)).toFixed(1)+'%';
    host.style.setProperty(GLEAM_VARS[0],clamp((gleamPoint.x-rect.left)*100/rect.width));
    host.style.setProperty(GLEAM_VARS[1],clamp((gleamPoint.y-rect.top)*100/rect.height));
    host.dataset.scholaModuleGleam='';
  }
  function followGleam(event){
    if(event.type==='pointerdown')clearTouchFeedback();
    if(event.pointerType==='touch'&&event.type==='pointermove'){
      if(pendingTap?.id===event.pointerId)touchTap.move(event.pointerId,event.clientX,event.clientY);
      return;
    }
    if(!eligible()||motion.matches||!event.isPrimary)return;
    // Touch feedback is confined to the press; never follow a scroll gesture.
    if(event.type==='pointermove'&&event.pointerType!=='mouse'&&event.pointerType!=='pen')return;
    if(event.type==='pointerover'&&event.pointerType==='touch')return;
    const field=event.target?.closest?.('[data-schola-module-ui="field"]');
    const card=!field&&event.target?.closest?.('[data-schola-card-command],[data-schola-selector-command]');
    const back=!field&&!card&&event.target?.closest?.(BACK_TOUCH_TARGET);
    // The common return can retain its original generic radial reflection
    // without forcing a finish or changing its optical classification.
    if(back)startTouchTap(event,back);
    const host=field||card||event.target?.closest?.('[data-schola-module-finish]');
    if(!host||host.dataset.scholaOpticsReady||host.matches(':disabled,[aria-disabled="true"]')){removeGleam();return;}
    if(field?uiMarked.get(host)!=='field'||!host.matches(FIELD_LIGHT_TARGET):card?
      !cardLightEligible(host):
      !host.matches('button,a,summary')||host.querySelector(INPUTS)){removeGleam();return;}
    if(event.type==='pointerdown'&&event.button!==0)return;
    if(gleam?.host!==host||gleam?.field!==Boolean(field)||gleam?.card!==Boolean(card)){removeGleam();gleam={host,field:Boolean(field),card:Boolean(card),vars:rememberVars(host,field?FIELD_GLEAM_VARS:card?CARD_GLEAM_VARS:GLEAM_VARS)};}
    if(card)startTouchTap(event,host);
    gleamPoint={x:event.clientX,y:event.clientY};
    if(!gleamFrame)gleamFrame=requestAnimationFrame(paintGleam);
  }
  function leaveGleam(event){
    if(event.type==='pointerout'&&event.relatedTarget instanceof Node&&(gleam?.host.contains(event.relatedTarget)||pendingTap?.host.contains(event.relatedTarget)))return;
    if(event.type==='pointerup'&&event.pointerType==='mouse')return;
    if(pendingTap&&pendingTap.id!==event.pointerId)return;
    removeGleam();
    if(event.type==='pointerup'||event.type==='pointercancel')finishTouchTap(event);
    else if(pendingTap?.id===event.pointerId)cancelPendingTap();
  }
  function cancelFinishSlide(host,item){
    item.animation?.cancel();item.animation=null;delete host.dataset.scholaModuleRimSlide;
  }
  function removeFinish(host){
    if(gleam?.host===host&&!gleam.card)removeGleam();
    if(plainFinishes.delete(host))delete host.dataset.scholaModuleFinish;
    const item=finishes.get(host);
    if(item){
      finishResize?.unobserve(host);finishResize?.unobserve(item.selected);
      cancelFinishSlide(host,item);
      item.clip.remove();restoreVars(host,item.vars);delete host.dataset.scholaModuleRim;
      delete host.dataset.scholaModuleRimSlide;delete host.dataset.scholaModuleRimStatic;
      finishes.delete(host);
    }
  }
  function clearFinishes(){
    removeGleam();
    for(const node of [...new Set([...plainFinishes,...finishes.keys()])])removeFinish(node);
    finishResize?.disconnect();finishTheme='';finishViewport='';
  }
  function refreshFinishes(rescan=false){
    // Closed glossary entries can contain hundreds of hidden lexical cards.
    // Allocate decorative CSS only for at most 24 visible surfaces; read
    // authored backgrounds in one batch before adding our own gradients.
    const candidates=[];
    for(const host of intersection?intersecting:marked.keys()){
      const kind=marked.get(host);
      if(!kind||kind==='filters'||host.matches('details'))continue;
      const rect=visibleRect(host);
      if(rect)candidates.push({host,kind,top:rect.top});
    }
    candidates.sort((a,b)=>(a.kind==='button'?0:1)-(b.kind==='button'?0:1)||a.top-b.top);
    const keep=new Set(candidates.slice(0,MAX_FINISH_SURFACES).map(x=>x.host));
    const reevaluate=rescan||finishTheme!==root.dataset.theme;
    for(const host of [...plainFinishes]){
      if(!keep.has(host)||reevaluate)removeFinish(host);
    }
    const additions=[...keep].filter(host=>!plainFinishes.has(host)&&getComputedStyle(host).backgroundImage==='none');
    for(const host of additions){host.dataset.scholaModuleFinish='';plainFinishes.add(host);}
    finishTheme=root.dataset.theme;
    const groups=[],viewport=innerWidth+'x'+innerHeight,resized=viewport!==finishViewport;
    finishViewport=viewport;
    for(const [host,kind] of marked){
      if(groups.length>=MAX_FINISH_GROUPS)break;
      const groupRect=kind==='filters'?visibleRect(host):null;
      if(!groupRect)continue;
      const selected=selectedFilter(host);
      if(!selected||!visibleRect(selected)||host.querySelector(INPUTS))continue;
      const flow=getComputedStyle(host);
      if((/^(auto|scroll)$/.test(flow.overflowX)&&host.scrollWidth>host.clientWidth+2)||(/^(auto|scroll)$/.test(flow.overflowY)&&host.scrollHeight>host.clientHeight+2))continue;
      if(!finishes.has(host)){
        const css=getComputedStyle(host);
        if(css.display==='contents'||!['none','normal'].includes(getComputedStyle(host,'::after').content))continue;
        // Clip the decoration, not the controls. This also keeps an old
        // animated position from enlarging a newly wrapped mobile group.
        const clip=doc.createElement('span');clip.dataset.scholaRimClip='';
        clip.setAttribute('aria-hidden','true');clip.setAttribute('data-glass-skip','');clip.inert=true;
        // A real, inert ring has a measurable containing block in both engines.
        // Avoid WebKit's pseudo-element 3D compositing on narrow wrapped tabs.
        const ring=doc.createElement('span');ring.dataset.scholaRimRing='';clip.append(ring);
        const item={selected,vars:rememberVars(host,FINISH_VARS),box:null,theme:root.dataset.theme,clip,ring,animation:null,groupWidth:groupRect.width,groupHeight:groupRect.height};
        finishes.set(host,item);
        if(css.position==='static')host.dataset.scholaModuleRimStatic='';
        host.dataset.scholaModuleRim='';host.append(clip);
        finishResize?.observe(host);finishResize?.observe(selected);
      }
      const item=finishes.get(host);
      // A native group may keep its container but replace the children.
      // Restore only the inert decoration, never the application's controls.
      if(item.clip.parentElement!==host){cancelFinishSlide(host,item);item.box=null;host.append(item.clip);}
      const clipRect=item.clip.getBoundingClientRect();
      const box=localSelectionBox(clipRect,selected.getBoundingClientRect(),item.clip);
      if(!box){removeFinish(host);continue;}
      groups.push(host);
      const switched=item.selected!==selected;
      if(switched){finishResize?.unobserve(item.selected);item.selected=selected;finishResize?.observe(selected);}
      const changed=!item.box||Object.keys(box).some(key=>Math.abs(box[key]-item.box[key])>.25);
      const layoutChanged=resized||Math.abs(item.groupWidth-groupRect.width)>1||Math.abs(item.groupHeight-groupRect.height)>1;
      const paletteChanged=item.theme!==root.dataset.theme;
      if(changed||switched||layoutChanged||paletteChanged||motion.matches&&item.animation){
        // Snap when a group wraps or resizes. During another genuine
        // selection, sample the painted contour before cancelling it.
        const move=!layoutChanged&&!paletteChanged&&switched&&item.box&&!motion.matches&&engineModule&&item.ring.animate;
        let from=move?item.box:null;
        if(move&&item.animation&&item.ring.isConnected&&item.ring.parentNode===item.clip){
          from=localSelectionBox(clipRect,item.ring.getBoundingClientRect(),item.clip)||from;
        }
        const start=selectionTransform(from,box);
        cancelFinishSlide(host,item);
        for(const [index,key] of ['x','y','w','h'].entries())host.style.setProperty(FINISH_VARS[index],box[key].toFixed(2)+'px');
        item.box=box;
        if(start&&Object.keys(box).some(key=>Math.abs(from[key]-box[key])>.25)){
          const curve=selectionEasing(engineModule.stepSpring,engineModule.SPRINGS.slide);
          const easing=CSS.supports('animation-timing-function',curve)?curve:'cubic-bezier(.2,.8,.2,1)';
          try{
            const animation=item.ring.animate([{transform:start},{transform:'none'}],{duration:SELECTION_MS,easing});
            item.animation=animation;host.dataset.scholaModuleRimSlide='';
            animation.finished.catch(()=>{}).finally(()=>{if(item.animation===animation){item.animation=null;delete host.dataset.scholaModuleRimSlide;}});
          }catch{}
        }
      }
      host.style.setProperty(FINISH_VARS[5],getComputedStyle(selected).borderTopLeftRadius);
      item.theme=root.dataset.theme;item.groupWidth=groupRect.width;item.groupHeight=groupRect.height;
      host.dataset.scholaModuleRim='';
    }
    for(const host of [...finishes.keys()])if(!groups.includes(host))removeFinish(host);
    if(gleam&&(gleam.card?!cardLightEligible(gleam.host):gleam.host.dataset.scholaOpticsReady))removeGleam();
  }
  function stopSweep(){
    if(sweepTimer)clearTimeout(sweepTimer);sweepTimer=0;
    if(sweep){delete sweep.dataset.scholaLocalSweep;delete sweep.dataset.scholaSweepStatic;sweep=null;}
  }
  function localSweep(){
    stopSweep();if(!eligible()||motion.matches)return;
    // A one-shot light band over a fixed brand only. No screenshot, no
    // whole-document transition, no copy of a question or answer.
    const brand=doc.querySelector('header:not(.schola-navigation) .brand-mark')||doc.querySelector('header:not(.schola-navigation) .brand');
    if(!brand||!visibleRect(brand)||!['none','normal'].includes(getComputedStyle(brand,'::after').content))return;
    sweep=brand;if(getComputedStyle(brand).position==='static')brand.dataset.scholaSweepStatic='';
    brand.dataset.scholaLocalSweep='';sweepTimer=setTimeout(stopSweep,760);
  }
  function clearPopup(){
    const item=popupRim;popupRim=null;
    if(!item)return;
    item.animation?.cancel();item.clip.remove();delete item.panel.dataset.scholaPopupStatic;
  }
  function cancelPopup(){popupIntent=null;clearPopup();}
  function requestPopup(event){
    if(!popupSelector||!eligible()||motion.matches||!engineModule?.MORPH||event.defaultPrevented||event.button!==0)return;
    const summary=event.target?.closest?.('summary'),details=summary?.parentElement;
    if(!details?.matches('details.preferences')||event.target?.closest?.('a,button,input,textarea,select'))return;
    const panel=details.querySelector(':scope > .preferences-content');
    if(!panel?.matches(popupSelector))return;
    cancelPopup();
    if(!details.open)popupIntent={details,panel,summary,expires:performance.now()+500};
  }
  function popupChanged(event){
    const details=event.target;
    if(popupRim?.details===details&&!details.open)clearPopup();
    if(popupIntent?.details!==details)return;
    const {panel,summary,expires}=popupIntent;popupIntent=null;
    if(!details.open||!details.isConnected||!panel.isConnected||performance.now()>expires||!eligible()||motion.matches||panel.contains(doc.activeElement)||panel.scrollTop!==0||hasContainedOptics(panel))return;
    const p=visibleRect(panel),a=visibleRect(summary);
    if(!p||!a||p.width>720||p.height>720||p.width*p.height>250000)return;
    const frames=popoverRimFrames(engineModule.stepSpring,engineModule.MORPH,p,a);
    if(!frames.length)return;
    if(getComputedStyle(panel).position==='static'){
      panel.dataset.scholaPopupStatic='';
      const q=panel.getBoundingClientRect();
      if(['left','top','width','height'].some(k=>Math.abs(p[k]-q[k])>.5)){
        delete panel.dataset.scholaPopupStatic;return;
      }
    }
    const clip=doc.createElement('span'),ring=doc.createElement('span');
    clip.dataset.scholaPopupClip='';ring.dataset.scholaPopupRing='';
    clip.inert=true;clip.setAttribute('aria-hidden','true');clip.setAttribute('data-glass-skip','');
    ring.style.transformOrigin=Math.max(0,Math.min(p.width,a.left+a.width/2-p.left)).toFixed(1)+'px 0px';
    clip.append(ring);panel.append(clip);
    const item={details,panel,clip,animation:null};popupRim=item;
    try{
      const animation=ring.animate(frames,{duration:650,easing:'linear',fill:'none'});
      item.animation=animation;
      animation.finished.catch(()=>{}).finally(()=>{if(popupRim===item)clearPopup();});
    }catch{clearPopup();}
  }
  function clearReportRim(){
    const item=reportRim;if(!item)return;
    reportRim=null;item.animation?.cancel();item.clip.remove();
  }
  function requestReport(event){
    if(!reportDialog||!active||doc.hidden||motion.matches||reportDialog.open||event.defaultPrevented||event.button!==0)return;
    const trigger=event.target?.closest?.('#open-report');
    if(!trigger||trigger.disabled||!visibleRect(trigger))return;
    reportIntent=true;schedule(false);
  }
  function refreshReportRim(){
    const pending=reportIntent;reportIntent=false;
    if(!reportDialog?.open||!reportDialog.isConnected||doc.hidden||motion.matches){
      clearReportRim();return;
    }
    if(reportRim&&reportRim.clip.parentNode!==reportDialog)clearReportRim();
    if(!pending||reportRim||!reportDialog.animate||reportDialog.scrollTop!==0)return;
    const p=visibleRect(reportDialog);
    if(!p||p.height>840||p.width>1000||p.width*p.height>800000||getComputedStyle(reportDialog).position==='static')return;
    const clip=doc.createElement('span'),ring=doc.createElement('span');
    clip.dataset.scholaDialogClip='';ring.dataset.scholaDialogRing='';
    clip.inert=true;clip.setAttribute('aria-hidden','true');
    clip.append(ring);reportDialog.append(clip);
    const item={clip,animation:null};reportRim=item;
    try{
      const animation=ring.animate(dialogRimFrames(),{duration:600,easing:'linear',fill:'none'});
      item.animation=animation;
      animation.finished.catch(()=>{}).finally(()=>{if(reportRim===item)clearReportRim();});
    }catch{clearReportRim();}
  }
  function release(host){
    const record=records.get(host);if(!record)return;
    record.stop();
    delete host.dataset.scholaOpticalTheme;
    restoreVars(host,record.vars);
    delete host.dataset.scholaModuleStatic;
    records.delete(host);
  }
  function stopOptics(){
    if(records.size)for(const host of [...records.keys()])release(host);
    session?.setEnabled(false);
    report(active?'fallback':'classic');
  }
  function cancelMotion(node){
    const animation=animations.get(node);if(!animation)return;
    animations.delete(node);delete node.dataset.scholaModuleMotion;animation.cancel();
  }
  function settleAccordion(details){
    const pending=accordionIntents.get(details);if(pending)clearTimeout(pending.timer);
    accordionIntents.delete(details);delete details.dataset.scholaAccordionMotion;
    details.style.removeProperty('--schola-accordion-easing');
  }
  function clearCardArrival(host){
    const item=cardArrivals.get(host);if(!item)return;
    cardArrivals.delete(host);
    cancelMotion(item.ring);item.clip.remove();
    delete host.dataset.scholaCardArrivalStatic;
  }
  function clearCardArrivals(){for(const host of [...cardArrivals.keys()])clearCardArrival(host);}
  function stopAnimations(){
    clearTouchFeedback();cancelPopup();clearCardArrivals();
    for(const node of [...animations.keys()])cancelMotion(node);
    for(const details of [...accordionIntents.keys()])settleAccordion(details);
  }
  function hasContainedOptics(node){return [...records.keys()].some(host=>node===host||node.contains(host));}
  function hasMotion(node){return [...animations.keys()].some(target=>target===node||target.contains(node)||node.contains(target));}
  function startMotion(node,frames,kind,duration,delay=0){
    if(!node.isConnected||!node.animate||animations.size+(touchEcho?1:0)>=MAX_MOTIONS||hasMotion(node)||hasContainedOptics(node))return false;
    let animation;
    try{animation=node.animate(frames,{duration,delay,easing:'linear',fill:'none'});}catch{return false;}
    node.dataset.scholaModuleMotion=kind;animations.set(node,animation);
    animation.finished.catch(()=>{}).finally(()=>{
      if(animations.get(node)===animation){animations.delete(node);delete node.dataset.scholaModuleMotion;}
      schedule(false);
    });
    return true;
  }
  function unmark(host){if(pendingTap?.host===host||touchEcho?.host===host)clearTouchFeedback();if(gleam?.host===host)removeGleam();delete host.dataset.scholaCardCommand;delete host.dataset.scholaSelectorCommand;clearCardArrival(host);cancelMotion(host);release(host);removeFinish(host);intersection?.unobserve(host);intersecting.delete(host);delete host.dataset.scholaModuleGlass;marked.delete(host);}
  function clearUI(){
    for(const node of uiMarked.keys())delete node.dataset.scholaModuleUi;
    uiMarked.clear();
    if(uiCurveSaved)restoreVars(root,uiCurveSaved);
    uiCurveSaved=null;uiCurveReady=false;
  }
  function refreshUI(){
    const next=collectModuleUI(doc,moduleId);
    for(const node of [...uiMarked.keys()])if(next.get(node)!==uiMarked.get(node)){
      if(gleam?.host===node)removeGleam();
      delete node.dataset.scholaModuleUi;uiMarked.delete(node);cancelMotion(node);
    }
    for(const [node,kind] of next)if(!uiMarked.has(node)){
      uiMarked.set(node,kind);node.dataset.scholaModuleUi=kind;
      if(kind==='notice')noticeState.set(node,node.textContent.trim());
    }
  }
  function refreshNotices(){
    if(!engineModule||!eligible()||motion.matches)return;
    for(const [node,kind] of uiMarked){
      if(kind!=='notice')continue;
      const text=node.textContent.trim(),before=noticeState.get(node);
      noticeState.set(node,text);
      if(!text||text===before||!visibleRect(node))continue;
      // Notifications only: never animate a score, answer, feedback live
      // region or counter on each academic action.
      cancelMotion(node);
      startMotion(node,cardFrames(engineModule.stepSpring,TOAST_ARRIVE),'notice',420);
    }
  }
  function springUI(){
    if(uiCurveReady||!engineModule)return;
    uiCurveSaved=rememberVars(root,[UI_CURVE,SWITCH_CURVE]);
    const curve=selectionEasing(engineModule.stepSpring,engineModule.SPRINGS.press);
    if(CSS.supports('animation-timing-function',curve))root.style.setProperty(UI_CURVE,curve);
    const knob=switchCurve(engineModule.stepSpring);
    if(CSS.supports('transition-timing-function',knob))root.style.setProperty(SWITCH_CURVE,knob);
    uiCurveReady=true;
  }
  function configChange(event){
    const node=event.target;
    if(gleam?.field&&gleam.host===node)removeGleam();
    if(!eligible()||motion.matches||!engineModule||node?.disabled||uiMarked.get(node)!=='check')return;
    if(!visibleRect(node))return;
    cancelMotion(node);
    startMotion(node,checkFrames(engineModule.stepSpring,engineModule.SPRINGS.press),'check',380);
  }
  function clear(){
    observer.disconnect();intersection?.disconnect();
    clearUI();
    reportIntent=false;clearReportRim();
    stopAnimations();stopOptics();clearFinishes();stopSweep();
    for(const host of [...marked.keys()])unmark(host);
    intersecting.clear();faceState.clear();scanFaces=true;
  }
  function refresh(){
    // Our own clip is intentionally inert. Inspect its actual host, not
    // the inert decoration, when deciding whether a render hid a card.
    for(const [host,item] of cardArrivals)if(!host.isConnected||host.closest('[hidden],[inert]')||item.clip.parentNode!==host||item.ring.parentNode!==item.clip)clearCardArrival(host);
    const ownRings=new Set([...cardArrivals.values()].map(item=>item.ring));
    for(const node of [...animations.keys()])if(!node.isConnected||!ownRings.has(node)&&node.closest('[hidden],[inert]'))cancelMotion(node);
    for(const details of [...accordionIntents.keys()])if(!details.isConnected)settleAccordion(details);
    refreshUI();
    const next=collectModuleSurfaces(doc,moduleId);
    for(const [host,kind] of [...marked])if(next.get(host)!==kind)unmark(host);
    for(const [host,kind] of next){
      if(!marked.has(host)){
        marked.set(host,kind);host.dataset.scholaModuleGlass=kind;
        intersection?.observe(host);
      }
      if(allowsCardLight(moduleId,host,kind))host.dataset.scholaCardCommand='';
      else if(host.hasAttribute('data-schola-card-command')){
        delete host.dataset.scholaCardCommand;if(gleam?.host===host&&gleam.card)removeGleam();
      }
      if(allowsSelectorLight(moduleId,host,kind))host.dataset.scholaSelectorCommand='';
      else if(host.hasAttribute('data-schola-selector-command')){
        delete host.dataset.scholaSelectorCommand;if(gleam?.host===host&&gleam.card)removeGleam();
      }
    }
  }
  function loadEngine(){
    if(!enginePromise)enginePromise=import('./engine.js').then(api=>{engineModule=api;root.dataset.moduleMotionReady='true';scanFaces=true;schedule(false);return api;},()=>{engineFailed=true;schedule(false);return null;});
    return enginePromise;
  }
  function animationKey(host){
    const title=host.querySelector('h2,h3,h4,summary')?.textContent||host.textContent||'';
    return [host.id,host.getAttribute('class'),host.getAttribute('href'),title.trim().replace(/\s+/g,' ').slice(0,120)].join('|');
  }
  const typing=()=>Boolean(doc.activeElement?.matches('input:not([type="checkbox"]):not([type="radio"]),textarea,[contenteditable="true"]'));
  function startCardArrival(host,r,order,study=false){
    if(!eligible()||motion.matches||cardArrivals.size>=3||r.width*r.height>280000||host.matches(':disabled,[aria-disabled="true"]')||
      (study?!studyContourSafe(moduleId,host)||typing():host.querySelector(CONTROLS+','+INPUTS))||hasMotion(host)||hasContainedOptics(host))return false;
    const css=getComputedStyle(host);
    if(css.display==='contents'||css.display==='inline')return false;
    // Introducing a positioning context must not move any authored
    // absolute descendant. If uncertain, keep the static material.
    if(css.position==='static'&&[...host.querySelectorAll('*')].some(n=>['absolute','fixed','sticky'].includes(getComputedStyle(n).position)))return false;
    if(gleam?.host===host)removeGleam();
    const clip=doc.createElement('span'),ring=doc.createElement('span');
    clip.dataset.scholaCardArrivalClip='';clip.setAttribute('aria-hidden','true');clip.setAttribute('data-glass-skip','');clip.inert=true;
    ring.dataset.scholaCardArrivalRing='';clip.append(ring);
    if(css.position==='static')host.dataset.scholaCardArrivalStatic='';
    host.append(clip);
    const item={clip,ring,study};cardArrivals.set(host,item);
    if(!startMotion(ring,cardContourFrames(engineModule.stepSpring,engineModule.SPRINGS.press),'card-contour',CARD_CONTOUR_MS,Math.min(2,order)*CARD_CONTOUR_STAGGER)){
      clearCardArrival(host);return false;
    }
    const animation=animations.get(ring);
    animation.finished.catch(()=>{}).finally(()=>{if(cardArrivals.get(host)===item)clearCardArrival(host);});
    return true;
  }
  function animateCard(host,r,order){
    if(!engineModule||host.matches('summary')||r.height>500||animations.has(host))return false;
    if(isStudyContour(moduleId,host)){
      // A new native card is identified by its DOM node, not by reading
      // its word, title, checked state, or lexical identifiers.
      if(studySeen.has(host))return false;
      if(typing()||host.contains(doc.activeElement)||!studyContourSafe(moduleId,host)){
        studySeen.add(host);return false;
      }
      const started=startCardArrival(host,r,order,true);
      if(started)studySeen.add(host);
      return started;
    }
    if(host.contains(doc.activeElement))return false;
    const contour=Boolean(CARD_CONTOUR_LINKS[moduleId]&&host.matches(CARD_CONTOUR_LINKS[moduleId]));
    const target=host.querySelector(INPUTS)?host.querySelector(':scope > h2,:scope > h3'):host;
    if(!target||target.querySelector(INPUTS)||hasContainedOptics(target)||hasMotion(target))return false;
    // A public navigation link needs only its fixed destination as key;
    // no label or academic card content is read by the new decoration.
    const key=contour?'navigation:'+host.getAttribute('href'):animationKey(host);
    if(seen.get(host)===key||recent.has(key))return false;
    const started=contour?startCardArrival(host,r,order):startMotion(target,cardFrames(engineModule.stepSpring,engineModule.SPRINGS.press),'entry',480);
    if(!started)return false;
    seen.set(host,key);recent.add(key);
    if(recent.size>128)recent.delete(recent.values().next().value);
    return true;
  }
  function present(node){
    return node?.isConnected&&!node.closest('[hidden],[inert]')&&node.getClientRects().length>0;
  }
  function safeMotionTarget(node,kind){
    if(!node||!present(node)||node.matches(CONTROLS+','+INPUTS)||node.querySelector(INPUTS)||hasContainedOptics(node))return false;
    if(node.contains(doc.activeElement)&&node!==doc.activeElement)return false;
    // Do not move actionable controls when turning the answer face.
    if(kind!=='entry'&&kind!=='accordion'&&node.querySelector(CONTROLS))return false;
    const r=visibleRect(node);
    return Boolean(r&&r.height<=650&&r.width*r.height<=320000);
  }
  function targetsFor(node,kind){
    if(safeMotionTarget(node,kind))return [node];
    return [...node.children].filter(child=>safeMotionTarget(child,kind)).slice(0,3);
  }
  function animateFace(node,kind){
    // A native reveal has priority over an old card-entry animation.
    for(const moving of [...animations.keys()])if(moving.contains(node)||node.contains(moving))cancelMotion(moving);
    const spring=kind==='accordion'?ACCORDION_SPRING:engineModule.SPRINGS.press;
    const frames=faceFrames(engineModule.stepSpring,spring,kind);
    let started=false;
    for(const child of targetsFor(node,kind)){
      // A section containing links is faded, not clipped: links keep their
      // native geometry and hit testing throughout disclosure.
      const safeFrames=kind==='accordion'&&child.querySelector(CONTROLS)?frames.map(({opacity})=>({opacity})):frames;
      if(startMotion(child,safeFrames,kind,kind==='accordion'?440:400))started=true;
    }
    return started;
  }
  function refreshFaces(){
    if(!engineModule||!scanFaces)return;
    scanFaces=false;
    for(const [selector,kind] of faceRules){
      const host=doc.querySelector(selector);
      const text=present(host)?host.textContent.trim().replace(/\s+/g,' ').slice(0,240):'';
      const previous=faceState.get(selector);
      faceState.set(selector,text);
      // A revealed answer is animated only once per concealed/revealed cycle.
      // Feedback, rating or a changed button label must not turn it again.
      if(!text||(kind==='reveal'?Boolean(previous):text===previous)||!visibleRect(host))continue;
      animateFace(host,kind);
    }
  }
  function requestAccordion(event){
    if(!accordionSelector||!eligible()||motion.matches||!engineModule||event.defaultPrevented||event.button!==0)return;
    const summary=event.target?.closest?.('summary'),details=summary?.parentElement;
    if(!details?.matches(accordionSelector)||event.target?.closest?.('a,button,input,textarea,select,[contenteditable="true"]'))return;
    if(!visibleRect(summary))return;
    settleAccordion(details);
    // Allow native size interpolation only for bounded, read-only sections.
    // Others still retain the native disclosure and the spring reveal.
    const useNative=nativeAccordion&&readOnlyAccordion(details);
    const pending={wasOpen:details.open,useNative,timer:0};
    pending.timer=setTimeout(()=>settleAccordion(details),ACCORDION_MS+70);
    accordionIntents.set(details,pending);
    if(useNative){
      details.dataset.scholaAccordionMotion='native';
      const curve=accordionEasing(engineModule.stepSpring);
      if(CSS.supports('transition-timing-function',curve))details.style.setProperty('--schola-accordion-easing',curve);
      // Establish the pre-toggle computed block size; do not prevent the click.
      void getComputedStyle(details,'::details-content').blockSize;
    }
  }
  function accordionChanged(event){
    const details=event.target,pending=accordionIntents.get(details);
    if(!pending)return;
    if(details.open===pending.wasOpen||!eligible()||motion.matches){settleAccordion(details);return;}
    if(pending.useNative)return;
    settleAccordion(details);
    if(!details.open)return; // Older browsers keep their native instant closing.
    const body=[...details.children].filter(child=>!child.matches('summary'));
    let animated=false;
    for(const child of body.slice(0,3))if(animateFace(child,'accordion'))animated=true;
    // Long read-only sections and tables retain their geometry. A short
    // spring-driven highlight of the summary still acknowledges the toggle.
    if(!animated){
      const summary=details.querySelector(':scope > summary');
      if(summary&&visibleRect(summary)&&!hasContainedOptics(summary)){
        const frames=faceFrames(engineModule.stepSpring,ACCORDION_SPRING,'accordion').map(({opacity})=>({opacity}));
        startMotion(summary,frames,'accordion',300);
      }
    }
  }
  function interruptMotion(event){
    if(gleam?.card&&typing())removeGleam();
    for(const [host,item] of cardArrivals)if(host.contains(event.target)||item.study&&typing())clearCardArrival(host);
    if(reportRim&&reportDialog?.contains(event.target))clearReportRim();
    for(const node of [...animations.keys()])if(node.contains(event.target))cancelMotion(node);
    if(event.type==='focusin'){
      for(const details of [...accordionIntents.keys()])if(details.contains(event.target)&&!event.target.closest('summary'))settleAccordion(details);
    }
  }
  function register(host,kind,opacity){
    const selected=kind==='filters'?selectedFilter(host):host;
    const dark=root.dataset.theme!=='light';
    const face=backdropColor(selected||host,dark);
    const neutral=backdropColor(host,dark);
    const vars=rememberVars(host,['--glass-selected','--schola-module-optical-opacity']);
    host.style.setProperty('--glass-selected',face);
    host.style.setProperty('--schola-module-optical-opacity',String(opacity));
    if(getComputedStyle(host).position==='static')host.dataset.scholaModuleStatic='';
    try{
      const stop=session.register(host,kind==='card'?'panel':kind,{
        captureRoot:captureRoot(host),filterLinks:kind==='filters',cardMaterial:kind==='card',opticalPull:allowsOpticalPull(host,kind),
        theme:()=>root.dataset.theme||'light',
        palette:{lightNeutral:neutral,darkNeutral:neutral,lightAccent:face,darkAccent:face,
          lightBorder:'#7b9788',darkBorder:'#b8cbd0'}
      });
      host.dataset.scholaOpticalTheme=root.dataset.theme||'light';
      records.set(host,{stop,vars,opacity});
    }catch{
      restoreVars(host,vars);
      delete host.dataset.scholaModuleStatic;
    }
  }
  function render(){
    frame=0;if(!active||disposed)return;
    checkTouchFeedback();
    if(gleam&&(gleam.field||gleam.card)&&(!eligible()||motion.matches||gleam.host.matches(':disabled,[aria-disabled="true"]')||!visibleRect(gleam.host)||theme!==root.dataset.theme||gleam.card&&!cardLightEligible(gleam.host)))removeGleam();
    if(popupRim&&(!popupRim.details.open||!visibleRect(popupRim.panel)||popupRim.clip.parentNode!==popupRim.panel))clearPopup();
    const rescan=dirty;
    if(dirty){dirty=false;refresh();scanFaces=true;}
    if(!eligible()){
      stopAnimations();stopOptics();clearFinishes();stopSweep();faceState.clear();scanFaces=true;
      if(reportRim&&theme!==root.dataset.theme)clearReportRim();
      theme=root.dataset.theme;
      refreshReportRim();return;
    }
    reportIntent=false;clearReportRim();
    refreshFinishes(rescan);
    checkTouchFeedback();
    if(motion.matches){stopAnimations();stopOptics();removeGleam();stopSweep();faceState.clear();scanFaces=true;return;}
    if(!intersection){report('fallback');return;}
    if(theme!==root.dataset.theme){clearTouchFeedback();cancelPopup();clearCardArrivals();if(theme)localSweep();theme=root.dataset.theme;for(const host of [...records.keys()])release(host);}
    void loadEngine();
    // Give newly visible cards their entry spring before allocating lenses.
    if(!engineModule){report(engineFailed?'fallback':'loading');return;}
    springUI();refreshNotices();refreshFaces();
    const available=[];
    for(const host of intersecting){
      const kind=marked.get(host),rect=kind&&visibleRect(host);
      if(rect)available.push({host,kind,rect});
    }
    // A restrained entry animation on at most three cards per batch.
    // Avoid animating an optical canvas and its host at the same time.
    for(const [host,item] of cardArrivals)if(!visibleRect(host)||item.clip.parentNode!==host||item.study&&(typing()||!studyContourSafe(moduleId,host)))clearCardArrival(host);
    let animated=0;
    // Stagger the navigation contours in visual reading order, with
    // the same three-card and six-motion limits.
    for(const {host,kind,rect} of [...available].sort((a,b)=>Math.abs(a.rect.top-b.rect.top)>4?a.rect.top-b.rect.top:a.rect.left-b.rect.left)){
      if(animated>=3)break;
      if(kind==='card'&&!records.has(host)&&animateCard(host,rect,animated))animated++;
    }
    const selected=[];
    const order={filters:0,card:1,button:2};
    const primary=host=>host.matches('#start,#grammar-start,#reveal,#next,#flashcard-reveal,#inverse-reveal,#submit-stage')?0:1;
    available.sort((a,b)=>order[a.kind]-order[b.kind]||(a.kind==='button'?primary(a.host)-primary(b.host):0)||a.rect.top-b.rect.top);
    let cards=0;
    for(const {host,kind,rect} of available){
      if(selected.length>=MAX_SURFACES)break;
      // Never prepend a canvas to a disclosure, whose native summary must
      // remain its first control. Its shell and header keep CSS + springs.
      if(host.matches('details,summary,'+CSS_ONLY_COMMANDS)||host.querySelector(INPUTS)||hasMotion(host)||rect.height>500||rect.width*rect.height>280000)continue;
      if(kind==='filters'&&!visibleRect(selectedFilter(host)))continue;
      if(kind==='card'&&cards>=MAX_CARDS)continue;
      if(selected.some(x=>x.host.contains(host)||host.contains(x.host)))continue;
      if([...animations.keys()].some(node=>host.contains(node)))continue;
      const opacity=surfaceOpacity(host,kind,root.dataset.theme||'light');
      if(opacity<.12)continue;
      selected.push({host,kind,opacity});if(kind==='card')cards++;
    }
    const keep=new Set(selected.map(x=>x.host));
    for(const host of [...records.keys()])if(!keep.has(host))release(host);
    if(!selected.length){report('fallback');checkTouchFeedback();return;}
    session??=createGlassSession({onStatus:report});
    const oldSize=records.size;
    for(const {host,kind,opacity} of selected){
      // A native innerHTML/replaceChildren refresh can remove the canvas
      // while retaining its host. Recreate that surface through its owner.
      if(records.has(host)&&host.hasAttribute('data-schola-optics-host')&&!host.querySelector(':scope > [data-schola-optics-canvas]'))release(host);
      const record=records.get(host);
      if(!record)register(host,kind,opacity);
      else if(Math.abs(record.opacity-opacity)>.01){record.opacity=opacity;host.style.setProperty('--schola-module-optical-opacity',String(opacity));}
    }
    if(records.size&&(!oldSize||oldSize!==records.size||session.getStatus()==='classic'))session.setEnabled(true);
    checkTouchFeedback();
    // Fallback status is intentionally sticky when WebGL context is unavailable.
  }
  function schedule(rescan=false){
    if(disposed||!active)return;
    if(rescan)dirty=true;
    if(!frame)frame=requestAnimationFrame(render);
  }
  function apply(){
    if(disposed)return;
    clearTouchFeedback();
    picker.value=choice;root.dataset.moduleStyleChoice=choice;
    const next=wantsGlass(choice,{supported,motion:motion.matches,transparency:transparency.matches,contrast:contrast.matches,forced:forced.matches});
    root.dataset.moduleStyle=next?'glass':'classic';
    if(!next){active=false;if(frame)cancelAnimationFrame(frame);frame=0;clear();return;}
    if(!active){
      active=true;
      observer.observe(doc.body,{subtree:true,childList:true,attributes:true,characterData:true,attributeFilter:['hidden','open','class','disabled','aria-disabled','aria-busy','aria-pressed','aria-selected','aria-current']});
      observer.observe(root,{attributes:true,attributeFilter:['data-theme']});
    }
    schedule(true);
  }
  const sync=()=>{try{choice=readStyle(localStorage);}catch{}apply();};
  picker.addEventListener('change',()=>{
    if(MODES.has(picker.value)){choice=picker.value;try{localStorage.setItem(STYLE_KEY,choice);}catch{}}
    apply();
  },{signal});
  doc.addEventListener('click',requestAccordion,{capture:true,signal});
  doc.addEventListener('click',requestPopup,{capture:true,signal});
  doc.addEventListener('toggle',popupChanged,{capture:true,signal});
  for(const type of ['pointerdown','focusin'])doc.addEventListener(type,event=>{if(popupRim?.panel.contains(event.target))cancelPopup();},{capture:true,signal});
  doc.addEventListener('click',requestReport,{capture:true,signal});
  doc.addEventListener('close',event=>{if(event.target===reportDialog){reportIntent=false;clearReportRim();schedule(false);}},{capture:true,signal});
  doc.addEventListener('scroll',event=>{if(reportRim&&(event.target===reportDialog||reportDialog.contains(event.target)))clearReportRim();},{capture:true,passive:true,signal});
  doc.addEventListener('toggle',accordionChanged,{capture:true,signal});
  doc.addEventListener('pointerdown',interruptMotion,{capture:true,signal});
  doc.addEventListener('focusin',interruptMotion,{capture:true,signal});
  for(const type of ['focusin','focusout','click'])doc.addEventListener(type,event=>{
    if(gleam?.card&&gleam.host.hasAttribute('data-schola-selector-command'))removeGleam();
    const target=type==='focusout'?event.relatedTarget:event.target;
    if(pendingTap&&!pendingTap.host.contains(target)||touchEcho&&!touchEcho.host.contains(target))clearTouchFeedback();
  },{capture:true,signal});
  doc.addEventListener('change',configChange,{signal});
  doc.addEventListener('toggle',clearTouchFeedback,{capture:true,signal});
  for(const type of ['pointerover','pointermove','pointerdown'])doc.addEventListener(type,followGleam,{passive:true,capture:true,signal});
  for(const type of ['pointerout','pointerup','pointercancel'])doc.addEventListener(type,leaveGleam,{passive:true,capture:true,signal});
  window.addEventListener('blur',()=>{clearTouchFeedback();clearCardArrivals();cancelPopup();reportIntent=false;clearReportRim();removeGleam();},{signal});
  for(const query of [motion,transparency,contrast,forced])query.addEventListener('change',apply,{signal});
  window.addEventListener('storage',event=>{if(event.key===STYLE_KEY)sync();},{signal});
  window.addEventListener('pageshow',sync,{signal});
  window.addEventListener('pagehide',()=>{reportIntent=false;clearReportRim();stopAnimations();stopOptics();clearFinishes();stopSweep();},{signal});
  window.addEventListener('resize',()=>{clearTouchFeedback();clearCardArrivals();cancelPopup();reportIntent=false;clearReportRim();if(gleam?.field||gleam?.card)removeGleam();for(const [host,item] of finishes)cancelFinishSlide(host,item);schedule(false);},{signal,passive:true});
  // Viewport scroll may be delivered directly to Window, while element
  // scroll is non-bubbling and must be captured on Document.
  window.addEventListener('scroll',clearTouchFeedback,{passive:true,signal});
  doc.addEventListener('scroll',()=>{clearTouchFeedback();clearCardArrivals();clearPopup();if(gleam?.field||gleam?.card)removeGleam();},{capture:true,passive:true,signal});
  for(const type of ['wheel','touchmove'])doc.addEventListener(type,()=>{clearTouchFeedback();cancelPopup();if(gleam?.card)removeGleam();},{capture:true,passive:true,signal});
  doc.addEventListener('visibilitychange',()=>{if(doc.hidden){clearTouchFeedback();cancelPopup();}schedule(false);},{signal});
  apply();
  return {dispose(){disposed=true;controller.abort();if(frame)cancelAnimationFrame(frame);clear();session?.dispose();delete root.dataset.moduleStyle;delete root.dataset.moduleStyleChoice;delete root.dataset.moduleOptics;delete root.dataset.moduleMotionReady;}};
}
if(typeof document!=='undefined'){
  const ready=()=>mountModuleGlass({moduleId:document.querySelector('script[data-schola-glass-module]')?.dataset.scholaGlassModule});
  if(document.readyState==='complete')ready();
  else document.addEventListener('DOMContentLoaded',ready,{once:true});
}
