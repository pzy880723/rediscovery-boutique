// Build an independently crawlable visitor guide. No network calls or production writes.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const project = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const out = path.join(project, "dist");
const read = p => fs.readFileSync(path.join(project, p), 'utf8');
const stores = JSON.parse(read('seo/stores.en.json'));
const content = JSON.parse(read('seo/content.en.json'));
const guides = JSON.parse(read('seo/guides.en.json'));
const topics = JSON.parse(read('seo/shopping.json'));
const { origin } = content;
const pages = new Map();
const catalog = lang => '/' + lang + '/categories/';
const topicPath = (topic,lang) => topic.en.title
  ? '/' + lang + '/guides/' + topic.id + '/'
  : catalog(lang) + '#' + topic.id;
const media = {
  toys:['/en-media/store-9.webp','Retro figures on display','复古人偶陈列'],
  jewelry:['/gallery/store-8.jpeg','Vintage jewellery display','中古首饰陈列'],
  ceramics:['/en-media/store-3.webp','Shelves of cups and saucers','杯碟陈列'],
  cameras:['/en-media/retro-tech.jpg','Camera and portable electronics','相机和复古电子设备'],
  characters:['/gallery/store-4.jpeg','Character goods and toys','角色周边与玩具'],
  plush:['/en-media/plush-toys.jpg','Soft toys and plush dolls','毛绒玩具与布偶'],
  vinyl:['/gallery/store-1.jpeg','Records and vintage audio equipment','唱片与音响设备'],
};
for (const asset of ['retro-tech','plush-toys']) {
  fs.mkdirSync(path.join(out,'en-media'),{recursive:true});
  fs.copyFileSync(path.join(project,'src/assets/categories',asset+'.jpg'),path.join(out,'en-media',asset+'.jpg'));
}
const write = (p, body) => { const dest=path.join(out,p); fs.mkdirSync(path.dirname(dest),{recursive:true}); fs.writeFileSync(dest,body); };
const enc = s => String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const safeJson = data => JSON.stringify(data).replace(/</g,'\\u003c');
const landing = origin+'/en/';
const storeUrl = s => landing+s.id+'/';
const guideUrl = g => landing+'guides/'+g.id+'/';
const mapLinks = s => [
  ['Apple Maps',s.map_url?.apple || 'https://maps.apple.com/?q='+encodeURIComponent(s.address_zh)],
  ['Google Maps',s.map_url?.google || 'https://www.google.com/maps/search/?api=1&query='+encodeURIComponent(s.address_en)],
  ['Amap (高德)',s.map_url?.amap || 'https://uri.amap.com/search?'+new URLSearchParams({keyword:s.name_zh,city:s.city==='Wenzhou'?'温州市':'上海市',view:'list',src:'BOOMER OFF',callnative:'1'}).toString()]
];
const photo = (p, lazy=true) => `<img src="${enc(p.url)}" alt="${enc(p.alt)}" ${lazy?'loading="lazy"':''} decoding="async">`;
const organization = {'@type':'Organization','@id':origin+'/#organization',name:'BOOMER OFF Vintage',url:origin+'/',logo:origin+'/en/logo.png'};
const business = s => ({
  '@type':'Store','@id':storeUrl(s)+'#store',name:s.name_en,description:s.description_en,url:storeUrl(s),
  parentOrganization:{'@id':organization['@id']},
  address:{'@type':'PostalAddress',streetAddress:s.street,addressLocality:s.city,addressRegion:s.region,addressCountry:'CN'},
  ...(s.geo?{geo:{'@type':'GeoCoordinates',latitude:s.geo.latitude,longitude:s.geo.longitude}}:{}),
  ...(s.opening_hours?.length?{openingHoursSpecification:s.opening_hours}:{}),
  ...(s.phone?{telephone:s.phone}:{}),
  ...(s.photos.length?{image:s.photos.map(p=>new URL(p.url,origin).href)}:{}),
  ...(s.payment?{paymentAccepted:s.payment}:{}),
  ...(s.map_url?.apple||s.map_url?.google||s.map_url?.amap?{hasMap:Object.values(s.map_url).filter(Boolean)}:{})
});
const faqSchema = {'@type':'FAQPage',mainEntity:content.faq.map(f=>({'@type':'Question',name:f.question,acceptedAnswer:{'@type':'Answer',text:f.answer}}))};
const pageTitle = s => s ? `${s.name_en} | Japanese Vintage Shop in ${s.city}` : content.title;
const footer = `<footer><div><span>BOOMER OFF Vintage · Everyday treasures</span><a href="/" lang="zh-CN">中文官网</a></div></footer>`;
const render = ({title,description,url,html,schema,home=false,og,lang='en',pair}) => {
 const zh=lang==='zh';
 const alternate=home?{en:'/en/',zh:'/'}:pair;
 if (pages.has(url)) throw new Error('Duplicate canonical '+url);
 pages.set(url,alternate);
 const alts=alternate?Object.entries({'en':alternate.en,'zh-CN':alternate.zh,'x-default':home?alternate.zh:alternate.en}):[];
 const toggle=alternate?.[zh?'en':'zh'] || (zh?'/en/':'/');
 return `<!doctype html>
<html lang="${zh?'zh-CN':'en'}"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${enc(title)}</title>
<meta name="description" content="${enc(description)}">
<link rel="canonical" href="${url}">
${alts.map(([code,href])=>`<link rel="alternate" hreflang="${code}" href="${origin}${href}">`).join('')}
<meta property="og:type" content="${schema.some(n=>n['@type']==='Article')?'article':'website'}"><meta property="og:site_name" content="BOOMER OFF Vintage">
<meta property="og:title" content="${enc(title)}"><meta property="og:description" content="${enc(description)}"><meta property="og:url" content="${url}"><meta property="og:image" content="${enc(new URL(og||content.gallery[0].url,origin).href)}">
<meta name="twitter:card" content="summary_large_image"><meta name="twitter:title" content="${enc(title)}"><meta name="twitter:description" content="${enc(description)}"><meta name="twitter:image" content="${enc(new URL(og||content.gallery[0].url,origin).href)}">
<link rel="icon" href="/favicon.ico"><link rel="stylesheet" href="/en/visitor.css">
<script type="application/ld+json">${safeJson({'@context':'https://schema.org','@graph':schema})}</script>
</head><body><a class="skip" href="#main">${zh?'跳至正文':'Skip to content'}</a>
<header><nav aria-label="${zh?'主导航':'Main navigation'}">
<a href="${zh?'/':'/en/'}" aria-label="BOOMER OFF"><img src="/en/logo.png" alt="BOOMER OFF" width="176"></a>
<div class="navlinks"><a href="${catalog(lang)}">${zh?'品类':'Browse'}</a><a href="${zh?'/#stores':'/en/#stores'}">${zh?'门店':'Stores'}</a>
<a href="${toggle}" lang="${zh?'en':'zh-CN'}">${zh?'English':'中文'}</a></div></nav></header>
<main id="main">${html}</main>${zh?'<footer><div><a href="/">BOOMER OFF 中文官网</a><a href="/zh/categories/">逛全部品类</a></div></footer>':footer}</body></html>`;
};
const card = (s,detail=false,zh=false) => {
  const photos=s.photos.length ? `<div class="store-photos">${s.photos.map(p=>photo(p)).join('')}</div>` : '';
  const title=zh?enc(s.name_zh):detail?'Visit this store':`<a href="/en/${s.id}/">${enc(s.name_en)}</a>`;
  const maps=mapLinks(s).map(([provider,url])=>`<a class="btn ${provider==='Apple Maps'?'':'secondary'}" href="${enc(url)}" target="_blank" rel="noopener noreferrer">${enc(provider)}</a>`).join('');
  return `<article class="card" id="${s.id}"><h${detail?'2':'3'}>${title}</h${detail?'2':'3'}>${photos}
    ${detail||zh?'':`<p>${enc(s.description_en)}</p>`}
    <address>${enc(zh?s.address_zh:s.address_en)}</address>
    <div class="zh" lang="${zh?'en':'zh-CN'}">${enc(zh?s.address_en:s.address_zh)}${s.alternate_entrance_zh?`<div lang="zh-CN">${enc(s.alternate_entrance_zh)}</div>`:''}</div>
    ${!zh&&s.alternate_entrance_en?`<p>${enc(s.alternate_entrance_en)}</p>`:''}
    ${!zh&&s.metro_en?`<p>${enc(s.metro_en)}</p>`:''}
    ${s.opening_hours?.length?`<p>Opening hours: ${s.opening_hours.map(h=>enc([].concat(h.dayOfWeek).join(', ')+' '+h.opens+'–'+h.closes)).join('; ')}</p>`:''}
    ${s.phone?`<p>Phone: ${enc(s.phone)}</p>`:''}
    ${s.payment?`<p>Payment: ${enc(s.payment)}</p>`:''}
    <div class="maps" aria-label="Map search for ${enc(s.name_en)}">${maps}</div>
    <span class="note">${zh?'地图按店名或地址搜索，进商场后请核对楼层和铺位。':s.map_url?'Check the unit and floor in your map.':'Map links search by name or address; check the unit and floor on arrival.'}</span>
    ${detail?'':`<div class="quick"><a href="/en/${s.id}/">${zh?'英文门店页':'Store details and address'}</a></div>`}
    </article>`;
};
const shanghai=stores.filter(s=>s.city==='Shanghai');
const wenzhou=stores.filter(s=>s.city==='Wenzhou');
const faqs=`<section class="faq" id="faq"><h2>Frequently asked questions</h2>${content.faq.map(f=>`<article><h3>${enc(f.question)}</h3><p>${enc(f.answer)}</p></article>`).join('')}</section>`;
const guideLinks = `<section class="faq" id="guides"><h2>Vintage shopping guides for visitors</h2>${guides.map(g=>`<article><h3><a href="/en/guides/${enc(g.id)}/">${enc(g.title)}</a></h3><p>${enc(g.description)}</p></article>`).join('')}</section>`;
const press = content.press ? `<section class="faq" aria-label="Independent media coverage"><h2>Featured in SmartShanghai</h2><article><h3><a href="${enc(content.press.url)}">${enc(content.press.title)}</a></h3><p>${enc(content.press.summary)}</p><p class="note">${enc(content.press.publication)} · ${enc(content.press.date)}</p></article></section>` : '';
const topicLinks=(list,lang='en')=>`<div class="quick">${list.map(t=>`<a href="${topicPath(t,lang)}">${enc(t[lang].label)}</a>`).join('')}</div>`;
const browseLinks=`<section class="shopping-shortcuts"><h2>What would you like to find?</h2>${topicLinks(topics.filter(t=>t.en.title))}<a class="more" href="/en/categories/">Browse all categories →</a></section>`;
const homeHtml=`<section class="hero"><div><h1>Japanese Vintage &amp; Thrift Stores in Shanghai</h1><p>${enc(content.intro)}</p><a class="btn" href="#stores">Find a store</a><div class="quick">${stores.map(s=>`<a href="#${s.id}">${enc(s.name_en.replace('BOOMER OFF Vintage (','').replace(/\)$/,''))}</a>`).join('')}</div></div>
<div class="hero-images" aria-label="A look inside BOOMER OFF">${content.gallery.map((p,i)=>photo(p,i>0)).join('')}</div></section>${browseLinks}
<section class="stores" id="stores"><h2>Find us in Shanghai</h2><div class="grid">${shanghai.map(s=>card(s)).join('')}</div>
<div class="wenzhou"><h2>Also in Wenzhou</h2>${wenzhou.map(s=>card(s)).join('')}</div></section>${guideLinks}${press}${faqs}`;
write('en/index.html',render({title:content.title,description:content.description,url:landing,home:true,html:homeHtml,schema:[organization,...stores.map(business),faqSchema]}));
for(const s of stores){
 const associated=topics.filter(t=>t.store_ids.includes(s.id));
 const shopping=associated.length?`<section class="shopping-shortcuts"><h2>Explore by category</h2>${topicLinks(associated)}<p>Selection changes. Check with the shop before travelling for a particular item.</p></section>`:'';
 const html=`<section class="detail"><a href="/en/#stores">All stores</a><h1>${enc(s.name_en)}</h1><p>${enc(s.description_en)}</p>${card(s,true)}${shopping}${s.id==='citic-square'?press:''}${guideLinks}</section>`;
 write('en/'+s.id+'/index.html',render({title:pageTitle(s),description:s.description_en,url:storeUrl(s),html,schema:[business(s),organization],og:s.photos[0]?.url}));
}
for (const g of guides) {
 const related=g.store_ids.map(id=>stores.find(s=>s.id===id));
 if(related.some(s=>!s)) throw new Error('Unknown store in '+g.id);
 const html=`<section class="detail"><a href="/en/#guides">All visitor guides</a><h1>${enc(g.title)}</h1><p>${enc(g.intro)}</p><section class="faq">${g.sections.map(sec=>`<article><h2>${enc(sec.heading)}</h2><p>${enc(sec.body)}</p></article>`).join('')}</section>${g.store_ids.includes('xintiandi-dongtaili')?topicLinks(topics.filter(t=>t.store_ids.includes('xintiandi-dongtaili')).slice(0,4)):''}<section class="places"><h2>Find a store</h2><div class="grid">${related.map(s=>card(s)).join('')}</div></section></section>`;
 const data={'@type':'Article','@id':guideUrl(g)+'#article',headline:g.title,description:g.description,mainEntityOfPage:guideUrl(g),author:{'@id':organization['@id']},publisher:{'@id':organization['@id']},image:new URL(content.gallery[0].url,origin).href};
 write('en/guides/'+g.id+'/index.html',render({title:g.title+' | BOOMER OFF Vintage',description:g.description,url:guideUrl(g),html,schema:[data,organization]}));
}
write('en/visitor.css',read('seo/inbound.css'));
write('en/directory.js',read('seo/directory.js'));
const areas={
 'citic-square':['中信泰富','南京西路','静安','CITIC Square','West Nanjing Road','Nanjing West Road',"Jing'an"],
 'xintiandi-dongtaili':['新天地','东台里','西藏南路','黄浦','Xintiandi','Dongtaili','Huangpu'],
 'metro-city':['徐家汇','美罗城','徐汇','Xujiahui','Metro City','Xuhui']
};
const directoryIndex = topics.map(t=>({id:t.id,areas:t.store_ids.flatMap(id=>areas[id]),
  terms:[t.zh.label,t.en.label,...t.browse.flat(),...t.aliases,t.zh.example,t.en.example]}));
fs.copyFileSync(path.join(project,'src/assets/logo.png'),path.join(out,'en/logo.png'));

// Each query family has one bilingual destination. Smaller topics are sections of the directory.
const crumb = (lang, label, url) => {
 const zh = lang === 'zh';
 const trail = [[zh?'首页':'Home',zh?origin+'/':landing],[zh?'品类指南':'Shopping guide',origin+catalog(lang)]];
 if (label) trail.push([label,url]);
 return {
   html:'<nav class="crumb" aria-label="Breadcrumb">'+trail.map(([name,href],i)=>
     i===trail.length-1 ? `<span aria-current="page">${enc(name)}</span>` :
       `<a href="${new URL(href).pathname}">${enc(name)}</a><span aria-hidden="true">/</span>`).join('')+'</nav>',
   json:{'@type':'BreadcrumbList',itemListElement:trail.map(([name,item],i)=>({'@type':'ListItem',position:i+1,name,item}))}
 };
};
const storeFor = id => {
 const result=stores.find(s=>s.id===id);
 if (!result) throw Error('Unrecognised store '+id);
 return result;
};
const relatedTopics = {
 'retro-toys-collectibles-shanghai':['vintage-plush-toys-shanghai','character-goods-shanghai','retro-game-shopping-shanghai'],
 'vintage-jewelry-shanghai':['accessories','clocks','home'],
 'japanese-vintage-ceramics-shanghai':['glass','home','character-goods-shanghai'],
 'ccd-digicams-shanghai':['audio','retro-game-shopping-shanghai','clocks'],
 'vintage-plush-toys-shanghai':['character-goods-shanghai','retro-toys-collectibles-shanghai','accessories'],
 'character-goods-shanghai':['vintage-plush-toys-shanghai','paper','japanese-vintage-ceramics-shanghai'],
 'vinyl-record-shopping-shanghai':['audio','paper','retro-game-shopping-shanghai'],
 'retro-game-shopping-shanghai':['retro-toys-collectibles-shanghai','audio','ccd-digicams-shanghai']
};
for (const lang of ['en','zh']) {
 const zh=lang==='zh';
 const name=s=>zh?s.name_zh.replace('BOOMER OFF ',''):s.name_en.replace('BOOMER OFF Vintage (','').replace(/\)$/,'');
 const words=t=>t.browse.map(a=>enc(a[zh?0:1])).join(zh?'、':' · ');
 const caveat=zh?'品类和往期商品供选店参考，具体款式与库存随门店变化。':'Past finds are examples. Check with the shop if you are visiting for a particular item.';
 const hub=origin+catalog(lang);
 const head=zh?'上海中古购物指南':'Vintage Shopping in Shanghai';
 const desc=zh?'从玩具模型、手办、首饰、瓷器、CCD 相机到黑胶，按兴趣查找上海 BOOMER OFF 门店与商场楼层。':'Explore Shanghai by what you want to find, from vintage toys, jewellery, porcelain and CCD cameras to vinyl, games and everyday objects.';
 const list=topics.map((t,i)=>{
  const a=t[lang], pic=media[t.photo];
  const sample = t.en.title ? '' : `<p>${enc(a.example)}</p>`;
  const action=t.en.title ? `<a class="more" href="${topicPath(t,lang)}">${zh?'逛店指南和地址':'See guide and addresses'} →</a>` :
    `<div class="quick">${t.store_ids.map(storeFor).map(s=>`<a href="${zh?'/#stores':'/en/'+s.id+'/'}">${enc(name(s))} · ${enc(zh?s.address_zh.slice(s.address_zh.indexOf('号')+1):s.street.split(',')[0])}</a>`).join('')}</div>`;
  return `<article id="${t.id}" class="entry">${pic?photo({url:pic[0],alt:pic[zh?2:1]},i>1):''}
    <div><h2>${t.en.title?`<a href="${topicPath(t,lang)}">${enc(a.label)}</a>`:enc(a.label)}</h2>
    <p>${enc(a.summary)}</p>${sample}<p class="terms">${words(t)}</p>${action}</div></article>`;
 }).join('');
 const crumbs=crumb(lang);
 const heading=zh?'按品类找店':'Browse by category';
 const links=topics.map(t=>`<a href="#${t.id}">${enc(t[lang].label)}</a>`).join('');
 const structure={'@type':'CollectionPage',name:head,url:hub,inLanguage:zh?'zh-CN':'en',description:desc,
   mainEntity:{'@type':'ItemList',itemListElement:topics.map((t,i)=>({'@type':'ListItem',position:i+1,name:t[lang].label,url:origin+topicPath(t,lang)}))}};
 const hubBody=`${crumbs.html}<div class="guide-intro"><h1>${head}</h1><p>${desc}</p><p class="note">${caveat}</p></div>
  <div role="search" id="category-filter" hidden>
   <div class="searchbox"><input type="search" aria-label="${zh?'按品类或商圈搜索':'Search categories or neighbourhoods'}" placeholder="${zh?'搜玩具、CCD、首饰或商圈':'Try toys, CCD, jewellery or Xintiandi'}"><button type="button">${zh?'清空':'Clear'}</button></div>
   <output aria-live="polite"></output></div>
  <script type="application/json" id="category-synonyms">${safeJson(directoryIndex)}</script><script src="/en/directory.js" defer></script>
  <div role="group" class="quick finder" aria-label="${heading}">${links}</div><div class="directory">${list}</div>`;
 write(catalog(lang).slice(1)+'index.html',render({lang,title:head+' | BOOMER OFF',description:desc,url:hub,html:hubBody,
   schema:[structure,crumbs.json],pair:{en:catalog('en'),zh:catalog('zh')},og:media.toys[0]}));
 for (const t of topics.filter(t=>t.en.title)) {
   const a=t[lang],pic=media[t.photo],url=origin+topicPath(t,lang),trail=crumb(lang,a.label,url);
   const branches=t.store_ids.map(storeFor);
   const others=relatedTopics[t.id].map(id=>topics.find(x=>x.id===id));
   const related=others.map(x=>`<a href="${topicPath(x,lang)}">${enc(x[lang].label)}</a>`).join('');
   const directions=branches.map(s=>`<a href="#${s.id}">${enc(name(s))}</a>`).join('');
   const imagePath=pic?.[0];
   const visual=pic?`<figure>${photo({url:imagePath,alt:pic[zh?2:1]},false)}</figure>`:'';
   const article=`${trail.html}<article class="shop-detail"><div class="lead ${pic?'pictured':''}"><div>
       <h1>${enc(a.title)}</h1><p>${enc(a.intro)}</p>
       <a href="#visit" class="btn">${zh?'查看地址和地图':'Find a store'}</a><div class="quick">${directions}</div>
     </div>${visual}</div>
     <div class="story"><div class="copy">
       ${a.sections.map(({heading,body})=>`<section><h2>${enc(heading)}</h2><p>${enc(body)}</p></section>`).join('')}
       <aside class="ask"><h2>${zh?'到店可以这样问':'Show this to staff'}</h2><p lang="zh-CN">${enc(t.zh.ask)}</p><p lang="en">${enc(t.en.ask)}</p></aside>
     </div><aside class="examples"><h2>${zh?'逛店线索':'What to look for'}</h2>
       <p>${enc(a.example)}</p><p class="note">${caveat}</p>
       ${t.id==='vintage-jewelry-shanghai'?'':`<dl>${t.browse.map(([c,e])=>`<div><dt lang="zh-CN">${enc(c)}</dt><dd lang="en">${enc(e)}</dd></div>`).join('')}</dl>`}
       ${t.photo==='toys'?`<a class="more" href="${enc(content.press.url)}">${zh?'阅读 SmartShanghai 玩具探店报道':'Read the SmartShanghai toy shop feature'} →</a>`:''}
     </aside></div></article>
     <section id="visit" class="places"><h2>${zh?'门店地址':'Where to browse'}</h2><div class="grid">${branches.map(s=>card(s,false,zh)).join('')}</div></section>
     <section class="shopping-shortcuts"><h2>${zh?'接着逛':'Explore next'}</h2><div class="quick">${related}<a href="${catalog(lang)}">${zh?'全部品类':'All categories'} →</a></div></section>`;
   const schema={'@type':'Article','@id':url+'#article',headline:a.title,inLanguage:zh?'zh-CN':'en',mainEntityOfPage:url,
     description:a.summary,author:{'@id':organization['@id']},publisher:{'@id':organization['@id']},
     ...(imagePath?{image:origin+imagePath}:{}),mentions:branches.map(s=>({'@type':'Store','@id':storeUrl(s)+'#store',name:s.name_en,url:storeUrl(s),address:business(s).address}))};
   write(topicPath(t,lang).slice(1)+'index.html',render({lang,title:a.title+' | BOOMER OFF',description:a.summary,url,html:article,
     schema:[schema,organization,trail.json],pair:{en:topicPath(t,'en'),zh:topicPath(t,'zh')},og:imagePath||'/gallery/store-2.jpeg'}));
 }
}
const urlEntry = (url,pair) => {
 const alts=pair?Object.entries({'zh-CN':pair.zh,en:pair.en,'x-default':pair.zh==='/'?'/':pair.en})
   .map(([code,pathname])=>`<xhtml:link rel="alternate" hreflang="${code}" href="${enc(origin+pathname)}"/>`).join(''):'';
 return `<url><loc>${enc(url)}</loc>${alts}</url>`;
};
const entries=[urlEntry(origin+'/',{zh:'/',en:'/en/'}),...[...pages].map(([url,pair])=>urlEntry(url,pair))];
write('sitemap.xml',`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n${entries.join('\n')}\n</urlset>\n`);
console.log(`Built ${topics.length} topics, ${pages.size} static visitor pages and ${entries.length} sitemap URLs.`);
