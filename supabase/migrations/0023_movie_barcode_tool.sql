-- Seed Movie Barcode Poster Creator into tools_registry
insert into public.tools_registry (
  slug,
  name_i18n,
  description_i18n,
  url,
  github_repo,
  required_role,
  embed_mode,
  icon,
  is_active,
  sort_order
)
values (
  'movie-barcode',
  '{"en":"Movie Barcode Poster Creator","tr":"Film Barkodu (Movie Barcode) Posteri","id":"Pembuat Poster Movie Barcode"}'::jsonb,
  '{"en":"Turn every frame of any film or video into a chronological color barcode poster in horizontal or vertical museum layouts with full cast & director credits.","tr":"Herhangi bir filmin veya videonun tüm sahnelerini açılıştan jeneriğe dikey veya yatay renk barkodu posterine dönüştürün.","id":"Ubah setiap adegan film atau video menjadi poster barcode warna kronologis dalam tata letak horizontal atau vertikal bergaya galeri."}'::jsonb,
  '/tools/movie-barcode',
  null,
  array['level_1','level_2','level_3','tools_only','admin']::public.user_role[],
  'iframe',
  'film-barcode',
  true,
  29
)
on conflict (slug) do update set
  name_i18n = excluded.name_i18n,
  description_i18n = excluded.description_i18n,
  url = excluded.url,
  icon = excluded.icon,
  is_active = excluded.is_active,
  sort_order = excluded.sort_order,
  updated_at = now();
