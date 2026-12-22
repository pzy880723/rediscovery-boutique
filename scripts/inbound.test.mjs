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
test('all English pages are static, accessible and uniquely canonical',()=>{
 for(const file of pages){
  const d=new JSDOM(read('dist/'+file)).window.document;
  assert.equal(d.documentElement.lang,'en');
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
 assert.deepEqual(locs,[origin+'/',...pages.map(p=>origin+'/'+p.replace('index.html',''))]);
 const zh=new JSDOM(read('dist/index.html')).window.document;
 const en=new JSDOM(read('dist/en/index.html')).window.document;
 for(const locale of ['en','zh-CN','x-default']) assert.equal(zh.querySelector('link[hreflang="'+locale+'"]').href,en.querySelector('link[hreflang="'+locale+'"]').href);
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
