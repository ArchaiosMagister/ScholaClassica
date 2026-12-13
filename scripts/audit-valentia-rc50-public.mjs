import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
const base='https://archaiosmagister.github.io/ValentiaEpigraphica/';
const targets=[["sw.js","3bb15bed04726c76e4226318612361f6a65453bf"],["index.html","8ee9c51228d2b90f086c14a932147a0d314bb6a0"],["glass/adapter.js","35448ec97732d9bc6caa4c6b41b0869fd9c8a1f3"],["glass/valentia.css","796fa23941c73d759f1430292f8de782d0813928"]];
for(const [path,expected] of targets){
 const r=await fetch(new URL(path,base),{redirect:'error',headers:{'Cache-Control':'no-cache'},signal:AbortSignal.timeout(20000)});
 assert.equal(r.status,200,path);
 const bytes=Buffer.from(await r.arrayBuffer());
 const hash=createHash('sha1').update('blob '+bytes.length+'\0').update(bytes).digest('hex');
 assert.equal(hash,expected,path);
 if(path==='sw.js')assert.ok(bytes.includes('1.0-rc50-cristal-catalogue-touch'));
 console.log(path,'HTTP',r.status,'exact',hash);
}
console.log('Valentia: production bytes match 54f3f7de3bb8af34f12cb98c3f97302a429db8d2');
