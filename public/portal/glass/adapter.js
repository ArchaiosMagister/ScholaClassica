import {mountButtonGroup} from './button-group.js';
import {mountDetailPopover} from './detail-popover.js';
import {mountHelpTile} from './help-accordion.js';
import {mountCoursePopup} from './course-popup.js';
/* Adaptador DOM de ScholaClassica. El motor y el capturador MIT se conservan
   literalmente en vendor/liquid-glass, sin React ni modificación del shader. */
const root=document.documentElement;
const motion=matchMedia('(prefers-reduced-motion: reduce)');
let records=[],generation=0,modules,failed=false;
const wantsOptics=()=>root.dataset.portalStyle==='glass'&&!motion.matches&&!failed;
const reset=()=>{
  for(const record of records.splice(0))record.dispose();
  delete root.dataset.portalOptics;
};
function fallback(){
  failed=true;
  // No mutar las vistas mientras el motor recorre su colección por contextlost.
  queueMicrotask(()=>{reset();if(root.dataset.portalStyle==='glass')root.dataset.portalOptics='fallback';});
}

function mount(host,kind,engine,api,snapshot){
  const {stepSpring,SPRINGS,clamp,lerp,smooth,DESIGN_HEIGHT,surfaceColorOf,rgbCss}=api;
  const {drawDom,drawAround}=snapshot;
  const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d');
  if(!ctx)return null;
  canvas.setAttribute('aria-hidden','true');
  canvas.dataset.scholaOpticsCanvas='';
  host.dataset.scholaOpticsHost=kind;
  host.prepend(canvas);
  const filters=kind==='filters',accordion=kind==='accordion',tabs=kind==='tabs'||filters,button=kind==='button'||kind==='button-group',toast=kind==='toast',panel=kind==='panel'||toast||accordion,action=host.id==='portal-update',clear=kind==='navigation'||kind==='control'||panel;
  let hovered=false,pressed=false,disposed=false,ready=false,w=host.offsetWidth,h=host.offsetHeight,selection=null,pulse=0;
  let phase=host.dataset.updateState;
  const press={x:0,v:0},sx={x:0,v:0},sy={x:0,v:0};
  const apart=()=>action&&w>=h*2.7&&h>0&&!['busy','pending','success'].includes(host.dataset.updateState);
  const drop={x:apart()?1:0,v:0},arrive={x:1,v:0};
  const travel=Array.from({length:4},()=>({x:0,v:0}));
  let target=null,traveling=false,paintKey='',paintNear;
  const controller=new AbortController(),signal=controller.signal;
  const color=value=>engine.resolveColor(value).slice(0,3);
  const dirty=()=>{if(!disposed){paintKey='';view.dirty=true;engine.wake();}};
  const repaint=()=>{if(!disposed){paintKey='';view.repaint=true;engine.wake();}};
  const measureTabs=(snap=false)=>{
    if(!tabs)return;
    const selected=host.querySelector(filters?'button[aria-pressed="true"]':'[role="tab"][aria-selected="true"]');
    if(!selected)return;
    const r=selected.getBoundingClientRect(),b=host.getBoundingClientRect();
    const next=[r.left-b.left+r.width/2,r.top-b.top+r.height/2,r.width/2,r.height/2];
    if(!target||snap||selected===selection){
      // A genuine layout change is not a change of option.
      if(!target||snap||target.some((v,i)=>Math.abs(v-next[i])>.5)){
        next.forEach((v,i)=>{travel[i].x=v;travel[i].v=0;});
      }
    }
    selection=selected;target=next;
  };
  const pageBox=(rect,padX,padY,W,H)=>({left:rect.left-padX,top:rect.top-padY,width:W,height:H});
  const skip=el=>el.hasAttribute('data-schola-optics-canvas')||
    el.hasAttribute('data-glass-skip')||(!tabs&&el===host)||
    (tabs&&el.matches(filters?'button[aria-pressed]':'[role="tab"]')&&host.contains(el))||
    (accordion&&el.classList.contains('portal-help-tile'))||!!view.near?.includes(el);
  const view={
    canvas,ctx,dirty:true,visible:!accordion&&!filters,button,pull:false,
    step(dt,still){
      if(disposed)return false;
      if(toast){
        // ARRIVE de GlassToast: masa 1, rigidez 256, amortiguación 19.2.
        if(still||!view.visible){arrive.x=1;arrive.v=0;host.style.removeProperty('--schola-toast-scale');return false;}
        const active=stepSpring(arrive,1,{omega:16,zeta:.6},dt);
        if(active)host.style.setProperty('--schola-toast-scale',String(Math.max(.75,arrive.x)));
        else host.style.removeProperty('--schola-toast-scale');
        return active;
      }
      if(tabs&&target){
        if(still)target.forEach((v,i)=>{travel[i].x=v;travel[i].v=0;});
        const active=still?false:travel.map((spring,i)=>stepSpring(spring,target[i],SPRINGS.slide,dt)).some(Boolean);
        if(traveling!==active){
          traveling=active;
          if(active)host.dataset.scholaTabsMoving='';
          else delete host.dataset.scholaTabsMoving;
          view.dirty=true;
        }
        return active;
      }
      if(!button)return false;
      if(still){for(const s of [press,sx,sy])s.x=s.v=0;drop.x=apart()?1:0;drop.v=pulse=0;return false;}
      const greeting=pulse>0;pulse=Math.max(0,pulse-dt);
      const a=stepSpring(press,pressed||greeting?1:0,SPRINGS.press,dt);
      const b=stepSpring(sx,hovered||greeting?1:0,SPRINGS.hoverX,dt);
      const c=stepSpring(sy,hovered||greeting?1:0,SPRINGS.hoverY,dt);
      const separate=apart();
      const d=action&&stepSpring(drop,separate?1:0,separate?SPRINGS.dropletOut:SPRINGS.dropletIn,dt);
      return a||b||c||d||greeting;
    },
    lens(refresh){
      if(disposed)return null;
      const rect=host.getBoundingClientRect();
      if(refresh){w=host.offsetWidth;h=host.offsetHeight;}
      if(w<2||h<2||tabs&&!target)return null;
      // Una ayuda muy larga en un móvil no necesita un framebuffer enorme:
      // conserva el cristal CSS legible y recupera la lente al encogerse.
      if(accordion&&h>Math.min(1100,innerHeight*1.5)){
        ready=false;delete host.dataset.scholaOpticsReady;
        canvas.style.visibility='hidden';return null;
      }
      if(accordion)canvas.style.removeProperty('visibility');
      // Reservar sombra y elasticidad sin producir scroll horizontal a 320 px.
      const padX=Math.max(0,Math.min(14,Math.floor(rect.left),Math.floor(innerWidth-rect.right)));
      const padY=Math.max(0,Math.min(12,Math.floor(rect.top+scrollY)));
      const width=w+2*padX,height=h+padY+Math.max(14,Math.min(36,h*.65));
      const pc=clamp(press.x);
      let cx=w/2,cy=h/2,hx=w/2,hy=h/2;
      if(tabs){[cx,cy,hx,hy]=travel.map(s=>s.x);}
      else if(button){hx+=w*.035*pc+h*.035*sx.x;hy+=h*.035*pc+h*.055*sy.x;}
      // Geometría de GlassLayer (DROPLET_GAP=.25): la gota de acción se
      // separa al descansar y vuelve al cuerpo durante la operación.
      const t=action&&w>=h*2.7?clamp(drop.x,0,1.06):0;
      const pull=h*1.25*t;
      hx=Math.max(.5,hx-pull/2);
      const droplet=t>.001?{x:w/2-h/2,r:hy,k:h*.34*smooth(0,.15,t)*(1-smooth(.8,1,t))}:undefined;
      const unit=Math.max(1,tabs?target[3]*2:Math.min(h,56))/DESIGN_HEIGHT;
      const dark=root.dataset.theme!=='light';
      const neutral=dark?'#2a281f':'#fffdf3';
      const background=surfaceColorOf(host.parentElement);
      const surface=color(background);
      const computed=getComputedStyle(host);
      // Conserva la jerarquía cromática y el contraste de la portada.
      const accent=computed.getPropertyValue('--glass-selected').trim()||(dark?'#e8d58d':'#e4d28c');
      const tint=clear||tabs&&traveling?neutral:host.id==='portal-update'?
        computed.getPropertyValue('--head-ink').trim()||accent:accent;
      const box=pageBox(rect,padX,padY,width,height);
      const radius=tabs||button?999:Math.min(h/2,parseFloat(computed.borderTopLeftRadius)||24);
      const bevel=lerp(DESIGN_HEIGHT*.42,62,pc);
      return {
        left:-padX-host.clientLeft,top:-padY-host.clientTop,width,height,unit,
        cx:padX+cx,cy:padY+cy,hx,hy,radius,bodyX:-pull/2,droplet,
        bevel:Math.min(bevel,radius/unit*1.2),shadow:.12*lerp(.55,1,pc),
        shadowSoftness:34*lerp(.6,1,pc),shadowOffset:22*lerp(.5,1,pc),
        strength:1,color:color(tint),surface,edgeClear:.2,cursorLight:true,
        border:color(dark?'#e8d58d':'#756019'),borderAlpha:clear?.18:.12,borderWidth:1,
        screenX:rect.left+cx,screenY:rect.top+cy,scale:toast?Math.max(.5,rect.width/w):1,
        reflection:{
          height:tabs?target[3]*2:Math.min(h,56),
          paint(around,reach){
            try{drawAround(around,document.body,box,reach,{skip,onStale:repaint});}
            catch{fallback();}
          }
        },
        refraction:{
          paint(back){
            // La textura procede del DOM real. El contenido interactivo sigue
            // siendo HTML; se excluye la propia lente para no duplicar sus rótulos.
            // El mismo fondo durante los muelles no se captura ni se sube otra vez.
            // Se invalida por scroll, cambios del DOM/tema, tamaño, imágenes o cohesión.
            const key=[back.canvas.width,back.canvas.height,box.left.toFixed(2),box.top.toFixed(2),
              width,height,root.dataset.theme,rgbCss(surface)].join('|');
            if(key===paintKey&&paintNear===view.near)return false;
            paintKey=key;paintNear=view.near;
            back.save();
            try{
              back.fillStyle=rgbCss(surface);
              back.fillRect(0,0,width,height);
              drawDom(back,document.body,{origin:box,
                region:{left:box.left,top:box.top,right:box.left+width,bottom:box.top+height},
                skip,onStale:repaint,cacheKey:root.dataset.theme});
            }catch{fallback();}
            finally{back.restore();}
          },
          refract:lerp(44,37,pc),magnify:0,dispersion:.12,blurCenter:.35,blurEdge:2.2,
          frost:accordion?.89:panel?(dark?.94:.92):clear?(dark?.72:.52):tabs&&traveling?.35:.93,
          blur:accordion?10.25:panel?3:clear?1.5:0
        }
      };
    },
    drawn(){
      if(disposed||failed)return;
      if(!ready){ready=true;host.dataset.scholaOpticsReady=tabs?'tabs':'surface';}
      root.dataset.portalOptics='webgl';
    },
    lost(){delete host.dataset.scholaOpticsReady;delete host.dataset.scholaTabsMoving;fallback();}
  };
  const ro=new ResizeObserver(()=>{measureTabs(true);dirty();});
  const io=new IntersectionObserver(([entry])=>{
    if(toast&&entry.isIntersecting&&!view.visible){arrive.x=.8;arrive.v=0;}
    view.visible=entry.isIntersecting;dirty();
  });
  const mo=new MutationObserver(()=>{
    measureTabs(false);
    if(action&&host.dataset.updateState!==phase){
      phase=host.dataset.updateState;
      if(phase==='success'){pulse=.22;engine.light(view,{press:true,brief:true});}
    }
    dirty();
  });
  ro.observe(host);io.observe(host);
  mo.observe(host,{subtree:tabs,attributes:true,attributeFilter:['aria-selected','aria-pressed','disabled','aria-disabled','data-update-state'],childList:true});
  // Se conservan las acciones, el foco, el teclado y el área táctil nativos.
  if(button){
    const disabled=()=>host.matches(':disabled,[aria-disabled="true"]');
    host.addEventListener('pointerenter',e=>{hovered=e.pointerType==='mouse'&&!disabled();engine.wake();},{signal});
    host.addEventListener('pointerdown',()=>{pressed=!disabled();engine.wake();},{signal});
    const release=()=>{pressed=false;engine.wake();};
    host.addEventListener('pointerleave',()=>{hovered=false;release();},{signal});
    for(const type of ['pointerup','pointercancel','blur'])window.addEventListener(type,release,{signal});
  }
  window.addEventListener('scroll',repaint,{signal,passive:true,capture:true});
  measureTabs(true);
  engine.add(view);
  return {dispose(){
    disposed=true;controller.abort();ro.disconnect();io.disconnect();mo.disconnect();
    engine.remove(view);canvas.remove();host.style.removeProperty('--schola-toast-scale');
    delete host.dataset.scholaOpticsHost;delete host.dataset.scholaOpticsReady;delete host.dataset.scholaTabsMoving;
  }};
}
async function sync(){
  const ticket=++generation;
  if(!wantsOptics()){reset();if(root.dataset.portalStyle==='glass')root.dataset.portalOptics='fallback';return;}
  if(records.length)return;
  try{
    modules??=Promise.all([import('./engine.js'),import('./dom-snapshot.js')]);
    const [api,snapshot]=await modules;
    if(ticket!==generation||!wantsOptics())return;
    if(!window.ResizeObserver||!window.IntersectionObserver)throw Error('Observadores no disponibles');
    const engine=api.getGlassEngine();
    if(!engine)throw Error('WebGL2 no disponible');
    for(const [selector,kind] of [['.site-head nav','navigation'],['.portal-hero-actions','button-group'],['#portal-update','button'],['.course-control','control'],['.tabs','tabs'],['.portal-search-sheet','panel'],['.portal-search-filters [role="group"]','filters'],['.portal-toast-content','toast']]){
      const host=document.querySelector(selector);
      if(!host)continue;
      const record=mount(host,kind,engine,api,snapshot);
      if(record)records.push(record);
    }
    if(!records.length){fallback();return;}
    const group=document.querySelector('.portal-hero-actions[data-schola-optics-host="button-group"]');
    if(group){
      const toolbar=mountButtonGroup(group);
      if(toolbar)records.push(toolbar);
    }
    const detail=mountDetailPopover({trigger:document.getElementById('portal-toast-detail'),
      toast:document.getElementById('portal-toast'),status:document.getElementById('portal-pwa-status'),
      overlay:document.getElementById('portal-detail-popover'),engine,api,snapshot,onFailure:fallback});
    if(detail)records.push(detail);
    for(const tile of document.querySelectorAll('.portal-help-tile')){
      const detail=tile.querySelector(':scope > details');
      if(!detail)continue;
      const control=mountHelpTile(detail,api);
      if(control)records.push(control);
      const surface=mount(tile,'accordion',engine,api,snapshot);
      if(surface)records.push(surface);
    }
    const host=document.querySelector('.course-control');
    if(host){
      const popup=mountCoursePopup({host,engine,api,snapshot,onFailure:fallback});
      if(popup)records.push(popup);
    }
  }catch{fallback();}
}
new MutationObserver(sync).observe(root,{attributes:true,attributeFilter:['data-portal-style']});
motion.addEventListener('change',sync);
sync();
