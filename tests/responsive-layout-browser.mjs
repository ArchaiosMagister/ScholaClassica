import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {readFile,stat,mkdir,writeFile} from 'node:fs/promises';
import {resolve,join,extname,sep} from 'node:path';
import {chromium,webkit} from 'playwright';
const dist=resolve(import.meta.dirname,'../dist'),prefix='/ScholaClassica/';
const mime={'.html':'text/html; charset=utf-8','.css':'text/css; charset=utf-8','.js':'text/javascript; charset=utf-8','.mjs':'text/javascript; charset=utf-8','.json':'application/json','.svg':'image/svg+xml','.png':'image/png','.woff2':'font/woff2','.webmanifest':'application/manifest+json'};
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
const dims=[[320,844],[390,844],[820,1180],[1180,820],[1280,900]];
const pages=[
 ['morph-gr1','apps/morfologia/index.html?subject=gr1','morph','griego'],
 ['morph-lat4','apps/morfologia/index.html?subject=lat4','morph','latin4'],
 ['morph-lat1','apps/morfologia/index.html?subject=lat1','morph','latin'],
 ['morph-lat2','apps/morfologia/index.html?subject=lat2','morph','latin2'],
 ['appendix-es','apps/gramatica/index.html','home'],
 ['appendix-val','apps/gramatica/val/index.html','home'],
 ['appendix-lat1','apps/gramatica/curso.html?lengua=latin&curso=1&unidad=1','course'],
 ['appendix-gr1','apps/gramatica/curso.html?lengua=griego&curso=1&unidad=1','course'],
 ['appendix-val-lat4','apps/gramatica/val/curso.html?lengua=latin&curso=4&unidad=1','course']
];
const engine=process.argv[2];assert.ok(['chromium','webkit'].includes(engine));
const results=[],failures=[];
const output='build/layout-regression-'+engine;
await mkdir(output,{recursive:true});
let browser;
try{
 browser=await ({chromium,webkit}[engine]).launch({headless:true});
 for(const [name,path,kind,subject] of pages){
  const context=await browser.newContext({viewport:{width:320,height:844},hasTouch:true,locale:'es-ES',reducedMotion:'reduce',serviceWorkers:'block'});
  try{
   await context.route('**/*',r=>new URL(r.request().url()).origin===new URL(base).origin?r.continue():r.abort());
   const page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
   const response=await page.goto(base+path,{waitUntil:'load'});assert.equal(response.status(),200,name);
   if(kind==='morph'){
    await page.waitForFunction(()=>!document.querySelector('#start').disabled&&document.querySelector('#unit').options.length>0);
    assert.equal(await page.locator('#subject').inputValue(),subject,name+': wrong course');
   }
   if(kind==='course')await page.waitForFunction(()=>document.querySelectorAll('#unit-buttons button').length>0);
   await page.evaluate(()=>document.fonts.ready);
   const theme=page.locator(kind==='morph'?'#schola-theme':'#theme-mode');
   const style=page.locator('#schola-module-style');
   for(const [width,height] of dims){
    await page.setViewportSize({width,height});
    for(const mode of ['classic','glass']){
     await style.selectOption(mode);
     await page.waitForFunction(mode=>document.documentElement.dataset.moduleStyle===mode,mode);
     for(const shade of ['light','dark','oled']){
      await theme.selectOption(shade);
      await page.waitForFunction(shade=>document.documentElement.dataset.theme===shade,shade);
      await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
      const measurements=await page.evaluate(kind=>{
       const bounds=e=>{const r=e.getBoundingClientRect();return {left:r.left,right:r.right,top:r.top,bottom:r.bottom,width:r.width,height:r.height};};
       const show=e=>!!e&&e.getClientRects().length&&getComputedStyle(e).visibility==='visible'&&!e.closest('[hidden]');
       const list=kind==='morph'?[...document.querySelectorAll('.fields select')].filter(show):[...document.querySelectorAll('header > .brand,header > nav,header > .theme-picker,header > .language-picker')].filter(show);
       const rects=list.map(e=>({label:e.id||e.className||e.tagName,...bounds(e)}));
       const issues=[];
       const outside=(r,l=0,x=innerWidth)=>r.left<l-2||r.right>x+2;
       if(document.documentElement.scrollWidth>innerWidth+2)issues.push('page overflow '+document.documentElement.scrollWidth+' / '+innerWidth);
       for(const [i,r] of rects.entries()){
        if(outside(r))issues.push(r.label+' outside viewport');
        if(kind==='morph'){
         const owner=bounds(list[i].closest('label'));
         const grid=bounds(list[i].closest('.fields'));
         if(outside(r,owner.left,owner.right)||outside(r,grid.left,grid.right))issues.push(r.label+' outside its cell');
        }
        for(const q of rects.slice(i+1)){
         if(Math.min(r.right,q.right)-Math.max(r.left,q.left)>2&&Math.min(r.bottom,q.bottom)-Math.max(r.top,q.top)>2)issues.push(r.label+' overlaps '+q.label);
        }
       }
       if(kind==='home'){
        const cards=[...document.querySelectorAll('main .section .two a.path')];
        if(cards.length!==4)issues.push('expected four grammar cards; got '+cards.length);
        for(const card of cards){const r=bounds(card);if(outside(r))issues.push(card.getAttribute('href')+' outside viewport');}
       }
       return {issues,rects,scrollWidth:document.documentElement.scrollWidth,innerWidth};
      },kind);
      const entry={name,engine,width,height,mode,shade,...measurements};
      results.push(entry);
      if(measurements.issues.length){
       failures.push(entry);console.error('FAIL '+JSON.stringify(entry));
       if(failures.length<=20)await page.screenshot({path:join(output,name+'-'+width+'-'+mode+'-'+shade+'.png'),animations:'disabled'}).catch(()=>{});
      }
     }
    }
   }
   assert.deepEqual(errors,[],name+': JS errors');
   console.log('Checked '+name+' across five viewports, three themes and two styles');
  }finally{await context.close();}
 }
}finally{
 await browser?.close();
 server.closeAllConnections();await new Promise(done=>server.close(done));
 await writeFile(join(output,'measurements.json'),JSON.stringify({engine,results,failures},null,2)+'\n');
 console.log('RESPONSIVE '+JSON.stringify({engine,states:results.length,failures:failures.length}));
}
assert.equal(results.length,pages.length*dims.length*2*3,'incomplete matrix');
assert.equal(failures.length,0,'Responsive regression detected; see measurements');
