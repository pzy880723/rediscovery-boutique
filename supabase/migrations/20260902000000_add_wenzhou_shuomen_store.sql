DO $$
BEGIN
  IF EXISTS (
    SELECT 1
    FROM public.stores
    WHERE name = 'BOOMER OFF 温州朔门古港店'
  ) THEN
    UPDATE public.stores
    SET
      address = '温州市鹿城区朔门古港遗址公园望江路 WJ-8 号店铺',
      feature_tag = '浙江首店，古港里的中古杂货与文创手作体验空间',
      is_active = true,
      sort_order = 3
    WHERE name = 'BOOMER OFF 温州朔门古港店';
  ELSE
    INSERT INTO public.stores (name, address, feature_tag, is_active, sort_order)
    VALUES (
      'BOOMER OFF 温州朔门古港店',
      '温州市鹿城区朔门古港遗址公园望江路 WJ-8 号店铺',
      '浙江首店，古港里的中古杂货与文创手作体验空间',
      true,
      3
    );
  END IF;
END $$;
