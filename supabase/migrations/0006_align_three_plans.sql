-- 0006_align_three_plans.sql
-- Removes legacy 'tools_only' plan row and aligns public.plans to the 3 real academy tiers:
-- 1. Student (Level 1) — 100 seats — Normal: $199 (Rp 3.000.000) — Founding: $65 (≈ Rp 1.000.000)
-- 2. Master  (Level 2) — 300 seats — Normal: $249 (Rp 4.000.000) — Alumni 50% off: $125 (≈ Rp 2.000.000)
-- 3. PhD     (Level 3) — 500 seats — Normal: $399 (Rp 6.000.000) — Alumni 25-50% off: $199–$299
--
-- Step 1: Run this single line FIRST if 'level_3' does not exist yet:
alter type public.user_role add value if not exists 'level_3';

-- Step 2: Run the block below to add metadata columns and align public.plans:
alter table public.plans add column if not exists normal_price_usd numeric(10,2);
alter table public.plans add column if not exists normal_price_idr numeric(14,2);
alter table public.plans add column if not exists seat_limit integer;

delete from public.plans where slug = 'tools_only';

insert into public.plans (
  slug, grants_role, name_i18n, description_i18n, features_i18n,
  price_usd, price_try, price_idr,
  normal_price_usd, normal_price_idr, seat_limit,
  billing_type, is_active, sort_order
)
values
  (
    'level_1',
    'level_1',
    '{"en":"Student","tr":"Student","id":"Student"}'::jsonb,
    '{"en":"Level 1 · Core Setup & First Cash Flow. First 100 founding group pricing ($65 ≈ Rp 1.000.000 vs regular $199 / Rp 3.000.000).","tr":"Level 1 · Temel Kurulum & İlk Nakit Akışı. İlk 100 kurucu grup fiyatı ($65 ≈ Rp 1.000.000 · normal $199 / Rp 3.000.000).","id":"Level 1 · Setup Dasar & Arus Kas Pertama. Harga grup pendiri 100 orang pertama ($65 ≈ Rp 1.000.000 · normal $199 / Rp 3.000.000)."}'::jsonb,
    '{"en":["365-Day Guided Workflow App","10 Product Generator Apps","100 data-backed winning niches","Mockups + Listing Wizard & Certificate of Participation"],"tr":["365 Günlük Rehber Uygulama","10 Ürün Üretici Uygulama","100 veri destekli kazanan niş","Mockups + Listing Wizard ve Katılım Sertifikası"],"id":["Aplikasi Workflow 365 Hari","10 Aplikasi Pembuat Produk","100 niche terbukti berbasis data","Mockups + Listing Wizard & Sertifikat Partisipasi"]}'::jsonb,
    65, 2200, 1000000,
    199, 3000000, 100,
    'one_time', true, 1
  ),
  (
    'level_2',
    'level_2',
    '{"en":"Master","tr":"Master","id":"Master"}'::jsonb,
    '{"en":"Level 2 · Multi-Marketplace & Advanced Automation (300 seats). 50% alumni discount for Student graduates ($125 ≈ Rp 2.000.000 vs regular $249 / Rp 4.000.000).","tr":"Level 2 · Çoklu Pazaryeri & İleri Otomasyon (300 kontenjan). Student mezunlarına %50 indirim ($125 ≈ Rp 2.000.000 · normal $249 / Rp 4.000.000).","id":"Level 2 · Multi-Marketplace & Otomasi Lanjutan (300 kursi). Diskon alumni 50% untuk lulusan Student ($125 ≈ Rp 2.000.000 · normal $249 / Rp 4.000.000)."}'::jsonb,
    '{"en":["Everything in Student","Multi-marketplace expansion systems","Advanced workflow automation tools","50% alumni discount for Student graduates"],"tr":["Student paketindeki her şey","Çoklu pazaryeri genişleme sistemleri","İleri otomasyon araçları","Student mezunlarına %50 indirim"],"id":["Semua fitur Student","Sistem ekspansi multi-marketplace","Alat otomasi alur kerja lanjutan","Diskon alumni 50% untuk lulusan Student"]}'::jsonb,
    125, 4400, 2000000,
    249, 4000000, 300,
    'one_time', false, 2
  ),
  (
    'level_3',
    'level_3',
    '{"en":"PhD","tr":"PhD","id":"PhD"}'::jsonb,
    '{"en":"Level 3 · Omnichannel, Brand & Mastermind (500 seats). Alumni pricing $199–$299 (25%–50% off regular $399 / Rp 6.000.000 based on prior levels).","tr":"Level 3 · Omnichannel, Marka & Mastermind (500 kontenjan). Önceki seviyelere göre %25–%50 mezun indirimiyle $199–$299 (normal $399 / Rp 6.000.000).","id":"Level 3 · Omnichannel, Brand & Mastermind (500 kursi). Harga alumni $199–$299 (diskon 25%–50% dari normal $399 / Rp 6.000.000)."}'::jsonb,
    '{"en":["Everything in Master","Omnichannel brand scaling framework","Private Mastermind cohort access","25%–50% alumni discount ($199–$299)"],"tr":["Master paketindeki her şey","Omnichannel marka ölçekleme yapısı","Özel Mastermind grup erişimi","Önceki seviyelere göre %25–%50 mezun indirimi ($199–$299)"],"id":["Semua fitur Master","Kerangka scaling brand omnichannel","Akses grup Mastermind privat","Diskon alumni 25%–50% ($199–$299)"]}'::jsonb,
    199, 7000, 3000000,
    399, 6000000, 500,
    'one_time', false, 3
  )
on conflict (slug) do update set
  name_i18n = excluded.name_i18n,
  description_i18n = excluded.description_i18n,
  features_i18n = excluded.features_i18n,
  price_usd = excluded.price_usd,
  price_try = excluded.price_try,
  price_idr = excluded.price_idr,
  normal_price_usd = excluded.normal_price_usd,
  normal_price_idr = excluded.normal_price_idr,
  seat_limit = excluded.seat_limit,
  is_active = excluded.is_active,
  sort_order = excluded.sort_order;
