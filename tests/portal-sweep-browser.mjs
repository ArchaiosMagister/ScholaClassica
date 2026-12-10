import assert from 'node:assert/strict';

// Use the original wave renderer, not a fake canvas or a CSS animation.
export async function testThemeSweep(browser,base){
 const page=await browser.newPage({viewport:{width:390,height:844},deviceScaleFactor:1});
 try{
  const errors=[];page.on('pageerror',error=>errors.push(error.message));
  await page.addInitScript(()=>{
   window.__waveFrames=0;window.__wavePixels=false;
   const get=HTMLCanvasElement.prototype.getContext,seen=new WeakSet();
   HTMLCanvasElement.prototype.getContext=function(type,...args){
    const gl=get.call(this,type,...args);
    if(type==='webgl2'&&gl&&!seen.has(gl)){
     seen.add(gl);const draw=gl.drawArrays.bind(gl),canvas=this;
     gl.drawArrays=(...args)=>{
      const result=draw(...args);
      if(canvas.hasAttribute('data-sweep-band')&&!gl.isContextLost()&&gl.getParameter(gl.FRAMEBUFFER_BINDING)===null){
       window.__waveFrames++;
       if(!window.__wavePixels&&canvas.width&&canvas.height){
        const image=new Uint8Array(canvas.width*canvas.height*4);
        gl.readPixels(0,0,canvas.width,canvas.height,gl.RGBA,gl.UNSIGNED_BYTE,image);
        window.__wavePixels=image.some((v,i)=>i%4===3&&v>12);
       }
      }
      return result;
     };
    }
    return gl;
   };
  });
  await page.goto(base+'/',{waitUntil:'networkidle'});
  const setting=page.locator('#portal-sweep-option'),toggle=page.locator('#portal-theme-sweep');
  const theme=page.locator('#portal-theme');
  assert.equal(await setting.isHidden(),true);
  assert.equal(await toggle.isChecked(),false);
  assert.equal(await page.evaluate(()=>performance.getEntriesByType('resource').some(e=>e.name.endsWith('/glass-sweep.js'))),false);
  await page.locator('#portal-style').selectOption('glass');
  await page.waitForFunction(()=>document.documentElement.dataset.portalOptics==='webgl');
  assert.equal(await page.evaluate(()=>typeof document.startViewTransition),'function');
  await theme.selectOption('light');
  await page.waitForFunction(()=>document.documentElement.dataset.themeChoice==='light');
  assert.equal(await page.evaluate(()=>window.__waveFrames),0,'Sin opt-in no hay onda');
  await toggle.check();
  await page.waitForFunction(()=>document.querySelector('#portal-sweep-option').dataset.sweepState==='ready');
  await page.evaluate(()=>window.scrollTo(0,0));
  await theme.selectOption('oled');
  await page.waitForFunction(()=>document.documentElement.dataset.theme==='oled');
  await page.waitForFunction(()=>window.__waveFrames>0&&window.__wavePixels,null,{timeout:20000});
  await page.waitForFunction(()=>!document.documentElement.hasAttribute('data-sweep')&&!document.querySelector('[data-sweep-band],[data-glass-gather]'),null,{timeout:20000});
  assert.equal(await page.evaluate(()=>localStorage.getItem('scholaclassica-aspecto-v1')),'oled');
  assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('scholaclassica-shared-theme-v1')).choice),'oled');
  const frames=await page.evaluate(()=>window.__waveFrames);
  await page.emulateMedia({reducedMotion:'reduce'});
  await page.waitForFunction(()=>document.querySelector('#portal-sweep-option').hidden);
  await theme.selectOption('dark');
  await page.waitForFunction(()=>document.documentElement.dataset.theme==='dark');
  assert.equal(await page.evaluate(()=>window.__waveFrames),frames,'Movimiento reducido no inicia otra onda');
  await page.emulateMedia({reducedMotion:'no-preference'});
  await page.waitForFunction(()=>!document.querySelector('#portal-sweep-option').hidden);
  assert.equal(await toggle.isChecked(),true,'La preferencia se conserva');
  await toggle.uncheck();
  await theme.selectOption('light');
  await page.waitForFunction(()=>document.documentElement.dataset.theme==='light');
  assert.equal(await page.evaluate(()=>window.__waveFrames),frames);
  assert.deepEqual(errors,[]);
  console.log('ScholaGlass Sweep: shader WebGL2 real, píxeles, persistencia, limpieza, opt-in y movimiento reducido correctos.');
 }finally{await page.close();}
}
