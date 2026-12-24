-- Seed Movie Frame Mosaic Poster Creator into tools_registry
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
  'movie-mosaic',
  '{"en":"Movie Frame Mosaic Poster Creator","tr":"Film Kare Mozaik Posteri Oluşturucu","id":"Pembuat Poster Mosaik Frame Film"}'::jsonb,
  '{"en":"Arrange hundreds of chronological movie frames into a tight contact-sheet mosaic poster with an editorial slate header for director, cast, writers, and runtime.","tr":"Seçtiğiniz filmin veya videonun yüzlerce sahne karesini baştan sona mozaik ızgara düzeninde, yönetmen, oyuncu, senarist ve süre başlığıyla postere dönüştürün.","id":"Susun ratusan frame film secara kronologis dalam grid mosaik ketat lengkap dengan header sutradara, pemeran, penulis, dan durasi."}'::jsonb,
  '/tools/movie-mosaic',
  null,
  array['level_1','level_2','level_3','tools_only','admin']::public.user_role[],
  'iframe',
  'layout-grid',
  true,
  30
)
on conflict (slug) do update set
  name_i18n = excluded.name_i18n,
  description_i18n = excluded.description_i18n,
  url = excluded.url,
  icon = excluded.icon,
  is_active = excluded.is_active,
  sort_order = excluded.sort_order,
  updated_at = now();
