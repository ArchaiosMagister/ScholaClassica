import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {readFile,mkdir,stat} from 'node:fs/promises';
import {resolve,extname,sep} from 'node:path';
import {createHash} from 'node:crypto';
import {chromium,webkit} from 'playwright';
const root=resolve('dist'),prefix='/ScholaClassica/',out='glass-close-captures';
await mkdir(out,{recursive:true});
const mime={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.mjs':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.json':'application/json','.webmanifest':'application/manifest+json','.svg':'image/svg+xml','.webp':'image/webp','.png':'image/png','.woff2':'font/woff2'};
const server=createServer(async(req,res)=>{
 try{
  const path=new URL(req.url,'http://localhost').pathname;
  if(!path.startsWith(prefix))throw Error('wrong prefix');
  const relative=decodeURIComponent(path.slice(prefix.length));
  const file=resolve(root,relative+(path.endsWith('/')?'index.html':''));
  if(!file.startsWith(root+sep)||!(await stat(file)).isFile())throw Error('invalid path');
  res.setHeader('content-type',mime[extname(file)]||'application/octet-stream');res.writeHead(200);res.end(await readFile(file));
 }catch{res.writeHead(404);res.end('Not found');}
});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const base='http://127.0.0.1:'+server.address().port+prefix;
try{
 for(const [name,api] of Object.entries({chromium,webkit})){
  const browser=await api.launch({headless:true,...(name==='chromium'?{args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']}: {})});
  try{
   for(const [width,height] of [[1280,900],[820,1180],[1180,820],[390,844],[320,844]]){
    const context=await browser.newContext({viewport:{width,height},deviceScaleFactor:1,hasTouch:true,locale:'es-ES'});
    try{
     await context.addInitScript(()=>{const original=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(type,...args){return /^(webgl|experimental-webgl)/.test(type)?null:original.call(this,type,...args);};});
     const page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
     await page.goto(base,{waitUntil:'load'});
     await page.locator('#portal-style').selectOption('glass');
     await page.waitForFunction(()=>document.documentElement.dataset.portalOptics==='fallback');
     await page.evaluate(()=>document.fonts.ready);
     for(const theme of ['light','dark','oled']){
      await page.locator('#portal-theme').selectOption(theme);
      await page.waitForFunction(theme=>document.documentElement.dataset.theme===theme,theme);
      const card=page.locator('.resource-links > a[href="#palabra-del-dia"]');
      await card.scrollIntoViewIfNeeded();
      await card.blur();
      await page.mouse.move(1,1);
      await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
      const sample=await card.evaluate(n=>{
       const r=n.getBoundingClientRect(),s=getComputedStyle(n),label=n.querySelector('strong');
       const state=()=>{const q=n.getBoundingClientRect(),l=label.getBoundingClientRect(),p=getComputedStyle(n);return {box:[q.x,q.y,q.width,q.height],label:[l.x-q.x,l.y-q.y,l.width,l.height],text:n.textContent,href:n.getAttribute('href'),fill:p.backgroundColor,ink:p.color,image:p.backgroundImage,shadow:p.boxShadow,transform:p.transform};};
       const before=state();
       for(const type of ['pointerdown','pointerup'])n.dispatchEvent(new PointerEvent(type,{bubbles:true,pointerType:'touch',pointerId:211,isPrimary:true,button:0,clientX:r.left+r.width/2,clientY:r.top+r.height/2}));
       const clip=n.querySelector(':scope > [data-portal-resource-clip]'),ring=clip?.firstElementChild,a=ring?.getAnimations()[0];
       if(!a)return {missing:true,before,style:document.documentElement.dataset.portalStyle,optics:document.documentElement.dataset.portalOptics,focus:document.activeElement?.tagName};
       a.pause();a.currentTime=55;
       const hit=document.elementFromPoint(r.left+r.width/2,r.top+r.height/2);
       return {before,after:state(),duration:a.effect.getTiming().duration,opacity:Number(getComputedStyle(ring).opacity),inert:clip.inert,pointer:getComputedStyle(clip).pointerEvents,hit:n.contains(hit)&&!hit?.closest('[data-portal-resource-clip]'),overflow:document.documentElement.scrollWidth>innerWidth};
      });
      assert.ok(!sample.missing,JSON.stringify(sample));assert.deepEqual(sample.before,sample.after);assert.equal(sample.duration,160);assert.ok(sample.opacity>.2);assert.equal(sample.inert,true);assert.equal(sample.pointer,'none');assert.equal(sample.hit,true);assert.equal(sample.overflow,false);
      await page.screenshot({path:out+'/'+name+'-'+width+'x'+height+'-'+theme+'.png',animations:'allow'});
      await card.evaluate(n=>n.querySelector('[data-portal-resource-ring]')?.getAnimations()[0]?.play());
      await page.waitForFunction(()=>!document.querySelector('[data-portal-resource-clip],[data-portal-resource-static]'));
      console.log(name,width,height,theme,'OK');
     }
     await page.emulateMedia({reducedMotion:'reduce'});
     await page.waitForFunction(()=>!document.querySelector('[data-portal-resource-clip],[data-portal-resource-static]'));
     const reduced=await page.locator('.resource-links > a[href="#palabra-del-dia"]').evaluate(n=>{const r=n.getBoundingClientRect();for(const type of ['pointerdown','pointerup'])n.dispatchEvent(new PointerEvent(type,{bubbles:true,pointerType:'touch',pointerId:212,isPrimary:true,button:0,clientX:r.left+r.width/2,clientY:r.top+r.height/2}));return {reduced:matchMedia('(prefers-reduced-motion:reduce)').matches,count:document.querySelectorAll('[data-portal-resource-clip]').length};});
     assert.deepEqual(reduced,{reduced:true,count:0});
     assert.deepEqual(errors,[]);
    }finally{await context.close();}
   }
  }finally{await browser.close();}
 }
}finally{server.closeAllConnections();await new Promise(r=>server.close(r));}
