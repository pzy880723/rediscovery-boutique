// Run: node scripts/export-channel-pack.mjs > listing-pack.md
// Internal draft only; exported from the same records as the visitor site.
import fs from 'node:fs';
const stores=JSON.parse(fs.readFileSync(new URL('../seo/stores.en.json',import.meta.url)));
const data=JSON.parse(fs.readFileSync(new URL('../seo/content.en.json',import.meta.url)));
console.log('# BOOMER OFF 四店英文资料包（待审核，不可直接发布待确认字段）\n\n'+'统一品牌名：BOOMER OFF Vintage\n\n'+data.short+'\n\n'+data.intro);
for(const s of stores){
 console.log('\n## '+s.name_zh+'\n\n**Name:** '+s.name_en+'\n\n**Address:** '+s.address_en+'\n\n**Chinese address:** '+s.address_zh+'\n\n**Category:** Vintage store / second-hand shop (select platform-supported equivalent only)\n\n**Description:** '+s.description_en+'\n\n**Website (after release):** '+data.origin+'/en/'+s.id+'/\n\n**Keywords:** '+s.keywords.join('; ')+'\n\n**Apple Maps address search:** https://maps.apple.com/?q='+encodeURIComponent(s.address_zh)+'\n\n**Google Maps address search:** https://www.google.com/maps/search/?api=1&query='+encodeURIComponent(s.address_en)+'\n\n**Amap keyword search:** https://uri.amap.com/search?'+new URLSearchParams({keyword:s.name_zh,city:s.city==='Wenzhou'?'温州市':'上海市',view:'list',src:'BOOMER OFF',callnative:'1'}).toString());
 if(s.alternate_entrance_en)console.log('\n**Alternative entrance:** '+s.alternate_entrance_en+' '+s.alternate_entrance_zh);
 if(s.metro_en)console.log('\n**Transit:** '+s.metro_en);
 console.log('\n**Internal confirmation:** '+s.verification+'\n\nPhone: '+(s.phone||'TODO_CONFIRM')+' | Hours: '+(s.opening_hours?JSON.stringify(s.opening_hours):'TODO_CONFIRM')+' | Payment: '+(s.payment||'TODO_CONFIRM')+' | Map pin / provider URLs: '+(s.geo?JSON.stringify(s.geo):'TODO_CONFIRM')+'\n\n**Photos:** 8 actual photos per shop, labelled '+s.id+'-01…08; storefront, wide shot, ceramics, browsing/baskets, vinyl/toys, jewellery, mascot, mall floor sign. Do not attach generic brand gallery images as store-specific evidence.');
}
console.log('\n## 导游 / 酒店英文一页纸（核对地图与实拍后可打印）\n\n'+data.short+'\n\nExplore at your own pace. Suggested stop: 15–30 minutes (allow longer if guests wish). No obligation to buy. Show the Chinese address to a taxi driver or mall information desk.\n');
for(const s of stores)console.log('- **'+s.name_en+'** — '+s.address_en+' / '+s.address_zh+(s.alternate_entrance_zh?' '+s.alternate_entrance_zh:'')+'; visitor page (after launch): '+data.origin+'/en/'+s.id+'/');
console.log('\nVisitor guide (after launch): '+data.origin+'/en/\n\n## Review reply templates\n- Thank you for visiting BOOMER OFF Vintage! We’re glad you enjoyed the treasure hunt.\n- Thanks for sharing your experience. Could you tell us which store you visited so we can look into it?\n- We’re sorry the directions were unclear. Please use the Chinese address on our official visitor guide and check the stated floor and unit.\n');
