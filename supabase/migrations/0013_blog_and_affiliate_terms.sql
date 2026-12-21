-- 0013_blog_and_affiliate_terms.sql
-- SEO Blog CMS, Affiliate Terms Consent Audit Trail, and Anti-Fraud Guards

-- 1. Public SEO Blog Posts Table
create table if not exists public.blog_posts (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  status text not null default 'draft' check (status in ('draft', 'published')),
  category text not null default 'guide',
  tags text[] not null default '{}',
  cover_image_url text,
  author_name text not null default 'Podsy Pro Editorial',
  reading_minutes integer not null default 4 check (reading_minutes >= 1 and reading_minutes <= 60),
  title_i18n jsonb not null default '{}'::jsonb,
  excerpt_i18n jsonb not null default '{}'::jsonb,
  content_i18n jsonb not null default '{}'::jsonb,
  meta_title_i18n jsonb not null default '{}'::jsonb,
  meta_desc_i18n jsonb not null default '{}'::jsonb,
  published_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_blog_posts_status_pub on public.blog_posts(status, published_at desc);
create index if not exists idx_blog_posts_category on public.blog_posts(category);

alter table public.blog_posts enable row level security;

drop policy if exists "Public can read published blog posts" on public.blog_posts;
create policy "Public can read published blog posts"
  on public.blog_posts
  for select
  to anon, authenticated
  using (status = 'published');

-- 2. Affiliate Terms Consent & Anti-Fraud Columns on profiles
alter table public.profiles
  add column if not exists affiliate_accepted_at timestamptz,
  add column if not exists affiliate_terms_version text,
  add column if not exists last_signup_ip text;

-- 3. Duplicate Reference / TXID Hash Guard on payment_requests
alter table public.payment_requests
  add column if not exists reference_hash text;

create index if not exists idx_payment_requests_ref_hash on public.payment_requests(reference_hash);

-- 4. Seed 3 starter SEO articles (idempotent)
insert into public.blog_posts (
  slug,
  status,
  category,
  tags,
  author_name,
  reading_minutes,
  title_i18n,
  excerpt_i18n,
  content_i18n,
  meta_title_i18n,
  meta_desc_i18n,
  published_at
) values
(
  'etsy-digital-products-300-dpi-guide',
  'published',
  'etsy-seo',
  array['etsy', 'digital-art', '300-dpi', 'wall-art'],
  'Podsy Pro Editorial',
  5,
  '{"en":"Etsy Digital Wall Art: The Complete 300 DPI Ratio Guide","tr":"Etsy Dijital Tablo Satışı: Eksiksiz 300 DPI ve Oran Rehberi","id":"Seni Dinding Digital Etsy: Panduan Lengkap Rasio 300 DPI"}'::jsonb,
  '{"en":"Learn the exact print ratios (2:3, 3:4, 4:5, ISO) buyers expect on Etsy so your digital downloads earn five-star reviews with zero resize requests.","tr":"Etsy alıcılarının beklediği 2:3, 3:4, 4:5 ve ISO baskı oranlarını öğrenin; iade ve boyut düzeltme talebi olmadan 5 yıldızlı yorumlar alın.","id":"Pelajari rasio cetak standar (2:3, 3:4, 4:5, ISO) yang diharapkan pembeli Etsy agar produk digital Anda mendapat ulasan bintang lima."}'::jsonb,
  '{"en":"## Why Print Ratios Matter More Than Ever\n\nDigital art buyers on Etsy expect instant downloads that fit standard frame sizes without cropping. Delivering the wrong aspect ratio is the single fastest way to receive support messages.\n\n## The 5 Essential Files to Include\n\n- **2:3 Ratio** — Fits 4x6, 8x12, 12x18, 16x24, and 24x36 inches\n- **3:4 Ratio** — Fits 6x8, 9x12, 12x16, and 18x24 inches\n- **4:5 Ratio** — Fits 4x5, 8x10, 12x15, and 16x20 inches\n- **ISO International** — Fits A5, A4, A3, A2, and A1 paper sizes\n- **11x14 Inches** — A top-selling standard frame size in North America\n\n## Final Quality Checklist\n\nAlways verify **300 DPI resolution**, crisp typography, clean edges, and include a one-page PDF download guide with your Etsy listing.","tr":"## Baskı Oranları Neden Kritik?\n\nEtsy üzerinde dijital tablo satın alan müşteriler, görsellerin kırpılmadan standart çerçevelere tam oturmasını bekler. Eksik veya yanlış oran vermek, müşteri mesajlarının ve olumsuz yorumların en yaygın sebebidir.\n\n## Her İlana Eklemeniz Gereken 5 Temel Dosya\n\n- **2:3 Oranı** — 4x6, 8x12, 12x18, 16x24 ve 24x36 inç çerçevelere uyar\n- **3:4 Oranı** — 6x8, 9x12, 12x16 ve 18x24 inç çerçevelere uyar\n- **4:5 Oranı** — 4x5, 8x10, 12x15 ve 16x20 inç çerçevelere uyar\n- **ISO Uluslararası** — A5, A4, A3, A2 ve A1 kağıt boyutlarını kapsar\n- **11x14 İnç** — ABD ve Kanada pazarında en çok aranan standart çerçeve\n\n## Satış Öncesi Kontrol Listesi\n\nHer dosyanın **300 DPI çözünürlükte**, temiz kenarlı ve net tipografiye sahip olduğunu doğrulayın. İlanınıza tek sayfalık bir PDF indirme rehberi eklemeyi unutmayın.","id":"## Mengapa Rasio Cetak Sangat Penting\n\nPembeli seni dinding digital di Etsy menginginkan file siap cetak yang langsung pas di bingkai standar tanpa terpotong.\n\n## 5 File Wajib di Setiap Listing\n\n- **Rasio 2:3** — Untuk bingkai 4x6 hingga 24x36 inci\n- **Rasio 3:4** — Untuk bingkai 6x8 hingga 18x24 inci\n- **Rasio 4:5** — Untuk bingkai 4x5 hingga 16x20 inci\n- **ISO Internasional** — Ukuran A5, A4, A3, A2, dan A1\n- **11x14 Inci** — Ukuran bingkai populer di Amerika Utara\n\n## Daftar Periksa Kualitas\n\nSelalu pastikan resolusi **300 DPI**, warna akurat, dan sertakan panduan unduh PDF singkat pada setiap listing."}'::jsonb,
  '{"en":"Etsy Digital Wall Art: 300 DPI Ratio Guide | Podsy Pro","tr":"Etsy Dijital Tablo 300 DPI ve Oran Rehberi | Podsy Pro","id":"Panduan Rasio 300 DPI Seni Dinding Etsy | Podsy Pro"}'::jsonb,
  '{"en":"Complete 300 DPI print ratio checklist (2:3, 3:4, 4:5, ISO) for Etsy digital wall art sellers.","tr":"Etsy dijital tablo satıcıları için eksiksiz 300 DPI ve baskı oranı (2:3, 3:4, 4:5, ISO) rehberi.","id":"Panduan lengkap rasio cetak 300 DPI untuk penjual seni dinding digital di Etsy."}'::jsonb,
  now() - interval '2 days'
),
(
  'daily-etsy-listing-workflow',
  'published',
  'workflow',
  array['productivity', 'etsy-seo', 'consistency'],
  'Podsy Pro Editorial',
  4,
  '{"en":"The 45-Minute Daily Workflow for Growing a Digital Store","tr":"Dijital Mağazayı Büyütmek İçin Günde 45 Dakikalık Sistem","id":"Alur Kerja Harian 45 Menit untuk Mengembangkan Toko Digital"}'::jsonb,
  '{"en":"Consistency beats random viral luck. Follow this focused 45-minute daily checklist to research niches, prepare artwork, and publish optimized listings.","tr":"Rastgele şans yerine düzenlilik kazandırır. Niş araştırması, tasarım ve SEO optimizasyonunu günde 45 dakikada tamamlamanın adım adım planı.","id":"Konsistensi lebih kuat dari keberuntungan sesaat. Ikuti rutinitas harian 45 menit untuk riset niche, desain, dan optimasi SEO Etsy."}'::jsonb,
  '{"en":"## Split Your Time Into 3 Clear Blocks\n\n- **15 Minutes — Niche Validation**: Check rising buyer intent keywords and seasonal trends 60 days ahead.\n- **20 Minutes — Artwork & Mockups**: Create one cohesive design set, inspect edges, and stage realistic room mockups.\n- **10 Minutes — Listing SEO**: Write natural titles, fill all 13 Etsy tags, and verify pricing & file attachments.\n\n## Track Your Output\n\nPublishing 5 focused listings per week creates 260 evergreen digital assets in a single year.","tr":"## Zamanınızı 3 Net Bloğa Bölün\n\n- **15 Dakika — Niş Doğrulama**: Yükselen arama terimlerini ve 60 gün sonraki sezon trendlerini kontrol edin.\n- **20 Dakika — Tasarım ve Mockup**: Uyumlu bir set hazırlayın, kusurları temizleyin ve gerçekçi oda mockupları kullanın.\n- **10 Dakika — SEO ve İlan**: Doğal başlık yazın, 13 Etsy etiketini doldurun ve dosya eklerini test edin.\n\n## Düzenli Üretimin Gücü\n\nHaftada 5 odaklı ilan yayınlamak, bir yılda mağazanızda 260 adet sürekli satan dijital ürün biriktirmenizi sağlar.","id":"## Bagi Waktu ke 3 Blok Fokus\n\n- **15 Menit — Validasi Niche**: Cari kata kunci tren musiman 60 hari lebih awal.\n- **20 Menit — Desain & Mockup**: Buat satu koleksi rapi dan mockup ruangan realistis.\n- **10 Menit — SEO Listing**: Tulis judul alami, isi seluruh 13 tag Etsy, dan periksa file.\n\n## Hasil Jangka Panjang\n\nMenerbitkan 5 listing berkualitas per minggu menghasilkan 260 aset digital dalam setahun."}'::jsonb,
  '{"en":"45-Minute Daily Etsy Digital Store Workflow | Podsy Pro","tr":"Günde 45 Dakika Etsy Dijital Mağaza Akışı | Podsy Pro","id":"Rutinitas Harian 45 Menit Toko Digital Etsy | Podsy Pro"}'::jsonb,
  '{"en":"A repeatable 45-minute daily checklist for researching niches, creating digital art, and publishing SEO-ready Etsy listings.","tr":"Niş bulma, dijital sanat üretimi ve SEO uyumlu Etsy ilanı yayınlama için günde 45 dakikalık pratik iş akışı.","id":"Daftar periksa harian 45 menit untuk riset niche, desain, dan publikasi listing Etsy yang SEO-friendly."}'::jsonb,
  now() - interval '1 day'
),
(
  'etsy-trademark-safety-checklist',
  'published',
  'compliance',
  array['trademark', 'compliance', 'account-safety'],
  'Podsy Pro Editorial',
  4,
  '{"en":"How to Protect Your Etsy Store From Trademark Strikes","tr":"Etsy Mağazanızı Telif ve Marka İhlallerinden Koruma Rehberi","id":"Cara Melindungi Toko Etsy dari Pelanggaran Merek Dagang"}'::jsonb,
  '{"en":"Long-term stores follow clean IP habits. Use this practical checklist before uploading any title, tag, quote, or illustration.","tr":"Uzun ömürlü mağazalar temiz telif disipliniyle büyür. Her başlık, etiket, alıntı ve görsel öncesinde bu kontrol listesini uygulayın.","id":"Toko jangka panjang dibangun dengan disiplin hak cipta. Gunakan daftar periksa ini sebelum mengunggah judul, tag, atau ilustrasi."}'::jsonb,
  '{"en":"## Red Flags to Always Avoid\n\n- Movie, anime, game, or sports franchise names and characters\n- Celebrity likenesses, band lyrics, and viral trademarked catchphrases\n- Brand logos or look-alike designer patterns\n\n## Safe Operating Routine\n\n- Run every quote and tag through official trademark databases before publishing\n- Keep clear human-reviewed originality in every illustration\n- Avoid VPNs or shared login setups that trigger marketplace security flags","tr":"## Her Zaman Kaçınılması Gereken Kırmızı Çizgiler\n\n- Film, anime, oyun veya spor kulübü isimleri ve karakterleri\n- Ünlü yüzleri, şarkı sözleri ve tescilli popüler sloganlar\n- Marka logoları veya tescilli desen taklitleri\n\n## Güvenli Mağaza Alışkanlıkları\n\n- Her slogan ve etiketi yayınlamadan önce resmî marka veritabanlarında sorgulayın\n- Tasarımlarınızda özgünlük ve insan kontrolünü koruyun\n- Pazaryeri güvenlik sistemlerini tetikleyen VPN veya ortak girişlerden kaçının","id":"## Hal yang Wajib Dihindari\n\n- Nama karakter film, anime, game, atau klub olahraga\n- Wajah selebritas, lirik lagu, dan slogan bermerek dagang\n- Logo merek atau pola tiruan desainer terkenal\n\n## Kebiasaan Aman\n\n- Periksa setiap kutipan dan tag di basis data merek dagang resmi\n- Pertahankan orisinalitas desain yang ditinjau manusia\n- Hindari penggunaan VPN atau akun bersama yang berisiko suspensi."}'::jsonb,
  '{"en":"Etsy Trademark Safety Checklist | Podsy Pro","tr":"Etsy Telif ve Marka Güvenliği Rehberi | Podsy Pro","id":"Daftar Periksa Keamanan Merek Dagang Etsy | Podsy Pro"}'::jsonb,
  '{"en":"Essential IP and trademark safety checklist to keep your Etsy digital product store compliant and protected.","tr":"Etsy dijital ürün mağazanızı telif ve marka ihlallerinden korumak için temel güvenlik kontrol listesi.","id":"Panduan praktis keamanan hak cipta dan merek dagang untuk menjaga toko Etsy tetap aman."}'::jsonb,
  now()
)
on conflict (slug) do nothing;
