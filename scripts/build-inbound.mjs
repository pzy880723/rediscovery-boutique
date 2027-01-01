// Build an independently crawlable visitor guide. No network calls or production writes.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { JSDOM } from 'jsdom';
const project = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const out = path.join(project, "dist");
const read = p => fs.readFileSync(path.join(project, p), 'utf8');
const stores = JSON.parse(read('seo/stores.en.json'));
const content = JSON.parse(read('seo/content.en.json'));
const guides = JSON.parse(read('seo/guides.en.json'));
const topics = JSON.parse(read('seo/shopping.json'));
const questions = JSON.parse(read('seo/shop-questions.json'));
const trips = JSON.parse(read('seo/shopping-trips.json'));
const regional = JSON.parse(read('seo/regional-shopping.json'));
const { origin } = content;
const pages = new Map();
const regions = JSON.parse(read('seo/regions.json'));
const branchesZh = JSON.parse(read('seo/branches.zh.json'));
const homePaths = {en:'/en/',zh:'/',...Object.fromEntries(Object.keys(regions).map(code=>[code,'/'+code.toLowerCase()+'/']))};
const alternatives = pair => pair ? Object.entries({...Object.fromEntries(Object.entries(pair).map(([key,url])=>[key==='zh'?'zh-CN':key,url])),'x-default':pair.zh==='/'?'/':pair.en}) : [];
const catalog = lang => '/' + lang + '/categories/';
// Keep old directory fragments stable even when a new guide has a longer slug.
const topicPath = (topic,lang) => '/' + lang + '/guides/' + (topic.slug || topic.id) + '/';
const media = {
  clocks:['/gallery/store-4.jpeg','Wall clocks above the shelves at BOOMER OFF','陈列架上方的复古挂钟'],
  glass:['/gallery/store-7.jpeg','Cut glass tumblers and porcelain on display','玻璃杯与瓷器陈列'],
  audio:['/gallery/store-1.jpeg','Record sleeves and vintage stereo equipment','唱片封套和复古音响'],
  toys:['/en-media/store-9.webp','Japanese retro toy figures and a monster model on the shelf','货架上的日本复古人偶与怪兽模型'],
  jewelry:['/gallery/store-8.jpeg','Layered necklaces on a jewellery bust beside a tray of vintage accessories','饰品展示架上的多层项链与旁边的中古首饰托盘'],
  ceramics:['/en-media/store-3.webp','Patterned porcelain teacups and matching saucers on wooden shelves','木架上成对陈列的花纹瓷茶杯和配碟'],
  cameras:['/en-media/retro-tech.jpg','Cameras, a portable music player and a handheld console on a table','桌上摆放的相机、随身听和掌上游戏机'],
  games:['/en-media/retro-tech.jpg','A retro handheld game console next to portable electronics','随身电子设备旁的复古掌上游戏机'],
  home:['/gallery/store-2.jpeg','Shelves of household finds under the BOOMER OFF sign','BOOMER OFF 招牌下的家居杂货陈列架'],
  characters:['/gallery/store-4.jpeg','Character goods and toys','角色周边与玩具'],
  plush:['/en-media/plush-toys.jpg','A row of plush teddy bears in different sizes','一排大小各异的毛绒玩具熊'],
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
  '@type':'Store','@id':storeUrl(s)+'#store',name:s.name_en,description:s.description_en,url:storeUrl(s),alternateName:s.name_zh,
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
const storeHeadlines = {
 'citic-square':'Vintage Toys and Ceramics on Nanjing West Road, Shanghai',
 'xintiandi-dongtaili':'Xintiandi Vintage Shop in Shanghai | Toys, Jewellery & Ceramics',
 'metro-city':'Vinyl Records and Retro Toys in Xujiahui, Shanghai',
 'shuomen-wenzhou':'Vintage Shopping in Shuomen, Wenzhou'
};
const pageTitle = s => storeHeadlines[s.id] + ' | BOOMER OFF';
const footer = `<footer><div><span>BOOMER OFF Vintage · Everyday treasures</span><a href="/" lang="zh-CN">中文官网</a></div></footer>`;
const render = ({title,description,url,html,schema,home=false,og,lang='en',pair}) => {
 const zh=lang==='zh';
 const alternate=home?homePaths:pair;
 const local=regions[lang];
 if (pages.has(url)) throw new Error('Duplicate canonical '+url);
 pages.set(url,alternate);
 const alts=alternatives(alternate);
 const languages = Object.entries({zh:'中文',en:'English',...Object.fromEntries(Object.entries(regions).map(([code,t])=>[code,t.label]))})
   .filter(([code])=>code!==lang)
   .map(([code,label])=>`<a href="${homePaths[code]}" lang="${code==='zh'?'zh-CN':code}">${label}</a>`).join('');
 const regionalNav = local ? `<a class="skip" href="#main">${enc(local.skip)}</a><header><nav class="locale"><a href="${homePaths[lang]}"><img src="/en/logo.png" alt="BOOMER OFF" width="176"></a><div class="quick">${languages}</div></nav></header>` : '';
 const toggle=alternate?.[zh?'en':'zh'] || (zh?'/en/':'/');
 return `<!doctype html>
<html lang="${zh?'zh-CN':lang}"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${enc(title)}</title>
<meta name="robots" content="max-image-preview:large">
<meta name="description" content="${enc(description)}">
<link rel="canonical" href="${url}">
${alts.map(([code,href])=>`<link rel="alternate" hreflang="${code}" href="${origin}${href}">`).join('')}
<meta property="og:type" content="${schema.some(n=>n['@type']==='Article')?'article':'website'}"><meta property="og:site_name" content="BOOMER OFF Vintage">
<meta property="og:title" content="${enc(title)}"><meta property="og:description" content="${enc(description)}"><meta property="og:url" content="${url}"><meta property="og:image" content="${enc(new URL(og||content.gallery[0].url,origin).href)}">
<meta name="twitter:card" content="summary_large_image"><meta name="twitter:title" content="${enc(title)}"><meta name="twitter:description" content="${enc(description)}"><meta name="twitter:image" content="${enc(new URL(og||content.gallery[0].url,origin).href)}">
<link rel="icon" href="/favicon.ico"><link rel="stylesheet" href="/en/visitor.css">
<script src="/en/addresses.js" defer></script>
<script type="application/ld+json">${safeJson({'@context':'https://schema.org','@graph':schema})}</script>
</head><body>${regionalNav || `<a class="skip" href="#main">${zh?'跳至正文':'Skip to content'}</a>
<header><nav aria-label="${zh?'主导航':'Main navigation'}">
<a href="${zh?'/':'/en/'}" aria-label="BOOMER OFF"><img src="/en/logo.png" alt="BOOMER OFF" width="176"></a>
<div class="navlinks"><a href="${catalog(lang)}">${zh?'品类':'Browse'}</a><a href="${zh?'/#stores':'/en/#stores'}">${zh?'门店':'Stores'}</a>
<a href="${toggle}" lang="${zh?'en':'zh-CN'}">${zh?'English':'中文'}</a></div></nav></header>`}
<main id="main">${home&&!local?`<div class="quick language-bar">${languages}</div>`:''}${html}</main>${local?`<footer><div><span>BOOMER OFF Vintage</span><a href="#stores">${enc(local.stores)}</a></div></footer>`:zh?'<footer><div><a href="/">BOOMER OFF 中文官网</a><a href="/zh/categories/">逛全部品类</a></div></footer>':footer}</body></html>`;
};
const copyAddress = (s,lang) => {
 const label={en:'Copy Chinese address',zh:'复制中文地址',ja:'中国語の住所をコピー',ko:'중국어 주소 복사',ru:'Скопировать адрес на китайском','zh-Hant':'複製中文地址'}[lang];
 const copied={en:'Copied',zh:'已复制',ja:'コピーしました',ko:'복사 완료',ru:'Скопировано','zh-Hant':'已複製'}[lang];
 const hint={en:'Select the highlighted text to copy',zh:'请复制选中的地址',ja:'選択した住所をコピーしてください',ko:'선택한 주소를 복사하세요',ru:'Скопируйте выделенный адрес','zh-Hant':'請複製選取的地址'}[lang];
 return `<button hidden type="button" class="copy-address" data-copy="${enc(s.address_zh)}" data-ok="${copied}" data-select="${hint}">${label}</button><span role="status" class="note" aria-live="polite"></span>`;
};
const card = (s,detail=false,zh=false) => {
  const photos=s.photos.length ? `<div class="store-photos">${s.photos.map(p=>photo(p)).join('')}</div>` : '';
  const title=zh?enc(s.name_zh):detail?'Visit this store':`<a href="/en/${s.id}/">${enc(s.name_en)}</a>`;
  const maps=mapLinks(s).map(([provider,url])=>`<a class="btn ${provider==='Apple Maps'?'':'secondary'}" href="${enc(url)}" target="_blank" rel="noopener noreferrer">${enc(provider)}</a>`).join('');
  return `<article class="card" id="${s.id}"><h${detail?'2':'3'}>${title}</h${detail?'2':'3'}>${photos}
    ${detail||zh?'':`<p>${enc(s.description_en)}</p>`}
    <address${zh?' data-street lang="zh-CN"':''}>${enc(zh?s.address_zh:s.address_en)}</address>
    <div class="zh" lang="${zh?'en':'zh-CN'}"><span${zh?'':' data-street'}>${enc(zh?s.address_en:s.address_zh)}</span>${s.alternate_entrance_zh?`<div lang="zh-CN">${enc(s.alternate_entrance_zh)}</div>`:''}</div>
    ${copyAddress(s,zh?'zh':'en')}
    ${!zh&&s.alternate_entrance_en?`<p>${enc(s.alternate_entrance_en)}</p>`:''}
    ${!zh&&s.metro_en?`<p>${enc(s.metro_en)}</p>`:''}
    ${s.opening_hours?.length?`<p>Opening hours: ${s.opening_hours.map(h=>enc([].concat(h.dayOfWeek).join(', ')+' '+h.opens+'–'+h.closes)).join('; ')}</p>`:''}
    ${s.phone?`<p>Phone: ${enc(s.phone)}</p>`:''}
    ${s.payment?`<p>Payment: ${enc(s.payment)}</p>`:''}
    <div class="maps" aria-label="Map search for ${enc(s.name_en)}">${maps}</div>
    <span class="note">${zh?'地图按店名或地址搜索，进商场后请核对楼层和铺位。':s.map_url?'Check the unit and floor in your map.':'Map links search by name or address; check the unit and floor on arrival.'}</span>
    ${detail?'':`<div class="quick"><a href="/${zh?'zh':'en'}/${s.id}/">${zh?'门店详情和到店路线':'Store details and address'}</a></div>`}
    </article>`;
};
const shanghai=stores.filter(s=>s.city==='Shanghai');
const wenzhou=stores.filter(s=>s.city==='Wenzhou');
const faqs=`<section class="faq" id="faq"><h2>Frequently asked questions</h2>${content.faq.map(f=>`<article><h3>${enc(f.question)}</h3><p>${enc(f.answer)}</p></article>`).join('')}</section>`;
const guideLinks = `<section class="faq" id="guides"><h2>Vintage shopping guides for visitors</h2>${guides.map(g=>`<article><h3><a href="/en/guides/${enc(g.id)}/">${enc(g.title)}</a></h3><p>${enc(g.description)}</p></article>`).join('')}</section>`;
const press = content.press ? `<section class="faq" aria-label="Independent media coverage"><h2>Featured in SmartShanghai</h2><article><h3><a href="${enc(content.press.url)}">${enc(content.press.title)}</a></h3><p>${enc(content.press.summary)}</p><p class="note">${enc(content.press.publication)} · ${enc(content.press.date)}</p></article></section>` : '';
const topicLinks=(list,lang='en')=>`<div class="quick">${list.map(t=>`<a href="${topicPath(t,lang)}">${enc(t[lang].label)}</a>`).join('')}</div>`;
const tripPath=(trip,lang) => '/'+lang+'/guides/'+trip.slug+'/';
const tripLinks=(lang,choices=trips) => choices.length ? `<section class="trip-links">
 <h2>${lang==='zh'?'逛店前做点功课':'Plan a shopping stop'}</h2>
 <div class="quick">${choices.map(trip=>`<a href="${tripPath(trip,lang)}">${enc(trip[lang].label)}</a>`).join('')}</div></section>` : '';
const browseLinks=`<section class="shopping-shortcuts"><h2>What would you like to find?</h2>${topicLinks(topics)}<a class="more" href="/en/categories/">Browse all categories →</a></section>`;
const homeHtml=`<section class="hero"><div><h1>Japanese Vintage &amp; Thrift Stores in Shanghai</h1><p>${enc(content.intro)}</p><a class="btn" href="#stores">Find a store</a><div class="quick">${stores.map(s=>`<a href="#${s.id}">${enc(s.name_en.replace('BOOMER OFF Vintage (','').replace(/\)$/,''))}</a>`).join('')}</div></div>
<div class="hero-images" aria-label="A look inside BOOMER OFF">${content.gallery.map((p,i)=>photo(p,i>0)).join('')}</div></section>${browseLinks}${tripLinks('en')}
<section class="stores" id="stores"><h2>Find us in Shanghai</h2><div class="grid">${shanghai.map(s=>card(s)).join('')}</div>
<div class="wenzhou"><h2>Also in Wenzhou</h2>${wenzhou.map(s=>card(s)).join('')}</div></section>${guideLinks}${press}${faqs}`;
write('en/index.html',render({title:content.title,description:content.description,url:landing,home:true,html:homeHtml,schema:[organization,...stores.map(business),faqSchema]}));
for(const s of stores){
 const nearby=trips.filter(trip=>trip.stores.includes(s.id));
 const associated=topics.filter(t=>t.store_ids.includes(s.id));
 const shopping=associated.length?`<section class="shopping-shortcuts"><h2>Explore by category</h2>${topicLinks(associated)}<p>Selection changes. Check with the shop before travelling for a particular item.</p></section>`:'';
 const html=`<section class="detail"><a href="/en/#stores">All stores</a><h1>${enc(s.name_en)}</h1><p>${enc(s.description_en)}</p>${card(s,true)}${tripLinks('en',nearby)}${shopping}${s.id==='citic-square'?press:''}${guideLinks}</section>`;
 write('en/'+s.id+'/index.html',render({title:pageTitle(s),description:s.description_en,url:storeUrl(s),html,schema:[business(s),organization],og:s.photos[0]?.url,pair:{en:'/en/'+s.id+'/',zh:'/zh/'+s.id+'/'}}));
 const zh=branchesZh[s.id],url=origin+'/zh/'+s.id+'/';
 const city=s.city==='Shanghai'?'上海市':'温州市';
 const store={...business(s),name:s.name_zh,alternateName:s.name_en,url,description:zh.intro,
  address:{'@type':'PostalAddress',addressCountry:'CN',addressLocality:city,addressRegion:s.region==='Zhejiang'?'浙江省':city,streetAddress:s.address_zh.split(city)[1]}};
 const detail=`<section class="detail"><a href="/#stores">全部门店</a><h1>${enc(zh.title)}</h1><p>${enc(zh.intro)}</p>
    ${card(s,true,true)}${tripLinks('zh',nearby)}<section class="faq"><article><h2>怎么走</h2><p>${enc(zh.route)}</p></article>
    <article><h2>到店怎么挑</h2><p>${enc(zh.tip)}</p></article></section>
    ${associated.length?`<section class="shopping-shortcuts"><h2>按品类逛这家店</h2>${topicLinks(associated,'zh')}<p>品类来自往期记录，具体款式和库存请到店确认。</p></section>`:''}
    <div class="quick">${stores.filter(t=>t!==s).map(t=>`<a href="/zh/${t.id}/">${enc(t.name_zh)}</a>`).join('')}</div></section>`;
 write('zh/'+s.id+'/index.html',render({lang:'zh',title:zh.title+' | BOOMER OFF',description:zh.intro,url,html:detail,
   schema:[store,organization],pair:{en:'/en/'+s.id+'/',zh:'/zh/'+s.id+'/'}}));
}
for (const g of guides) {
 const related=g.store_ids.map(id=>stores.find(s=>s.id===id));
 if(related.some(s=>!s)) throw new Error('Unknown store in '+g.id);
 const html=`<section class="detail"><a href="/en/#guides">All visitor guides</a><h1>${enc(g.title)}</h1><p>${enc(g.intro)}</p><section class="faq">${g.sections.map(sec=>`<article><h2>${enc(sec.heading)}</h2><p>${enc(sec.body)}</p></article>`).join('')}</section>${tripLinks('en',trips.filter(trip=>trip.stores.includes(g.store_ids[0])))}${g.store_ids.includes('xintiandi-dongtaili')?topicLinks(topics.filter(t=>t.store_ids.includes('xintiandi-dongtaili')).slice(0,4)):''}<section class="places"><h2>Find a store</h2><div class="grid">${related.map(s=>card(s)).join('')}</div></section></section>`;
 const data={'@type':'Article','@id':guideUrl(g)+'#article',headline:g.title,description:g.description,mainEntityOfPage:guideUrl(g),author:{'@id':organization['@id']},publisher:{'@id':organization['@id']},image:new URL(content.gallery[0].url,origin).href};
 write('en/guides/'+g.id+'/index.html',render({title:g.title+' | BOOMER OFF Vintage',description:g.description,url:guideUrl(g),html,schema:[data,organization]}));
}
write('en/visitor.css',read('seo/inbound.css'));
write('en/directory.js',read('seo/directory.js'));
write('en/addresses.js',read('seo/addresses.js'));
const areas={
 'citic-square':['中信泰富广场','中信泰富','南京西路站','静安区','Nanjing Xi Lu','Nanjing Rd West','West Nanjing Rd','Nanjing West Rd','南京西路','靜安','난징시루','静安','CITIC Square','West Nanjing Road','Nanjing West Road',"Jing'an"],
 'xintiandi-dongtaili':['新天地','东台里','西藏南路','黄浦区','黄浦','老西门站','老西门','东台路','东台路古玩市场','吉安路','新天地站','Xin Tian Di','Dongtai Road','Xintiandi Station','Laoximen Station','신톈디','新天地東台里','新天地东台里','東台里','Xintiandi','Xintiandi Dongtaili','Dongtaili','Laoximen','Huangpu','Xizang South Road','South Xizang Road','신천지','Синьтяньди'],
 'metro-city':['徐家汇','美罗城','徐汇区','徐家汇站','徐汇','Xujiahui Station','美羅城','徐家匯','쉬자후이','Xujiahui','Metro City','Xuhui']
};
const directoryIndex = topics.map(t=>({id:t.id,areas:t.store_ids.flatMap(id=>areas[id]),
  terms:[t.zh.label,t.en.label,...t.browse.flat(),...t.aliases,t.zh.example,t.en.example,...questions[t.id].flatMap(q=>[q.zh[0],q.en[0]]),...Object.values(regional).flatMap(r=>r.items[t.id]?.[0]||[])]}));
fs.copyFileSync(path.join(project,'src/assets/logo.png'),path.join(out,'en/logo.png'));

// The two language versions of each guide link to each other and to their directory.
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
 'retro-game-shopping-shanghai':['retro-toys-collectibles-shanghai','audio','ccd-digicams-shanghai'],
 audio:['vinyl-record-shopping-shanghai','ccd-digicams-shanghai','retro-game-shopping-shanghai'],
 glass:['japanese-vintage-ceramics-shanghai','home','character-goods-shanghai'],
 home:['glass','vintage-jewelry-shanghai','clocks'],
 paper:['character-goods-shanghai','home','accessories'],
 accessories:['vintage-jewelry-shanghai','clocks','paper'],
 clocks:['home','audio','vintage-jewelry-shanghai']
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
  const action=`<a class="more" href="${topicPath(t,lang)}">${zh?'逛店指南和地址':'See guide and addresses'} →</a>`;
  const stops=t.store_ids.map(storeFor).map(s=>`<a href="/${lang}/${s.id}/">${enc(name(s))}</a>`).join('');
  return `<article id="${t.id}" class="entry">${pic?photo({url:pic[0],alt:pic[zh?2:1]},i>1):''}
    <div><h2><a href="${topicPath(t,lang)}">${enc(a.label)}</a></h2>
    <p>${enc(a.summary)}</p><p class="terms">${words(t)}</p><div class="quick">${stops}</div>${action}</div></article>`;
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
  <div role="group" class="quick finder" aria-label="${heading}">${links}</div><div class="directory">${list}</div>${tripLinks(lang)}`;
 write(catalog(lang).slice(1)+'index.html',render({lang,title:head+' | BOOMER OFF',description:desc,url:hub,html:hubBody,
   schema:[structure,crumbs.json],pair:{en:catalog('en'),zh:catalog('zh')},og:media.toys[0]}));
 for (const trip of trips) {
   const a=trip[lang],url=origin+tripPath(trip,lang),trail=crumb(lang,a.label,url);
   const pic=media[trip.photo], refs=trip.topics.map(id=>topics.find(t=>t.id===id));
   const relatedShops=trip.stores.map(storeFor);
   const article=`${trail.html}<article class="shop-detail trip">
    <div class="lead pictured"><div><h1>${enc(a.title)}</h1><p>${enc(a.lead)}</p>
    <a class="btn" href="#visit">${zh?'查看地址和地图':'See addresses and maps'}</a></div>
    <figure>${photo({url:pic[0],alt:pic[zh?2:1]},false)}</figure></div>
    <div class="story"><div class="copy">
    ${a.stops.map(([h,body],i)=>`<section><h2><span class="num">0${i+1}</span>${enc(h)}</h2><p>${enc(body)}</p></section>`).join('')}
    <aside class="ask"><h2>${zh?'到店可以这样问':'Show this in Chinese'}</h2>
    <p lang="zh-CN">${enc(trip.phrase[0])}</p><p lang="en">${enc(trip.phrase[1])}</p></aside></div>
    <aside class="examples"><h2>${zh?'按兴趣接着逛':'Browse by interest'}</h2>${topicLinks(refs,lang)}<p class="note">${caveat}</p>
    <h3>${zh?'直接找店':'Jump to a shop'}</h3>${relatedShops.map(s=>`<a class="shop-stop" href="#${s.id}">${enc(name(s))} →</a>`).join('')}</aside></div>
    </article><section id="visit" class="places"><h2>${zh?'到店路线':'Getting there'}</h2><div class="grid">${relatedShops.map(s=>card(s,false,zh)).join('')}</div></section>
    ${tripLinks(lang,trips.filter(other=>trip!==other))}`;
   const schema={'@type':'Article','@id':url+'#article',headline:a.title,inLanguage:zh?'zh-CN':'en',mainEntityOfPage:url,
     description:a.summary,author:{'@id':organization['@id']},publisher:{'@id':organization['@id']},image:origin+pic[0],
     mentions:relatedShops.map(s=>({'@type':'Store','@id':storeUrl(s)+'#store',name:zh?s.name_zh:s.name_en,url:origin+'/'+lang+'/'+s.id+'/'}))};
   write(tripPath(trip,lang).slice(1)+'index.html',render({lang,title:a.title+' | BOOMER OFF',description:a.summary,url,html:article,
     schema:[schema,organization,trail.json],pair:{en:tripPath(trip,'en'),zh:tripPath(trip,'zh')},og:pic[0]}));
 }
 for (const t of topics) {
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
       ${questions[t.id].map(q=>`<section class="shop-question"><h2>${enc(q[lang][0])}</h2><p>${enc(q[lang][1])}</p></section>`).join('')}
       <aside class="ask"><h2>${zh?'到店可以这样问':'Show this to staff'}</h2><p lang="zh-CN">${enc(t.zh.ask)}</p><p lang="en">${enc(t.en.ask)}</p></aside>
     </div><aside class="examples"><h2>${zh?'逛店线索':'What to look for'}</h2>
       <p>${enc(a.example)}</p><p class="note">${caveat}</p>
       <dl>${t.browse.map(([c,e])=>`<div><dt lang="zh-CN">${enc(c)}</dt><dd lang="en">${enc(e)}</dd></div>`).join('')}</dl>
       ${t.photo==='toys'?`<a class="more" href="${enc(content.press.url)}">${zh?'阅读 SmartShanghai 玩具探店报道':'Read the SmartShanghai toy shop feature'} →</a>`:''}
     </aside></div></article>
     <section id="visit" class="places"><h2>${zh?'门店地址':'Where to browse'}</h2><div class="grid">${branches.map(s=>card(s,false,zh)).join('')}</div></section>
     ${tripLinks(lang,trips.filter(trip=>trip.topics.includes(t.id)))}
     <section class="shopping-shortcuts"><h2>${zh?'接着逛':'Explore next'}</h2><div class="quick">${related}<a href="${catalog(lang)}">${zh?'全部品类':'All categories'} →</a></div></section>`;
   const schema={'@type':'Article','@id':url+'#article',headline:a.title,inLanguage:zh?'zh-CN':'en',mainEntityOfPage:url,
     description:a.summary,author:{'@id':organization['@id']},publisher:{'@id':organization['@id']},
     ...(imagePath?{image:origin+imagePath}:{}),mentions:branches.map(s=>({'@type':'Store','@id':storeUrl(s)+'#store',name:s.name_en,url:storeUrl(s),address:business(s).address}))};
   write(topicPath(t,lang).slice(1)+'index.html',render({lang,title:a.title+' | BOOMER OFF',description:a.summary,url,html:article,
     schema:[schema,organization,trail.json],pair:{en:topicPath(t,'en'),zh:topicPath(t,'zh')},og:imagePath||'/gallery/store-2.jpeg'}));
 }
}
// Localise the shopping questions. The addresses, photo references and store associations
// stay tied to the same underlying records as the English and simplified Chinese guides.
for(const [lang,t] of Object.entries(regions)){
 const url=origin+homePaths[lang];
 const items=Object.entries(t.items).map(([key,[heading,description,question]],i)=>{
   const topic=topics.find(a=>a.photo===key);
   return `<article class="entry"><img src="${media[key][0]}" alt="${enc(heading)}" decoding="async" ${i>1?'loading="lazy"':''}>
     <h3>${enc(heading)}</h3><p>${enc(description)}</p><div class="quick">${topic.store_ids.map(id=>`<a href="#${id}">${enc(t.shops[id][0])}</a>`).join('')}</div>
     <aside class="ask"><p>${enc(question)}</p><p lang="zh-CN">${enc(topic.zh.ask)}</p></aside>
     <a class="more" href="${topicPath(topic,'en')}" hreflang="en">${enc(t.english)} →</a></article>`;
 }).join('');
 const other=regional[lang];
 const rest=Object.entries(other.items).map(([id,[title,description]])=>{
   const topic=topics.find(a=>a.id===id);
   const shops=topic.store_ids.map(key=>`<a href="#${key}">${enc(t.shops[key][0])}</a>`).join('');
   return `<article class="entry" id="${id}"><h3>${enc(title)}</h3><p>${enc(description)}</p>
     <div class="quick">${shops}</div><a class="more" href="${topicPath(topic,'en')}" hreflang="en">${enc(t.english)} →</a></article>`;
 }).join('');
 const locations=Object.entries(t.shops).map(([id,[name,route]])=>{
   const s=storeFor(id);
   return `<article class="card" id="${s.id}"><h3>${enc(name)}</h3><p>${enc(route)}</p><address lang="zh-CN" data-street>${enc(s.address_zh)}</address>${copyAddress(s,lang)}
     <div class="zh" lang="zh-CN"><a href="/zh/${id}/">${enc(s.name_zh)}</a></div>
     <p>${enc(t.map)}</p><div class="maps">${mapLinks(s).map(([label,href])=>`<a class="btn secondary" href="${enc(href)}">${enc(label)}</a>`).join('')}</div></article>`;
 }).join('');
 const html=`<div class="guide-intro"><h1>${enc(t.heading)}</h1><p>${enc(t.intro)}</p><a class="btn" href="#stores">${enc(t.stores)}</a></div>
  <section class="regional"><h2>${enc(t.browse)}</h2><p>${enc(t.note)}</p><div class="directory">${items}</div></section>
  <section class="places" id="stores"><h2>${enc(t.stores)}</h2><div class="directory">${locations}</div></section>
  <section class="regional more-topics"><h2>${enc(other.heading)}</h2><p>${enc(other.lead)}</p><div class="directory">${rest}</div></section>`;
 write(homePaths[lang].slice(1)+'index.html',render({lang,home:true,title:t.title,description:t.intro,url,html,og:media.toys[0],
   schema:[{'@type':'WebPage',name:t.heading,description:t.intro,url,inLanguage:lang,publisher:{'@id':organization['@id']},about:stores.map(s=>({'@id':storeUrl(s)+'#store'}))},organization,...stores.map(business)]}));
}
// Give visitors who cannot load the SPA the same category and branch destinations.
const fallback=`<main class="mx-auto max-w-5xl p-8"><h1 class="text-3xl font-bold">BOOMER OFF 上海与温州中古杂货店</h1>
 <p>在上海南京西路、新天地和徐家汇淘日本与欧洲瓷器、老玩具、首饰和 CCD 相机，或去温州朔门老街挑一件伴手礼。</p>
 <p class="my-4"><a href="/zh/categories/">按品类找店</a></p>${topicLinks(topics,'zh').replace('class="quick"','class="flex flex-wrap gap-4"')}
 ${tripLinks('zh')}
 <h2 id="stores" class="my-4 text-xl">门店地址</h2>${stores.map(s=>`<p class="mb-4"><a class="underline" href="/zh/${s.id}/">${enc(s.name_zh)}</a> · ${enc(s.address_zh)}</p>`).join('')}
 <div class="flex flex-wrap gap-4"><a href="/en/">English</a>${Object.entries(regions).map(([code,t])=>`<a href="${homePaths[code]}" lang="${code}">${t.label}</a>`).join('')}</div></main>`;
const shell=read('dist/index.html');
if(!shell.includes('<div id="root"></div>')) throw Error('Missing SPA mount');
const homeData={'@context':'https://schema.org','@graph':[
  {'@type':'WebSite','@id':origin+'/#website',url:origin+'/',name:'BOOMER OFF',alternateName:'BOOMER OFF Vintage',
    publisher:{'@id':organization['@id']}},organization
]};
write('index.html',shell.replace('<div id="root"></div>',`<div id="root">${fallback}</div>`)
 .replace('<link rel="canonical"',`<script type="application/ld+json" data-home-alternate>${safeJson(homeData)}</script>\n    <link rel="canonical"`));
write('sitemap.txt',[origin+'/',...pages.keys()].join('\n')+'\n');
// Associate the page only with photos that actually appear in its main content.
const photoTags = url => {
 const file='dist'+new URL(url).pathname+'index.html';
 const doc=JSDOM.fragment(read(file));
 const photos=new Set();
 for(const img of doc.querySelectorAll('main img[src]')){
   const src=img.getAttribute('src');
   if(!/^\/(?:en-media|gallery)\/[\w.-]+\.(?:webp|jpe?g|png)$/i.test(src))continue;
   if(!img.alt.trim() || !fs.existsSync(path.join(out,src)))throw Error('Missing photo or description in '+file);
   photos.add(origin+src);
 }
 return [...photos].map(u=>`<image:image><image:loc>${enc(u)}</image:loc></image:image>`).join('');
};
const urlEntry = (url,pair) => {
 const alts=pair?alternatives(pair)
   .map(([code,pathname])=>`<xhtml:link rel="alternate" hreflang="${code}" href="${enc(origin+pathname)}"/>`).join(''):'';
 return `<url><loc>${enc(url)}</loc>${alts}${photoTags(url)}</url>`;
};
const entries=[urlEntry(origin+'/',homePaths),...[...pages].map(([url,pair])=>urlEntry(url,pair))];
write('sitemap.xml',`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">\n${entries.join('\n')}\n</urlset>\n`);
console.log(`Built ${topics.length} topics, ${pages.size} static visitor pages and ${entries.length} sitemap URLs.`);
