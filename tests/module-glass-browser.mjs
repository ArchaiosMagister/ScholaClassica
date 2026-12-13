import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {readFile,stat,mkdir} from 'node:fs/promises';
import {resolve,extname,sep} from 'node:path';
import {chromium,webkit} from 'playwright';
const root=resolve(import.meta.dirname,'../dist'),prefix='/ScholaClassica/';
const types={'.html':'text/html','.js':'text/javascript','.mjs':'text/javascript','.css':'text/css','.json':'application/json','.svg':'image/svg+xml','.png':'image/png','.webp':'image/webp','.webmanifest':'application/manifest+json'};
const server=createServer(async(req,res)=>{
  try{
    const path=new URL(req.url,'http://localhost').pathname;
    if(!path.startsWith(prefix))throw Error('outside');
    const file=resolve(root,decodeURIComponent(path.slice(prefix.length))+(path.endsWith('/')?'index.html':''));
    if(!file.startsWith(root+sep)||!(await stat(file)).isFile())throw Error('not found');
    res.writeHead(200,{'Content-Type':types[extname(file)]||'application/octet-stream','Cache-Control':'no-store'});
    res.end(await readFile(file));
  }catch{res.writeHead(404);res.end('Not found');}
});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const origin='http://127.0.0.1:'+server.address().port,base=origin+prefix;
const screenshots=process.env.SCHOLA_GLASS_SCREENSHOTS==='1';
if(screenshots)await mkdir('glass-module-screenshots',{recursive:true});
const routes=[
  'etymologicon/index.html','gramatica/val/curso.html?lengua=griego&curso=1&unidad=5',
  'vocabulario/index.html','evolucion-fonetica/index.html','repaso-gramatica/index.html',
  'morfologia/index.html','modificacion-preverbial/index.html','latinismos/index.html'
];
try{
 for(const [name,type] of [['chromium',chromium],['webkit',webkit]]){
  const browser=await type.launch({headless:true,...(name==='chromium'?{args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']}: {})});
  try{
   // Functional/optical interactions have no live teacher backend. Block
   // service workers in this context so a previously installed worker cannot
   // bypass interception. The separate offline test below uses a real worker.
   const context=await browser.newContext({viewport:{width:834,height:1194},hasTouch:true,deviceScaleFactor:1,serviceWorkers:'block'});
   await context.route('**/*',async route=>{
     const url=new URL(route.request().url());
     if(url.origin===origin)return route.continue();
     if(url.pathname.endsWith('/functions/v1/vocabulary')){
       const headers={'access-control-allow-origin':'*','access-control-allow-methods':'POST, OPTIONS','access-control-allow-headers':'content-type, authorization, apikey, x-client-info'};
       if(route.request().method()==='OPTIONS')return route.fulfill({status:204,headers});
       const payload=route.request().postDataJSON();
       assert.equal(payload.action,'public_words','No real teacher data or report submission in optics audit');
       return route.fulfill({status:200,contentType:'application/json',headers,body:JSON.stringify({words:[]})});
     }
     return route.abort();
   });
   const page=await context.newPage(),errors=[];
   page.on('pageerror',error=>errors.push(error.message));
   const picker=page.locator('#schola-module-style');
   await page.goto(base+'apps/'+routes[0]);
   await page.waitForFunction(()=>document.documentElement.dataset.moduleStyleChoice==='classic');
   await page.evaluate(()=>localStorage.setItem('module-glass-progress-sentinel','unchanged'));
   // Record the authored nav ink and fill in Classic, then prove Glass
   // never clears them. The real shader must still produce nonzero pixels.
   const navState=()=>page.locator('.site-header :is(.header-link,.header-update)').evaluateAll(nodes=>nodes.map(n=>({color:getComputedStyle(n).color,background:getComputedStyle(n).backgroundColor})));
   const originalNav=await navState();
   // Inspect only the two actual public navigation links. Their text,
   // href, dimensions and transform must remain native during the rim.
   await page.mouse.move(1,1);
   const cardGeometry=()=>page.locator('a.home-choice').evaluateAll(nodes=>nodes.map(n=>{
     const r=n.getBoundingClientRect(),t=n.querySelector('.home-choice-title').getBoundingClientRect();
     return {href:n.getAttribute('href'),w:r.width,h:r.height,titleX:t.x-r.x,titleY:t.y-r.y,titleW:t.width,titleH:t.height,transform:getComputedStyle(n).transform,opacity:getComputedStyle(n).opacity};
   }));
   const originalCards=await cardGeometry();
   await page.evaluate(()=>{
     const cards=[...document.querySelectorAll('a.home-choice')],seen=new WeakSet();window.__cardContourAudit=[];
     const read=()=>{
       for(const card of cards){
         const clip=card.querySelector(':scope > [data-schola-card-arrival-clip]'),ring=clip?.firstElementChild,a=ring?.getAnimations()[0];
         if(!a||seen.has(a))continue;
         seen.add(a);a.pause();a.currentTime=Number(a.effect.getTiming().delay)+180;
         const r=card.getBoundingClientRect(),t=card.querySelector('.home-choice-title').getBoundingClientRect(),s=getComputedStyle(card);
         window.__cardContourAudit.push({href:card.getAttribute('href'),w:r.width,h:r.height,titleX:t.x-r.x,titleY:t.y-r.y,titleW:t.width,titleH:t.height,transform:s.transform,opacity:s.opacity,delay:a.effect.getTiming().delay,duration:a.effect.getTiming().duration,clip:clip.inert&&clip.getAttribute('aria-hidden')==='true'&&getComputedStyle(clip).pointerEvents==='none'&&getComputedStyle(clip).contain.includes('paint'),ringOpacity:Number(getComputedStyle(ring).opacity),ringTransform:getComputedStyle(ring).transform,hostAnimations:card.getAnimations().filter(animation=>animation.effect?.getKeyframes().some(frame=>['transform','translate','scale','opacity'].some(key=>key in frame))).length});
       }
     };
     const observer=new MutationObserver(read);for(const card of cards)observer.observe(card,{childList:true});
     window.__stopCardContourAudit=()=>observer.disconnect();
   });
   await picker.selectOption('glass');
   await page.waitForFunction(()=>window.__cardContourAudit.length===2);
   const arrivals=await page.evaluate(()=>window.__cardContourAudit);
   assert.deepEqual(arrivals.map(x=>x.delay).sort((a,b)=>a-b),[0,55]);
   for(const arrival of arrivals){
     const {delay,duration,clip,ringOpacity,ringTransform,hostAnimations,...geometry}=arrival;
     const original=originalCards.find(x=>x.href===geometry.href);
     assert.equal(duration,520);assert.ok(clip&&ringOpacity>.1&&ringTransform!=='none'&&hostAnimations===0,JSON.stringify(arrival));
     assert.equal(geometry.transform,original.transform);assert.equal(geometry.opacity,original.opacity);
     for(const key of ['w','h','titleX','titleY','titleW','titleH'])assert.ok(Math.abs(geometry[key]-original[key])<.75,key+' '+JSON.stringify({geometry,original}));
   }
   await page.evaluate(()=>{
     window.__stopCardContourAudit();delete window.__stopCardContourAudit;delete window.__cardContourAudit;
     for(const ring of document.querySelectorAll('[data-schola-card-arrival-ring]'))ring.getAnimations()[0]?.play();
   });
   await page.waitForFunction(()=>!document.querySelector('[data-schola-card-arrival-clip],[data-schola-card-arrival-static]'));
   const verify=async(route)=>{
     await page.waitForFunction(()=>document.documentElement.dataset.moduleStyle==='glass'&&document.querySelector('.schola-back[data-schola-module-glass]'));
     await page.waitForFunction(()=>['webgl','fallback'].includes(document.documentElement.dataset.moduleOptics)&&[...document.querySelectorAll('[data-schola-optical-theme]')].every(node=>node.dataset.scholaOpticalTheme===(document.documentElement.dataset.theme||'light')));
     const result=await page.evaluate(()=>{
       const hosts=[...document.querySelectorAll('[data-schola-optics-host]')],nav=document.querySelector('.schola-navigation').getBoundingClientRect();
       return {count:hosts.length,cards:hosts.filter(x=>x.dataset.scholaModuleGlass==='card').length,invalid:hosts.some(x=>x.matches('input,select,textarea,table,details,summary')||x.querySelector('input,textarea,select,table,[contenteditable="true"]')),navFits:nav.left>=-1&&nav.right<=innerWidth+1};
     });
     assert(result.count<=6&&result.cards<=2&&!result.invalid&&result.navFits,name+' '+route+' '+JSON.stringify(result));
     assert.equal(await page.evaluate(()=>localStorage.getItem('module-glass-progress-sentinel')),'unchanged');
   };
   // The eight modules share this native select, but local styles can
   // override its font or flex sizing. Measure the longest real option
   // using the computed font, not a hard-coded label width or glyph count.
   const auditStylePicker=async(route)=>{
     const measure=async(selector,container,optionCount)=>{
       await page.waitForFunction(selector=>document.querySelector(selector)?.dataset.scholaModuleUi==='field',selector);
       const fit=await page.locator(selector).evaluate((n,container)=>{
       const s=getComputedStyle(n),r=n.getBoundingClientRect(),nav=n.closest(container).getBoundingClientRect();
       const probe=document.createElement('span');
       Object.assign(probe.style,{position:'fixed',visibility:'hidden',pointerEvents:'none',whiteSpace:'nowrap',fontFamily:s.fontFamily,fontSize:s.fontSize,fontWeight:s.fontWeight,fontStyle:s.fontStyle,fontStretch:s.fontStretch,letterSpacing:s.letterSpacing,textTransform:s.textTransform,fontVariant:s.fontVariant});
       document.body.append(probe);
       let longest=0;
       try{for(const option of n.options){probe.textContent=option.textContent;longest=Math.max(longest,probe.getBoundingClientRect().width);}}finally{probe.remove();}
       const start=parseFloat(s.paddingInlineStart),end=parseFloat(s.paddingInlineEnd),content=n.clientWidth-start-end;
       const legacy=n.parentElement.matches('.theme-choice')?getComputedStyle(n.parentElement,'::after').content:'none';
       return {native:n instanceof HTMLSelectElement,appearance:s.appearance,arrow:s.backgroundImage,legacy,padding:end,content,longest,gap:content-longest,width:r.width,navFits:r.left>=nav.left-1&&r.right<=nav.right+1&&r.left>=0&&r.right<=innerWidth+1,viewport:innerWidth,optionCount:n.options.length,value:n.value};
       },container);
       assert.ok(fit.native&&fit.optionCount===optionCount&&fit.appearance==='none'&&fit.arrow.includes('linear-gradient')&&fit.padding>=30&&fit.gap>=3&&fit.navFits&&fit.legacy==='none',name+' '+route+' '+selector+' '+JSON.stringify(fit));
     };
     await measure('#schola-module-style','.schola-navigation',3);
     // These two modules have a distinct four-option theme select and the
     // old arrow on its parent. Inspect the real field, not Estilo again.
     if(route.startsWith('latinismos/')||route.startsWith('modificacion-preverbial/')){
       await measure('#portal-theme','.site-head .head-inner',4);
     }
   };
   const capture=async(route,size)=>{
     if(!screenshots)return;
     // Both browsers capture the actual published module build, not a demo.
     await page.screenshot({path:'glass-module-screenshots/'+name+'-'+route.split('/')[0]+'-'+size+'.png',animations:'disabled'});
   };
   await verify(routes[0]);
   assert.deepEqual(await navState(),originalNav,name+' navigation ink/fill');
   assert.equal(await page.locator('.home-choice[data-schola-module-glass="card"]').count(),2);
   const auditCardLight=async(card,label)=>{
     await card.scrollIntoViewIfNeeded();
     await page.mouse.move(1,1);
     await page.waitForFunction(()=>!document.querySelector('[data-schola-card-arrival-clip]'));
     const state=()=>card.evaluate(n=>{
       const r=n.getBoundingClientRect(),t=n.querySelector('strong,.home-choice-title').getBoundingClientRect(),s=getComputedStyle(n);
       return {rect:[r.x,r.y,r.width,r.height],label:[t.x-r.x,t.y-r.y,t.width,t.height],light:[parseFloat(n.style.getPropertyValue('--schola-card-light-x')),parseFloat(n.style.getPropertyValue('--schola-card-light-y'))],transform:s.transform,scale:s.scale,opacity:s.opacity,shadow:s.boxShadow,marked:n.hasAttribute('data-schola-card-command'),glint:n.hasAttribute('data-schola-card-glint')};
     });
     const before=await state(),[x,y,w,h]=before.rect;
     assert.ok(before.marked&&!before.glint&&w>40&&h>40,JSON.stringify(before));
     await page.mouse.move(x+8,y+8);
     await card.evaluate(n=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r()))));
     await page.waitForFunction(()=>document.querySelector('[data-schola-card-glint]')&&parseFloat(document.querySelector('[data-schola-card-glint]').style.getPropertyValue('--schola-card-light-x'))>2);
     const settledLight=()=>page.waitForFunction(()=>{
       const n=document.querySelector('[data-schola-card-glint]');
       if(!n)return false;
       const first=getComputedStyle(n).boxShadow.replace(/^rgba?\([^)]*\)\s*/,'').replace(/\s*rgba?\([^)]*\)/g,'').split(',')[0];
       const v=[...first.matchAll(/(-?\d+(?:\.\d+)?)px/g)].map(m=>Number(m[1]));
       return v.length>=4&&Math.abs(v[0]-parseFloat(n.style.getPropertyValue('--schola-card-light-x')))<.35&&Math.abs(v[1]-parseFloat(n.style.getPropertyValue('--schola-card-light-y')))<.35;
     });
     await settledLight();
     const left=await state();
     await page.mouse.move(x+w-8,y+h-8);
     await page.waitForFunction(()=>document.querySelector('[data-schola-card-glint]')&&parseFloat(document.querySelector('[data-schola-card-glint]').style.getPropertyValue('--schola-card-light-x'))<-2);
     await settledLight();
     const right=await state();
     assert.notEqual(left.shadow,right.shadow,'Painted reflections must follow both corners');
     if(screenshots)await page.screenshot({path:'glass-module-screenshots/'+name+'-'+label+'-card-light.png',animations:'disabled'});
     assert.ok(left.glint&&right.glint&&left.light[0]>2&&right.light[0]<-2&&left.light[1]>1&&right.light[1]<-1,JSON.stringify({left,right}));
     for(const current of [left,right]){
       assert.equal(current.transform,'none');assert.equal(current.scale,'none');assert.equal(current.opacity,before.opacity);
       assert.ok(current.shadow.includes('inset'));
       for(const key of ['rect','label'])assert.ok(current[key].every((v,i)=>Math.abs(v-before[key][i])<.75),key+' '+JSON.stringify({current,before}));
     }
     await page.mouse.move(1,1);
     await page.waitForFunction(()=>!document.querySelector('[data-schola-card-glint]'));
     assert.ok((await state()).light.every(Number.isNaN));
   };
   await auditCardLight(page.locator('a.home-choice').first(),'etymologicon');
   if(name==='chromium'){
     await page.waitForFunction(()=>document.documentElement.dataset.moduleOptics==='webgl',null,{timeout:15000});
     await page.waitForFunction(()=>[...document.querySelectorAll('[data-schola-optics-canvas]')].some(c=>{
       if(c.width<2||c.height<2)return false;const ctx=c.getContext('2d');const d=ctx.getImageData(0,0,c.width,c.height).data;
       for(let i=3;i<d.length;i+=4)if(d[i]>16)return true;return false;
     }),null,{timeout:15000});
   }
   // Simulate only the transient CSS theme attribute in the test. The
   // registered canvas must be hidden before any observer/frame executes.
   const themeGuard=await page.evaluate(()=>{
     const canvas=document.querySelector('[data-schola-optical-theme] > [data-schola-optics-canvas]');
     if(!canvas)return null;
     const root=document.documentElement,previous=root.getAttribute('data-theme');
     const own=canvas.parentElement.dataset.scholaOpticalTheme;
     try{
       return ['light','dark','oled'].filter(value=>value!==own).every(value=>{
         root.dataset.theme=value;return getComputedStyle(canvas).visibility==='hidden';
       });
     }finally{if(previous===null)root.removeAttribute('data-theme');else root.setAttribute('data-theme',previous);}
   });
   if(name==='chromium')assert.equal(themeGuard,true);
   else if(themeGuard!==null)assert.equal(themeGuard,true);
   await capture(routes[0],'ipad');
   await page.waitForFunction(()=>document.querySelector('.header-nav')?.hasAttribute('data-schola-module-rim'));
   await page.setViewportSize({width:390,height:844});await verify(routes[0]);
   await capture(routes[0],'iphone');
   // Raster-level contrast check on the light header buttons that showed
   // missing labels in the Chromium tablet captures. DOM text and computed
   // color alone do not prove that the browser actually paints the ink.
   const auditHeaderInk=async(route)=>{
     const selector=route.startsWith('evolucion-fonetica/')?'#refresh-app':route.startsWith('repaso-gramatica/')?'#open-report':route.startsWith('modificacion-preverbial/')?'.preverbial-modes>a:not([aria-current])':'';
     if(!selector)return;
     const button=page.locator(selector);
     await page.waitForFunction(s=>{const n=document.querySelector(s);return n?.hasAttribute('data-schola-module-finish')&&!n.querySelector('[data-schola-optics-canvas]');},selector);
     const state=await button.evaluate(n=>({label:n.textContent.trim(),ink:getComputedStyle(n).color,fill:getComputedStyle(n).backgroundColor,canvas:!!n.querySelector('canvas'),disabled:n.disabled}));
     assert.ok(state.label&&!state.canvas&&!state.disabled,name+' '+route+' '+JSON.stringify(state));
     if(route.startsWith('modificacion-preverbial/'))assert.equal(state.label,route.endsWith('estudio.html')?'Practicar':'Estudiar');
     const screenshot=await button.screenshot({animations:'disabled'});
     const glyphs=await page.evaluate(async encoded=>{
       const bytes=Uint8Array.from(atob(encoded),c=>c.charCodeAt(0));
       const image=await createImageBitmap(new Blob([bytes],{type:'image/png'}));
       const canvas=document.createElement('canvas');canvas.width=image.width;canvas.height=image.height;
       const ctx=canvas.getContext('2d');ctx.drawImage(image,0,0);image.close();
       const {width:w,height:h}=canvas,pixels=ctx.getImageData(0,0,w,h).data;
       let dark=0,samples=0;
       for(let y=Math.ceil(h*.23);y<Math.floor(h*.77);y++)for(let x=Math.ceil(w*.10);x<Math.floor(w*.90);x++){
         const i=(y*w+x)*4;samples++;
         if(pixels[i+3]>240&&Math.max(pixels[i],pixels[i+1],pixels[i+2])<145)dark++;
       }
       return {dark,samples,w,h};
     },screenshot.toString('base64'));
     assert.ok(glyphs.dark>=12&&glyphs.dark/glyphs.samples>.007,name+' '+route+' native header ink '+JSON.stringify({state,glyphs}));
   };
   const checkTheme=async(route)=>{
     // Exercise the real picker, never overwrite the theme attribute directly.
     const themePicker=page.locator('select:is(#home-theme-select,#theme-mode,#theme-select,#portal-theme,#schola-theme)').first();
     assert.equal(await themePicker.count(),1,route+' theme');
     await page.setViewportSize({width:834,height:1194});
     await auditStylePicker(route+' iPad');
     for(const value of ['dark','oled']){
       if(!await themePicker.locator('option[value="'+value+'"]').count())continue;
       await themePicker.selectOption(value);
       await page.waitForFunction(value=>document.documentElement.dataset.theme===value,value);
       await verify(route+' '+value);
       if(route.startsWith('gramatica/val/')){
         const contrast=await page.locator('.val-error-report').evaluate(node=>{
           const css=getComputedStyle(node),rgb=value=>value.match(/\d+(?:\.\d+)?/g).slice(0,3).map(Number);
           const lum=values=>values.map(v=>v/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4).reduce((sum,v,i)=>sum+v*[.2126,.7152,.0722][i],0);
           const a=lum(rgb(css.color)),b=lum(rgb(css.backgroundColor));
           return {ratio:(Math.max(a,b)+.05)/(Math.min(a,b)+.05),opacity:css.opacity,href:node.getAttribute('href')};
         });
         assert.ok(contrast.ratio>=4.5&&contrast.opacity==='1'&&contrast.href.startsWith('https://github.com/'),name+' Appendix '+value+' '+JSON.stringify(contrast));
       }
       assert.equal(await page.locator('#schola-module-style').inputValue(),'glass');
       await capture(route,route.endsWith('modificacion-preverbial/estudio.html')?'study-ipad-'+value:'ipad-'+value);
     }
     await themePicker.selectOption('light');
     await page.waitForFunction(()=>document.documentElement.dataset.theme==='light');
     await verify(route+' light');
     await auditHeaderInk(route);
     for(const width of [390,320]){
       await page.setViewportSize({width,height:844});
       await auditStylePicker(route+' '+width);
     }
     await page.setViewportSize({width:390,height:844});
   };
   await checkTheme(routes[0]);
   for(const route of routes.slice(1)){
     await page.goto(base+'apps/'+route,{waitUntil:'domcontentloaded'});
     assert.equal(await picker.inputValue(),'glass',route);
     await verify(route);
     if(route.startsWith('vocabulario/')||route.startsWith('repaso-gramatica/')||route.startsWith('latinismos/')){
       const expected=route.startsWith('repaso-gramatica/')?['errors','include-imported','include-online']:['errors'];
       for(const id of expected)await page.waitForFunction(id=>document.getElementById(id)?.dataset.scholaModuleUi==='switch',id);
       const switches=await page.locator('[data-schola-module-ui="switch"]').evaluateAll(nodes=>nodes.map(n=>n.id).sort());
       assert.deepEqual(switches,expected.sort(),name+' '+route+' binary switch allowlist');
       assert.equal(await page.locator('#units input[data-schola-module-ui="switch"]').count(),0);
     }
     if(route.startsWith('vocabulario/')||route.startsWith('repaso-gramatica/')){
       const heading=route.startsWith('vocabulario/')?'Las palabras se aprenden volviendo a ellas.':'Repasa sintaxis y conceptos de latín y griego.';
       await page.setViewportSize({width:390,height:844});
       assert.equal((await page.locator('.intro h1').innerText()).replace(/\s+/g,' ').trim(),heading,name+' título móvil '+route);
     }
     await capture(route,'iphone');
     await checkTheme(route);
     if(route.startsWith('repaso-gramatica/')){
       for(const width of [390,320]){
         await page.setViewportSize({width,height:844});
         await page.waitForFunction(()=>document.querySelector('header .topnav')?.hasAttribute('data-schola-module-rim'));
         const fit=await page.locator('header .topnav .study-tab').evaluateAll(nodes=>nodes.map(node=>{
           const box=node.getBoundingClientRect(),walker=document.createTreeWalker(node,NodeFilter.SHOW_TEXT),rects=[];
           // Only authored label glyphs; the absolute optical canvas is
           // intentionally larger than the button and isn't text.
           for(let text=walker.nextNode();text;text=walker.nextNode()){
             if(!text.textContent.trim()||text.parentElement.closest('[aria-hidden="true"],[data-schola-optics-canvas]'))continue;
             const range=document.createRange();range.selectNodeContents(text);rects.push(...range.getClientRects());
           }
           return {width:box.width,height:box.height,fit:rects.length>0&&rects.every(r=>r.left>=box.left-1&&r.right<=box.right+1&&r.top>=box.top-1&&r.bottom<=box.bottom+1)};
         }));
         assert.ok(fit.length===3&&fit.every(x=>x.fit&&x.height>=44)&&Math.max(...fit.map(x=>x.height))-Math.min(...fit.map(x=>x.height))<1,name+' '+width+' '+JSON.stringify(fit));
         // Check actual painted ring geometry, not only the target CSS variables.
         // A real inert ring can be measured in WebKit even after viewport changes.
         await page.waitForFunction(()=>{
           const nav=document.querySelector('header .topnav'),selected=nav?.querySelector('[aria-current="page"]'),ring=nav?.querySelector(':scope > [data-schola-rim-clip] > [data-schola-rim-ring]');
           if(!selected||!ring)return false;
           const a=selected.getBoundingClientRect(),b=ring.getBoundingClientRect();
           return Math.abs(a.left-b.left)<1.5&&Math.abs(a.top-b.top)<1.5&&Math.abs(a.width-b.width)<1.5&&Math.abs(a.height-b.height)<1.5;
         },null,{timeout:10000});
         assert.equal(await page.locator('header .topnav [data-schola-rim-ring]').evaluate(r=>r.parentElement.inert&&getComputedStyle(r).pointerEvents==='none'),true);
         await capture(route,'phone-'+width);
       }
       await page.setViewportSize({width:390,height:844});
     }
     if(screenshots){
       await page.setViewportSize({width:834,height:1194});await verify(route);await capture(route,'ipad');
       await page.setViewportSize({width:390,height:844});await verify(route);
     }
   }
   await page.locator('#practice-tab').click();
   await page.waitForFunction(()=>document.querySelector('#practice-tab').getAttribute('aria-pressed')==='true');
   await verify('latinismos/práctica');
   await page.setViewportSize({width:834,height:1194});
   await page.goto(base+'apps/modificacion-preverbial/estudio.html');
   await verify('modificacion-preverbial/estudio.html');
   await checkTheme('modificacion-preverbial/estudio.html');
   {
     // The link was deliberately removed from the optical allowlist after
     // a rasterized-ink regression. Audit real directional light without
     // adding a surface, changing the link or navigating away.
     const command=page.locator('.preverbial-modes>a:not([aria-current])');
     await command.scrollIntoViewIfNeeded();await page.mouse.move(1,1);
     await page.waitForFunction(()=>!document.querySelector('[data-schola-card-glint]'));
     const inspect=()=>command.evaluate(n=>{const r=n.getBoundingClientRect(),s=getComputedStyle(n),range=document.createRange();range.selectNodeContents(n);const q=range.getBoundingClientRect();return {geometry:[r.x,r.y,r.width,r.height],label:[q.x-r.x,q.y-r.y,q.width,q.height],ink:s.color,fill:s.backgroundColor,href:n.getAttribute('href'),shadow:s.boxShadow,kind:n.dataset.scholaModuleGlass,marked:n.hasAttribute('data-schola-card-command'),optics:n.hasAttribute('data-schola-optics-host')||!!n.querySelector('[data-schola-optics-canvas]')};});
     const first=await inspect();assert.equal(first.kind,'button');assert.equal(first.marked,true);assert.equal(first.optics,false);
     const pointer=(type,side,pointerType='mouse')=>command.evaluate((n,{type,side,pointerType})=>{
       const r=n.getBoundingClientRect(),ratio=side==='left'?.1:.9;
       n.dispatchEvent(new PointerEvent(type,{bubbles:true,isPrimary:true,pointerType,pointerId:19,button:0,clientX:r.left+r.width*ratio,clientY:r.top+r.height*ratio}));
     },{type,side,pointerType});
     const settled=sign=>page.waitForFunction(sign=>{
       const n=document.querySelector('.preverbial-modes>a:not([aria-current])');if(!n?.hasAttribute('data-schola-card-glint'))return false;
       const s=getComputedStyle(n).boxShadow.replace(/^rgba?\([^)]*\)\s*/,'').replace(/\s*rgba?\([^)]*\)/g,'').split(',')[0];
       const v=[...s.matchAll(/(-?\d+(?:\.\d+)?)px/g)].map(m=>Number(m[1]));
       const x=parseFloat(n.style.getPropertyValue('--schola-card-light-x')),y=parseFloat(n.style.getPropertyValue('--schola-card-light-y'));
       return x*sign>3&&y*sign>2&&v.length>=4&&Math.abs(v[0]-x)<.35&&Math.abs(v[1]-y)<.35;
     },sign);
     await pointer('pointermove','left');await settled(1);
     const left=await inspect();assert.notEqual(left.shadow,first.shadow);
     await pointer('pointermove','right');await settled(-1);
     const right=await inspect();assert.notEqual(right.shadow,left.shadow);
     for(const actual of [left,right]){
       for(const key of ['geometry','label'])assert.ok(actual[key].every((v,i)=>Math.abs(v-first[key][i])<.75),JSON.stringify({actual,first,key}));
       for(const key of ['ink','fill','href','kind','marked','optics'])assert.equal(actual[key],first[key]);
     }
     if(screenshots)await page.screenshot({path:'glass-module-screenshots/'+name+'-preverbial-command-rim.png',animations:'disabled'});
     await pointer('pointerout','right');
     await page.waitForFunction(()=>!document.querySelector('[data-schola-card-glint]'));
     await pointer('pointerdown','left','touch');
     await page.waitForFunction(()=>document.querySelector('.preverbial-modes>a:not([aria-current])').hasAttribute('data-schola-card-glint'));
     await pointer('pointercancel','left','touch');
     await page.waitForFunction(()=>!document.querySelector('[data-schola-card-glint]'));
     assert.equal(await command.getAttribute('href'),first.href);
     assert.equal(await command.locator('[data-schola-optics-canvas]').count(),0);
   }
   // Exercise the real native actions, not a mock flip or a replacement button.
   await page.setViewportSize({width:834,height:1194});
   const recordMotion=async()=>{
     await page.waitForFunction(()=>document.documentElement.dataset.moduleMotionReady==='true');
     await page.evaluate(()=>{
       window.__moduleMotions=[];
       new MutationObserver(changes=>{
         for(const change of changes){
           const node=change.target,value=node.dataset.scholaModuleMotion||node.dataset.scholaAccordionMotion;
           if(value)window.__moduleMotions.push({kind:value,id:node.id,within:node.closest('#flashcard-back,#inverse-answer,.lexicon-group,#answerarea')?.id||node.closest('.lexicon-group')?.className||''});
         }
       }).observe(document.body,{subtree:true,attributes:true,attributeFilter:['data-schola-module-motion','data-schola-accordion-motion']});
     });
   };
   await page.goto(base+'apps/etymologicon/practicar.html');
   await verify('Etymologicon tarjetas');
   await page.waitForFunction(()=>document.querySelector('#exercise-content')?.hidden===false);
   await recordMotion();
   await page.locator('#activity-type').selectOption('cards');
   await page.locator('#flashcard-reveal').click();
   await page.waitForFunction(()=>!document.querySelector('#flashcard-back').hidden);
   assert.equal(await page.locator('#flashcard-back').evaluate(node=>node.contains(document.activeElement)),true);
   await page.waitForFunction(()=>window.__moduleMotions.some(m=>m.kind==='reveal'&&m.within==='flashcard-back'));
   await page.evaluate(()=>{window.__moduleMotions.length=0;});
   await page.locator('#flashcard-forgotten').click();
   assert.match(await page.locator('#flashcard-feedback').textContent(),/marcado para repaso/);
   // Give mutation processing two paints; feedback must not replay the reveal.
   await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
   assert.equal(await page.evaluate(()=>window.__moduleMotions.some(m=>m.kind==='reveal'&&m.within==='flashcard-back')),false);
   await page.goto(base+'apps/etymologicon/estudio.html');
   await verify('Etymologicon glosario');
   await page.waitForFunction(()=>document.querySelector('#study-loading')?.hidden===true);
   await recordMotion();
   const summaryIndex=await page.locator('.lexicon-group').evaluateAll(nodes=>nodes.findIndex(node=>!node.open));
   assert.ok(summaryIndex>=0,'A collapsed native glossary group is required');
   const summary=page.locator('.lexicon-group > summary').nth(summaryIndex);
   await summary.click();
   assert.equal(await summary.evaluate(node=>node.parentElement.open),true);
   await page.waitForFunction(()=>window.__moduleMotions.some(m=>m.kind==='accordion'||m.kind==='native'));
   await summary.press('Enter');
   await page.waitForFunction(index=>!document.querySelectorAll('.lexicon-group')[index].open,summaryIndex);
   assert.equal(await summary.evaluate(node=>node.parentElement.open),false);
   // A real short, read-only explanatory tile is allowed to interpolate
   // its size. Interactive glossary groups instead retain native geometry.
   const method=page.locator('.lexicon-method'),methodSummary=method.locator(':scope > summary');
   await methodSummary.scrollIntoViewIfNeeded();
   if(await method.evaluate(n=>n.open))await methodSummary.click();
   await page.waitForFunction(()=>!document.querySelector('.lexicon-method').hasAttribute('data-schola-accordion-motion'));
   await page.evaluate(()=>{
     const details=document.querySelector('.lexicon-method');
     window.__tileAudit={native:false,fallback:false,duration:null,peak:0};
     const read=()=>{
       const a=window.__tileAudit;
       if(details.dataset.scholaAccordionMotion==='native'){
         a.native=true;a.duration=getComputedStyle(details,'::details-content').transitionDuration;
         const curve=details.style.getPropertyValue('--schola-accordion-easing');
         a.peak=Math.max(a.peak,...(curve.match(/\d+\.\d+/g)||[]).map(Number));
       }
       a.fallback||=Boolean(details.querySelector('[data-schola-module-motion="accordion"]'));
     };
     const observer=new MutationObserver(read);observer.observe(details,{subtree:true,attributes:true,attributeFilter:['data-schola-accordion-motion','data-schola-module-motion']});read();
     window.__stopTileAudit=()=>observer.disconnect();
   });
   await methodSummary.press('Enter');
   assert.equal(await method.evaluate(n=>n.open),true);
   await page.waitForFunction(()=>window.__tileAudit.native||window.__tileAudit.fallback);
   const tile=await page.evaluate(()=>({...window.__tileAudit,supports:CSS.supports('selector(details::details-content)')&&CSS.supports('interpolate-size','allow-keywords')&&CSS.supports('transition-behavior','allow-discrete')}));
   if(tile.supports){assert.equal(tile.native,true);assert.match(tile.duration,/0\.65s/);assert.ok(tile.peak>1.05&&tile.peak<=1.11);}
   else assert.equal(tile.fallback,true);
   await page.waitForFunction(()=>!document.querySelector('.lexicon-method').hasAttribute('data-schola-accordion-motion')&&!document.querySelector('.lexicon-method [data-schola-module-motion]')&&getComputedStyle(document.querySelector('.lexicon-method')).borderTopLeftRadius==='18px');
   assert.equal(await methodSummary.evaluate(n=>n===document.activeElement),true);
   await methodSummary.press('Enter');
   assert.equal(await method.evaluate(n=>n.open),false);
   await page.waitForFunction(()=>!document.querySelector('.lexicon-method').hasAttribute('data-schola-accordion-motion'));
   await page.evaluate(()=>{window.__stopTileAudit();delete window.__stopTileAudit;delete window.__tileAudit;});
   // Interactive preference disclosure: only a clipped rim moves.
   const options=page.locator('details.lexicon-options'),optionsSummary=options.locator(':scope > summary');
   if(await options.evaluate(n=>n.open))await optionsSummary.click();
   // Place the anchor fully in view, with room for its actual open panel.
   // Native keyboard focus and the layout may otherwise scroll the page.
   await optionsSummary.evaluate(n=>{n.scrollIntoView({block:'center',behavior:'instant'});n.focus({preventScroll:true});});
   await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
   await page.evaluate(()=>{
     const panel=document.querySelector('.lexicon-options .preferences-content'),field=panel.querySelector('#study-sort');
     window.__popupAudit=null;
     const box=node=>{const r=node.getBoundingClientRect();return [r.x,r.y,r.width,r.height]};
     const observer=new MutationObserver(()=>{
       const clip=panel.querySelector('[data-schola-popup-clip]'),ring=clip?.firstElementChild,a=ring?.getAnimations()[0];
       if(!a)return;
       window.__popupAudit={panel:box(panel),field:box(field),value:field.value,aria:clip.getAttribute('aria-hidden'),inert:clip.inert,pointer:getComputedStyle(clip).pointerEvents,transform:getComputedStyle(panel).transform,duration:a.effect.getTiming().duration};
     });
     observer.observe(panel,{childList:true});
     window.__stopPopupAudit=()=>observer.disconnect();
   });
   await optionsSummary.press('Enter');
   assert.equal(await options.evaluate(n=>n.open),true);
   try{await page.waitForFunction(()=>window.__popupAudit!==null);}
   catch(error){
     console.error('GlassPopover native opening',name,await options.evaluate(n=>{
       const p=n.querySelector('.preferences-content'),r=p.getBoundingClientRect(),a=n.querySelector('summary').getBoundingClientRect();
       return {open:n.open,panel:[r.x,r.y,r.width,r.height],anchor:[a.x,a.y,a.width,a.height],viewport:[innerWidth,innerHeight],active:document.activeElement?.outerHTML.slice(0,200),position:getComputedStyle(p).position,scrollTop:p.scrollTop,containedOptics:p.querySelectorAll('[data-schola-optics-host]').length,style:document.documentElement.dataset.moduleStyle,motion:matchMedia('(prefers-reduced-motion: reduce)').matches};
     }));throw error;
   }
   const state=await page.evaluate(()=>window.__popupAudit);
   assert.equal(state.duration,650);
   assert.equal(state.aria,'true');assert.equal(state.inert,true);assert.equal(state.pointer,'none');assert.equal(state.transform,'none');
   await page.locator('#study-sort').focus();
   await page.waitForFunction(()=>!document.querySelector('[data-schola-popup-clip]'));
   const after=await page.evaluate(()=>{
     const panel=document.querySelector('.lexicon-options .preferences-content'),field=panel.querySelector('#study-sort');
     const box=node=>{const r=node.getBoundingClientRect();return [r.x,r.y,r.width,r.height]};
     return {panel:box(panel),field:box(field),value:field.value,focused:document.activeElement===field};
   });
   // Focusing may scroll the page; compare local dimensions and positions.
   assert.deepEqual(after.panel.slice(2),state.panel.slice(2));assert.deepEqual(after.field.slice(2),state.field.slice(2));
   assert.ok(Math.abs((after.field[0]-after.panel[0])-(state.field[0]-state.panel[0]))<.5);
   assert.ok(Math.abs((after.field[1]-after.panel[1])-(state.field[1]-state.panel[1]))<.5);
   assert.equal(after.value,state.value);assert.equal(after.focused,true);
   await page.evaluate(()=>{window.__stopPopupAudit();delete window.__popupAudit;delete window.__stopPopupAudit;});
   await optionsSummary.press('Enter');
   assert.equal(await options.evaluate(n=>n.open),false);
   await page.waitForFunction(()=>!document.querySelector('[data-schola-popup-clip],[data-schola-popup-static]'));
   await page.locator('#study-inverse-toggle').click();
   const previousWord=await page.locator('#inverse-word').textContent();
   await page.locator('#inverse-reveal').click();
   assert.equal(await page.locator('#inverse-reveal').getAttribute('aria-expanded'),'true');
   await page.waitForFunction(()=>window.__moduleMotions.some(m=>m.kind==='reveal'&&m.within==='inverse-answer'));
   await page.locator('#inverse-next').click();
   assert.notEqual(await page.locator('#inverse-word').textContent(),previousWord);
   assert.equal(await page.locator('#inverse-answer').isVisible(),false);
   await page.goto(base+'apps/vocabulario/index.html?subject=lat1');
   await verify('Vocabula tarjetas');
   // The native teacher.js sync calls setup() and invalidates an existing
   // practice session when it completes. Finish the deterministic initial
   // sync BEFORE selecting units or starting a session.
   await page.waitForFunction(()=>document.querySelector('#cloud-status')?.textContent.includes('Vocabulario actualizado'));
   assert.equal(await page.locator('#subject').inputValue(),'lat1');
   await recordMotion();
   await page.locator('#activity').selectOption('cards');
   await page.waitForFunction(()=>document.querySelector('#activity')?.dataset.scholaModuleUi==='field');
   const field=page.locator('#activity');
   await field.focus();
   const focused=await field.evaluate(node=>({shadow:getComputedStyle(node).boxShadow,offset:getComputedStyle(node).outlineOffset,focused:document.activeElement===node,transition:getComputedStyle(node).transitionProperty,appearance:getComputedStyle(node).appearance}));
   assert.ok(focused.focused&&focused.appearance==='none'&&focused.shadow.includes('inset')&&!focused.transition.split(',').map(s=>s.trim()).includes('box-shadow'),name+' '+JSON.stringify(focused));
   await page.waitForFunction(()=>parseFloat(getComputedStyle(document.querySelector('#activity')).outlineOffset)>2.8);
   assert.equal(await field.inputValue(),'cards');
   // The actual native select keeps focus, arrow, dimensions and value
   // while its inset reflection follows only eligible pointer events.
   const beforeLight=await field.evaluate(n=>({w:n.offsetWidth,h:n.offsetHeight,arrow:getComputedStyle(n).backgroundImage,shadow:getComputedStyle(n).boxShadow,value:n.value,focused:n===document.activeElement}));
   const fieldBox=await field.boundingBox();assert.ok(fieldBox&&fieldBox.width>12&&fieldBox.height>8);
   const pointer=async(type,x,y,pointerType='mouse')=>field.dispatchEvent(type,{pointerType,isPrimary:true,pointerId:7,button:0,clientX:x,clientY:y,bubbles:true});
   const fieldLeft=fieldBox.x+4,fieldRight=fieldBox.x+fieldBox.width-4,fieldY=fieldBox.y+fieldBox.height/2;
   await pointer('pointermove',fieldLeft,fieldY);
   await page.waitForFunction(()=>parseFloat(document.querySelector('#activity').style.getPropertyValue('--schola-field-light-x'))>2);
   const lit=await field.evaluate(n=>({w:n.offsetWidth,h:n.offsetHeight,arrow:getComputedStyle(n).backgroundImage,shadow:getComputedStyle(n).boxShadow,value:n.value,focused:n===document.activeElement}));
   assert.notEqual(lit.shadow,beforeLight.shadow);assert.deepEqual({...lit,shadow:beforeLight.shadow},beforeLight);
   await pointer('pointermove',fieldRight,fieldY);
   await page.waitForFunction(()=>parseFloat(document.querySelector('#activity').style.getPropertyValue('--schola-field-light-x'))< -2);
   assert.notEqual(await field.evaluate(n=>getComputedStyle(n).boxShadow),lit.shadow);
   await pointer('pointerout',fieldRight,fieldY);
   await page.waitForFunction(()=>!document.querySelector('[data-schola-field-glint]')&&!document.querySelector('#activity').style.getPropertyValue('--schola-field-light-x'));
   assert.deepEqual(await field.evaluate(n=>({w:n.offsetWidth,h:n.offsetHeight,arrow:getComputedStyle(n).backgroundImage,shadow:getComputedStyle(n).boxShadow,value:n.value,focused:n===document.activeElement})),beforeLight);
   await pointer('pointerdown',fieldLeft,fieldY,'touch');
   await page.waitForFunction(()=>document.querySelector('#activity').hasAttribute('data-schola-field-glint'));
   await pointer('pointercancel',fieldLeft,fieldY,'touch');
   await page.waitForFunction(()=>!document.querySelector('[data-schola-field-glint]'));
   await pointer('pointermove',fieldRight,fieldY,'touch');
   await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
   assert.equal(await field.locator('xpath=self::*[@data-schola-field-glint]').count(),0);
   await page.emulateMedia({reducedMotion:'reduce'});
   await page.waitForFunction(()=>matchMedia('(prefers-reduced-motion: reduce)').matches);
   await pointer('pointerdown',fieldLeft,fieldY,'touch');
   await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
   assert.equal(await page.locator('[data-schola-field-glint]').count(),0);
   await page.emulateMedia({reducedMotion:'no-preference'});
   await page.waitForFunction(()=>!matchMedia('(prefers-reduced-motion: reduce)').matches);
   assert.equal(await field.inputValue(),'cards');
   // A real binary filter remains the authoritative native checkbox.
   const errorSwitch=page.locator('#errors');
   await page.waitForFunction(()=>document.querySelector('#errors')?.dataset.scholaModuleUi==='switch');
   await errorSwitch.scrollIntoViewIfNeeded();
   const switchState=()=>errorSwitch.evaluate(n=>{
     const s=getComputedStyle(n);return {checked:n.checked,w:n.offsetWidth,h:n.offsetHeight,type:n.type,role:n.getAttribute('role'),position:s.backgroundPosition,appearance:s.appearance,transition:s.transitionProperty,duration:s.transitionDuration};
   });
   const beforeSwitch=await switchState();
   assert.equal(beforeSwitch.type,'checkbox');assert.equal(beforeSwitch.role,null);
   assert.equal(beforeSwitch.appearance,'none');assert.equal(beforeSwitch.w,40);assert.equal(beforeSwitch.h,24);
   assert.match(beforeSwitch.transition,/background-position/);assert.match(beforeSwitch.duration,/0\.65s/);
   await errorSwitch.focus();await errorSwitch.press('Space');
   assert.equal(await errorSwitch.isChecked(),!beforeSwitch.checked);
   await page.waitForFunction(position=>getComputedStyle(document.querySelector('#errors')).backgroundPosition!==position,beforeSwitch.position);
   await errorSwitch.press('Space');assert.equal(await errorSwitch.isChecked(),beforeSwitch.checked);
   await page.waitForFunction(position=>getComputedStyle(document.querySelector('#errors')).backgroundPosition===position,beforeSwitch.position);
   assert.deepEqual(await switchState(),beforeSwitch);
   assert.equal(await errorSwitch.evaluate(n=>document.activeElement===n),true);
   assert.equal(await errorSwitch.evaluate(n=>n.querySelectorAll('*').length),0);
   // Reduced motion still keeps the native state but not the travelling knob.
   await page.emulateMedia({reducedMotion:'reduce'});
   await page.waitForFunction(()=>matchMedia('(prefers-reduced-motion: reduce)').matches);
   await errorSwitch.press('Space');assert.equal(await errorSwitch.isChecked(),!beforeSwitch.checked);
   await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
   assert.equal(await errorSwitch.evaluate(n=>n.getAnimations().some(a=>a.transitionProperty==='background-position')),false);
   await errorSwitch.press('Space');assert.equal(await errorSwitch.isChecked(),beforeSwitch.checked);
   await page.emulateMedia({reducedMotion:'no-preference'});
   await page.waitForFunction(()=>!matchMedia('(prefers-reduced-motion: reduce)').matches);
   const unit=page.locator('#units input[type="checkbox"]').first();
   await page.waitForFunction(()=>document.querySelector('#units input[type="checkbox"]')?.dataset.scholaModuleUi==='check');
   const originalChecked=await unit.isChecked();
   await unit.setChecked(!originalChecked);
   assert.equal(await unit.isChecked(),!originalChecked);
   await page.waitForFunction(()=>window.__moduleMotions.some(m=>m.kind==='check'));
   await unit.check();
   // Observe the real native report dialog before clicking; no report is sent.
   const auditDialog=async()=>{
     await page.evaluate(()=>{
       const dialog=document.querySelector('#report-dialog');
       window.__dialogAudit=null;
       const read=()=>{
         const clip=dialog.querySelector(':scope > [data-schola-dialog-clip]'),ring=clip?.querySelector('[data-schola-dialog-ring]'),a=ring?.getAnimations()[0];
         if(!clip||!a)return;
         const style=getComputedStyle(dialog),r=dialog.getBoundingClientRect();
         window.__dialogAudit={inert:clip.inert,aria:clip.getAttribute('aria-hidden'),pointer:getComputedStyle(clip).pointerEvents,contained:getComputedStyle(clip).contain.includes('paint'),duration:a.effect.getTiming().duration,transform:style.transform,scale:style.scale,opacity:style.opacity,focused:dialog.contains(document.activeElement),w:r.width,h:r.height,open:dialog.open};
       };
       const observer=new MutationObserver(read);observer.observe(dialog,{childList:true});
       window.__stopDialogAudit=()=>observer.disconnect();
     });
     await page.locator('#open-report').click();
     await page.waitForFunction(()=>window.__dialogAudit!==null&&!document.querySelector('[data-schola-optics-canvas]'));
     const audit=await page.evaluate(()=>window.__dialogAudit);
     const {w,h,...rest}=audit;assert.ok(w>0&&h>0);
     assert.deepEqual(rest,{inert:true,aria:'true',pointer:'none',contained:true,duration:600,transform:'none',scale:'none',opacity:'1',focused:true,open:true});
     await page.waitForFunction(()=>!document.querySelector('[data-schola-dialog-clip]'));
     assert.deepEqual(await page.locator('#report-dialog').evaluate(n=>{const r=n.getBoundingClientRect();return [r.width,r.height,n.contains(document.activeElement),n.open];}),[w,h,true,true]);
     assert.match(await page.locator('#report-dialog').evaluate(node=>getComputedStyle(node).boxShadow),/inset/);
     await page.keyboard.press('Escape');
     await page.waitForFunction(()=>!document.querySelector('#report-dialog').open&&!document.querySelector('[data-schola-dialog-clip]'));
     await page.evaluate(()=>{window.__stopDialogAudit();delete window.__stopDialogAudit;delete window.__dialogAudit;});
   };
   await auditDialog();
   await page.locator('#start').click();
   await page.waitForFunction(()=>document.querySelector('#practice > .word')&&document.querySelector('#reveal'));
   await page.locator('#reveal').click();
   assert.equal(await page.locator('#answerarea > .original').isVisible(),true);
   assert.equal(await page.locator('#practice input[data-schola-module-ui],#practice textarea[data-schola-module-ui]').count(),0);
   await page.waitForFunction(()=>window.__moduleMotions.some(m=>m.kind==='reveal'&&m.within==='answerarea'));
   await page.locator('#yes').click();
   assert.equal(await page.locator('#next').isEnabled(),true);
   assert.match(await page.locator('#cloud-status').textContent(),/Vocabulario actualizado/);
   await page.emulateMedia({reducedMotion:'reduce'});
   await picker.selectOption('auto');
   await page.waitForFunction(()=>document.documentElement.dataset.moduleStyle==='classic'&&!document.querySelector('[data-schola-optics-canvas]'));
   await picker.selectOption('glass');
   await page.waitForFunction(()=>document.documentElement.dataset.moduleStyle==='glass'&&document.documentElement.dataset.moduleOptics==='fallback'&&!document.querySelector('[data-schola-optics-canvas]'));
   await picker.selectOption('classic');
   await page.waitForFunction(()=>document.documentElement.dataset.moduleStyle==='classic'&&!document.querySelector('[data-schola-module-glass],[data-schola-module-motion],[data-schola-accordion-motion],[data-schola-module-ui],[data-schola-field-glint]'));
   await page.emulateMedia({reducedMotion:'no-preference'});
   await page.goto(base+'apps/repaso-gramatica/index.html');
   await picker.selectOption('glass');
   await verify('Repaso: diálogo de aviso');
   await recordMotion();
   await auditDialog();
   await page.locator('#open-report').click();
   await page.keyboard.press('Escape');
   await page.waitForFunction(()=>!document.querySelector('#report-dialog').open&&!document.querySelector('[data-schola-dialog-clip]'));
   await page.emulateMedia({reducedMotion:'reduce'});
   await page.locator('#open-report').click();
   await page.waitForFunction(()=>document.querySelector('#report-dialog').open);
   assert.equal(await page.locator('[data-schola-dialog-clip]').count(),0);
   await page.keyboard.press('Escape');
   await page.emulateMedia({reducedMotion:'no-preference'});
   await page.goto(base+'apps/evolucion-fonetica/index.html');
   await verify('Evolutio: contorno de consulta');
   await page.locator('#nav-study').click();
   await page.waitForFunction(()=>document.querySelector('.study-word-button[data-schola-card-command]'));
   const wordButton=page.locator('.study-word-button').first();
   await auditCardLight(wordButton,'evolucion-fonetica');
   const wordId=await wordButton.getAttribute('data-study-word');
   await wordButton.focus();
   await wordButton.press('Enter');
   await page.waitForFunction(()=>document.querySelector('.study-word-card')&&document.querySelector('.study-detail-nav'));
   assert.ok(wordId);assert.equal(await page.locator('.study-word-card[data-schola-card-command]').count(),0);
   assert.equal(await page.locator('[data-schola-card-glint]').count(),0);
   await page.locator('[data-study-back]').first().click();
   await page.waitForFunction(()=>document.querySelector('.study-word-button[data-schola-card-command]'));
   await page.emulateMedia({reducedMotion:'reduce'});
   await wordButton.scrollIntoViewIfNeeded();
   await wordButton.hover();
   assert.equal(await page.locator('[data-schola-card-glint]').count(),0);
   await picker.selectOption('classic');
   await page.waitForFunction(()=>!document.querySelector('[data-schola-card-command],[data-schola-card-glint]'));
   await page.goto(base,{waitUntil:'domcontentloaded'});
   await page.waitForFunction(()=>document.documentElement.dataset.portalStyleChoice==='classic');
   assert.deepEqual(errors,[]);
   await context.close();
  }finally{await browser.close();}
 }
 // Force WebGL failure, rather than relying on an incidental driver fallback.
 // Check actual native selections, pointer hit targets, reduced motion and
 // removal of the CSS-only decoration in Classic on both engines.
 for(const [name,type] of [['chromium',chromium],['webkit',webkit]]){
  const browser=await type.launch({headless:true});
  try{
   const context=await browser.newContext({viewport:{width:834,height:1194},deviceScaleFactor:1});
   await context.addInitScript(()=>{
     const original=HTMLCanvasElement.prototype.getContext;
     HTMLCanvasElement.prototype.getContext=function(type,...args){return type==='webgl2'?null:original.call(this,type,...args);};
     localStorage.setItem('scholaclassica-estilo-portada-v1','glass');
   });
   const page=await context.newPage(),errors=[];
   page.on('pageerror',error=>errors.push(error.message));
   await page.goto(base+'apps/latinismos/index.html');
   await page.waitForFunction(()=>document.documentElement.dataset.moduleOptics==='fallback');
   const group=page.locator('.mode-nav'),study=page.locator('#study-tab'),practice=page.locator('#practice-tab');
   await page.waitForFunction(()=>document.querySelector('.mode-nav')?.hasAttribute('data-schola-module-rim')&&document.querySelector('.schola-back')?.hasAttribute('data-schola-module-finish'));
   assert.ok(await page.locator('[data-schola-module-finish]').count()<=24);
   assert.ok(await page.locator('[data-schola-module-rim]').count()<=4);
   assert.equal(await group.locator('[data-schola-rim-clip]').evaluate(node=>node.inert&&node.getAttribute('aria-hidden')==='true'&&getComputedStyle(node).contain.includes('paint')&&getComputedStyle(node).pointerEvents==='none'),true);
   const state=()=>group.evaluate(node=>{
     const selected=node.querySelector('button[aria-pressed="true"]'),style=getComputedStyle(node),pseudo=getComputedStyle(node.querySelector(':scope > [data-schola-rim-clip] > [data-schola-rim-ring]'));
     const box=node.getBoundingClientRect(),r=selected.getBoundingClientRect();
     const x=parseFloat(style.getPropertyValue('--schola-finish-x')),y=parseFloat(style.getPropertyValue('--schola-finish-y'));
     return {id:selected.id,x,y,w:parseFloat(style.getPropertyValue('--schola-finish-w')),actualX:r.left-box.left-node.clientLeft+node.scrollLeft,actualY:r.top-box.top-node.clientTop+node.scrollTop,actualWidth:r.width,hit:pseudo.pointerEvents,fill:getComputedStyle(selected).backgroundColor};
   });
   let before=await state();
   assert.equal(before.id,'study-tab');assert.equal(before.hit,'none');
   assert.ok(Math.abs(before.x-before.actualX)<1&&Math.abs(before.y-before.actualY)<1&&Math.abs(before.w-before.actualWidth)<1,name);
   assert.notEqual(before.fill,'rgba(0, 0, 0, 0)');
   // A native selection group without WebGL: only the fixed button's
   // shadow follows the pointer, not its label, hit area or selection.
   {
     await practice.scrollIntoViewIfNeeded();await practice.blur();await page.mouse.move(1,1);
     await page.waitForFunction(()=>document.querySelector('#practice-tab').hasAttribute('data-schola-selector-command')&&!document.querySelector('[data-schola-card-glint],[data-schola-module-rim-slide]'));
     const stable=await practice.evaluate(n=>new Promise(resolve=>{
       let last='',count=0,frames=0;
       const tick=()=>{const r=n.getBoundingClientRect(),v=visualViewport,key=[r.left,r.top,r.width,r.height,scrollX,scrollY,v?.offsetLeft,v?.offsetTop,v?.width,v?.height].map(x=>Number(x||0).toFixed(2)).join('/');
         count=last===key?count+1:0;last=key;
         if(count>=6||++frames>=180)resolve({stable:count>=6,w:r.width,h:r.height,visible:r.left<innerWidth&&r.right>0&&r.top<innerHeight&&r.bottom>0});else requestAnimationFrame(tick);
       };requestAnimationFrame(tick);
     }));
     assert.ok(stable.stable&&stable.visible&&stable.w>12&&stable.h>12,JSON.stringify(stable));
     const inspect=()=>practice.evaluate(n=>{const r=n.getBoundingClientRect(),s=getComputedStyle(n),range=document.createRange();range.selectNodeContents(n);const q=range.getBoundingClientRect();return {geometry:[r.x,r.y,r.width,r.height],label:[q.x-r.x,q.y-r.y,q.width,q.height],fill:s.backgroundColor,image:s.backgroundImage,ink:s.color,selected:n.getAttribute('aria-pressed'),text:n.textContent,shadow:s.boxShadow,ready:!!n.closest('[data-schola-optics-ready]')};});
     const pointer=(type,side,pointerType='mouse')=>practice.evaluate((n,{type,side,pointerType})=>{
       const r=n.getBoundingClientRect(),ratio=side==='left'?.1:.9;
       n.dispatchEvent(new PointerEvent(type,{bubbles:true,isPrimary:true,pointerType,pointerId:73,button:0,clientX:r.left+r.width*ratio,clientY:r.top+r.height*ratio}));
     },{type,side,pointerType});
     const waitLight=async sign=>{
       try{await page.waitForFunction(sign=>{
         const n=document.querySelector('#practice-tab');if(!n?.hasAttribute('data-schola-card-glint'))return false;
         const x=parseFloat(n.style.getPropertyValue('--schola-card-light-x')),y=parseFloat(n.style.getPropertyValue('--schola-card-light-y'));
         const offset=getComputedStyle(n).boxShadow.match(/(-?\d+(?:\.\d+)?)px\s+(-?\d+(?:\.\d+)?)px/);
         return x*sign>3&&y*sign>2&&offset&&Math.abs(Number(offset[1])-x)<.35&&Math.abs(Number(offset[2])-y)<.35;
       },sign,{timeout:10000});}
       catch(error){throw Error(name+' selector reflection '+sign+': '+JSON.stringify(await inspect()),{cause:error});}
     };
     const initial=await inspect();assert.equal(initial.ready,false);assert.equal(initial.selected,'false');
     await pointer('pointermove','left');await waitLight(1);const left=await inspect();
     await pointer('pointermove','right');await waitLight(-1);const right=await inspect();
     assert.notEqual(left.shadow,initial.shadow);assert.notEqual(left.shadow,right.shadow);
     for(const sample of [left,right]){
       for(const key of ['geometry','label'])assert.ok(sample[key].every((v,i)=>Math.abs(v-initial[key][i])<.75),JSON.stringify({initial,sample}));
       for(const key of ['fill','image','ink','selected','text','ready'])assert.equal(sample[key],initial[key]);
     }
     if(screenshots)await page.screenshot({path:'glass-module-screenshots/'+name+'-latinismos-selector-rim.png',animations:'disabled'});
     await practice.focus();await page.waitForFunction(()=>!document.querySelector('[data-schola-card-glint]'));await practice.blur();
     await pointer('pointerdown','left','touch');await page.waitForFunction(()=>document.querySelector('#practice-tab').hasAttribute('data-schola-card-glint'));
     await pointer('pointercancel','left','touch');await page.waitForFunction(()=>!document.querySelector('[data-schola-card-glint]'));
     await pointer('pointermove','right','touch');await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
     assert.equal(await practice.getAttribute('data-schola-card-glint'),null);
     assert.equal(await practice.getAttribute('aria-pressed'),'false');
     assert.equal(await study.getAttribute('aria-pressed'),'true');
     const echo=await practice.evaluate(n=>{
       const r=n.getBoundingClientRect(),state=()=>{const q=n.getBoundingClientRect(),s=getComputedStyle(n);return {geometry:[q.x,q.y,q.width,q.height],fill:s.backgroundColor,image:s.backgroundImage,ink:s.color,text:n.textContent,selected:n.getAttribute('aria-pressed'),transform:s.transform,opacity:s.opacity};};
       const before=state(),event=(type,id,dx=0,primary=true,target=n)=>target.dispatchEvent(new PointerEvent(type,{bubbles:true,pointerType:'touch',pointerId:id,isPrimary:primary,button:0,clientX:r.left+r.width/2+dx,clientY:r.top+r.height/2}));
       let clicks=0;const listener=()=>clicks++;n.addEventListener('click',listener);
       try{
         event('pointerdown',81);event('pointerup',81);
         const clip=n.querySelector(':scope>[data-schola-touch-clip]'),ring=clip?.firstElementChild,a=ring?.getAnimations()[0];
         if(!a)return {missing:true,before,style:document.documentElement.dataset.moduleStyle,optics:document.documentElement.dataset.moduleOptics,focus:document.activeElement?.tagName,moving:!!n.closest('[data-schola-module-rim-slide]'),host:!!n.closest('[data-schola-optics-host]')};
         a.pause();a.currentTime=55;
         return {before,after:state(),duration:a.effect.getTiming().duration,opacity:Number(getComputedStyle(ring).opacity),transform:getComputedStyle(ring).transform,inert:clip.inert,aria:clip.getAttribute('aria-hidden'),pointer:getComputedStyle(clip).pointerEvents,contained:getComputedStyle(clip).contain.includes('paint'),clicks,count:document.querySelectorAll('[data-schola-touch-clip]').length};
       }finally{n.removeEventListener('click',listener);}
     });
     assert.ok(!echo.missing,JSON.stringify(echo));assert.deepEqual(echo.after,echo.before);
     assert.equal(echo.duration,160);assert.ok(echo.opacity>.2&&echo.transform!=='none');
     assert.deepEqual([echo.inert,echo.aria,echo.pointer,echo.contained,echo.clicks,echo.count],[true,'true','none',true,0,1]);
     if(screenshots)await page.screenshot({path:'glass-module-screenshots/'+name+'-latinismos-touch-echo.png',animations:'allow'});
     await practice.evaluate(n=>n.querySelector('[data-schola-touch-ring]')?.getAnimations()[0]?.play());
     await page.waitForFunction(()=>!document.querySelector('[data-schola-touch-clip],[data-schola-touch-static]'));
     const rejected=await practice.evaluate(n=>{
       const r=n.getBoundingClientRect(),event=(type,id,dx=0,primary=true,target=n)=>target.dispatchEvent(new PointerEvent(type,{bubbles:true,pointerType:'touch',pointerId:id,isPrimary:primary,button:0,clientX:r.left+r.width/2+dx,clientY:r.top+r.height/2}));
       const counts=[],check=()=>counts.push(document.querySelectorAll('[data-schola-touch-clip]').length);
       event('pointerdown',82);event('pointermove',82,15);event('pointermove',82);event('pointerup',82);check();
       event('pointerdown',83);event('pointercancel',83);event('pointerup',83);check();
       event('pointerdown',84);event('pointerdown',85,0,false);event('pointerup',84);check();
       event('pointerdown',86);event('pointerup',86,r.width,true,document.body);check();
       event('pointerdown',87);document.dispatchEvent(new Event('scroll'));event('pointerup',87);check();
       return counts;
     });
     assert.deepEqual(rejected,[0,0,0,0,0]);
     assert.equal(await practice.getAttribute('aria-pressed'),'false');
     assert.equal(await study.getAttribute('aria-pressed'),'true');
   }
   await page.evaluate(()=>{
     const group=document.querySelector('.mode-nav'),ring=group.querySelector('[data-schola-rim-ring]');
     const box=node=>{const r=node.getBoundingClientRect(),g=group.getBoundingClientRect();return [r.left-g.left,r.top-g.top,r.width,r.height];};
     const seen=new WeakSet();window.__rimAudit={initial:box(ring),samples:[]};
     const observer=new MutationObserver(()=>{
       const ring=group.querySelector('[data-schola-rim-ring]'),a=ring?.getAnimations()[0];
       if(!a||seen.has(a)||window.__rimAudit.samples.length>=2)return;
       const selected=group.querySelector('button[aria-pressed="true"]');
       seen.add(a);a.pause();a.currentTime=window.__rimAudit.samples.length===0?110:0;
       window.__rimAudit.samples.push({actual:box(ring),target:box(selected),id:selected.id,duration:a.effect.getTiming().duration,inert:ring.parentNode.inert,pointer:getComputedStyle(ring).pointerEvents});
     });
     observer.observe(group,{attributes:true,attributeFilter:['data-schola-module-rim-slide']});
     window.__stopRimAudit=()=>observer.disconnect();
   });
   await practice.click();
   await page.waitForFunction(()=>window.__rimAudit.samples.length===1);
   const after=await state();
   assert.equal(after.id,'practice-tab');assert.notEqual(after.x,before.x);
   assert.ok(Math.abs(after.x-after.actualX)<1&&Math.abs(after.w-after.actualWidth)<1,name);
   assert.equal(await practice.getAttribute('aria-pressed'),'true');
   // The paused travelling selection owns the visual highlight.
   await practice.evaluate(n=>{const r=n.getBoundingClientRect();n.dispatchEvent(new PointerEvent('pointermove',{pointerType:'mouse',isPrimary:true,pointerId:73,bubbles:true,clientX:r.left+r.width*.1,clientY:r.top+r.height*.1}));});
   await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
   assert.equal(await practice.getAttribute('data-schola-card-glint'),null);
   const movingEcho=await practice.evaluate(n=>{const r=n.getBoundingClientRect();for(const type of ['pointerdown','pointerup'])n.dispatchEvent(new PointerEvent(type,{bubbles:true,pointerType:'touch',pointerId:89,isPrimary:true,button:0,clientX:r.left+r.width/2,clientY:r.top+r.height/2}));return document.querySelectorAll('[data-schola-touch-clip]').length;});
   assert.equal(movingEcho,0);
   // The native button remains clickable while its outline is travelling.
   await study.click();
   assert.equal(await study.getAttribute('aria-pressed'),'true');
   await page.waitForFunction(()=>window.__rimAudit.samples.length===2);
   const continuity=await page.evaluate(()=>window.__rimAudit),[first,second]=continuity.samples;
   const difference=(a,b)=>Math.max(...a.map((v,i)=>Math.abs(v-b[i])));
   assert.equal(first.id,'practice-tab');assert.equal(second.id,'study-tab');
   assert.equal(first.duration,440);assert.equal(second.duration,440);
   assert.ok(first.inert&&second.inert&&first.pointer==='none'&&second.pointer==='none',name);
   assert.ok(difference(first.actual,continuity.initial)>1&&difference(first.actual,first.target)>1,JSON.stringify(continuity));
   assert.ok(difference(first.actual,second.actual)<1.5,name+' discontinuidad del contorno '+JSON.stringify(continuity));
   await page.evaluate(()=>{
     window.__stopRimAudit();delete window.__stopRimAudit;delete window.__rimAudit;
     document.querySelector('.mode-nav [data-schola-rim-ring]').getAnimations()[0]?.play();
   });
   await page.waitForFunction(()=>!document.querySelector('.mode-nav[data-schola-module-rim-slide]'));
   await page.waitForFunction(()=>{
     const group=document.querySelector('.mode-nav'),ring=group.querySelector('[data-schola-rim-ring]'),button=group.querySelector('#study-tab'),r=ring.getBoundingClientRect(),b=button.getBoundingClientRect();
     return Math.abs(r.x-b.x)<1&&Math.abs(r.y-b.y)<1&&Math.abs(r.width-b.width)<1&&Math.abs(r.height-b.height)<1;
   });
   // Rebuild the native group's children without replacing the container.
   // The adapter must restore its single inert contour without touching the controls.
   await group.evaluate(node=>node.replaceChildren(...node.querySelectorAll('button')));
   await page.waitForFunction(()=>document.querySelectorAll('.mode-nav > [data-schola-rim-clip]').length===1);
   assert.equal(await study.getAttribute('aria-pressed'),'true');
   assert.equal(await practice.getAttribute('aria-pressed'),'false');

   // Exercise the same compiled surface with native links and a recording
   // engine. It must follow their actual geometry, never duplicate labels,
   // and hide its old lens if the selection becomes ambiguous.
   const links=await page.evaluate(async()=>{
     const {mountGlassSurface}=await import('../latinismos/schola-glass/surface.js');
     const api=await import('../latinismos/schola-glass/engine.js');
     const nav=document.createElement('nav'),a=document.createElement('a'),b=document.createElement('a');
     Object.assign(nav.style,{position:'fixed',left:'20px',top:'20px',display:'flex',gap:'12px',zIndex:'9999',background:'#fff',color:'#123'});
     for(const [link,label] of [[a,'Inicio'],[b,'Estudio']]){link.href='#'+label;link.textContent=label;Object.assign(link.style,{display:'block',padding:'12px 20px'});nav.append(link);}
     a.setAttribute('aria-current','page');document.body.append(nav);
     let view,skip;
     const engine={resolveColor:()=>[245,245,245,1],add:v=>{view=v;},remove(){},wake(){},light(){}};
     const snapshot={drawAround(_ctx,_root,_box,_reach,options){skip=options.skip;},drawDom(){}};
     const mounted=mountGlassSurface(nav,'filters',engine,api,snapshot,{filterLinks:true,captureRoot:nav,theme:()=> 'light'});
     if(!mounted)throw Error('link lens not mounted');
     const center=el=>{const r=el.getBoundingClientRect();return r.left+r.width/2;};
     try{
       const first=view.lens(true);first.reflection.paint(document.createElement('canvas').getContext('2d'),0);
       const exclusions=skip(a)&&skip(b)&&!skip(nav);
       const initial=Math.abs(first.screenX-center(a))<1;
       a.removeAttribute('aria-current');b.setAttribute('aria-current','page');
       await new Promise(resolve=>requestAnimationFrame(resolve));view.step(.016,true);
       const second=view.lens(true),switched=!!second&&Math.abs(second.screenX-center(b))<1;
       a.setAttribute('aria-current','page');await new Promise(resolve=>requestAnimationFrame(resolve));
       const ambiguous=view.lens(true)===null&&nav.querySelector('canvas').style.visibility==='hidden';
       return {initial,switched,ambiguous,exclusions};
     }finally{mounted.dispose();nav.remove();}
   });
   assert.deepEqual(links,{initial:true,switched:true,ambiguous:true,exclusions:true},name);

   // Inspect the actual compiled lens descriptor, in both themes, using
   // the same surface factory as the real GPU integration.
   const radial=await page.evaluate(async()=>{
     const {mountGlassSurface}=await import('../latinismos/schola-glass/surface.js');
     const api=await import('../latinismos/schola-glass/engine.js');
     const card=document.createElement('article');
     card.textContent='Tarjeta de estudio';Object.assign(card.style,{position:'fixed',left:'20px',top:'20px',width:'240px',height:'120px',borderRadius:'12px 20px 24px 16px',background:'#fafafa'});
     document.body.append(card);let view,theme='light';
     const engine={resolveColor:()=>[245,245,245,1],add:v=>{view=v;},remove(){},wake(){},light(){}};
     const snapshot={drawAround(){},drawDom(){}};
     const mounted=mountGlassSurface(card,'panel',engine,api,snapshot,{cardMaterial:true,captureRoot:card,theme:()=>theme});
     if(!mounted)throw Error('card mount');
     try{
       const l=view.lens(true),box=card.getBoundingClientRect();
       theme='dark';const d=view.lens(true);
       return {radial:l.refraction.radial,blur:l.refraction.blur,frost:l.refraction.frost,darkFrost:d.refraction.frost,
         darkBorder:d.borderAlpha,corners:l.corners,stationary:!l.cursorLight&&!l.pointerLight&&l.shadow===0&&!view.step(.016,false),
         bounds:l.hx===card.offsetWidth/2&&l.hy===card.offsetHeight/2&&Math.abs(l.screenX-(box.left+box.width/2))<1,
         text:card.textContent};
     }finally{mounted.dispose();card.remove();}
   });
   assert.deepEqual(radial,{radial:.065,blur:3,frost:.85,darkFrost:.62,darkBorder:.45,corners:[12,20,24,16],stationary:true,bounds:true,text:'Tarjeta de estudio'},name);

 // Exercise the compiled surface's native pointer integration, including
 // cancellation, without clicking an academic command or moving its host.
 const pullAudit=await page.evaluate(async path=>{
  const {mountGlassSurface}=await import(path),api=await import(path.replace('surface.js','engine.js'));
  const button=document.createElement('button');button.textContent='Óptica';button.type='button';
  Object.assign(button.style,{position:'fixed',left:'60px',top:'60px',width:'44px',height:'44px',zIndex:'9999'});
  document.body.append(button);let view,wakes=0;
  const engine={resolveColor:()=>[245,245,245,1],add:v=>{view=v;},remove(){},wake(){wakes++;},light(){}};
  const painter={drawDom(){},drawAround(){}};
  const session=mountGlassSurface(button,'button',engine,api,painter,{opticalPull:true,captureRoot:button,theme:()=> 'light'});
  if(!session)throw Error('elastic button not mounted');
  const event=(type,id,x,y,buttons,pointerType='mouse')=>new PointerEvent(type,{bubbles:true,pointerType,pointerId:id,isPrimary:true,clientX:x,clientY:y,button:0,buttons});
  const run=()=>{for(let i=0;i<120;i++)view.step(1/60,false);};
  try{
   view.visible=true;
   // Let initial ResizeObserver measure settle before simulating a press.
   await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
   const rect=button.getBoundingClientRect(),initial=view.lens(true);
   const beforeIdle=wakes;
   for(let i=0;i<30;i++)window.dispatchEvent(event('pointermove',1,rect.left+i,rect.top,0));
   window.dispatchEvent(event('pointerup',8,rect.left,rect.top,0));
   const idle=wakes===beforeIdle;
   button.dispatchEvent(event('pointerdown',1,rect.left+22,rect.top+22,1));
   window.dispatchEvent(event('pointermove',1,rect.right+50,rect.top+22,1));run();
   const moved=view.lens(true),after=button.getBoundingClientRect();
   const beforeOther=wakes;
   window.dispatchEvent(event('pointercancel',8,rect.right+50,rect.top+22,0));
   window.dispatchEvent(event('pointermove',1,rect.right+50,rect.top+22,1));
   const otherIdle=wakes===beforeOther;
   const fixed=rect.left===after.left&&rect.top===after.top&&rect.width===after.width&&rect.height===after.height&&!button.style.translate&&!button.style.scale;
   window.dispatchEvent(event('pointercancel',1,rect.right+50,rect.top+22,0));run();
   const rest=view.lens(true);
   button.dispatchEvent(event('pointerdown',2,rect.left+22,rect.top+22,1,'touch'));
   window.dispatchEvent(event('pointermove',2,rect.right+50,rect.top+22,1,'touch'));run();
   const touch=view.lens(true);window.dispatchEvent(event('pointerup',2,rect.right+50,rect.top+22,0,'touch'));run();
   const restTouch=view.lens(true);
   const cx=rect.left+22,cy=rect.top+22;
   let clicks=0;button.addEventListener('click',()=>clicks++);
   const startTouch=id=>button.dispatchEvent(event('pointerdown',id,cx,cy,1,'touch'));
   const endTouch=id=>button.dispatchEvent(event('pointerup',id,cx,cy,0,'touch'));
   const sizeAfter=()=>{for(let i=0;i<5;i++)view.step(1/60,false);return view.lens(true);};
   startTouch(3);endTouch(3);const echoed=sizeAfter();
   const pulse=echoed.hx>restTouch.hx+.1&&Math.abs(echoed.cx-restTouch.cx)<.01;
   run();const echoRest=view.lens(true);
   const pulseSettled=Math.abs(echoRest.hx-restTouch.hx)<.01;
   startTouch(4);window.dispatchEvent(event('pointercancel',4,cx,cy,0,'touch'));
   const cancelled=Math.abs(sizeAfter().hx-restTouch.hx)<.01;run();
   startTouch(5);button.dispatchEvent(event('pointermove',5,cx+15,cy,1,'touch'));endTouch(5);
   const dragged=Math.abs(sizeAfter().hx-restTouch.hx)<.01;run();
   startTouch(6);window.dispatchEvent(new Event('scroll'));endTouch(6);
   const scrolled=Math.abs(sizeAfter().hx-restTouch.hx)<.01;run();
   startTouch(7);endTouch(7);view.step(1/60,true);
   const still=Math.abs(view.lens(true).hx-restTouch.hx)<.01;run();
   startTouch(8);button.disabled=true;endTouch(8);
   const disabled=Math.abs(sizeAfter().hx-restTouch.hx)<.01;button.disabled=false;run();
   const endRect=button.getBoundingClientRect();
   return {idle,otherIdle,pulled:moved.cx>initial.cx+1,fixed,settled:Math.abs(rest.cx-initial.cx)<.01,touchFixed:Math.abs(touch.cx-initial.cx)<.01,pulse,pulseSettled,cancelled,dragged,scrolled,still,disabled,native:button.textContent==='Óptica'&&clicks===0&&endRect.width===rect.width&&endRect.height===rect.height};
  }finally{session.dispose();button.remove();}
 },new URL('../latinismos/schola-glass/surface.js',page.url()).href);
 assert.deepEqual(pullAudit,{idle:true,otherIdle:true,pulled:true,fixed:true,settled:true,touchFixed:true,pulse:true,pulseSettled:true,cancelled:true,dragged:true,scrolled:true,still:true,disabled:true,native:true});

   const allow=await page.evaluate(async()=>{
    const {allowsOpticalPull}=await import('../latinismos/schola-glass/client.js');
    const native=document.createElement('button');native.id='next';native.type='button';
    const accepted=allowsOpticalPull(native,'button');native.id='submit';
    const answer=allowsOpticalPull(native,'button');native.id='next';
    const form=document.createElement('form');form.append(native);
    return {accepted,answer,form:allowsOpticalPull(native,'button'),card:allowsOpticalPull(native,'card')};
   });
   assert.deepEqual(allow,{accepted:true,answer:false,form:false,card:false},name);
   const search=page.locator('#search');
   await search.focus();
   await search.fill('a');
   assert.equal(await search.inputValue(),'a');
   assert.match(await search.evaluate(node=>getComputedStyle(node).boxShadow),/inset/);
   assert.equal(await search.evaluate(node=>document.activeElement===node),true);
   await search.fill('');
   assert.ok(await page.locator('[data-schola-module-ui]').count()<=48);
   const back=page.locator('.schola-back');
   await back.hover();
   await page.waitForFunction(()=>document.querySelector('.schola-back').hasAttribute('data-schola-module-gleam'));
   const shine=await back.evaluate(node=>({x:node.style.getPropertyValue('--schola-gleam-x'),image:getComputedStyle(node).backgroundImage}));
   assert.ok(shine.x.endsWith('%')&&shine.image.includes('radial-gradient'),name);
   await page.mouse.move(1,1);
   await page.waitForFunction(()=>!document.querySelector('[data-schola-module-gleam]'));
   // The return keeps its old radial hover, and gains an independent
   // short touch echo without modifying its native destination.
   const auditBackEcho=async(back,label)=>{
     await back.scrollIntoViewIfNeeded();
     await page.mouse.move(1,1);
     await page.waitForFunction(()=>document.documentElement.dataset.moduleOptics==='fallback'&&!document.querySelector('[data-schola-card-arrival-clip],[data-schola-module-rim-slide],[data-schola-optics-canvas]'));
     const gesture=kind=>back.evaluate((n,kind)=>{
       const r=n.getBoundingClientRect(),x=r.left+r.width/2,y=r.top+r.height/2;
       const state=()=>{const r=n.getBoundingClientRect(),s=getComputedStyle(n);return {geometry:[r.x,r.y,r.width,r.height],ink:s.color,fill:s.backgroundColor,image:s.backgroundImage,text:n.textContent,href:n.getAttribute('href'),scale:s.scale,transform:s.transform,opacity:s.opacity};};
       const before=state(),fire=(type,id=93,dx=0,primary=true,target=n)=>target.dispatchEvent(new PointerEvent(type,{bubbles:true,isPrimary:primary,pointerType:'touch',pointerId:id,button:0,clientX:x+dx,clientY:y,buttons:type==='pointerdown'?1:0}));
       let clicks=0;const listener=()=>clicks++;n.addEventListener('click',listener);
       try{
         fire('pointerdown');
         if(kind==='drag'){fire('pointermove',93,15);fire('pointermove');}
         if(kind==='second')fire('pointerdown',94,0,false);
         if(kind==='scroll')window.dispatchEvent(new Event('scroll'));
         if(kind==='document-scroll')document.dispatchEvent(new Event('scroll'));
         if(kind==='element-scroll')n.dispatchEvent(new Event('scroll'));
         if(kind==='cancel')fire('pointercancel');
         else if(kind==='outside')fire('pointerup',93,0,true,document.body);
         else fire('pointerup');
         const clip=n.querySelector(':scope > [data-schola-touch-clip]'),ring=clip?.firstElementChild,a=ring?.getAnimations()[0];
         if(!a)return {count:document.querySelectorAll('[data-schola-touch-clip]').length,clicks};
         a.pause();a.currentTime=55;
         const hit=document.elementFromPoint(x,y);
         return {count:document.querySelectorAll('[data-schola-touch-clip]').length,clicks,before,after:state(),inert:clip.inert,aria:clip.getAttribute('aria-hidden'),pointer:getComputedStyle(clip).pointerEvents,contained:getComputedStyle(clip).contain.includes('paint'),duration:a.effect.getTiming().duration,opacity:Number(getComputedStyle(ring).opacity),hit:n.contains(hit)&&!hit?.closest('[data-schola-touch-clip]')};
       }finally{n.removeEventListener('click',listener);}
     },kind);
     const echo=await gesture('complete');
     assert.equal(echo.count,1,JSON.stringify(echo));assert.equal(echo.duration,160);assert.ok(echo.opacity>.2);
     assert.deepEqual(echo.before,echo.after);
     assert.deepEqual([echo.inert,echo.aria,echo.pointer,echo.contained,echo.hit,echo.clicks],[true,'true','none',true,true,0]);
     if(screenshots)await page.screenshot({path:'glass-module-screenshots/'+name+'-'+label+'-back-touch-echo.png',animations:'allow'});
     await back.evaluate(n=>n.querySelector('[data-schola-touch-ring]')?.getAnimations()[0]?.play());
     await page.waitForFunction(()=>!document.querySelector('[data-schola-touch-clip],[data-schola-touch-static]'));
     for(const kind of ['drag','second','cancel','outside','scroll','document-scroll','element-scroll'])assert.deepEqual(await gesture(kind),{count:0,clicks:0},kind);
     const during=await gesture('complete');
     assert.equal(during.count,1,JSON.stringify(during));
     await page.evaluate(()=>window.dispatchEvent(new Event('scroll')));
     await page.waitForFunction(()=>!document.querySelector('[data-schola-touch-clip],[data-schola-touch-static]'));
     await page.emulateMedia({reducedMotion:'reduce'});
     await page.waitForFunction(()=>matchMedia('(prefers-reduced-motion: reduce)').matches);
     assert.deepEqual(await gesture('complete'),{count:0,clicks:0});
     await page.emulateMedia({reducedMotion:'no-preference'});
     await page.waitForFunction(()=>!matchMedia('(prefers-reduced-motion: reduce)').matches&&document.documentElement.dataset.moduleOptics==='fallback');
   };
   await search.blur();
   await auditBackEcho(back,'latinismos');
   await page.setViewportSize({width:390,height:844});
   await page.waitForFunction(()=>!document.querySelector('[data-schola-module-rim-slide]'));
   await page.waitForFunction(()=>{
     const group=document.querySelector('.mode-nav'),selected=group.querySelector('button[aria-pressed="true"]');
     return Math.abs(parseFloat(group.style.getPropertyValue('--schola-finish-w'))-selected.getBoundingClientRect().width)<1;
   });
   assert.ok(await page.locator('[data-schola-module-finish]').count()<=24);
   await page.emulateMedia({reducedMotion:'reduce'});
   await practice.click();
   await page.waitForFunction(()=>document.querySelector('#practice-tab').getAttribute('aria-pressed')==='true'&&!document.querySelector('.mode-nav [data-schola-rim-ring]').getAnimations().length&&getComputedStyle(document.querySelector('.mode-nav > [data-schola-rim-clip] > [data-schola-rim-ring]')).transform==='none');
   await page.locator('#schola-module-style').selectOption('classic');
   await page.waitForFunction(()=>!document.querySelector('[data-schola-module-rim],[data-schola-rim-clip],[data-schola-module-finish],[data-schola-module-gleam],[data-schola-module-ui],[data-schola-local-sweep],[data-schola-selector-command],[data-schola-card-glint]'));
   // Native Latinismos study cards have a real progress checkbox. The
   // decorative entry must not move that control or read/change its value.
   await page.emulateMedia({reducedMotion:'no-preference'});
   await page.setViewportSize({width:834,height:1800});
   await study.click();
   await page.mouse.move(1,1);
   await page.evaluate(()=>window.scrollTo(0,0));
   await page.waitForFunction(()=>document.querySelector('#cards > article.entry > label.check > input'));
   const cardGeometry=()=>page.locator('#cards > article.entry').evaluateAll(nodes=>nodes.map((n,index)=>{
     const r=n.getBoundingClientRect(),h=n.querySelector('h2').getBoundingClientRect(),input=n.querySelector('label.check > input'),q=input.getBoundingClientRect(),css=getComputedStyle(n);
     return {index,w:r.width,h:r.height,titleX:h.x-r.x,titleY:h.y-r.y,titleW:h.width,titleH:h.height,checkX:q.x-r.x,checkY:q.y-r.y,checkW:q.width,checkH:q.height,checked:input.checked,transform:css.transform,opacity:css.opacity};
   }));
   const originalStudy=await cardGeometry();
   await page.evaluate(()=>{
     const cards=document.querySelector('#cards'),seen=new WeakSet();window.__studyContours=[];
     const read=()=>{
       for(const ring of cards.querySelectorAll('[data-schola-card-arrival-ring]')){
         const clip=ring.parentElement,card=clip.parentElement,a=ring.getAnimations()[0];
         if(!a||seen.has(a))continue;
         seen.add(a);a.pause();a.currentTime=Number(a.effect.getTiming().delay)+180;
         const r=card.getBoundingClientRect(),h=card.querySelector('h2').getBoundingClientRect(),input=card.querySelector('label.check > input'),q=input.getBoundingClientRect(),css=getComputedStyle(card);
         window.__studyContours.push({index:[...cards.querySelectorAll(':scope > article.entry')].indexOf(card),w:r.width,h:r.height,titleX:h.x-r.x,titleY:h.y-r.y,titleW:h.width,titleH:h.height,checkX:q.x-r.x,checkY:q.y-r.y,checkW:q.width,checkH:q.height,checked:input.checked,transform:css.transform,opacity:css.opacity,delay:a.effect.getTiming().delay,duration:a.effect.getTiming().duration,inert:clip.inert&&clip.getAttribute('aria-hidden')==='true'&&getComputedStyle(clip).pointerEvents==='none'&&getComputedStyle(clip).contain.includes('paint'),ringOpacity:Number(getComputedStyle(ring).opacity),ringTransform:getComputedStyle(ring).transform,hostAnimations:card.getAnimations().filter(animation=>animation.effect?.getKeyframes().some(frame=>['transform','translate','scale','opacity'].some(key=>key in frame))).length});
       }
     };
     const observer=new MutationObserver(read);observer.observe(cards,{subtree:true,childList:true});
     window.__stopStudyContours=()=>observer.disconnect();
   });
   await page.locator('#schola-module-style').selectOption('glass');
   await page.waitForFunction(()=>window.__studyContours.length>=2);
   const arrivals=await page.evaluate(()=>window.__studyContours);
   assert.ok(arrivals.length<=3,name+' card budget');
   assert.deepEqual(arrivals.map(x=>x.delay).sort((a,b)=>a-b),Array.from({length:arrivals.length},(_,i)=>55*i));
   for(const arrival of arrivals){
     const {delay,duration,inert,ringOpacity,ringTransform,hostAnimations,...geometry}=arrival,original=originalStudy[geometry.index];
     assert.equal(duration,520);assert.ok(inert&&ringOpacity>.1&&ringTransform!=='none'&&hostAnimations===0,JSON.stringify(arrival));
     assert.equal(geometry.checked,original.checked);assert.equal(geometry.transform,original.transform);assert.equal(geometry.opacity,original.opacity);
     for(const key of ['w','h','titleX','titleY','titleW','titleH','checkX','checkY','checkW','checkH'])assert.ok(Math.abs(geometry[key]-original[key])<.75,key+' '+JSON.stringify({geometry,original}));
   }
   if(screenshots)await page.screenshot({path:'glass-module-screenshots/'+name+'-latinismos-study-contours.png',animations:'allow'});
   // Focus on the actual native checkbox must cancel this card's rim,
   // without toggling it. The next Space press must still toggle once.
   const firstCard=page.locator('#cards > article.entry').nth(arrivals[0].index),progress=firstCard.locator('label.check > input');
   await progress.focus();
   await page.waitForFunction(index=>!document.querySelectorAll('#cards > article.entry')[index].querySelector('[data-schola-card-arrival-clip]'),arrivals[0].index);
   assert.equal(await progress.isChecked(),arrivals[0].checked);assert.equal(await progress.evaluate(n=>n===document.activeElement),true);
   await progress.press('Space');assert.equal(await progress.isChecked(),!arrivals[0].checked);
   await progress.press('Space');assert.equal(await progress.isChecked(),arrivals[0].checked);
   await page.evaluate(()=>{
     window.__stopStudyContours();delete window.__stopStudyContours;delete window.__studyContours;
     for(const ring of document.querySelectorAll('[data-schola-card-arrival-ring]'))ring.getAnimations()[0]?.play();
   });
   await page.waitForFunction(()=>!document.querySelector('[data-schola-card-arrival-clip]'));
   // Search rebuilds the native cards. While typing, no entry springs
   // or progress decorations may compete with the caret.
   await search.focus();await search.fill('a');
   await page.waitForFunction(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r(true)))));
   assert.equal(await page.locator('#cards [data-schola-card-arrival-clip]').count(),0);
   assert.equal(await search.inputValue(),'a');assert.equal(await search.evaluate(n=>document.activeElement===n),true);
   await page.locator('#schola-module-style').selectOption('classic');
   await page.waitForFunction(()=>!document.querySelector('[data-schola-card-arrival-clip],[data-schola-card-arrival-static]'));
   // Native navigation cards have a larger, separately bounded CSS echo.
   // Force WebGL failure in this same context, not a simulated material.
   await page.setViewportSize({width:834,height:1194});
   await page.goto(base+'apps/etymologicon/index.html');
   await page.locator('#schola-module-style').selectOption('glass');
   const auditCardEcho=async(card,label)=>{
     await card.scrollIntoViewIfNeeded();
     await card.blur();await page.mouse.move(1,1);
     await page.waitForFunction(()=>document.documentElement.dataset.moduleOptics==='fallback'&&!document.querySelector('[data-schola-card-arrival-clip],[data-schola-card-glint],[data-schola-optics-canvas]'));
     const result=await card.evaluate(n=>{
       const rect=n.getBoundingClientRect(),label=n.querySelector('strong,.home-choice-title');
       const state=()=>{const r=n.getBoundingClientRect(),q=label?.getBoundingClientRect(),s=getComputedStyle(n);return {geometry:[r.x,r.y,r.width,r.height],label:q&&[q.x-r.x,q.y-r.y,q.width,q.height],text:n.textContent,href:n.getAttribute('href'),word:n.getAttribute('data-study-word'),fill:s.backgroundColor,image:s.backgroundImage,ink:s.color,transform:s.transform,scale:s.scale,opacity:s.opacity};};
       const before=state(),event=(type,id,dx=0,primary=true,target=n)=>target.dispatchEvent(new PointerEvent(type,{bubbles:true,pointerType:'touch',pointerId:id,isPrimary:primary,button:0,clientX:rect.left+rect.width/2+dx,clientY:rect.top+rect.height/2}));
       let clicks=0;const listener=()=>clicks++;n.addEventListener('click',listener);
       try{
         event('pointerdown',91);event('pointerup',91);
         const clip=n.querySelector(':scope>[data-schola-touch-clip]'),ring=clip?.firstElementChild,a=ring?.getAnimations()[0];
         if(!a)return {missing:true,before,style:document.documentElement.dataset.moduleStyle,optics:document.documentElement.dataset.moduleOptics,marked:n.dataset.scholaModuleGlass,command:n.hasAttribute('data-schola-card-command'),host:!!n.closest('[data-schola-optics-host]'),focus:document.activeElement?.tagName};
         a.pause();a.currentTime=55;
         const hit=document.elementFromPoint(rect.left+rect.width/2,rect.top+rect.height/2);
         return {before,after:state(),duration:a.effect.getTiming().duration,opacity:Number(getComputedStyle(ring).opacity),inert:clip.inert,aria:clip.getAttribute('aria-hidden'),pointer:getComputedStyle(clip).pointerEvents,contained:getComputedStyle(clip).contain.includes('paint'),hit:n.contains(hit)&&!hit?.closest('[data-schola-touch-clip]'),clicks,count:document.querySelectorAll('[data-schola-touch-clip]').length};
       }finally{n.removeEventListener('click',listener);}
     });
     assert.ok(!result.missing,JSON.stringify(result));assert.deepEqual(result.after,result.before);
     assert.equal(result.duration,160);assert.ok(result.opacity>.2);
     assert.deepEqual([result.inert,result.aria,result.pointer,result.contained,result.hit,result.clicks,result.count],[true,'true','none',true,true,0,1]);
     if(screenshots)await page.screenshot({path:'glass-module-screenshots/'+name+'-'+label+'-card-touch-echo.png',animations:'allow'});
     await card.evaluate(n=>n.querySelector('[data-schola-touch-ring]')?.getAnimations()[0]?.play());
     await page.waitForFunction(()=>!document.querySelector('[data-schola-touch-clip],[data-schola-touch-static]'));
     const cancelled=await card.evaluate(n=>{
       const r=n.getBoundingClientRect(),event=(type,id,dx=0,target=n)=>target.dispatchEvent(new PointerEvent(type,{bubbles:true,pointerType:'touch',pointerId:id,isPrimary:true,button:0,clientX:r.left+r.width/2+dx,clientY:r.top+r.height/2}));
       event('pointerdown',92);event('pointermove',92,15);event('pointermove',92);event('pointerup',92);
       return document.querySelectorAll('[data-schola-touch-clip]').length;
     });
     assert.equal(cancelled,0);
     // A real card above the height budget must not create even a
     // clipped decoration. The normal native dimensions are restored.
     const oversized=await card.evaluate(n=>{
       const previous=n.style.getPropertyValue('min-height'),priority=n.style.getPropertyPriority('min-height');
       try{
         n.style.setProperty('min-height','401px','important');
         const r=n.getBoundingClientRect();
         for(const type of ['pointerdown','pointerup'])n.dispatchEvent(new PointerEvent(type,{bubbles:true,pointerType:'touch',pointerId:95,isPrimary:true,button:0,clientX:r.left+r.width/2,clientY:r.top+r.height/2}));
         return {height:r.height,count:document.querySelectorAll('[data-schola-touch-clip]').length};
       }finally{if(previous)n.style.setProperty('min-height',previous,priority);else n.style.removeProperty('min-height');}
     });
     assert.ok(oversized.height>400,JSON.stringify(oversized));
     assert.equal(oversized.count,0);
   };
   const home=page.locator('a.home-choice[data-schola-card-command]').first();
   await home.waitFor();await auditCardEcho(home,'etymologicon');
   const destination=new URL(await home.getAttribute('href'),page.url()).href;
   await home.press('Enter');await page.waitForURL(destination);
   await page.goto(base+'apps/evolucion-fonetica/index.html');
   await page.waitForFunction(()=>document.documentElement.dataset.moduleStyle==='glass');
   await page.locator('#nav-study').click();
   const word=page.locator('.study-word-button[data-schola-card-command]').first();
   await word.waitFor();await auditCardEcho(word,'evolutio');
   await word.press('Enter');
   await page.waitForFunction(()=>document.querySelector('.study-word-card')&&document.querySelector('.study-detail-nav'));
   const article=page.locator('.study-word-card').first();
   await article.scrollIntoViewIfNeeded();
   const articleEcho=await article.evaluate(n=>{
     const r=n.getBoundingClientRect();
     for(const type of ['pointerdown','pointerup'])n.dispatchEvent(new PointerEvent(type,{bubbles:true,pointerType:'touch',pointerId:93,isPrimary:true,button:0,clientX:r.left+r.width/2,clientY:r.top+r.height/2}));
     return document.querySelectorAll('[data-schola-touch-clip]').length;
   });
   assert.equal(articleEcho,0);
   await page.locator('[data-study-back]').first().click();await word.waitFor();
   await page.emulateMedia({reducedMotion:'reduce'});
   const reduced=await word.evaluate(n=>{
     const r=n.getBoundingClientRect();
     for(const type of ['pointerdown','pointerup'])n.dispatchEvent(new PointerEvent(type,{bubbles:true,pointerType:'touch',pointerId:94,isPrimary:true,button:0,clientX:r.left+r.width/2,clientY:r.top+r.height/2}));
     return {motion:matchMedia('(prefers-reduced-motion: reduce)').matches,count:document.querySelectorAll('[data-schola-touch-clip]').length};
   });
   assert.deepEqual(reduced,{motion:true,count:0});
   await page.locator('#schola-module-style').selectOption('classic');
   await page.waitForFunction(()=>!document.querySelector('[data-schola-touch-clip],[data-schola-touch-static],[data-schola-card-command]'));
   // Morfología previously had no allowlisted CSS echo at all.
   await page.emulateMedia({reducedMotion:'no-preference'});
   await page.goto(base+'apps/morfologia/index.html');
   await page.locator('#schola-module-style').selectOption('glass');
   const morfBack=page.locator('a.schola-back[href]');
   await morfBack.waitFor();
   await page.evaluate(()=>{if(document.activeElement instanceof HTMLElement)document.activeElement.blur();});
   await auditBackEcho(morfBack,'morfologia');
   const portal=new URL(await morfBack.getAttribute('href'),page.url()).href;
   await morfBack.press('Enter');await page.waitForURL(portal);
   await page.waitForFunction(()=>!document.querySelector('[data-schola-touch-clip],[data-schola-touch-static]'));
   assert.deepEqual(errors,[]);
   await context.close();
  }finally{await browser.close();}
 }
 // Exact offline resources in a real isolated service worker; optics can be
 // requested for the first time with the network disconnected.
 const browser=await chromium.launch({headless:true,args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});
 try{
   const ctx=await browser.newContext({viewport:{width:834,height:1194}});
   const page=await ctx.newPage();
   await page.goto(base+'apps/etymologicon/index.html');
   await page.evaluate(()=>navigator.serviceWorker.ready);
   await page.waitForFunction(()=>Boolean(navigator.serviceWorker.controller),null,{timeout:20000});
   await ctx.setOffline(true);
   await page.reload({waitUntil:'domcontentloaded'});
   await page.locator('#schola-module-style').selectOption('glass');
   await page.waitForFunction(()=>document.documentElement.dataset.moduleOptics==='webgl',null,{timeout:20000});
   assert.equal(await page.locator('.home-choice[data-schola-module-glass="card"]').count(),2);
   await ctx.close();
 }finally{await browser.close();}
 console.log('Module Glass: eight study modules, real optics, reversible native controls, reduced motion and offline verified.');
}finally{await new Promise(r=>server.close(r));}
