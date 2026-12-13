import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {readFile,stat,mkdir,writeFile} from 'node:fs/promises';
import {resolve,join,extname,sep} from 'node:path';
import {chromium,webkit} from 'playwright';
const dist=resolve(import.meta.dirname,'../dist'),prefix='/ScholaClassica/';
const mime={'.html':'text/html; charset=utf-8','.css':'text/css; charset=utf-8','.js':'text/javascript; charset=utf-8','.mjs':'text/javascript; charset=utf-8','.json':'application/json','.svg':'image/svg+xml','.png':'image/png','.woff2':'font/woff2'};
const server=createServer(async(req,res)=>{
 try{
  const path=new URL(req.url,'http://localhost').pathname;
  if(!path.startsWith(prefix))throw Error('wrong prefix');
  const file=resolve(dist,decodeURIComponent(path.slice(prefix.length))+(path.endsWith('/')?'index.html':''));
  if(!file.startsWith(dist+sep)||!(await stat(file)).isFile())throw Error('outside dist');
  res.writeHead(200,{'content-type':mime[extname(file)]||'application/octet-stream'});res.end(await readFile(file));
 }catch{res.writeHead(404);res.end('Not found');}
});
await new Promise(ok=>server.listen(0,'127.0.0.1',ok));
const base='http://127.0.0.1:'+server.address().port+prefix;
const engine=process.argv[2];assert.ok(['chromium','webkit'].includes(engine));
const results=[],diagnostics=[],errors=[];
const out='build/layout-regression-'+engine;
await mkdir(out,{recursive:true});
let browser;
async function setup(page,path){
 const response=await page.goto(base+path,{waitUntil:'load'});assert.equal(response.status(),200,path);
 await page.evaluate(()=>document.fonts.ready);
}
async function hit(locator){
 await locator.scrollIntoViewIfNeeded();
 return await locator.evaluate(e=>{
  const r=e.getBoundingClientRect();
  const x=r.left+r.width/2,y=r.top+r.height/2;
  const h=document.elementFromPoint(x,y);
  return {height:r.height,width:r.width,hit:!!h&&(e===h||e.contains(h)),element:e.id||e.className||e.tagName,cover:h?.id||h?.className||h?.tagName||''};
 });
}
async function checkTarget(locator,name,min=44){
 const sample=await hit(locator);
 results.push({name,engine,...sample});
 assert.ok(sample.height>=min-1,name+': target height '+sample.height);
 assert.ok(sample.hit,name+': covered by '+sample.cover);
}
async function setStyle(page,mode){
 await page.locator('#schola-module-style').selectOption(mode);
 await page.waitForFunction(mode=>document.documentElement.dataset.moduleStyle===mode,mode);
 await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
}
async function assertNoOverlap(page,first,second,name){
 const sample=await page.evaluate(([first,second])=>{
  const a=document.querySelector(first),b=document.querySelector(second),r=a.getBoundingClientRect(),s=b.getBoundingClientRect();
  return {overlap:Math.max(0,Math.min(r.right,s.right)-Math.max(r.left,s.left))*Math.max(0,Math.min(r.bottom,s.bottom)-Math.max(r.top,s.top)),a:r.toJSON(),b:s.toJSON()};
 },[first,second]);
 results.push({name,engine,...sample});assert.equal(sample.overlap,0,name);
}
// Diagnostic VIS-07: temporarily remove elements from the *test DOM* and
// restore them synchronously. Never hide overflow in production. Record
// even invisible, overflowing or pseudo-generated sources.
async function diagnose(page,name){
 const sample=await page.evaluate(()=>{
  const root=document.documentElement,width=innerWidth,initial=root.scrollWidth;
  const id=e=>e.id?'#'+e.id:e.tagName.toLowerCase()+'.'+[...e.classList].slice(0,2).join('.');
  const changes=[],groups=[];
  if(initial>width+2){
   const all=[...document.querySelectorAll('body *')];
   for(const e of all){
    if(e.matches('script,style,link,meta')||getComputedStyle(e).display==='none')continue;
    const before=e.getAttribute('style');
    e.style.setProperty('display','none','important');
    const without=root.scrollWidth;
    if(before===null)e.removeAttribute('style');else e.setAttribute('style',before);
    if(without<initial-2)changes.push({element:id(e),widthWithout:without,reduction:initial-without,rect:e.getBoundingClientRect().toJSON()});
   }
   for(const selector of ['.visually-hidden','.skip','canvas','svg','select','input','[data-schola-optics-canvas]','.schola-navigation','header','main','::before,::after']){
    const style=document.createElement('style');style.textContent=selector.includes('::')?'*::before,*::after{content:none!important}':selector+'{display:none!important}';document.head.append(style);
    groups.push({selector,widthWithout:root.scrollWidth});style.remove();
   }
   const overflow=all.filter(e=>e.scrollWidth>e.clientWidth+3&&e.clientWidth>0).map(e=>({element:id(e),client:e.clientWidth,scroll:e.scrollWidth,overflow:getComputedStyle(e).overflowX,rect:e.getBoundingClientRect().toJSON()})).slice(0,30);
   return {width,initial,changes:changes.slice(0,30),groups,overflow};
  }
  return {width,initial,changes,groups};
 });
 diagnostics.push({name,engine,...sample});console.log('VIS07 '+JSON.stringify({name,...sample}));
 return sample;
}
try{
 browser=await ({chromium,webkit}[engine]).launch({headless:true});
 for(const [width,height] of [[320,844],[390,844],[820,1180],[1180,820],[1280,900]]){
  const context=await browser.newContext({viewport:{width,height},hasTouch:true,locale:'es-ES',reducedMotion:'reduce',serviceWorkers:'block'});
  try{
   // External services disabled; no credentials, writes, or real data.
   await context.route('**/*',r=>new URL(r.request().url()).origin===new URL(base).origin?r.continue():r.abort());
   const page=await context.newPage();
   page.on('pageerror',e=>errors.push(String(e.message)));
   await setup(page,'apps/gramatica/val/index.html');
   await page.locator('a.val-error-report').waitFor();
   for(const mode of ['classic','glass']){
    await setStyle(page,mode);
    if(width<=480){
     assert.equal(await page.locator('a.val-error-report').evaluate(e=>getComputedStyle(e).position),'static');
     await assertNoOverlap(page,'#home-year','a.val-error-report','val-report '+width+' '+mode);
     const course=await hit(page.locator('#home-year'));assert.ok(course.hit,'course picker obstructed');
     await checkTarget(page.locator('a.val-error-report'),'val report '+width+' '+mode);
    }else{
     assert.equal(await page.locator('a.val-error-report').evaluate(e=>getComputedStyle(e).position),'fixed','desktop placement changed');
    }
   }
   await setup(page,'apps/vocabulario/index.html?subject=lat1');
   await page.locator('#all').waitFor();
   for(const mode of ['classic','glass']){
    await setStyle(page,mode);
    for(const selector of ['#all','#none']){
     await checkTarget(page.locator(selector),'Vocabula '+selector+' '+width+' '+mode);
    }
    const retry=page.locator('#retry-cloud');
    if(await retry.isVisible())await checkTarget(retry,'Vocabula retry '+width+' '+mode);
    for(const summary of await page.locator('details.help > summary').all()){
     if(!await summary.isVisible())continue;
     await checkTarget(summary,'Vocabula help '+width+' '+mode);
     const before=await summary.evaluate(e=>e.parentElement.open);
     await summary.click();
     assert.notEqual(await summary.evaluate(e=>e.parentElement.open),before,'native disclosure did not toggle');
     await summary.click();
    }
   }
   await setup(page,'apps/evolucion-fonetica/index.html');
   const rules=page.locator('.rule-reference > summary').first();
   await rules.waitFor({timeout:15000});
   for(const mode of ['classic','glass']){
    await setStyle(page,mode);
    await checkTarget(rules,'Evolutio rules '+width+' '+mode);
   }
   await setup(page,'apps/etymologicon/practicar.html');
   await page.waitForFunction(()=>!document.querySelector('#etymon-select').disabled);
   const prefs=page.locator('details.preferences > summary');
   for(const mode of ['classic','glass']){
    await setStyle(page,mode);
    if(!await prefs.evaluate(e=>e.parentElement.open))await prefs.click();
    await checkTarget(page.locator('.install-help > summary'),'Etymologicon install '+width+' '+mode);
    await assertNoOverlap(page,'#theme-select','#etymon-select','Etymologicon open preferences '+width+' '+mode);
    const themeHit=await hit(page.locator('#theme-select'));assert.ok(themeHit.hit,'theme picker obstructed');
    await prefs.click();
    const etymonHit=await hit(page.locator('#etymon-select'));
    results.push({name:'Etymologicon closed preferences '+width+' '+mode,...etymonHit});assert.ok(etymonHit.hit,'closed preferences obstruct etymon');
   }
   for(const subject of ['lat1','lat2']){
    await setup(page,'apps/modificacion-preverbial/index.html?subject='+subject);
    await page.locator('#practice').waitFor();
    for(const mode of ['classic','glass']){
     await setStyle(page,mode);
     const label='preverbial '+subject+' '+width+' '+mode;
     const sample=await diagnose(page,label);
     assert.ok(sample.initial<=sample.width+2,'VIS-07: viewport '+sample.width+', document '+sample.initial);
     const round=page.locator('#round');
     const readOptions=()=>round.locator('option:not([disabled]):not([hidden])').evaluateAll(options=>options.map(option=>({value:option.value,label:option.textContent})));
     const original=await readOptions();
     const chosen=original.reduce((longest,option)=>option.label.length>(longest?.label.length||0)?option:longest,null);
     assert.ok(chosen,'exercise list is empty');
     await round.selectOption(chosen.value);
     await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
     assert.equal(await round.inputValue(),chosen.value,'native selection must retain the entire value');
     assert.deepEqual(await readOptions(),original,'option labels or values changed');
     const longest=await diagnose(page,label+' longest exercise');
     assert.ok(longest.initial<=longest.width+2,'VIS-07: longest option exceeds viewport');
     const target=await hit(round);
     assert.ok(target.hit,'exercise selector obstructed');
     await round.focus();
     const focus=await round.evaluate(e=>{const s=getComputedStyle(e);return {active:document.activeElement===e,offset:parseFloat(s.outlineOffset)}});
     assert.ok(focus.active,'exercise selector cannot receive focus');
     await round.blur();
    }
   }
  }finally{await context.close();}
 }
}finally{
 await browser?.close();
 server.closeAllConnections();await new Promise(done=>server.close(done));
 await writeFile(join(out,'touch-and-diagnostics.json'),JSON.stringify({engine,results,diagnostics,errors},null,2)+'\n');
 console.log('TOUCH '+JSON.stringify({engine,checks:results.length,diagnostics:diagnostics.map(d=>({name:d.name,width:d.width,initial:d.initial})),errors}));
}
assert.deepEqual(errors,[],'JS errors during focused controls audit');
