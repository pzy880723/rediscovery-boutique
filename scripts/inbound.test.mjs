import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {JSDOM} from 'jsdom';
const root=path.resolve(import.meta.dirname,'..');
const read=p=>fs.readFileSync(path.join(root,p),'utf8');
const stores=JSON.parse(read('seo/stores.en.json'));
const {origin,faq}=JSON.parse(read('seo/content.en.json'));
const guides=JSON.parse(read('seo/guides.en.json'));
const pages=['en/index.html',...stores.map(s=>'en/'+s.id+'/index.html'),...guides.map(g=>'en/guides/'+g.id+'/index.html')];
const regions=JSON.parse(read('seo/regions.json'));
pages.push(...Object.keys(regions).map(code=>code.toLowerCase()+'/index.html'),...stores.map(s=>'zh/'+s.id+'/index.html'));
const topics=JSON.parse(read('seo/shopping.json'));
const trips=JSON.parse(read('seo/shopping-trips.json'));
const questions=JSON.parse(read('seo/shop-questions.json'));
for (const lang of ['en','zh']) {
 pages.push(...trips.map(t=>lang+'/guides/'+t.slug+'/index.html'),lang+'/categories/index.html',...topics.filter(t=>t[lang].title).map(t=>lang+'/guides/'+(t.slug||t.id)+'/index.html'));
}
test('all visitor pages are static, accessible and uniquely canonical',()=>{
 for(const file of pages){
  const d=new JSDOM(read('dist/'+file)).window.document;
  assert.equal(d.documentElement.lang,file.startsWith('zh/')?'zh-CN':file.split('/')[0]==='zh-hant'?'zh-Hant':file.split('/')[0]);
  assert.equal(d.querySelectorAll('h1').length,1);
  assert.ok(d.querySelector('meta[name=description]').content);
  assert.equal(d.querySelector('link[rel=canonical]').href,origin+'/'+file.replace('index.html',''));
  for(const img of d.querySelectorAll('img')){assert.ok(img.alt);assert.ok(fs.existsSync(path.join(root,'dist',img.getAttribute('src'))));}
  for(const a of d.querySelectorAll('a[href^="/en/"]')){const pathname=a.getAttribute('href').split('#')[0];assert.ok(fs.existsSync(path.join(root,'dist',pathname,'index.html')));}
  assert.doesNotMatch(d.body.textContent,/TODO_CONFIRM|undefined|null/);
 }
});
test('store schema and visible addresses match source; no invented contact or geo',()=>{
 const d=new JSDOM(read('dist/en/index.html')).window.document;
 const graph=JSON.parse(d.querySelector('script[type="application/ld+json"]').textContent)['@graph'];
 assert.equal(graph.filter(n=>n['@type']==='Store').length,4);
 assert.equal(graph.filter(n=>n['@type']==='Organization').length,1);
 for(const s of stores){
  const b=graph.find(n=>n.name===s.name_en);assert.ok(b);
  assert.ok(d.body.textContent.includes(s.address_en));
  assert.ok(d.body.textContent.includes(s.address_zh));
  assert.equal(b.address.streetAddress,s.street);
  assert.equal(b.url,origin+'/en/'+s.id+'/');
  for(const [source,key] of [['geo','geo'],['opening_hours','openingHoursSpecification'],['phone','telephone'],['payment','paymentAccepted'],['map_url','hasMap']]) if(!s[source]) assert.ok(!(key in b),key);
  const own=new JSDOM(read('dist/en/'+s.id+'/index.html')).window.document;
  assert.equal(JSON.parse(own.querySelector('script[type="application/ld+json"]').textContent)['@graph'][0]['@id'],b['@id']);
  for(const link of own.querySelectorAll('.maps a')) {
   const u=new URL(link.href); assert.ok(u.protocol==='https:');
   if(!s.map_url) {
    if(u.hostname==='uri.amap.com') {assert.equal(u.searchParams.get('keyword'),s.name_zh);assert.ok(['上海市','温州市'].includes(u.searchParams.get('city')));}
    else assert.ok([s.address_zh,s.address_en].includes(u.searchParams.get('q')||u.searchParams.get('query')));
   }
  }
 }
 const f=graph.find(n=>n['@type']==='FAQPage');
 assert.equal(f.mainEntity.length,faq.length);
 for(const p of faq){assert.ok(d.body.textContent.includes(p.answer));assert.ok(f.mainEntity.some(x=>x.name===p.question&&x.acceptedAnswer.text===p.answer));}
 assert.ok(d.body.textContent.includes('368 South Xizang Road'));
 assert.ok(d.querySelector('a[href="https://www.smartshanghai.com/articles/shopping/a-tiny-basement-shop-full-of-old-japanese-toys"]'));
 assert.ok(d.body.textContent.includes("Alternative entrance: 111 Ji'an Road"));
});
test('sitemap and language alternates match generated pages',()=>{
 const sitemap=new JSDOM(read('dist/sitemap.xml'),{contentType:'text/xml'}).window.document;
 const locs=[...sitemap.getElementsByTagName('loc')].map(x=>x.textContent);
 assert.equal(new Set(locs).size,locs.length);
 assert.deepEqual(locs.sort(),[origin+'/',...pages.map(p=>origin+'/'+p.replace('index.html',''))].sort());
 const zh=new JSDOM(read('dist/index.html')).window.document;
 const en=new JSDOM(read('dist/en/index.html')).window.document;
 for(const locale of ['en','zh-CN',...Object.keys(regions),'x-default']) assert.equal(zh.querySelector('link[hreflang="'+locale+'"]').href,en.querySelector('link[hreflang="'+locale+'"]').href);
 assert.ok(read('dist/robots.txt').includes('Sitemap: '+origin+'/sitemap.xml'));
});

test('visitor articles have unique text, schema, and verified store links',()=>{
 for(const g of guides){
 const d=new JSDOM(read('dist/en/guides/'+g.id+'/index.html')).window.document;
 const graph=JSON.parse(d.querySelector('script[type="application/ld+json"]').textContent)['@graph'];
 assert.equal(graph[0]['@type'],'Article');assert.equal(graph[0].headline,g.title);
 for(const id of g.store_ids){assert.ok(d.querySelector('a[href="/en/'+id+'/"]'));assert.ok(d.body.textContent.includes(stores.find(s=>s.id===id).address_en));}
 for(const sec of g.sections)assert.ok(d.body.textContent.includes(sec.body));
 }
});

test('all directory anchors, store links and bilingual alternatives resolve to the intended target',()=>{
 const docs=new Map(pages.map(file=>['/'+file.replace('index.html',''),new JSDOM(read('dist/'+file)).window.document]));
 const titles=new Set(),descriptions=new Set();
 for(const [link,doc] of docs){
  assert.ok(!titles.has(doc.title));titles.add(doc.title);
  const desc=doc.querySelector('meta[name=description]').content;
  assert.ok(!descriptions.has(desc));descriptions.add(desc);
  assert.doesNotMatch(doc.body.textContent,/6\.9|TODO_CONFIRM|\bundefined\b|待核实|待确认/);
  const ids=[...doc.querySelectorAll('[id]')].map(el=>el.id);
  assert.equal(new Set(ids).size,ids.length,link+' duplicate ID');
  for(const anchor of doc.querySelectorAll('a[href]')){
   const url=new URL(anchor.getAttribute('href'),origin+link);
   if(url.origin!==origin||url.pathname==='/')continue;
   const target=docs.get(url.pathname);
   assert.ok(target,link+' -> '+url.pathname);
   if(url.hash)assert.ok(target.getElementById(url.hash.slice(1)),link+' -> '+url.hash);
  }
  if(!doc.querySelector('link[hreflang]'))continue;
  for(const {hreflang:locale} of doc.querySelectorAll('link[hreflang]')){
   const dest=doc.querySelector('link[hreflang="'+locale+'"]').href;
   const target=dest===origin+'/'?new JSDOM(read('dist/index.html')).window.document:docs.get(new URL(dest).pathname);
   assert.ok(target);
   assert.equal(target.querySelector('link[hreflang="'+doc.documentElement.lang+'"]').href,origin+link);
  }
 }
});
test('14 topics, two browse directories, 14 paired guides, relevant Shanghai stores only',()=>{
 assert.equal(topics.length,14);
 assert.ok(topics.every(t=>t.en.title && t.zh.title));
 assert.equal(pages.length,53);
 for(const lang of ['en','zh']){
  const hub=new JSDOM(read('dist/'+lang+'/categories/index.html')).window.document;
  assert.equal(hub.querySelectorAll('article.entry').length,topics.length);
  for(const t of topics){
   const entry=hub.getElementById(t.id);
   assert.ok(entry.textContent.includes(t[lang].label));
   assert.ok(t[lang].sections.length>=3);
   assert.equal(entry.querySelectorAll('.quick a').length,t.store_ids.length);
   const dest='/'+lang+'/guides/'+(t.slug||t.id)+'/';
   assert.ok(entry.querySelector('a[href="'+dest+'"]'));
   const doc=new JSDOM(read('dist'+dest+'index.html')).window.document;
   const data=JSON.parse(doc.querySelector('script[type="application/ld+json"]').textContent)['@graph'];
   assert.equal(data[0].headline,doc.querySelector('h1').textContent);
   assert.equal(data[0].inLanguage,doc.documentElement.lang);
   assert.ok(doc.querySelector('link[hreflang="zh-CN"]'));
   assert.equal(doc.querySelectorAll('.places .card').length,t.store_ids.length);
   for(const id of t.store_ids){
    const s=stores.find(x=>x.id===id);
    assert.equal(s.city,'Shanghai');
    assert.ok(doc.getElementById(id).textContent.includes(s.address_zh));
   }
   assert.equal(doc.querySelectorAll('.shop-question').length,2);
   for(const q of questions[t.id]) for(const txt of q[lang]) assert.ok(doc.querySelector('.copy').textContent.includes(txt));
   assert.ok(doc.body.textContent.includes(t.zh.ask));
   assert.ok(doc.body.textContent.includes(t.en.ask));
  }
 }
 for(const [index,zh,en] of [[0,'中古玩具店','toy store'],[1,'中古首饰店','vintage jewelry'],[2,'中古瓷器店','vintage ceramics'],[3,'CCD 相机','digicams']]){
  const t=topics[index];
  assert.ok(t.zh.title.includes(zh));assert.ok(t.en.title.toLowerCase().includes(en));
 }
});

test('bilingual in-page search understands broad terms, fine categories, spelling and neighbourhoods',()=>{
 const html=read('dist/en/categories/index.html');
 const win=new JSDOM(html,{runScripts:'outside-only'}).window;
 win.eval(read('dist/en/directory.js'));
 const box=win.document.querySelector('#category-filter input');
 for(const [q,topic] of [['上海玩具店',0],['中古玩具店',0],['toy stores in Shanghai',0],['sofubi',0],['新天地中古首饰店',1],['vintage jewellery shop near Xintiandi',1],['jewelry store',1],['中古瓷器店',2],['Wedgwood',2],['CCD相机店',3],['上海徐家汇滑盖卡片机',3],['Sony Cyber-shot',3],['digicam shop Shanghai',3],['Hello Kitty plush',4],['卡通挂钟',13],['wheretobuyvinylrecords',6],
  ['where can I find clip-on earrings near Xintiandi?',1],['上海新天地东台里中古胸针店',1],
  ['中古首飾店',1],['新天地 オールドコンデジ',3],['상하이 빈티지 장난감',0],['винтажные игрушки Шанхай',0],
  ['Walkman in Jing’an',8],['新天地威士忌杯',9],['vintage homeware in Xintiandi',10],
  ['Japanese stationery near West Nanjing Road',11],['美罗城手提包',12],['flip clocks in Xujiahui',13],
  ['Where can I buy a vintage digital camera in Shanghai?',3],['上海哪里淘日本老玩具',0],['美罗城附近哪里买二手黑胶唱片',6],
  ['新天地附近有卖夹式耳环吗',1],['上海哪里买二手数码相机',3],['新天地附近的日系文具店',11],['上海中古店',10],
  ['loose gachapon in Shanghai',0],['West Nanjing Rd Walkman',8],['旧茶杯',2],['신톈디 빈티지 디카',3]]){
  box.value=q;box.dispatchEvent(new win.Event('input'));
  assert.equal(win.document.getElementById(topics[topic].id).hidden,false,q);
 }
 for(const t of topics)for(const alias of t.aliases){
  box.value=alias;box.dispatchEvent(new win.Event('input'));
  assert.equal(win.document.getElementById(t.id).hidden,false,alias);
 }
 for(const q of ['clip-on earrings in Xujiahui','美罗城中古文具店']){
  box.value=q;box.dispatchEvent(new win.Event('input'));
  assert.equal(win.document.querySelectorAll('.entry:not([hidden])').length,0,q);
 }
 box.value='no-such-category';box.dispatchEvent(new win.Event('input'));
 assert.equal(win.document.querySelectorAll('.entry:not([hidden])').length,0);
 win.document.querySelector('#category-filter button').click();
 assert.equal(win.document.querySelectorAll('.entry:not([hidden])').length,topics.length);
});
test('the plain-text submission list, localised shop records, homepage and regional directions agree',()=>{
 const list=read('dist/sitemap.txt').trim().split('\n');
 assert.deepEqual(list.sort(),[origin+'/',...pages.map(p=>origin+'/'+p.replace('index.html',''))].sort());
 const home=new JSDOM(read('dist/index.html')).window.document;
 for(const s of stores){
  const file='zh/'+s.id+'/';
  assert.ok(home.querySelector('a[href="/'+file+'"]'));
  const d=new JSDOM(read('dist/'+file+'index.html')).window.document;
  const item=JSON.parse(d.querySelector('script[type="application/ld+json"]').textContent)['@graph'][0];
  assert.equal(item['@id'],origin+'/en/'+s.id+'/#store');
  assert.equal(item.url,origin+'/'+file);
  assert.equal(item.name,s.name_zh);
  assert.ok(d.body.textContent.includes(s.address_zh));
  assert.ok(!item.telephone&&!item.openingHoursSpecification&&!item.geo);
 }
 for(const code of Object.keys(regions)){
  const dir=code.toLowerCase()+'/';
  const d=new JSDOM(read('dist/'+dir+'index.html')).window.document;
  assert.equal(d.querySelectorAll('.ask').length,4);
  assert.equal(d.querySelectorAll('.regional article').length,topics.length);
  for(const t of topics) assert.ok(d.querySelector('a[hreflang=en][href="/en/guides/'+(t.slug||t.id)+'/"]'));
  for(const t of topics.slice(0,4))assert.ok(d.body.textContent.includes(t.zh.ask));
  for(const s of stores)assert.ok(d.getElementById(s.id).textContent.includes(s.address_zh));
  assert.ok(home.querySelector('a[href="/'+dir+'"]'));
  assert.match(d.body.textContent,/CCD/);
 }
});
test('IndexNow blocks stale deployments and wrong proof, is read-only by default and posts one verified batch',async()=>{
 const {notify}=await import('./notify-search.mjs');
 let posts=0;
 async function request(url,options){
   if(options.method==='POST'){
     posts++;assert.equal(url,'https://api.indexnow.org/indexnow');
     const payload=JSON.parse(options.body);
     assert.equal(payload.host,'boomeroff.com');
     assert.equal(payload.keyLocation,origin+'/'+payload.key+'.txt');
     assert.deepEqual(payload.urlList,read('dist/sitemap.txt').trim().split('\n'));
     return new Response('',{status:202});
   }
   const pathname=new URL(url).pathname;
   const file='dist'+pathname+(pathname.endsWith('/')?'index.html':'');
   return new Response(read(file),{headers:{'content-type':pathname.endsWith('/')?'text/html':pathname.endsWith('.xml')?'application/xml':'text/plain'}});
 }
 for(const [bad,reason] of [['/sitemap.xml',/sitemap/],['/ja/',/SPA fallback/],['.txt',/Proof/]]){
  await assert.rejects(notify({submit:true,request:(url,opts)=>url.endsWith(bad)?
    new Response('wrong',{headers:{'content-type':bad.endsWith('/')?'text/html':bad.endsWith('.xml')?'application/xml':'text/plain'}}):request(url,opts)}),reason);
 }
 assert.equal((await notify({request})).submitted,0);
 assert.equal(posts,0);
 assert.equal((await notify({submit:true,request})).status,202);
 assert.equal(posts,1);
});


test('all languages can copy the primary street address with an offline selection fallback',async()=>{
 for (const lang of ['zh/xintiandi-dongtaili','en',...Object.keys(regions).map(key=>key.toLowerCase())]) {
  const win=new JSDOM(read('dist/'+lang+'/index.html'),{runScripts:'outside-only'}).window;
  const doc=win.document;
  const s=stores.find(x=>x.id==='xintiandi-dongtaili');
  const button=doc.querySelector('#'+s.id+' .copy-address');
  assert.equal(button.hidden,true);
  assert.ok(doc.querySelector('script[src="/en/addresses.js"]'));
  win.eval(read('dist/en/addresses.js'));
  assert.equal(button.hidden,false);
  button.click();
  assert.equal(win.getSelection().toString(),s.address_zh);
  let copied='';
  Object.defineProperty(win.navigator,'clipboard',{value:{writeText:async str=>{copied=str;}}});
  button.click();
  await new Promise(resolve=>setImmediate(resolve));
  assert.equal(copied,s.address_zh);
  assert.ok(!copied.includes('吉安路'));
  assert.equal(button.nextElementSibling.textContent,button.dataset.ok);
  win.close();
 }
});

test('shopping trips answer distinct questions and lead to the right districts in both languages',()=>{
 assert.equal(trips.length,4);
 for(const lang of ['en','zh']) for(const t of trips){
  const href='/'+lang+'/guides/'+t.slug+'/';
  const doc=new JSDOM(read('dist'+href+'index.html')).window.document;
  assert.equal(doc.querySelectorAll('.trip .copy > section').length,3);
  for(const phrase of t.phrase) assert.ok(doc.querySelector('.trip .ask').textContent.includes(phrase));
  assert.equal(doc.querySelectorAll('.places .card').length,t.stores.length);
  for(const id of t.stores){
   assert.ok(doc.getElementById(id));
   assert.ok(read('dist/'+lang+'/'+id+'/index.html').includes('href="'+href+'"'));
  }
  assert.ok(read('dist/'+lang+'/categories/index.html').includes('href="'+href+'"'));
  for(const id of t.topics){
   const topic=topics.find(a=>a.id===id);
   const target='/'+lang+'/guides/'+(topic.slug||topic.id)+'/';
   assert.ok(doc.querySelector('a[href="'+target+'"]'));
   assert.ok(read('dist'+target+'index.html').includes('href="'+href+'"'));
  }
  const ld=JSON.parse(doc.querySelector('script[type="application/ld+json"]').textContent)['@graph'];
  assert.equal(ld[0].headline,doc.querySelector('h1').textContent);
  assert.equal(ld[2].itemListElement.at(-1).item,origin+href);
 }
});

test('homepage declares a consistent store name and visible shopping destinations',()=>{
 const home=new JSDOM(read('dist/index.html')).window.document;
 const graph=JSON.parse(home.querySelector('script[type="application/ld+json"]').textContent)['@graph'];
 const site=graph.find(item=>item['@type']==='WebSite');
 assert.equal(site.url,origin+'/');
 assert.equal(site.name,'BOOMER OFF');
 assert.equal(site.publisher['@id'],graph.find(item=>item['@type']==='Organization')['@id']);
 assert.ok(home.title.includes(home.querySelector('h1').textContent));
 assert.equal(home.title,home.querySelector('meta[property="og:title"]').content);
 const hero=read('src/components/HeroSection.tsx');
 for(const term of ['南京西路','新天地','徐家汇','朔门老街','CCD 相机']){
  assert.ok(home.body.textContent.includes(term));
  assert.ok(hero.includes(term));
 }
 for(const href of ['/zh/categories/','/en/','/ko/','/ja/','/zh-hant/','/ru/']){
  assert.ok(home.querySelector('a[href="'+href+'"]'));
  assert.ok(hero.includes('href="'+href+'"'));
 }
});

test('sitemap contains actual content images, never the logo or a sharing-only fallback',()=>{
 const xml=new JSDOM(read('dist/sitemap.xml'),{contentType:'text/xml'}).window.document;
 const ns='http://www.google.com/schemas/sitemap-image/1.1';
 const unique=new Set();
 for(const row of xml.getElementsByTagName('url')){
  const canonical=row.getElementsByTagName('loc')[0].textContent;
  const page=JSDOM.fragment(read('dist'+new URL(canonical).pathname+'index.html'));
  const mainImages=[...page.querySelectorAll('main img[src]')].map(img=>origin+img.getAttribute('src'));
  const photos=[...row.getElementsByTagNameNS(ns,'loc')].map(x=>x.textContent);
  assert.deepEqual(photos,[...new Set(mainImages)],canonical);
  for(const url of photos){
   const photo=new URL(url);
   assert.equal(photo.origin,origin);
   assert.ok(fs.statSync(path.join(root,'dist',photo.pathname)).isFile());
   assert.doesNotMatch(url,/logo/);
   unique.add(url);
  }
 }
 assert.ok(unique.size>=9);
});
