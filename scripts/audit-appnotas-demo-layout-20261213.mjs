import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {readFile,stat,mkdir,writeFile} from 'node:fs/promises';
import {resolve,join,extname,sep} from 'node:path';
import {chromium,webkit} from 'playwright';
const dist=resolve(process.argv[2]||'audit-appnotas/dist'),engine=process.argv[3];
assert.ok(['chromium','webkit'].includes(engine));
const mime={'.html':'text/html; charset=utf-8','.css':'text/css; charset=utf-8','.js':'text/javascript; charset=utf-8','.mjs':'text/javascript; charset=utf-8','.json':'application/json','.svg':'image/svg+xml','.png':'image/png','.webmanifest':'application/manifest+json'};
const server=createServer(async(req,res)=>{
 try{
  const path=new URL(req.url,'http://localhost').pathname;
  const file=resolve(dist,'.'+decodeURIComponent(path)+(path.endsWith('/')?'index.html':''));
  if(!file.startsWith(dist+sep)||!(await stat(file)).isFile())throw Error('outside dist');
  res.writeHead(200,{'content-type':mime[extname(file)]||'application/octet-stream'});res.end(await readFile(file));
 }catch{res.writeHead(404);res.end('Not found');}
});
await new Promise(ok=>server.listen(0,'127.0.0.1',ok));
const base='http://127.0.0.1:'+server.address().port+'/';
const output='audit-appnotas-layout-'+engine;
await mkdir(output,{recursive:true});
const coverage=[],candidates=[],errors=[],seen=new Set();
let browser,context;
function measure(){
 const css=e=>getComputedStyle(e);
 const rect=e=>e.getBoundingClientRect();
 const box=r=>[r.x,r.y,r.width,r.height].map(n=>Math.round(n*10)/10);
 const id=e=>e.id?'#'+e.id:e.tagName.toLowerCase()+'.'+[...e.classList].slice(0,2).join('.');
 const label=e=>(e.getAttribute('aria-label')||e.innerText||e.getAttribute('title')||'').trim().replace(/\s+/g,' ').slice(0,120);
 const dialog=document.querySelector('dialog[open]');
 const scope=dialog||document.body;
 function visible(e){
  if(e.closest('[hidden],[inert],[aria-hidden=true]'))return false;
  const closed=e.closest('details:not([open])');
  if(closed&&!closed.querySelector(':scope > summary')?.contains(e))return false;
  const r=rect(e),s=css(e);
  if(r.width<=0||r.height<=0||s.visibility!=='visible'||s.display==='none')return false;
  for(let p=e;p&&p!==document.body;p=p.parentElement){
   if(css(p).display==='none'||Number(css(p).opacity)<.01)return false;
  }
  return true;
 }
 function clipped(e,r){
  let x1=Math.max(0,r.left),x2=Math.min(innerWidth,r.right),y1=Math.max(0,r.top),y2=Math.min(innerHeight,r.bottom);
  for(let p=e.parentElement;p&&p!==document.body;p=p.parentElement){
   const s=css(p),q=rect(p);
   if(/auto|scroll|clip|hidden/.test(s.overflowX)){x1=Math.max(x1,q.left);x2=Math.min(x2,q.right);}
   if(/auto|scroll|clip|hidden/.test(s.overflowY)){y1=Math.max(y1,q.top);y2=Math.min(y2,q.bottom);}
  }
  return {x1,x2,y1,y2,area:Math.max(0,x2-x1)*Math.max(0,y2-y1)};
 }
 function insideScrollX(e,r){
  for(let p=e.parentElement;p&&p!==document.body;p=p.parentElement){
   if(/auto|scroll/.test(css(p).overflowX)&&p.scrollWidth>p.clientWidth+2)return true;
  }
  return false;
 }
 const problems=[];
 const controls=[...scope.querySelectorAll('button,select,input:not([type=hidden]),summary,[role=menuitem],a[href]')].filter(visible);
 const add=(type,e,extra={})=>problems.push({type,element:id(e),label:label(e),rect:box(rect(e)),...extra});
 if(document.documentElement.scrollWidth>innerWidth+2)problems.push({type:'page-overflow',element:'html',pixels:document.documentElement.scrollWidth-innerWidth,offenders:[...scope.querySelectorAll('*')].filter(e=>visible(e)&&!insideScrollX(e,rect(e))&&rect(e).right>innerWidth+3).slice(0,12).map(e=>({element:id(e),label:label(e),rect:box(rect(e))}))});
 if(dialog&&rect(dialog).width>innerWidth+2) add('dialog-overflow',dialog);
 for(const e of controls){
  const r=rect(e),s=css(e);
  if(e.matches('a')&&s.display==='inline')continue;
  if((r.left< -2||r.right>innerWidth+2)&&!insideScrollX(e,r))add('control-outside-viewport',e);
  if(e.matches('button,summary,[role=menuitem]')&&r.width>4&&r.height>4&&(r.width<24||r.height<24))add('small-target-candidate',e);
  if(e.matches('button,[role=menuitem]')&&e.clientWidth>0&&e.scrollWidth>e.clientWidth+3&&s.textOverflow!=='ellipsis')add('control-content-overflow',e,{client:e.clientWidth,scroll:e.scrollWidth});
  if(!e.matches('button,[role=menuitem],summary'))continue;
  const walker=document.createTreeWalker(e,NodeFilter.SHOW_TEXT);let n;
  while(n=walker.nextNode()){
   if(!n.nodeValue.trim()||!n.parentElement||!visible(n.parentElement)||n.parentElement.closest('svg,.visually-hidden'))continue;
   const range=document.createRange();range.selectNodeContents(n);
   const outside=[...range.getClientRects()].find(q=>q.width>2&&q.height>2&&(q.left<r.left-3||q.right>r.right+3||q.top<r.top-3||q.bottom>r.bottom+3));
   if(outside&&s.textOverflow!=='ellipsis'){add('control-text-outside',e,{text:n.nodeValue.trim().slice(0,100),textRect:box(outside)});break;}
  }
 }
 // Only compare controls with actually exposed overlapping painted areas.
 // Sticky table columns, intentional scroll containers and modal background
 // are excluded; candidate occlusion is checked via elementFromPoint.
 for(const e of controls){
  const r=rect(e),v=clipped(e,r);
  if(e.disabled||v.area<Math.min(80,r.width*r.height*.4)||v.area<r.width*r.height*.75||e.closest('table,.room-scroll'))continue;
  const x=(v.x1+v.x2)/2,y=(v.y1+v.y2)/2,h=document.elementFromPoint(x,y);
  if(!h||e.contains(h)||h.contains(e)||h.closest('label')?.contains(e))continue;
  const other=h.closest('button,select,input,summary,[role=menuitem],a[href]');
  if(other&&other!==e&&!other.contains(e)&&!e.contains(other))add('covered-control-candidate',e,{cover:id(other),coverLabel:label(other),coverRect:box(rect(other))});
 }
 return {problems,controls:controls.length,width:innerWidth,height:innerHeight,documentWidth:document.documentElement.scrollWidth,theme:document.documentElement.dataset.theme||'',style:document.documentElement.dataset.appnotasStyle||''};
}
async function scan(page,state){
 await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
 const m=await page.evaluate(measure);
 const sample={engine,state,width:m.width,height:m.height,theme:m.theme,style:m.style,controls:m.controls,candidates:m.problems.length};
 coverage.push(sample);console.log('COVERAGE '+JSON.stringify(sample));
 const added=[];
 for(const p of m.problems){
  const key=JSON.stringify([p.type,p.element,p.label,p.cover||'',p.text||'']);
  if(seen.has(key))continue;seen.add(key);const item={...sample,...p};candidates.push(item);added.push(item);
 }
 if(added.length){
  const name=String(coverage.length).padStart(3,'0')+'-'+state.replace(/[^a-zA-Z0-9-]+/g,'-')+'.png';
  await page.screenshot({path:join(output,name),animations:'disabled'}).catch(()=>{});
  for(const item of added.slice(0,25))console.log('CANDIDATE '+JSON.stringify(item));
 }
}
async function disclosure(page,selector,open){
 const summary=page.locator(selector+'> summary').first();
 if(!await summary.isVisible())return false;
 if(await summary.evaluate(n=>n.parentElement.open)!==open)await summary.click({timeout:3500});
 return true;
}
async function modal(page,selector,name){
 const opener=page.locator(selector).first();
 if(!await opener.isVisible()||!await opener.isEnabled())return;
 await opener.click({timeout:3500});
 await page.locator('#modal[open]').waitFor({timeout:3500});
 await scan(page,name);
 // Escape is an actual native dismissal; never submit or save.
 await page.keyboard.press('Escape');
 await page.locator('#modal').waitFor({state:'hidden',timeout:3500});
}
async function themeAndStyle(page,theme,style){
 await disclosure(page,'.header-tools',true);
 await page.locator('#theme-select').selectOption(theme);
 await disclosure(page,'.header-tools',true);
 await page.locator('#appnotas-style').selectOption(style);
 await page.waitForFunction(style=>document.documentElement.dataset.appnotasStyle===style,style);
 await disclosure(page,'.header-tools',false);
}
try{
 browser=await ({chromium,webkit}[engine]).launch({headless:true,...(engine==='chromium'?{args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']}: {})});
 context=await browser.newContext({viewport:{width:320,height:844},hasTouch:true,locale:'es-ES',reducedMotion:'reduce',serviceWorkers:'block'});
 await context.route('**/*',r=>new URL(r.request().url()).origin===new URL(base).origin&&['GET','HEAD'].includes(r.request().method())?r.continue():r.abort());
 const page=await context.newPage();
 page.on('pageerror',e=>errors.push(String(e.message).slice(0,240)));
 const response=await page.goto(base,{waitUntil:'load'});assert.equal(response.status(),200);
 await page.locator('#password').waitFor();
 await scan(page,'unlock');
 // Real built-in demo. Disposable context, synthetic password, loopback only.
 await page.locator('#password').fill('Synthetic-demo-only-2026');
 await page.locator('#confirm-password').fill('Synthetic-demo-only-2026');
 await page.locator('[data-create-mode=demo]').click();
 await page.locator('.notebook-panel').waitFor({timeout:20000});
 for(const [width,height] of [[320,844],[390,844],[820,1180],[1180,820],[1280,900]]){
  await page.setViewportSize({width,height});
  for(const theme of ['light','dark','oled']){
   for(const style of ['classic','glass']){
    await themeAndStyle(page,theme,style);
    await page.locator('button[data-tab=cuaderno]').first().click();
    await scan(page,'grades-'+theme+'-'+style);
    await disclosure(page,'.header-tools',true);await scan(page,'header-tools');await disclosure(page,'.header-tools',false);
    await disclosure(page,'.group-actions-disclosure',true);await scan(page,'group-actions');await disclosure(page,'.group-actions-disclosure',false);
    for(const [selector,name] of [['#new-student','new-student-dialog'],['#new-assessment','new-activity-dialog'],['#new-tracking','tracking-dialog'],['[data-grade-cell-actions-student]','grade-options-dialog']]){
     await modal(page,selector,name);
    }
    const term=page.locator('.term-button[data-period-choice]').first();
    if(await term.isVisible()){
     await term.scrollIntoViewIfNeeded();
     await term.click({button:'right'});
     if(await page.locator('[role=menu]').first().isVisible()){await scan(page,'period-menu');await page.keyboard.press('Escape');}
    }
    for(const tab of ['calculos','competencias','alumno','aula']){
     const control=page.locator('[data-academic-quick="'+tab+'"]').first();
     if(!await control.isVisible())break;
     await control.click();await scan(page,tab+'-'+theme+'-'+style);
    }
    await page.locator('button[data-tab=cuaderno]').first().click();
    const final=page.locator('[data-academic-quick=final]').first();
    if(await final.isVisible()){await final.click();await scan(page,'final');}
    for(const tab of ['planificador','evaluaciones','extraescolares']){
     const control=page.locator('button[data-tab="'+tab+'"]').first();if(await control.isVisible()){await control.click();await scan(page,tab+'-'+theme+'-'+style);}
    }
    await disclosure(page,'.academic-disclosure',true);
    for(const tab of ['curriculo','rubricas']){
     const control=page.locator('button[data-tab="'+tab+'"]').first();if(await control.isVisible()){await control.click();await scan(page,tab+'-'+theme+'-'+style);}
     if(tab==='rubricas')await modal(page,'#create-rubric','rubric-dialog');
    }
    await disclosure(page,'.header-tools',true);
    await page.locator('[data-tab=ajustes]').click();await scan(page,'settings');
    await page.locator('button[data-tab=cuaderno]').first().click();
   }
  }
 }
}catch(e){errors.push(String(e.stack||e).slice(0,1600));console.log('AUDIT_ERROR '+JSON.stringify(errors.at(-1)));}
finally{
 await context?.close();await browser?.close();
 server.closeAllConnections();await new Promise(done=>server.close(done));
 await writeFile(join(output,'report.json'),JSON.stringify({engine,coverage,candidates,errors},null,2)+'\n');
 console.log('SUMMARY '+JSON.stringify({engine,states:coverage.length,candidates:candidates.length,errors}));
}
assert.deepEqual(errors,[],'incomplete demo audit');
