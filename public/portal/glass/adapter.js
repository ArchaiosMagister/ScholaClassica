import {mountSearchGrowth} from './search-growth.js';
import {mountGlassSurface} from './surface.js';
import {mountButtonGroup} from './button-group.js';
import {mountDetailPopover} from './detail-popover.js';
import {mountHelpTile} from './help-accordion.js';
import {mountCoursePopup} from './course-popup.js';
import {mountResourceTouch} from './resource-touch.js';
/* Adaptador DOM de ScholaClassica. El motor y el capturador MIT se conservan
   literalmente en vendor/liquid-glass, sin React ni modificación del shader. */
const root=document.documentElement;
const motion=matchMedia('(prefers-reduced-motion: reduce)');
const accessible=['(prefers-reduced-transparency: reduce)','(prefers-contrast: more)','(forced-colors: active)'].map(q=>matchMedia(q));
let records=[],generation=0,modules,failed=false;
const wantsOptics=()=>root.dataset.portalStyle==='glass'&&!motion.matches&&!accessible.some(q=>q.matches)&&!failed;
const reset=()=>{
  for(const record of records.splice(0))record.dispose();
  delete root.dataset.portalOptics;
};
function fallback(){
  failed=true;
  // No mutar las vistas mientras el motor recorre su colección por contextlost.
  queueMicrotask(()=>{reset();if(root.dataset.portalStyle==='glass')root.dataset.portalOptics='fallback';});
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
    let searchSurface;
    for(const [selector,kind] of [['.site-head nav','navigation'],['.portal-hero-actions','button-group'],['#portal-update','button'],['.course-control','control'],['.tabs','tabs'],['.portal-search-sheet','panel'],['.portal-search-filters [role="group"]','filters'],['.portal-toast-content','toast']]){
      const host=document.querySelector(selector);
      if(!host)continue;
      const record=mountGlassSurface(host,kind,engine,api,snapshot,{
        action:host.id==='portal-update',onFailure:fallback,onReady:()=>{if(!failed)root.dataset.portalOptics='webgl';}
      });
      if(record){records.push(record);if(selector==='.portal-search-sheet')searchSurface=record;}
    }
    if(!records.length){fallback();return;}
    if(searchSurface){
      const growth=mountSearchGrowth({dialog:document.getElementById('portal-search-dialog'),
        list:document.getElementById('portal-search-results'),engine,stepSpring:api.stepSpring,
        invalidate:searchSurface.invalidate});
      if(growth)records.unshift(growth);
    }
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
      const surface=mountGlassSurface(tile,'accordion',engine,api,snapshot,{
        onFailure:fallback,onReady:()=>{if(!failed)root.dataset.portalOptics='webgl';}
      });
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
for(const query of [motion,...accessible])query.addEventListener('change',sync);
mountResourceTouch();
sync();
