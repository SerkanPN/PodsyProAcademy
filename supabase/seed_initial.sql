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
values (
  'level-1',
  array['level_1','level_2','admin']::public.user_role[],
  '{"en":"Level 1 — Complete Foundation (20 Lessons)","tr":"Level 1 — Temel Müfredat (20 Ders)","id":"Level 1 — Fondasi Lengkap (20 Pelajaran)"}'::jsonb,
  '{"en":"Step-by-step video curriculum from zero to hybrid store launch and scaling.","tr":"Sıfırdan hibrit mağaza kurulumu ve ölçeklemeye adım adım 20 video ders.","id":"Kurikulum video langkah demi langkah dari nol hingga peluncuran dan scaling."}'::jsonb,
  1,
  true
)
on conflict (slug) do nothing;

with c as (select id from public.courses where slug = 'level-1')
insert into public.lessons (course_id, lesson_number, slug, title_i18n, summary_i18n, is_free_preview, is_published, sort_order)
select c.id, v.num, v.slug, v.title::jsonb, v.summary::jsonb, (v.num = 1), true, v.num
from c, (values
  (1, 'level-1-lesson-01', '{"en":"Hybrid Sales Machine Logic","tr":"Hibrit Satış Makinesi Mantığı","id":"Logika Mesin Penjualan Hibrida"}', '{"en":"Build the $1 digital entry + 80%+ margin upsell model.","tr":"$1 dijital girişle %80+ kârlı upsell modelini kur.","id":"Bangun model masuk digital $1 + upsell margin 80%+."}'),
  (2, 'level-1-lesson-02', '{"en":"Indonesia Bank & Card Setup","tr":"Endonezya Banka ve Kart Kurulumu","id":"Pengaturan Bank & Kartu Indonesia"}', '{"en":"Prepare international payments with Jago or Jenius.","tr":"Jago veya Jenius ile uluslararası ödemelerini hazırla.","id":"Siapkan pembayaran internasional dengan Jago atau Jenius."}'),
  (3, 'level-1-lesson-03', '{"en":"US LLC & Payoneer Setup","tr":"ABD LLC ve Payoneer Kurulumu","id":"Pengaturan US LLC & Payoneer"}', '{"en":"Optional US company and global payout setup.","tr":"Opsiyonel şirket ve global tahsilat altyapısını oluştur.","id":"Pengaturan perusahaan AS opsional dan pembayaran global."}'),
  (4, 'level-1-lesson-04', '{"en":"Opening an Etsy Shop from Scratch","tr":"Sıfırdan Etsy Mağaza Açılışı","id":"Membuka Toko Etsy dari Nol"}', '{"en":"Open your shop without VPN and claim 40 free listings.","tr":"VPN kullanmadan 40 ücretsiz listelemeyle mağazanı aç.","id":"Buka toko tanpa VPN dan klaim 40 listing gratis."}'),
  (5, 'level-1-lesson-05', '{"en":"Etsy Payments, Tax & 2FA","tr":"Etsy Ödeme, Vergi ve 2FA","id":"Pembayaran Etsy, Pajak & 2FA"}', '{"en":"Lock in bank link, tax details, and security.","tr":"Banka bağlantını, vergi bilgilerini ve güvenliğini kilitle.","id":"Kunci koneksi bank, detail pajak, dan keamanan."}'),
  (6, 'level-1-lesson-06', '{"en":"Suspension Shield & Red Lines","tr":"Suspend Kalkanı ve Kırmızı Çizgiler","id":"Perlindungan Suspend & Garis Merah"}', '{"en":"Protect your account from IP and policy errors.","tr":"Telif ve politika hatalarından korunarak hesabını güvenceye al.","id":"Lindungi akun dari kesalahan hak cipta dan kebijakan."}'),
  (7, 'level-1-lesson-07', '{"en":"PodsyPro Account & Shop Connection","tr":"PodsyPro Hesap ve Mağaza Bağlantısı","id":"Koneksi Akun & Toko PodsyPro"}', '{"en":"Set up the main dashboard and connect your shop.","tr":"Ana otomasyon panelini kur ve mağazanı bağla.","id":"Siapkan dasbor utama dan hubungkan toko Anda."}'),
  (8, 'level-1-lesson-08', '{"en":"365-Day Workflow App Setup","tr":"365 Günlük Workflow App Kurulumu","id":"Pengaturan Aplikasi Workflow 365 Hari"}', '{"en":"Activate your daily step-by-step action plan.","tr":"Günlük adım adım aksiyon planını devreye al.","id":"Aktifkan rencana aksi harian langkah demi langkah."}'),
  (9, 'level-1-lesson-09', '{"en":"100 Proven Niche Database","tr":"100 Kanıtlanmış Niş Veritabanı Seçimi","id":"Database 100 Niche Terbukti"}', '{"en":"Pick your winning evergreen category.","tr":"Yıl boyu satan kazanan kategorini nokta atışı belirle.","id":"Pilih kategori pemenang sepanjang tahun."}'),
  (10, 'level-1-lesson-10', '{"en":"Product Creation with PodsyPro Creator","tr":"PodsyPro Creator ile Ürün Üretimi","id":"Pembuatan Produk dengan PodsyPro Creator"}', '{"en":"Produce 300 DPI digital art without design skills.","tr":"Tasarım bilmeden 300 DPI dijital ürünler üret.","id":"Hasilkan produk digital 300 DPI tanpa keahlian desain."}'),
  (11, 'level-1-lesson-11', '{"en":"Mockup App Showcase Visuals","tr":"Mockup App ile Vitrin Görselleri","id":"Visual Etalase dengan Mockup App"}', '{"en":"Create high-converting covers and gallery images.","tr":"Yüksek dönüşümlü kapak ve galeri görselleri oluştur.","id":"Buat gambar sampul dan galeri berkonversi tinggi."}'),
  (12, 'level-1-lesson-12', '{"en":"Full SEO with Listing Wizard","tr":"Listing Wizard ile Tam SEO","id":"SEO Lengkap dengan Listing Wizard"}', '{"en":"Generate titles, 13 tags, and descriptions in one click.","tr":"Başlık, 13 etiket ve açıklamayı tek tıkla üret.","id":"Buat judul, 13 tag, dan deskripsi dengan satu klik."}'),
  (13, 'level-1-lesson-13', '{"en":"First Week First Order Activation","tr":"İlk Hafta İlk Sipariş Aktivasyonu","id":"Aktivasi Pesanan Pertama Minggu Pertama"}', '{"en":"Start the 90-day clock and fill your first 40 listings.","tr":"90 günlük sayacı başlat ve ilk 40 ürünü doldur.","id":"Mulai hitungan 90 hari dan isi 40 listing pertama."}'),
  (14, 'level-1-lesson-14', '{"en":"Product Management & Delivery","tr":"Ürün Yönetimi ve Teslimat Yolları","id":"Manajemen Produk & Pengiriman"}', '{"en":"Automate delivery beyond the 80 MB limit.","tr":"80 MB sınırını aşarak otomatik teslimat kur.","id":"Otomatiskan pengiriman melampaui batas 80 MB."}'),
  (15, 'level-1-lesson-15', '{"en":"Automated Coupons & Discounts","tr":"Otomatik Kupon ve İndirim Kurulumu","id":"Kupon & Diskon Otomatis"}', '{"en":"Convert abandoned carts and favorites into sales.","tr":"Terk edilmiş sepet ve favorileri satışa çevir.","id":"Ubah keranjang terbengkalai dan favorit menjadi penjualan."}'),
  (16, 'level-1-lesson-16', '{"en":"First 90 Days Cash Flow","tr":"İlk 90 Gün Nakit Akışı","id":"Arus Kas 90 Hari Pertama"}', '{"en":"Grow organically without ads and expand winners.","tr":"Reklamsız ilerle, tutan ürünlerle kategorini genişlet.","id":"Tumbuh organik tanpa iklan dan perluas produk pemenang."}'),
  (17, 'level-1-lesson-17', '{"en":"Customer Communication Without English","tr":"İngilizce Bilmeden Müşteri İletişimi","id":"Komunikasi Pelanggan Tanpa Bahasa Inggris"}', '{"en":"Respond in seconds using ready-made templates.","tr":"Hazır şablonlarla tüm sorulara saniyeler içinde dön.","id":"Balas dalam hitungan detik dengan template siap pakai."}'),
  (18, 'level-1-lesson-18', '{"en":"5-Star Reviews & Crisis Management","tr":"5 Yıldız ve Kriz Yönetimi","id":"Ulasan Bintang 5 & Manajemen Krisis"}', '{"en":"Increase review rate and resolve issues cleanly.","tr":"Yorum oranını artır, olumsuz durumları sıfır zararla çöz.","id":"Tingkatkan rasio ulasan dan selesaikan masalah."}'),
  (19, 'level-1-lesson-19', '{"en":"POD Supplier Setup (Printify)","tr":"POD Tedarikçi Hesap ve Kurulumu","id":"Pengaturan Supplier POD (Printify)"}', '{"en":"Open your Printify account and billing settings.","tr":"Printify hesabını aç ve ödeme ayarlarını tamamla.","id":"Buka akun Printify dan pengaturan pembayaran."}'),
  (20, 'level-1-lesson-20', '{"en":"Phase 2: Physical Upsell Scaling","tr":"İkinci Faz: Fiziksel Upsell Ölçekleme","id":"Fase 2: Scaling Upsell Fisik"}', '{"en":"Unlock high-margin printed upsells after day 90.","tr":"90 gün sonunda yüksek kârlı baskıları aç.","id":"Buka upsell cetak margin tinggi setelah hari ke-90."}')
) as v(num, slug, title, summary)
on conflict (slug) do nothing;
