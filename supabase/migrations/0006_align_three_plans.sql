-- 0006_align_three_plans.sql
-- Removes legacy 'tools_only' plan row and aligns public.plans to the 3 real academy tiers:
-- Starter (active, Rp 1.000.000), Master (inactive placeholder), Expert (inactive placeholder).
--
-- Step 1: Run this single line FIRST if 'level_3' does not exist yet:
alter type public.user_role add value if not exists 'level_3';

-- Step 2: Run the block below to clean up public.plans:
delete from public.plans where slug = 'tools_only';

update public.plans
set
  name_i18n = '{"en":"Starter (Founder Batch)","tr":"Başlangıç (Kurucu Kontenjan)","id":"Pemula (Batch Pendiri)"}'::jsonb,
  description_i18n = '{"en":"Lifetime Starter access with the 365-Day Guided App, 10 product generators, 100 winning niches, and Listing Wizard.","tr":"365 Günlük Rehber App, 10 ürün üretici uygulama, 100 kazanan niş ve Listing Wizard ile ömür boyu Başlangıç erişimi.","id":"Akses Pemula seumur hidup dengan Aplikasi 365 Hari, 10 aplikasi pembuat produk, 100 niche terbukti, dan Listing Wizard."}'::jsonb,
  features_i18n = '{"en":["365-Day Guided Workflow App","10 Product Generator Apps","100 data-backed winning niches","Mockups + Listing Wizard & Certificate of Participation"],"tr":["365 Günlük Rehber Uygulama","10 Ürün Üretici Uygulama","100 veri destekli kazanan niş","Mockups + Listing Wizard ve Katılım Sertifikası"],"id":["Aplikasi Workflow 365 Hari","10 Aplikasi Pembuat Produk","100 niche terbukti berbasis data","Mockups + Listing Wizard & Sertifikat Partisipasi"]}'::jsonb,
  price_idr = 1000000,
  is_active = true,
  sort_order = 1
where slug = 'level_1';

update public.plans
set
  name_i18n = '{"en":"Master","tr":"Usta","id":"Mahir"}'::jsonb,
  description_i18n = '{"en":"Upcoming Master tier (300 seats) — automated workflows, scaling tools, and advanced growth training.","tr":"Yakında açılacak Usta seviyesi (300 kontenjan) — otomasyon, ölçekleme araçları ve ileri büyüme eğitimi.","id":"Tingkat Mahir mendatang (300 kursi) — otomasi alur kerja, alat scaling, dan pelatihan lanjutan."}'::jsonb,
  features_i18n = '{"en":["Everything in Starter","Advanced automation tools","Multi-channel scaling systems"],"tr":["Başlangıç paketindeki her şey","İleri otomasyon araçları","Çok kanallı ölçekleme sistemleri"],"id":["Semua fitur Pemula","Alat otomasi lanjutan","Sistem scaling multi-kanal"]}'::jsonb,
  price_usd = 0,
  price_try = 0,
  price_idr = 0,
  is_active = false,
  sort_order = 2
where slug = 'level_2';

insert into public.plans (slug, grants_role, name_i18n, description_i18n, features_i18n, price_usd, price_try, price_idr, billing_type, is_active, sort_order)
values (
  'level_3',
  'level_3',
  '{"en":"Expert","tr":"Uzman","id":"Ahli"}'::jsonb,
  '{"en":"Upcoming Expert tier (500 seats) — full AI-assisted autonomous operations and mastermind access.","tr":"Yakında açılacak Uzman seviyesi (500 kontenjan) — yapay zekâ destekli otonom operasyonlar ve mastermind erişimi.","id":"Tingkat Ahli mendatang (500 kursi) — operasi otonom berbantuan AI dan akses mastermind."}'::jsonb,
  '{"en":["Everything in Master","Full tools suite access","Mastermind & strategic growth"],"tr":["Usta paketindeki her şey","Tüm araç paketine erişim","Mastermind ve stratejik büyüme"],"id":["Semua fitur Mahir","Akses penuh seluruh alat","Mastermind & pertumbuhan strategis"]}'::jsonb,
  0, 0, 0, 'one_time', false, 3
)
on conflict (slug) do update set
  name_i18n = excluded.name_i18n,
  description_i18n = excluded.description_i18n,
  features_i18n = excluded.features_i18n,
  is_active = excluded.is_active,
  sort_order = excluded.sort_order;
