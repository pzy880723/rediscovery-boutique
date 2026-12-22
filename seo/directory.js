// Progressive enhancement only. All guides, categories and links work without JavaScript.
(() => {
  const root = document.getElementById('category-filter');
  if (!root) return;
  const index = JSON.parse(document.getElementById('category-synonyms').textContent);
  const input = root.querySelector('input');
  const message = root.querySelector('output');
  const zh = document.documentElement.lang === 'zh-CN';
  const fold = s => s.normalize('NFKC').toLowerCase().replace(/[\s·&,.'’\-]/gu, '');
  const places = [...new Set(index.flatMap(t=>t.areas))].sort((a,b)=>b.length-a.length);
  const entries = index.map(({id, terms, areas}) => {
    const card = document.getElementById(id);
    const anchor = document.querySelector('.finder a[href="#' + id + '"]');
    return {card, anchor, areas, lookup: terms.map(fold)};
  });
  const update = () => {
    const raw = fold(input.value.replace(/\b(?:near me|near|in Shanghai|Shanghai|where to buy)\b/gi,' '));
    const area = places.find(a => raw.includes(fold(a)));
    const category = (area ? raw.replace('in'+fold(area),'').replace(fold(area), '') : raw)
      .replace(/上海市?|附近|哪里有|哪里买|^wheretobuy/g, '')
      .replace(/(shop|store|market|商店|小店|店)s?$/u,'');
    const term=category.replace(/^(中古|复古|二手|vintage|used|secondhand|retro)(?=.{2})/u,'');
    const matches = entries.map(({areas,lookup}) => (!area || areas.includes(area)) &&
      (!term || lookup.some(value => value.includes(category) || value.includes(term))));
    const count = matches.filter(Boolean).length;
    entries.forEach(({card,anchor},i) => {
      card.hidden = anchor.hidden = !matches[i];
    });
    message.textContent = !input.value ? '' : !count ?
      (zh?'没找到对应品类，试试更短的商品名或清空搜索。':'No matches. Try a shorter item name or clear the search.') :
      (zh?'找到 '+count+' 个相关品类':count+' matching '+(count===1?'category':'categories'));
  };
  input.addEventListener('input',update);
  const clear = () => { input.value=''; update(); };
  root.querySelector('button').addEventListener('click',() => {clear();input.focus();});
  window.addEventListener('hashchange', () => {
    const el = document.getElementById(location.hash.slice(1));
    if (el && el.hidden) { clear(); el.scrollIntoView(); }
  });
  root.hidden=false;
})();
