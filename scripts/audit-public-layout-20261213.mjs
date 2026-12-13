import { chromium, webkit } from 'playwright';
import { mkdir, writeFile } from 'node:fs/promises';
const schola='https://archaiosmagister.github.io/ScholaClassica/';
const suites={
 portal:[['Portada',schola]],
 appendix:[['Appendix',schola+'apps/gramatica/index.html'],['Latín I',schola+'apps/gramatica/curso.html?lengua=latin&curso=1&unidad=1'],['Griego I',schola+'apps/gramatica/curso.html?lengua=griego&curso=1&unidad=1'],['Appendix valencià',schola+'apps/gramatica/val/index.html']],
 study:[['Vocabula',schola+'apps/vocabulario/index.html?subject=lat1'],['Morfología',schola+'apps/morfologia/index.html?subject=gr1'],['Repaso gramática',schola+'apps/repaso-gramatica/index.html?subject=lat1'],['Latinismos',schola+'apps/latinismos/index.html']],
 study2:[['Evolutio',schola+'apps/evolucion-fonetica/index.html'],['Etymologicon',schola+'apps/etymologicon/index.html'],['Etimología práctica',schola+'apps/etymologicon/practicar.html'],['Modificación preverbial',schola+'apps/modificacion-preverbial/index.html?subject=lat1']],
 appnotas:[['AppNotas', 'https://appnotas-docente.pages.dev/']],
 libellus:[['Libellus Studio','https://archaiosmagister.github.io/LibellusStudio/']],
 valentia:[['Valentia Epigraphica','https://archaiosmagister.github.io/ValentiaEpigraphica/']],
 palabra:[['Palabra Bachillerato','https://archaiosmagister.github.io/Palabra-del-dia/'],['Palabra 4 ESO','https://archaiosmagister.github.io/Palabra-del-dia/4eso/']],
 syntaxis:[['Syntaxis Latín','https://archaiosmagister.github.io/Syntaxis/?course=la'],['Syntaxis Griego','https://archaiosmagister.github.io/Syntaxis/?course=grc']]
};
const group=process.argv[2], engine=process.argv[3], targets=suites[group];
if(!targets||!['chromium','webkit'].includes(engine)) throw Error('Invalid audit arguments');
const dims=[[320,844],[390,844],[820,1180],[1180,820],[1280,900]];
const out='visual-audit-output';
await mkdir(out,{recursive:true});
const browser=await ({chromium,webkit}[engine]).launch({headless:true,...(engine==='chromium'?{args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']}: {})});
const results=[],coverage=[],errors=[];
const seen=new Set();
let samples=0;
function scan(){
 const all=[...document.querySelectorAll('body *')], visibleCache=new WeakMap();
 const css=e=>getComputedStyle(e);
 function visible(e){
  if(visibleCache.has(e))return visibleCache.get(e);
  const r=e.getBoundingClientRect(),s=css(e);
  let yes=r.width>0.5&&r.height>0.5&&s.visibility==='visible'&&s.display!=='none'&&Number(s.opacity)>0.01&&!e.closest('[hidden], [inert], [aria-hidden="true"], [data-glass-skip] canvas, svg, [role="presentation"]');
  if(yes){let p=e.parentElement;while(p&&p!==document.body){const q=css(p);if(q.display==='none'||Number(q.opacity)<=0.01||q.visibility==='hidden'){yes=false;break;}p=p.parentElement;}}
  visibleCache.set(e,yes);return yes;
 }
 function label(e){
  const t=(e.getAttribute('aria-label')||e.value&&e.tagName==='SELECT'&&e.selectedOptions[0]?.textContent||e.innerText||e.getAttribute('title')||e.getAttribute('placeholder')||'').trim().replace(/\s+/g,' ');
  return t.slice(0,120);
 }
 function ident(e){if(e.id)return '#'+e.id;const a=[...e.classList].filter(x=>!/^is-|^active$|^selected$/.test(x)).slice(0,2);return e.tagName.toLowerCase()+(a.length?'.'+a.join('.'):'');}
 function rect(e){const r=e.getBoundingClientRect();return [r.x,r.y,r.width,r.height].map(n=>Math.round(n*10)/10);}
 function clippedByX(e,r){
  for(let p=e.parentElement;p&&p!==document.body&&p!==document.documentElement;p=p.parentElement){
   const s=css(p),b=p.getBoundingClientRect();
   if(/auto|scroll|hidden|clip/.test(s.overflowX)&&(r.left<b.left-2||r.right>b.right+2)) return true;
  }
  return false;
 }
 const problems=[], controls=[...document.querySelectorAll('button, a[href], select, input:not([type=hidden]), summary, [role=button], [role=tab], [role=menuitem]')].filter(visible);
 const add=(type,e,extra={})=>problems.push({type,element:ident(e),label:label(e),rect:rect(e),...extra});
 if(document.documentElement.scrollWidth>innerWidth+2){
  const offenders=all.filter(e=>visible(e)&&!e.matches('canvas,script,style')&&css(e).position!=='fixed').filter(e=>{const r=e.getBoundingClientRect();return r.right>innerWidth+3&&!clippedByX(e,r)&&r.width>6;}).sort((a,b)=>b.getBoundingClientRect().right-a.getBoundingClientRect().right);
  problems.push({type:'page-overflow',element:'html',label:document.title,extra:document.documentElement.scrollWidth-innerWidth,offenders:offenders.slice(0,7).map(e=>({element:ident(e),label:label(e),rect:rect(e)}))});
 }
 for(const e of controls){
  const r=e.getBoundingClientRect(),s=css(e);
  if(e.matches('a')&&s.display==='inline')continue;
  if((r.right>innerWidth+3||r.left< -3)&&!clippedByX(e,r)&&r.width>8)add('control-outside-viewport',e,{viewport:innerWidth});
  if(!e.matches('a,input[type=checkbox],input[type=radio]')&&r.width>4&&r.height>4&&(r.width<24||r.height<24))add('small-target-candidate',e);
  if(!e.matches('select,input')&&e.clientWidth>0&&e.scrollWidth-e.clientWidth>3&&label(e)&&!e.matches('summary')){
   add('control-content-overflow',e,{client:e.clientWidth,scroll:e.scrollWidth,overflow:s.overflowX});
  }
  if(!e.matches('input,select')){
   const walker=document.createTreeWalker(e,NodeFilter.SHOW_TEXT);let node;
   while(node=walker.nextNode()){
    if(!node.nodeValue.trim()||!node.parentElement||!visible(node.parentElement)||node.parentElement.closest('svg,[aria-hidden=true]'))continue;
    const rs=document.createRange();rs.selectNodeContents(node);
    const clipped=[...rs.getClientRects()].filter(t=>t.width>2&&t.height>2&&(t.left<r.left-3||t.right>r.right+3||t.top<r.top-3||t.bottom>r.bottom+3));
    if(clipped.length){add('control-text-outside',e,{text:node.nodeValue.trim().slice(0,110),textRect:[clipped[0].x,clipped[0].y,clipped[0].width,clipped[0].height].map(Math.round),overflow:s.overflow});break;}
   }
  }
 }
 for(const e of all){
  if(!visible(e)||e.matches('canvas,script,style,input,select,textarea,button,summary,svg')||e.children.length>0&&e.querySelector('button,input,select,textarea,table,svg,canvas'))continue;
  const s=css(e);
  if(!/hidden|clip/.test(s.overflowX)&&!/hidden|clip/.test(s.overflowY))continue;
  const direct=[...e.childNodes].filter(n=>n.nodeType===3&&n.nodeValue.trim()).map(n=>n.nodeValue).join(' ').trim();
  if(direct.length<4||s.textOverflow==='ellipsis'||s.webkitLineClamp!=='none'&&Number(s.webkitLineClamp)>0||s.position==='absolute'&&(e.clientWidth<3||e.clientHeight<3))continue;
  if(e.clientWidth>4&&e.clientHeight>4&&(e.scrollWidth>e.clientWidth+4||e.scrollHeight>e.clientHeight+4))add('clipped-text-candidate',e,{text:direct.slice(0,100),client:[e.clientWidth,e.clientHeight],scroll:[e.scrollWidth,e.scrollHeight]});
 }
 const n=controls.length;
 for(let i=0;i<n;i++){
  const a=controls[i],ra=a.getBoundingClientRect();
  if(ra.width<6||ra.height<6)continue;
  for(let j=i+1;j<n;j++){
   const b=controls[j],rb=b.getBoundingClientRect();
   if(a.contains(b)||b.contains(a)||rb.width<6||rb.height<6)continue;
   const w=Math.min(ra.right,rb.right)-Math.max(ra.left,rb.left),h=Math.min(ra.bottom,rb.bottom)-Math.max(ra.top,rb.top);
   if(w>5&&h>5&&w*h/Math.min(ra.width*ra.height,rb.width*rb.height)>.18){
    // Avoid off-screen scroll panes, intentional overlays and closed modals.
    if(clippedByX(a,ra)||clippedByX(b,rb)||a.closest('dialog[open]')!==b.closest('dialog[open]'))continue;
    add('overlapping-controls-candidate',a,{other:ident(b),otherLabel:label(b),otherRect:rect(b),overlap:[Math.round(w),Math.round(h)]});
   }
  }
 }
 return {problems:problems.slice(0,150),count:problems.length,controls:controls.length,viewport:[innerWidth,innerHeight],documentWidth:document.documentElement.scrollWidth,theme:document.documentElement.dataset.theme||'',style:document.documentElement.dataset.portalStyle||document.documentElement.dataset.glassStyle||'',title:document.title};
}
async function settle(page){await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));}
async function check(page,app,state){
 await settle(page);
 const info=await page.evaluate(scan);
 coverage.push({app,state,viewport:info.viewport,theme:info.theme,style:info.style,controls:info.controls,count:info.count});
 const newItems=[];
 for(const p of info.problems){
  const key=JSON.stringify([app,p.type,p.element,p.label,p.other||'',p.text||'',p.offenders?.[0]?.element||'']);
  if(seen.has(key))continue;seen.add(key);
  const item={app,engine,state,viewport:info.viewport,theme:info.theme,style:info.style,...p};
  results.push(item);newItems.push(item);
 }
 console.log('COVERAGE '+JSON.stringify(coverage.at(-1)));
 if(newItems.length){
  const slug=app.replace(/[^a-zA-Z0-9]+/g,'-');
  const screenshot=out+'/'+slug+'-'+engine+'-'+samples+'.png';
  // Screenshots are strictly anonymous public views; no accounts/data are entered.
  await page.screenshot({path:screenshot,animations:'disabled',timeout:12000}).catch(()=>{});
  for(const item of newItems.slice(0,25))console.log('CANDIDATE '+JSON.stringify(item));
 }
 samples++;
}
async function setOption(page,selector,values){
 for(const el of await page.locator(selector).all()){
  if(!await el.isVisible())continue;
  const opts=await el.locator('option').evaluateAll(nodes=>nodes.map(n=>({v:n.value,t:n.textContent,disabled:n.disabled})));
  const target=values.map(v=>opts.find(o=>!o.disabled&&(o.v.toLowerCase()===v||o.t.toLowerCase().trim()===v))).find(Boolean);
  if(target){await el.selectOption(target.v,{timeout:2500});return target.v;}
 }
 return null;
}
async function safeClick(page,selector){
 const node=page.locator(selector).first();
 if(await node.isVisible()&&await node.isEnabled()){await node.click({timeout:3000});return true;}return false;
}
const allowedTheme='select[id*="theme" i],select[id*="aspect" i],select[id*="appearance" i],select[id*="tema" i]';
const allowedStyle='select[id*="glass" i],select[id*="style" i],select[id*="estilo" i]';
try{
 for(const [app,url] of targets){
  const context=await browser.newContext({viewport:{width:320,height:844},deviceScaleFactor:1,hasTouch:true,locale:'es-ES',colorScheme:'light',reducedMotion:'reduce',serviceWorkers:'block'});
  try{
   // Only anonymous GET/HEAD requests to the audited public origin. No API,
   // authentication, analytics, POST, external domains or persisted user data.
   const origin=new URL(url).origin;
   await context.route('**/*',route=>{
    const req=route.request(),u=new URL(req.url());
    if(u.origin!==origin||!['GET','HEAD'].includes(req.method())||req.headers().authorization||/\/(?:auth|rest|functions)\/v1(?:\/|$)/.test(u.pathname))return route.abort();
    return route.continue();
   });
   const page=await context.newPage();
   page.on('pageerror',e=>{errors.push({app,type:'pageerror',message:String(e.message).slice(0,220)});});
   const response=await page.goto(url,{waitUntil:'domcontentloaded',timeout:25000});
   if(!response?.ok())throw Error('HTTP '+response?.status());
   await page.waitForLoadState('load',{timeout:15000}).catch(()=>{});
   await page.evaluate(()=>Promise.race([document.fonts.ready,new Promise(r=>setTimeout(r,2000))]));
   // Native user-accessible preferences only. Open the public appearance
   // details when the known selector is inside it.
   for(const selector of ['#portal-style','#palabra-glass-style']){
    const el=page.locator(selector);
    if(await el.count()&&!await el.isVisible()){
     const summary=await el.evaluate(e=>{const d=e.closest('details');return d?.querySelector('summary')?.textContent?.trim()||''});
     if(summary){const button=page.locator('summary').filter({hasText:summary}).first();if(await button.isVisible())await button.click().catch(()=>{});}
    }
   }
   const glass=await setOption(page,allowedStyle,['glass','cristal']).catch(()=>null);
   for(const [width,height] of dims){
    await page.setViewportSize({width,height});
    await page.emulateMedia({colorScheme:'light'});
    const light=await setOption(page,allowedTheme,['light','claro']).catch(()=>null);
    await check(page,app,'base/light'+(glass?'/glass':'/default'));
    const dark=await setOption(page,allowedTheme,['dark','oscuro']).catch(()=>null);
    await page.emulateMedia({colorScheme:'dark'});
    await check(page,app,dark?'base/dark':'base/system-dark');
    const oled=await setOption(page,allowedTheme,['oled','black','negro']).catch(()=>null);
    if(oled)await check(page,app,'base/oled');
    await page.emulateMedia({colorScheme:'light'});
    if(light)await setOption(page,allowedTheme,['light','claro']).catch(()=>{});
    if(width<=390){
     // Targeted, non-writing UI states on the public landing pages.
     if(group==='portal'){
      if(await safeClick(page,'#portal-search-open').catch(()=>false)){await page.locator('#portal-search-dialog[open]').waitFor({timeout:2500}).catch(()=>{});await check(page,app,'search-open');await safeClick(page,'#portal-search-close').catch(()=>{});}
      if(await safeClick(page,'#tab-lenguas').catch(()=>false)){await check(page,app,'catalog-language');await safeClick(page,'#tab-herramientas').catch(()=>{});}
     }
     if(group==='valentia'){
      if(await safeClick(page,'#open-guide, #show-guide, button[aria-controls="guide"]').catch(()=>false)){await check(page,app,'guide');await safeClick(page,'#close-guide').catch(()=>{});}
     }
     if(group==='palabra'){
      if(await safeClick(page,'#teacher-access-toggle').catch(()=>false)){await check(page,app,'teacher-login-form');await safeClick(page,'#teacher-access-toggle').catch(()=>{});}
      if(await safeClick(page,'#tab-ranking').catch(()=>false)){await check(page,app,'ranking');await safeClick(page,'#tab-dictionary').catch(()=>{});}
     }
     if(group==='syntaxis'){
      if(await safeClick(page,'#fullMode').catch(()=>false)){await check(page,app,'full-text');await safeClick(page,'#autoMode').catch(()=>{});}
     }
     const closed=await page.locator('details:not([open]) > summary').all();
     for(const summary of closed.slice(0,3)){
      if(!await summary.isVisible())continue;
      try{await summary.click({timeout:2000});await check(page,app,'details:'+((await summary.innerText()).slice(0,50)));await summary.click({timeout:2000});}catch{}
     }
    }
   }
  }catch(e){const item={app,type:'audit-error',message:String(e.message).slice(0,240)};errors.push(item);console.log('AUDIT_ERROR '+JSON.stringify(item));}
  finally{await context.close();}
 }
}finally{await browser.close();}
await writeFile(out+'/report.json',JSON.stringify({engine,group,samples,coverage,results,errors},null,2));
console.log('SUMMARY '+JSON.stringify({engine,group,samples,candidates:results.length,errors:errors.length,failedPages:errors.filter(x=>x.type==='audit-error').length}));
