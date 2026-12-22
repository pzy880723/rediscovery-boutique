# Inbound visitor SEO implementation (2026-12-15)
This branch adds a static English guide to the existing Vite/React site without modifying production or the current Supabase-backed Chinese stores list. The existing workflow deploys on pushes to main only: DO NOT merge without owner approval.

## Local build and preview
`npm ci`, `npm run build`, `npm run test:seo`, `npm test`, `npm run preview`.
Open `/en/`, `/en/citic-square/`, `/en/xintiandi-dongtaili/`, `/en/metro-city/`, and `/en/shuomen-wenzhou/`. Production canonical origin is boomeroff.com, English directory URLs have trailing slashes. Server must serve `/en/index.html` and each directory index before SPA fallback; check GET /en redirects or serves the canonical page.
The builder runs after Vite and writes HTML, CSS, copied original logo, sitemap, structured data. No runtime API or new tracking provider, no client-side-only text. Existing homepage, admin, app and .well-known routing are unchanged apart from an English navbar link and homepage hreflang.
The four records in `seo/stores.en.json` are the editorial source for English pages, schema, channel pack. Chinese homepage currently uses a live Supabase table; compare it against this source before each release. Do not silently sync or overwrite production database. `node scripts/export-channel-pack.mjs` exports the current listing draft. Keep its details synchronized after review.
## Release gate
- Owner confirms store data; Xintiandi primary 368 South Xizang Road and alternate 111 Ji'an Road confirmed 2026-12-15. Wenzhou street number/pin pending. Verify four actual store photos or keep absent. Existing public gallery examples are brand-level; do not label them as specific stores.
- Confirm hours, phone, payments, geo, actual navigation POI for each store; fields currently null (rendered only if verified later). There is no claim that search URLs resolve to a verified store POI.
- Test Apple Maps/Amap and Google search from actual devices; add direct URLs to map_url (object: apple, google, amap) only after verification. Geo uses WGS84 as expected by schema.org, never mix GCJ-02 values.
- Verify `Content-Type: text/html` and status 200 on all nine English canonical pages, CSS/photo assets, canonical and sitemap via live server; validate HTML/schema in Schema.org validator and Google Rich Results Test (FAQ rich results not guaranteed).
- Submit sitemap through Google Search Console and Bing Webmaster Tools after owner approval; inspect indexing. Monitor 30/60/90 days. No ranking promise.
- Current analytics unknown; no additional external scripts. Current repo checkout is main 3ddedee, existing deployment on main; branch preview only.

2026-12-15 live check: both www and apex respond; the pre-existing public sitemap uses https://boomeroff.com/. All generated canonicals now use apex to preserve that preference. Once approved, production operator should verify serving static /en/ directories before SPA fallback and consider one consistent HTTPS host redirect. Amap keyword-search fallback is implemented per official URI docs; it is not a verified POI. Visitor guides target Xintiandi shopping and vintage ceramics.

2026-12-22: added guides for Japanese retro toys and Wenzhou Shuomen shopping, travel/payment FAQs (no unverified payment methods), updated basket pricing from the current public brand website, and a linked independent SmartShanghai article. Total nine English pages plus the Chinese homepage; source gallery orange elephant is described accurately. Production still returns Chinese SPA for /en/; first publish the reviewed PR, then request indexing.

## Category release, 2026-12-22
This revision supersedes the earlier nine-page snapshot. The proposal now includes the Chinese homepage, 16 English pages and nine additional Chinese pages. The sitemap has 26 independent URLs. Only the homepages, directories and eight pairs of shopping guides have reciprocal language alternates. The two existing toy and porcelain URLs were retained. The other six shopping topics live in sections of the directories and use anchors, not individual search landing pages.

- /en/categories/ and /zh/categories/ contain links, practical shopping notes and local, bilingual category search. All navigation remains visible without JavaScript. Search terms are local filters, not a claim that any of those queries rank.
- seo/shopping.json is the reviewed source of topic copy, bilingual browsing vocabulary, search aliases and relevant Shanghai locations. The English neighbourhood guides remain in seo/guides.en.json. Store addresses come only from seo/stores.en.json.
- Past product examples only, no live inventory, pricing, image-feed dependencies or claims about a named product being available. The jewellery guide points to Dongtaili on the basis of the official store description. No seasonal or Shanghai-only assortment is applied to Wenzhou. Images are existing brand gallery and illustrative category assets.
- After deployment verify both directory routes and all guide URLs return the correct language and canonical, test script /en/directory.js, then inspect sitemap and Search Console coverage. Local tests: npm run build, npm run test:seo and npm test.
