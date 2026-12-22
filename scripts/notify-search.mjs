// Submission uses the public, per-domain IndexNow proof file. No API tokens are required.
// Running without --submit is read-only. Never report indexing from HTTP status alone.
import { readFileSync, readdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const origin='https://boomeroff.com';
const dist=resolve(import.meta.dirname,'../dist');
const read=file=>readFileSync(resolve(dist,file),'utf8');
const locs=xml=>Array.from(xml.matchAll(/<loc>([^<]+)<\/loc>/g),m=>m[1]);
const urlList=locs(read('sitemap.xml'));
const keyFiles=readdirSync(dist).filter(f=>/^[a-f0-9]{32}\.txt$/.test(f));
if (keyFiles.length!==1) throw Error('Expected one public IndexNow proof file');
const key=read(keyFiles[0]).trim();
const keyLocation=origin+'/'+keyFiles[0];
if (key+'.txt'!==keyFiles[0] || !urlList.length || urlList.length>10000 ||
    new Set(urlList).size!==urlList.length || !urlList.every(url=>/^https:\/\/boomeroff\.com\/(?:[a-z0-9-]+\/)*$/.test(url)))
  throw Error('Invalid proof or out-of-scope URLs');

export async function notify({submit=false,request=fetch}={}) {
 const get=async (url,mime)=>{
   const res=await request(url,{redirect:'error',signal:AbortSignal.timeout(15000)});
   if(res.status!==200 || !(res.headers.get('content-type')||'').includes(mime) ||
      /noindex|none/i.test(res.headers.get('x-robots-tag')||''))throw Error('Unexpected status, type or noindex at '+url);
   return res.text();
 };
 const sitemap=await get(origin+'/sitemap.xml','xml');
 if(locs(sitemap).sort().join('\n')!==[...urlList].sort().join('\n')) throw Error('Production sitemap differs from the build. No URLs submitted.');
 if((await get(keyLocation,'text/plain')).trim()!==key) throw Error('Proof is not live');
 if(!(await get(origin+'/robots.txt','text/plain')).includes('Sitemap: '+origin+'/sitemap.xml')) throw Error('Missing sitemap in robots.txt');
 for(let i=0;i<urlList.length;i+=4){
   await Promise.all(urlList.slice(i,i+4).map(async url=>{
     const live=await get(url,'text/html');
     const expected=read(new URL(url).pathname.slice(1)+'index.html');
     const title=expected.match(/<title>[^<]+<\/title>/)?.[0];
     if(!title || !live.includes(title) || !live.includes('<link rel="canonical" href="'+url+'"') ||
         !live.includes(expected.match(/<html lang="[^"]+"/)[0]) ||
         /<meta[^>]+(?:noindex|content="none")/i.test(live))throw Error('Wrong page or SPA fallback at '+url);
   }));
 }
 if(!submit)return {verified:urlList.length,submitted:0};
 const result=await request('https://api.indexnow.org/indexnow',{
    method:'POST',redirect:'error',headers:{'Content-Type':'application/json; charset=utf-8'},
    body:JSON.stringify({host:'boomeroff.com',key,keyLocation,urlList}),signal:AbortSignal.timeout(20000)
 });
 if(![200,202].includes(result.status))throw Error('IndexNow response '+result.status+' — check before retrying');
 return {verified:urlList.length,submitted:urlList.length,status:result.status,receipt:result.status===202?'key verification pending':'received, indexing unconfirmed'};
}

if(process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href){
 try {console.log(await notify({submit:process.argv.includes('--submit')}));}
 catch(e){ console.error(e.message,e.cause?.code||'');process.exitCode=1; }
}
