// Build an independently crawlable visitor guide. No network calls or production writes.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const project = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = p => fs.readFileSync(path.join(project, p), 'utf8');
const stores = JSON.parse(read('seo/stores.en.json'));
const content = JSON.parse(read('seo/content.en.json'));
const guides = JSON.parse(read('seo/guides.en.json'));
const { origin } = content;
const out = path.join(project, 'dist');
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
const render = ({title,description,url,html,schema,home=false,og}) => `<!doctype html>
<html lang="en"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${enc(title)}</title>
<meta name="description" content="${enc(description)}">
<link rel="canonical" href="${url}">
${home?`<link rel="alternate" hreflang="en" href="${landing}"><link rel="alternate" hreflang="zh-CN" href="${origin}/"><link rel="alternate" hreflang="x-default" href="${origin}/">`:''}
<meta property="og:type" content="${schema.some(n=>n['@type']==='Article')?'article':'website'}"><meta property="og:site_name" content="BOOMER OFF Vintage">
<meta property="og:title" content="${enc(title)}"><meta property="og:description" content="${enc(description)}"><meta property="og:url" content="${url}"><meta property="og:image" content="${enc(new URL(og||content.gallery[0].url,origin).href)}">
<meta name="twitter:card" content="summary_large_image"><meta name="twitter:title" content="${enc(title)}"><meta name="twitter:description" content="${enc(description)}"><meta name="twitter:image" content="${enc(new URL(og||content.gallery[0].url,origin).href)}">
<link rel="icon" href="/favicon.ico"><link rel="stylesheet" href="/en/visitor.css">
<script type="application/ld+json">${safeJson({'@context':'https://schema.org','@graph':schema})}</script>
</head><body><a class="skip" href="#main">Skip to content</a><header><nav aria-label="Main navigation"><a href="/en/" aria-label="BOOMER OFF Vintage home"><img src="/en/logo.png" alt="BOOMER OFF" width="176"></a><div class="navlinks"><a href="/en/#stores">Four stores</a><a href="/" hreflang="zh-CN" lang="zh-CN">中文</a></div></nav></header>
<main id="main">${html}</main>${footer}</body></html>`;
const card = (s,detail=false) => {
  const photos=s.photos.length ? `<div class="store-photos">${s.photos.map(p=>photo(p)).join('')}</div>` : '';
  const title=detail?'Visit this store':`<a href="/en/${s.id}/">${enc(s.name_en)}</a>`;
  const maps=mapLinks(s).map(([provider,url])=>`<a class="btn ${provider==='Apple Maps'?'':'secondary'}" href="${enc(url)}" target="_blank" rel="noopener noreferrer">${enc(provider)}</a>`).join('');
  return `<article class="card" id="${s.id}"><h${detail?'2':'3'}>${title}</h${detail?'2':'3'}>${photos}
    ${detail?'':`<p>${enc(s.description_en)}</p>`}
    <address>${enc(s.address_en)}</address>
    <div class="zh" lang="zh-CN">${enc(s.address_zh)}${s.alternate_entrance_zh?`<div>${enc(s.alternate_entrance_zh)}</div>`:''}</div>
    ${s.alternate_entrance_en?`<p>${enc(s.alternate_entrance_en)}</p>`:''}
    ${s.metro_en?`<p>${enc(s.metro_en)}</p>`:''}
    ${s.opening_hours?.length?`<p>Opening hours: ${s.opening_hours.map(h=>enc([].concat(h.dayOfWeek).join(', ')+' '+h.opens+'–'+h.closes)).join('; ')}</p>`:''}
    ${s.phone?`<p>Phone: ${enc(s.phone)}</p>`:''}
    ${s.payment?`<p>Payment: ${enc(s.payment)}</p>`:''}
    <div class="maps" aria-label="Map search for ${enc(s.name_en)}">${maps}</div>
    <span class="note">${s.map_url?'Check the unit and floor in your map.':'Map links search by name or address; check the unit and floor on arrival.'}</span>
    ${detail?'':`<div class="quick"><a href="/en/${s.id}/">Store details and address</a></div>`}
    </article>`;
};
const shanghai=stores.filter(s=>s.city==='Shanghai');
const wenzhou=stores.filter(s=>s.city==='Wenzhou');
const faqs=`<section class="faq" id="faq"><h2>Frequently asked questions</h2>${content.faq.map(f=>`<article><h3>${enc(f.question)}</h3><p>${enc(f.answer)}</p></article>`).join('')}</section>`;
const guideLinks = `<section class="faq" id="guides"><h2>Vintage shopping guides for visitors</h2>${guides.map(g=>`<article><h3><a href="/en/guides/${enc(g.id)}/">${enc(g.title)}</a></h3><p>${enc(g.description)}</p></article>`).join('')}</section>`;
const press = content.press ? `<section class="faq" aria-label="Independent media coverage"><h2>Featured in SmartShanghai</h2><article><h3><a href="${enc(content.press.url)}">${enc(content.press.title)}</a></h3><p>${enc(content.press.summary)}</p><p class="note">${enc(content.press.publication)} · ${enc(content.press.date)}</p></article></section>` : '';
const homeHtml=`<section class="hero"><div><h1>Japanese Vintage &amp; Thrift Stores in Shanghai</h1><p>${enc(content.intro)}</p><a class="btn" href="#stores">Find a store</a><div class="quick">${stores.map(s=>`<a href="#${s.id}">${enc(s.name_en.replace('BOOMER OFF Vintage (','').replace(/\)$/,''))}</a>`).join('')}</div></div>
<div class="hero-images" aria-label="A look inside BOOMER OFF">${content.gallery.map((p,i)=>photo(p,i>0)).join('')}</div></section>
<section class="stores" id="stores"><h2>Find us in Shanghai</h2><div class="grid">${shanghai.map(s=>card(s)).join('')}</div>
<div class="wenzhou"><h2>Also in Wenzhou</h2>${wenzhou.map(s=>card(s)).join('')}</div></section>${guideLinks}${press}${faqs}`;
write('en/index.html',render({title:content.title,description:content.description,url:landing,home:true,html:homeHtml,schema:[organization,...stores.map(business),faqSchema]}));
for(const s of stores){
 const html=`<section class="detail"><a href="/en/#stores">All stores</a><h1>${enc(s.name_en)}</h1><p>${enc(s.description_en)}</p>${card(s,true)}<section class="faq"><h2>What you can find</h2><p>${enc(content.short)}</p><p>Every visit can be different; stock changes regularly. Explore the <a href="/en/">BOOMER OFF visitor guide</a>.</p></section>${s.id==='citic-square'?press:''}${guideLinks}</section>`;
 write('en/'+s.id+'/index.html',render({title:pageTitle(s),description:s.description_en,url:storeUrl(s),html,schema:[business(s),organization],og:s.photos[0]?.url}));
}
for (const g of guides) {
 const related=g.store_ids.map(id=>stores.find(s=>s.id===id));
 if(related.some(s=>!s)) throw new Error('Unknown store in '+g.id);
 const html=`<section class="detail"><a href="/en/#guides">All visitor guides</a><h1>${enc(g.title)}</h1><p>${enc(g.intro)}</p><section class="faq">${g.sections.map(sec=>`<article><h2>${enc(sec.heading)}</h2><p>${enc(sec.body)}</p></article>`).join('')}</section><section class="faq"><h2>Find a store</h2><div class="grid">${related.map(s=>card(s)).join('')}</div></section></section>`;
 const data={'@type':'Article','@id':guideUrl(g)+'#article',headline:g.title,description:g.description,mainEntityOfPage:guideUrl(g),author:{'@id':organization['@id']},publisher:{'@id':organization['@id']},image:new URL(content.gallery[0].url,origin).href};
 write('en/guides/'+g.id+'/index.html',render({title:g.title+' | BOOMER OFF Vintage',description:g.description,url:guideUrl(g),html,schema:[data,organization]}));
}
write('en/visitor.css',read('seo/inbound.css'));
fs.copyFileSync(path.join(project,'src/assets/logo.png'),path.join(out,'en/logo.png'));
const urlEntry = (loc,alts='') => `<url><loc>${enc(loc)}</loc>${alts}</url>`;
const alternates=`<xhtml:link rel="alternate" hreflang="zh-CN" href="${origin}/"/><xhtml:link rel="alternate" hreflang="en" href="${landing}"/><xhtml:link rel="alternate" hreflang="x-default" href="${origin}/"/>`;
write('sitemap.xml',`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">${urlEntry(origin+'/',alternates)}${urlEntry(landing,alternates)}${stores.map(s=>urlEntry(storeUrl(s))).join('')}${guides.map(g=>urlEntry(guideUrl(g))).join('')}</urlset>\n`);
console.log(`Generated English visitor guide, ${stores.length} store pages, ${guides.length} visitor articles and sitemap.`);
