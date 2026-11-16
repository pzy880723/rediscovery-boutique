BEGIN;

DELETE FROM public.stores
WHERE name = 'BOOMER OFF 728space店';

UPDATE public.stores
SET
  address = '上海市黄浦区西藏南路368号D栋地下二层D-LG271单元',
  feature_tag = '逛完新天地，拐进东台里看中古玩具、瓷器与首饰，慢慢挑。',
  is_active = true,
  sort_order = 2
WHERE name = 'BOOMER OFF 新天地店';

INSERT INTO public.stores (name, address, feature_tag, is_active, sort_order)
SELECT
  'BOOMER OFF 新天地店',
  '上海市黄浦区西藏南路368号D栋地下二层D-LG271单元',
  '逛完新天地，拐进东台里看中古玩具、瓷器与首饰，慢慢挑。',
  true,
  2
WHERE NOT EXISTS (
  SELECT 1
  FROM public.stores
  WHERE name = 'BOOMER OFF 新天地店'
);

UPDATE public.stores
SET
  address = '浙江省温州市鹿城区五马街道朔门历史文化街区望江里WJ-8号商铺',
  feature_tag = '浙江首店，古港里的中古杂货与文创手作体验空间',
  is_active = true,
  sort_order = 3
WHERE name = 'BOOMER OFF 温州朔门古港店';

INSERT INTO public.stores (name, address, feature_tag, is_active, sort_order)
SELECT
  'BOOMER OFF 温州朔门古港店',
  '浙江省温州市鹿城区五马街道朔门历史文化街区望江里WJ-8号商铺',
  '浙江首店，古港里的中古杂货与文创手作体验空间',
  true,
  3
WHERE NOT EXISTS (
  SELECT 1
  FROM public.stores
  WHERE name = 'BOOMER OFF 温州朔门古港店'
);

UPDATE public.stores
SET
  address = '上海市徐汇区肇嘉浜路1111号美罗城4楼4-7单元',
  feature_tag = '美罗城4楼这间，黑胶、杂货与中古玩具摆在一起，适合闲逛。',
  is_active = true,
  sort_order = 4
WHERE name = 'BOOMER OFF 徐汇美罗城店';

INSERT INTO public.stores (name, address, feature_tag, is_active, sort_order)
SELECT
  'BOOMER OFF 徐汇美罗城店',
  '上海市徐汇区肇嘉浜路1111号美罗城4楼4-7单元',
  '美罗城4楼这间，黑胶、杂货与中古玩具摆在一起，适合闲逛。',
  true,
  4
WHERE NOT EXISTS (
  SELECT 1
  FROM public.stores
  WHERE name = 'BOOMER OFF 徐汇美罗城店'
);

COMMIT;
