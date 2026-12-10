/* Búsqueda local de recursos publicados. No consulta bancos privados. */
export function normalizeSearch(value){
  return String(value??'').normalize('NFD').replace(/\p{M}/gu,'').toLowerCase()
    .replaceAll('æ','ae').replaceAll('œ','oe').replaceAll('ς','σ')
    .replace(/[^\p{L}\p{N}]+/gu,' ').trim();
}
export function prepareSearchEntries(entries){
  return entries.map(entry=>({...entry,
    titleKey:normalizeSearch(entry.title),
    metaKey:normalizeSearch([entry.description,entry.keywords,
      entry.language==='latin'?'latín':entry.language==='griego'?'griego':'latín griego'].filter(Boolean).join(' ')),
    bodyKey:normalizeSearch(entry.text)
  }));
}
export function searchEntries(entries,query,{kind='all',language='all'}={}){
  const q=normalizeSearch(query),tokens=q.split(' ').filter(Boolean);
  return entries.flatMap(entry=>{
    if(kind!=='all'&&entry.kind!==kind)return [];
    if(language!=='all'&&entry.language!==language&&entry.language!=='mixed')return [];
    if(!tokens.length)return [{entry,score:entry.kind==='tool'?20:0}];
    const {titleKey:t,metaKey:m,bodyKey:b}=entry;
    if(!tokens.every(token=>t.includes(token)||m.includes(token)||b.includes(token)))return [];
    let score=t===q?150:t.startsWith(q)?100:t.includes(q)?75:m.includes(q)?36:b.includes(q)?12:0;
    for(const token of tokens)score+=t.split(' ').includes(token)?26:t.includes(token)?18:m.includes(token)?8:1;
    return [{entry,score}];
  }).sort((a,b)=>b.score-a.score||Number(a.entry.locale==='val')-Number(b.entry.locale==='val')||
    a.entry.title.localeCompare(b.entry.title,'es')).map(hit=>hit.entry);
}
