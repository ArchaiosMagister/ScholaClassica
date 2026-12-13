import assert from 'node:assert/strict';
import {readFile,writeFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {join} from 'node:path';
import {generatePortalIcons} from './generate-portal-icons.mjs';
import {buildGlobalUpdates} from './build-global-updates.mjs';
import {buildPortalGlass} from './build-portal-glass.mjs';
import {buildPortalSearch} from './build-portal-search.mjs';
const CORE=[
  'schola-navigation.js','schola-navigation.css',
  'index.html','app.js','theme.js','style.css','manifest.webmanifest',
  'schola-glass.js','schola-glass.css',
  'portal/search.js','portal/search-model.js','portal/search-index.json','portal/notices.js',
  'portal/glass/adapter.js','portal/glass/resource-touch.js','portal/glass/surface.js','portal/glass/search-growth.js','portal/glass/course-popup.js','portal/glass/touch-activation.js','portal/glass/help-accordion.js','portal/glass/button-group.js','portal/glass/detail-popover.js','portal/glass/engine.js','portal/glass/dom-snapshot.js','portal/glass/theme-sweep.js','portal/glass/glass-sweep.js','portal/glass/glass-gather.js','portal/glass/glass-wave-model.js','portal/glass/glass-wave-renderer.js','portal/glass/LICENSE.txt','portal/glass/upstream.json',
  'portal/epigrafia.webp',
  'icons/icon.svg','icons/icon-192.png','icons/icon-512.png',
  'icons/icon-maskable-512.png','icons/apple-touch-icon.png'
];
export async function buildPortalPwa(out,root){
  await generatePortalIcons(out);
  await buildPortalGlass(out,root);
  await buildPortalSearch(out);
  // El inventario se genera sobre el artefacto final, incluidos los módulos futuros.
  await buildGlobalUpdates(out);
  const manifest=JSON.parse(await readFile(join(out,'manifest.webmanifest'),'utf8'));
  assert.equal(manifest.scope,'./');
  assert.equal(manifest.start_url,'./');
  assert.equal(manifest.display,'standalone');
  const template=await readFile(join(root,'scripts/portal-sw.template.js'),'utf8');
  const marker='__SCHOLA_PORTAL_CACHE_VERSION__';
  assert.equal(template.split(marker).length,2,'El marcador de versión debe ser único');
  const hasher=createHash('sha256');hasher.update(template);
  for(const path of CORE){
    hasher.update(path+'\0');hasher.update(await readFile(join(out,path)));
  }
  const version=hasher.digest('hex').slice(0,20);
  await writeFile(join(out,'sw.js'),template.replace(marker,version));
  console.log('ScholaClassica: PWA del portal generada con caché independiente schola-portal-'+version);
}
