import assert from 'node:assert/strict';
import {mkdir,writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {chromium,webkit} from 'playwright';
import {PDFDocument} from 'pdf-lib';
import {zipSync} from 'fflate';
const engine=process.argv[2];assert.ok(['chromium','webkit'].includes(engine));
const base='https://archaiosmagister.github.io/LibellusStudio/';
const output='audit-libellus-overlap-'+engine;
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
 // Inspect loaded-document labels as well as native control faces. Explicit
 // ellipsis and scrollable previews are intentionally permitted.
 for(const e of scope.querySelectorAll('#wordFileLabel,.page-source,.download,.file-name,.document-name,#wordDetected')){
  if(!visible(e)||!e.clientWidth)continue;
  const r=rect(e),s=css(e);
  if(e.scrollWidth>e.clientWidth+4&&s.textOverflow!=='ellipsis'&&!insideScrollX(e,r))problems.push({type:'document-label-overflow',element:id(e),label:label(e),rect:box(r),client:e.clientWidth,scroll:e.scrollWidth});
 }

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
 return {problems,controls:controls.length,width:innerWidth,height:innerHeight,documentWidth:document.documentElement.scrollWidth,theme:document.documentElement.dataset.theme||'',style:document.documentElement.dataset.studioStyle||''};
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
  for(const item of added.slice(0,30))console.log('CANDIDATE '+JSON.stringify(item));
 }
}
async function openTool(page,tool){
 if(await page.locator('#homeButton').isVisible())await page.locator('#homeButton').click();
 await page.locator('[data-tool="'+tool+'"]').click();
 if(tool.startsWith('word')){
  await page.waitForFunction(()=>!document.querySelector('#wordWorkspace').hidden&&document.querySelector('#wordFile').onchange);
 }else{
  await page.waitForFunction(t=>document.querySelector('#workspace').dataset.activeTool===t&&!document.querySelector('#layoutToggle').disabled,tool);
 }
}
async function openDetails(page,selector){
 const summary=page.locator(selector+' > summary').first();
 if(await summary.isVisible()&&!await summary.evaluate(n=>n.parentElement.open))await summary.click({timeout:4000});
}
async function themeAndStyle(page,theme,style){
 const picker=page.locator('#glassStyle');
 await picker.selectOption(style);
 await page.waitForFunction(mode=>document.documentElement.dataset.studioStyle===mode,style);
 if(await page.locator('html').getAttribute('data-theme')!==theme)await page.locator('#theme').click();
 await page.waitForFunction(theme=>document.documentElement.dataset.theme===theme,theme);
}
const pdf=await PDFDocument.create();
for(let i=0;i<3;i++)pdf.addPage([200+i*10,300]).drawText('Synthetic visual audit '+(i+1),{x:15,y:160,size:11});
const prefix='AUDITORIA_FICTICIA_'+('NombreDeDocumentoExtremadamenteLargoSinEspacios_'.repeat(3));
const file={name:prefix+'.pdf',mimeType:'application/pdf',buffer:Buffer.from(await pdf.save())};
const ns='http://schemas.openxmlformats.org/wordprocessingml/2006/main',enc=s=>new TextEncoder().encode(s);
const word={name:prefix+'.docx',mimeType:'application/vnd.openxmlformats-officedocument.wordprocessingml.document',buffer:Buffer.from(zipSync({
 '[Content_Types].xml':enc('<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/></Types>'),
 'word/document.xml':enc('<w:document xmlns:w="'+ns+'"><w:body><w:p><w:r><w:t>Documento ficticio</w:t></w:r></w:p><w:sectPr><w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:left="1701" w:right="1417" w:top="1417" w:bottom="1417"/></w:sectPr></w:body></w:document>'),
 'word/styles.xml':enc('<w:styles xmlns:w="'+ns+'"/>')
}))};
const pdfTools=[['organize',[]],['annotate',['#annotationListPanel']],['booklet',['#printAdvanced']],['crop',[]],['number',[]],['compress',['#pageSelectionPanel']],['ocr',[]],['bookmarks',[]],['metadata',[]]];
const wordTools=['word','wordpage','wordtables','wordnumber'];
const sizes=[[320,844],[390,844],[820,1180],[1180,820],[1280,900]];
try{
 browser=await ({chromium,webkit}[engine]).launch({headless:true,...(engine==='chromium'?{args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']}: {})});
 context=await browser.newContext({viewport:{width:320,height:844},hasTouch:true,locale:'es-ES',reducedMotion:'reduce',serviceWorkers:'block'});
 // Public same-scope assets only. All synthetic files stay inside the
 // browser; no POST, authentication, conversion service or external API.
 await context.route('**/*',r=>{
  const u=new URL(r.request().url()),b=new URL(base);
  if(u.protocol==='blob:'&&u.origin===b.origin)return r.continue();
  return u.origin===b.origin&&u.pathname.startsWith(b.pathname)&&['GET','HEAD'].includes(r.request().method())&&!r.request().headers().authorization?r.continue():r.abort();
 });
 const page=await context.newPage();page.on('pageerror',e=>errors.push(String(e.message).slice(0,240)));
 const response=await page.goto(base,{waitUntil:'load',timeout:45000});assert.equal(response.status(),200);
 await page.waitForFunction(()=>document.querySelector('#glassStyle')&&document.documentElement.dataset.studioStyle);
 await openTool(page,'organize');
 await page.locator('#files').setInputFiles(file);
 await page.waitForFunction(()=>!document.querySelector('#files').disabled&&document.querySelectorAll('.page-card').length===3,null,{timeout:45000});
 for(const [tool,width,height,style,theme] of [
  ['annotate',320,844,'glass','light'],
  ['annotate',820,1180,'classic','light'],
  ['bookmarks',320,844,'glass','light'],
  ['metadata',320,844,'glass','light']
 ]){
  await openTool(page,tool);
  if(tool==='annotate'){
   await page.waitForFunction(()=>!document.querySelector('#annotationViewport').hidden,null,{timeout:30000});
   await openDetails(page,'#annotationListPanel');
  }
  await page.setViewportSize({width,height});
  await themeAndStyle(page,theme,style);
  await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
  const inspect=await page.evaluate(()=>{
   const root=document.querySelector('#workspace');
   const rect=e=>{const r=e.getBoundingClientRect();return [r.x,r.y,r.width,r.height].map(v=>Math.round(v*10)/10)};
   return [...root.querySelectorAll('summary')].map(e=>{
    const css=getComputedStyle(e),r=e.getBoundingClientRect(),ancestors=[];
    for(let n=e;n&&n!==root;n=n.parentElement){
     const c=getComputedStyle(n);
     ancestors.push({tag:n.tagName,id:n.id,classes:n.className,hidden:n.hidden,open:n.tagName==='DETAILS'?n.open:null,display:c.display,visibility:c.visibility,contentVisibility:c.contentVisibility,opacity:c.opacity});
    }
    const hit=r.width&&r.height&&r.top+r.height/2>=0&&r.top+r.height/2<innerHeight?document.elementFromPoint(r.left+r.width/2,r.top+r.height/2):null;
    const paint=typeof e.checkVisibility==='function'?e.checkVisibility({checkOpacity:true,checkVisibilityCSS:true,contentVisibilityAuto:true}):null;
    const range=document.createRange();range.selectNodeContents(e);
    return {parent:e.parentElement.id,text:e.textContent.trim(),innerText:e.innerText,rect:rect(e),display:css.display,visibility:css.visibility,paint,ancestors,hit:hit?{tag:hit.tagName,id:hit.id,text:hit.textContent.trim().slice(0,100),isSelf:e.contains(hit)}:null,range:[...range.getClientRects()].map(t=>[t.x,t.y,t.width,t.height])};
   }).filter(x=>x.rect[2]>0&&x.rect[3]>0);
  });
  const targets=await page.locator('#workspace summary').evaluateAll(elements=>elements.map((e,i)=>({i,visible:e.getBoundingClientRect().width>0&&e.getBoundingClientRect().height>0&&!!e.innerText.trim(),parent:e.parentElement.id,text:e.textContent.trim()})).filter(x=>x.visible));
  const controls=[];
  // Scroll each real, named disclosure into view, and test that its
  // center is reachable. Toggle twice to ensure it is a working native
  // disclosure. Do not exercise hidden or unnamed generated boxes.
  for(const t of targets){
   const node=page.locator('#workspace summary').nth(t.i);
   if(!await node.isVisible())continue;
   await node.scrollIntoViewIfNeeded();
   const hit=await node.evaluate(e=>{const r=e.getBoundingClientRect(),h=document.elementFromPoint(r.left+r.width/2,r.top+r.height/2);return {hit:h===e||e.contains(h),cover:h?.id||h?.tagName||'',top:r.top,bottom:r.bottom}});
   let toggled=false;
   if(hit.hit){
    const before=await node.evaluate(e=>e.parentElement.open);
    await node.click({timeout:3000});
    toggled=await node.evaluate(e=>e.parentElement.open)!==before;
    await node.click({timeout:3000});
   }
   controls.push({parent:t.parent,text:t.text,...hit,toggled});
  }
  const sample={engine,tool,width,height,style,theme,inspect,controls};
  coverage.push(sample);
  console.log('FOCUS '+JSON.stringify(sample));
  await page.screenshot({path:join(output,tool+'-'+width+'.png'),animations:'disabled'}).catch(()=>{});
 }
}catch(e){errors.push(String(e.stack||e).slice(0,1600));console.log('AUDIT_ERROR '+JSON.stringify(errors.at(-1)));}
finally{
 await context?.close();await browser?.close();
 await writeFile(join(output,'report.json'),JSON.stringify({engine,coverage,candidates,errors},null,2)+'\n');
 console.log('SUMMARY '+JSON.stringify({engine,states:coverage.length,candidates:candidates.length,errors}));
}
assert.deepEqual(errors,[],'incomplete Libellus audit');
