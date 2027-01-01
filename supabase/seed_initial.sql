-- seed_initial.sql
-- Real initial plans, site settings, and Level 1 curriculum structure (editable from admin.podsy.pro)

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
on conflict (slug) do nothing;

insert into public.site_settings (key, value)
values
  (
    'video_base_url',
    '{"url":""}'::jsonb
  ),
  (
    'manual_payment_instructions',
    '{
      "en": "Complete your payment via our instructions below and submit the confirmation form with your reference note or receipt. An admin will verify and activate your account immediately.",
      "tr": "Aşağıdaki ödeme bilgileriyle transferinizi tamamladıktan sonra referans notunuz veya dekontunuzla birlikte Ödeme Yaptım bildirimini gönderin. Yönetici onayının ardından hesabınız anında açılır.",
      "id": "Selesaikan pembayaran sesuai instruksi di bawah lalu kirim konfirmasi dengan catatan referensi atau bukti transfer. Admin akan memverifikasi dan mengaktifkan akun Anda."
    }'::jsonb
  ),
  (
    'payment_channels',
    '{
      "instructions_text": "Configure your bank / Payoneer / 2Checkout payment link from admin.podsy.pro/settings"
    }'::jsonb
  ),
  (
    'founding_cohort',
    '{
      "total": 100,
      "filled_offset": 0,
      "deadline_iso": ""
    }'::jsonb
  )
on conflict (key) do nothing;

insert into public.courses (slug, required_role, title_i18n, description_i18n, sort_order, is_published)
values
  (
    'faz-1-temel-kurulum',
    array['level_1','level_2','level_3','admin']::public.user_role[],
    '{"tr":"Faz 1 — Temel Kurulum, Banka, Mağaza ve Güvenlik (Ders 00–05)","en":"Phase 1 — Foundation, Banking, Shop Setup & Account Safety (Lessons 00–05)","id":"Fase 1 — Fondasi, Bank, Pembukaan Toko & Keamanan Akun (Pelajaran 00–05)"}'::jsonb,
    '{"tr":"Hibrit satış modeli, 4 temel prensip, Bank Jago/Jenius hazırlığı, sıfırdan temiz Etsy mağaza açılışı, Persona + 2FA doğrulaması, Endonezya kesinti matematiği ve kırmızı çizgiler.","en":"The Hybrid Sales Machine, four ground rules, Bank Jago/Jenius setup, clean Etsy shop launch with Persona & 2FA, Indonesia fee math, and account safety red lines.","id":"Model Mesin Penjualan Hibrida, empat aturan dasar, persiapan Bank Jago/Jenius, pembukaan toko Etsy bersih dengan Persona & 2FA, hitungan biaya Indonesia, dan garis merah keamanan akun."}'::jsonb,
    1, true
  ),
  (
    'faz-2-nis-ve-veri-analizi',
    array['level_1','level_2','level_3','admin']::public.user_role[],
    '{"tr":"Faz 2 — Sistem, Niş Stratejisi, Veri Doğrulama ve Rakip Analizi (Ders 06–10)","en":"Phase 2 — Cockpit, Niche Strategy, Data Validation & Competitor Tracking (Lessons 06–10)","id":"Fase 2 — Sistem, Strategi Niche, Validasi Data & Analisis Kompetitor (Pelajaran 06–10)"}'::jsonb,
    '{"tr":"PodsyPro tek panel SSO ve 365 Günlük Workflow kurulumu, Kategori–Niş–Ürün ayrımı, Cross-Niching, 100 Kanıtlanmış Niş Veritabanı, Etsy Market Insights + Chrome uzantısı ile veri doğrulama ve rakip röntgeni.","en":"PodsyPro unified cockpit & 365-Day Workflow setup, Category–Niche–Product clarity, Cross-Niching, 100 Proven Niches database, Etsy Market Insights + Chrome extension validation, and competitor X-ray.","id":"Pengaturan panel PodsyPro & Workflow 365 Hari, perbedaan Kategori–Niche–Produk, Cross-Niching, Database 100 Niche Terbukti, validasi Etsy Market Insights + ekstensi Chrome, serta audit kompetitor."}'::jsonb,
    2, true
  ),
  (
    'faz-3-vitrin-uretim-ve-seo',
    array['level_1','level_2','level_3','admin']::public.user_role[],
    '{"tr":"Faz 3 — Vitrin, Ürün Üretimi, Otomatik Mockup ve 2026 SEO (Ders 11–15)","en":"Phase 3 — Storefront, Product Creation, Auto-Mockups & 2026 SEO (Lessons 11–15)","id":"Fase 3 — Etalase Toko, Produksi Produk, Mockup Otomatis & SEO 2026 (Pelajaran 11–15)"}'::jsonb,
    '{"tr":"20 dakikada profesyonel vitrin ve dijital iade politikası, 30+ PodsyPro şablonu ile Custom Personalization, PodsyAI + Google Flow + Enhance ile 300 DPI üretim, 4’lü yüksek dönüşümlü galeri ve 2026 Etsy SEO kuralları.","en":"20-minute storefront & digital refund policy setup, Custom Personalization with 30+ PodsyPro studios, zero-extra-cost PodsyAI + Google Flow + 300 DPI Enhance pipeline, 4-slide mockup galleries, and 2026 Etsy SEO.","id":"Penataan etalase & kebijakan pengembalian digital 20 menit, Custom Personalization dengan 30+ studio PodsyPro, produksi 300 DPI via PodsyAI + Google Flow + Enhance, galeri 4 slide konversi tinggi, dan SEO Etsy 2026."}'::jsonb,
    3, true
  ),
  (
    'faz-4-ilk-90-gun-ve-buyume',
    array['level_1','level_2','level_3','admin']::public.user_role[],
    '{"tr":"Faz 4 — İlk 90 Gün Operasyonu, Büyüme ve İstatistik Okuma (Ders 16–24)","en":"Phase 4 — First 90 Days Operations, Organic Growth & Stats Mastery (Lessons 16–24)","id":"Fase 4 — Operasi 90 Hari Pertama, Pertumbuhan Organik & Membaca Statistik (Pelajaran 16–24)"}'::jsonb,
    '{"tr":"İlk 90 gün sıfır reklam nakit akışı, kurala uygun ilk sipariş aktivasyonu, 80 MB / 5 dosya teslimat çözümü, Bundle stratejisi, otomatik kuponlar, ABD sezonluk takvimi, İngilizce bilmeden iletişim, 5 yıldızlı yorum ve Etsy Stats ile kazananı çoğaltma.","en":"Zero-ad 90-day cash flow discipline, compliant first-order activation, solving the 80 MB / 5-file digital delivery limit, bundles, automated coupons, US seasonal calendar, template-based English messaging, 5-star reviews, and doubling down via Etsy Stats.","id":"Disiplin arus kas 90 hari tanpa iklan, aktivasi pesanan pertama yang aman, solusi batas file 80 MB / 5 file, strategi bundle, kupon otomatis, kalender musiman AS, komunikasi tanpa bahasa Inggris, ulasan bintang 5, dan menggandakan pemenang dari Etsy Stats."}'::jsonb,
    4, true
  ),
  (
    'faz-5-fiziksel-baski-printify',
    array['level_1','level_2','level_3','admin']::public.user_role[],
    '{"tr":"Faz 5 — 2. Faz Fiziksel Baskı (Printify POD) ve Ölçekleme (Ders 25–29)","en":"Phase 5 — Phase 2 Physical Printing (Printify POD) & Scaling (Lessons 25–29)","id":"Fase 5 — Fase 2 Cetak Fisik (Printify POD) & Scaling (Pelajaran 25–29)"}'::jsonb,
    '{"tr":"90. gün kilidi kalktığında Printify ABD üretici seçimi, kazanan dijital ürünlere 5’li fiziksel poster/çerçeveli/kanvas upsell merdiveni, aynı tasarımla çoklu ürün çeşitliliği, sıfır hatalı ilk baskı siparişi ve 2. çeyrek kârlılık ritmi.","en":"Unlocking US Printify providers after Day 90, adding the 5-tier printed/framed/canvas upsell ladder to winning listings, multi-product expansion from one 300 DPI design, zero-error fulfillment, and Q2 net-profit rhythm.","id":"Memilih produsen Printify AS setelah Hari ke-90, menambah 5 opsi upsell poster/bingkai/kanvas pada produk pemenang, diversifikasi produk dari satu desain 300 DPI, eksekusi pesanan cetak tanpa kesalahan, dan ritme profit kuartal kedua."}'::jsonb,
    5, true
  ),
  (
    'faz-6-mezuniyet-ve-high-class',
    array['level_1','level_2','level_3','admin']::public.user_role[],
    '{"tr":"Faz 6 — Mezuniyet, Sertifika ve High-Class Hazırlığı (Ders 30–31)","en":"Phase 6 — Graduation, QR Certificate & High-Class Preparation (Lessons 30–31)","id":"Fase 6 — Kelulusan, Sertifikat QR & Persiapan High-Class (Pelajaran 30–31)"}'::jsonb,
    '{"tr":"5 maddelik mezuniyet kontrolü, QR doğrulamalı Digital Art House Katılım Sertifikası ve Amazon US / Walmart / Shopify gibi global kanallar için opsiyonel ABD LLC & Payoneer hazırlığı.","en":"The 5-point graduation checklist, QR-verified Digital Art House Certificate of Participation, and optional US LLC & Payoneer readiness for expanding into Amazon US, Walmart, and Shopify.","id":"Checklist kelulusan 5 poin, Sertifikat Partisipasi Digital Art House terverifikasi QR, serta persiapan opsional US LLC & Payoneer untuk ekspansi ke Amazon US, Walmart, dan Shopify."}'::jsonb,
    6, true
  )
on conflict (slug) do nothing;

-- For full 32-lesson (Ders 00–31) upsert seed, also run supabase/migrations/0027_academy_32_lessons_6_phases.sql
-- or click "Resmî 6 Faz / 32 Ders Müfredatını Senkronize Et" inside admin.podsy.pro/academy.
