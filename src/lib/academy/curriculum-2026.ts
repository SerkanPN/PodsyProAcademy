import type { I18nText, UserRole } from '@/lib/types';

export interface OfficialCourseSeed {
  slug: string;
  phaseNumber: number;
  required_role: UserRole[];
  title_i18n: Required<Pick<I18nText, 'tr' | 'en' | 'id'>>;
  description_i18n: Required<Pick<I18nText, 'tr' | 'en' | 'id'>>;
  sort_order: number;
  is_published: boolean;
}

export interface OfficialLessonSeed {
  course_slug: string;
  lesson_number: number;
  slug: string;
  title_i18n: Required<Pick<I18nText, 'tr' | 'en' | 'id'>>;
  summary_i18n: Required<Pick<I18nText, 'tr' | 'en' | 'id'>>;
  video_path: string;
  duration_seconds: number;
  is_free_preview: boolean;
  is_published: boolean;
  sort_order: number;
}

const LEVEL_1_ROLES: UserRole[] = ['level_1', 'level_2', 'level_3', 'admin'];

export const OFFICIAL_CURRICULUM_COURSES: OfficialCourseSeed[] = [
  {
    slug: 'faz-1-temel-kurulum',
    phaseNumber: 1,
    required_role: LEVEL_1_ROLES,
    title_i18n: {
      tr: 'Faz 1 — Temel Kurulum, Banka, Mağaza ve Güvenlik (Ders 00–05)',
      en: 'Phase 1 — Foundation, Banking, Shop Setup & Account Safety (Lessons 00–05)',
      id: 'Fase 1 — Fondasi, Bank, Pembukaan Toko & Keamanan Akun (Pelajaran 00–05)',
    },
    description_i18n: {
      tr: 'Hibrit satış modeli, 4 temel prensip, Bank Jago/Jenius hazırlığı, sıfırdan temiz Etsy mağaza açılışı, Persona + 2FA doğrulaması, Endonezya kesinti matematiği ve kırmızı çizgiler.',
      en: 'The Hybrid Sales Machine, four ground rules, Bank Jago/Jenius setup, clean Etsy shop launch with Persona & 2FA, Indonesia fee math, and account safety red lines.',
      id: 'Model Mesin Penjualan Hibrida, empat aturan dasar, persiapan Bank Jago/Jenius, pembukaan toko Etsy bersih dengan Persona & 2FA, hitungan biaya Indonesia, dan garis merah keamanan akun.',
    },
    sort_order: 1,
    is_published: true,
  },
  {
    slug: 'faz-2-nis-ve-veri-analizi',
    phaseNumber: 2,
    required_role: LEVEL_1_ROLES,
    title_i18n: {
      tr: 'Faz 2 — Sistem, Niş Stratejisi, Veri Doğrulama ve Rakip Analizi (Ders 06–10)',
      en: 'Phase 2 — Cockpit, Niche Strategy, Data Validation & Competitor Tracking (Lessons 06–10)',
      id: 'Fase 2 — Sistem, Strategi Niche, Validasi Data & Analisis Kompetitor (Pelajaran 06–10)',
    },
    description_i18n: {
      tr: 'PodsyPro tek panel SSO ve 365 Günlük Workflow kurulumu, Kategori–Niş–Ürün ayrımı, Cross-Niching, 100 Kanıtlanmış Niş Veritabanı, Etsy Market Insights + Chrome uzantısı ile veri doğrulama ve rakip röntgeni.',
      en: 'PodsyPro unified cockpit & 365-Day Workflow setup, Category–Niche–Product clarity, Cross-Niching, 100 Proven Niches database, Etsy Market Insights + Chrome extension validation, and competitor X-ray.',
      id: 'Pengaturan panel PodsyPro & Workflow 365 Hari, perbedaan Kategori–Niche–Produk, Cross-Niching, Database 100 Niche Terbukti, validasi Etsy Market Insights + ekstensi Chrome, serta audit kompetitor.',
    },
    sort_order: 2,
    is_published: true,
  },
  {
    slug: 'faz-3-vitrin-uretim-ve-seo',
    phaseNumber: 3,
    required_role: LEVEL_1_ROLES,
    title_i18n: {
      tr: 'Faz 3 — Vitrin, Ürün Üretimi, Otomatik Mockup ve 2026 SEO (Ders 11–15)',
      en: 'Phase 3 — Storefront, Product Creation, Auto-Mockups & 2026 SEO (Lessons 11–15)',
      id: 'Fase 3 — Etalase Toko, Produksi Produk, Mockup Otomatis & SEO 2026 (Pelajaran 11–15)',
    },
    description_i18n: {
      tr: '20 dakikada profesyonel vitrin ve dijital iade politikası, 30+ PodsyPro şablonu ile Custom Personalization, PodsyAI + Google Flow + Enhance ile 300 DPI üretim, 4’lü yüksek dönüşümlü galeri ve 2026 Etsy SEO kuralları.',
      en: '20-minute storefront & digital refund policy setup, Custom Personalization with 30+ PodsyPro studios, zero-extra-cost PodsyAI + Google Flow + 300 DPI Enhance pipeline, 4-slide mockup galleries, and 2026 Etsy SEO.',
      id: 'Penataan etalase & kebijakan pengembalian digital 20 menit, Custom Personalization dengan 30+ studio PodsyPro, produksi 300 DPI via PodsyAI + Google Flow + Enhance, galeri 4 slide konversi tinggi, dan SEO Etsy 2026.',
    },
    sort_order: 3,
    is_published: true,
  },
  {
    slug: 'faz-4-ilk-90-gun-ve-buyume',
    phaseNumber: 4,
    required_role: LEVEL_1_ROLES,
    title_i18n: {
      tr: 'Faz 4 — İlk 90 Gün Operasyonu, Büyüme ve İstatistik Okuma (Ders 16–24)',
      en: 'Phase 4 — First 90 Days Operations, Organic Growth & Stats Mastery (Lessons 16–24)',
      id: 'Fase 4 — Operasi 90 Hari Pertama, Pertumbuhan Organik & Membaca Statistik (Pelajaran 16–24)',
    },
    description_i18n: {
      tr: 'İlk 90 gün sıfır reklam nakit akışı, kurala uygun ilk sipariş aktivasyonu, 80 MB / 5 dosya teslimat çözümü, Bundle stratejisi, otomatik kuponlar, ABD sezonluk takvimi, İngilizce bilmeden iletişim, 5 yıldızlı yorum ve Etsy Stats ile kazananı çoğaltma.',
      en: 'Zero-ad 90-day cash flow discipline, compliant first-order activation, solving the 80 MB / 5-file digital delivery limit, bundles, automated coupons, US seasonal calendar, template-based English messaging, 5-star reviews, and doubling down via Etsy Stats.',
      id: 'Disiplin arus kas 90 hari tanpa iklan, aktivasi pesanan pertama yang aman, solusi batas file 80 MB / 5 file, strategi bundle, kupon otomatis, kalender musiman AS, komunikasi tanpa bahasa Inggris, ulasan bintang 5, dan menggandakan pemenang dari Etsy Stats.',
    },
    sort_order: 4,
    is_published: true,
  },
  {
    slug: 'faz-5-fiziksel-baski-printify',
    phaseNumber: 5,
    required_role: LEVEL_1_ROLES,
    title_i18n: {
      tr: 'Faz 5 — 2. Faz Fiziksel Baskı (Printify POD) ve Ölçekleme (Ders 25–29)',
      en: 'Phase 5 — Phase 2 Physical Printing (Printify POD) & Scaling (Lessons 25–29)',
      id: 'Fase 5 — Fase 2 Cetak Fisik (Printify POD) & Scaling (Pelajaran 25–29)',
    },
    description_i18n: {
      tr: '90. gün kilidi kalktığında Printify ABD üretici seçimi, kazanan dijital ürünlere 5’li fiziksel poster/çerçeveli/kanvas upsell merdiveni, aynı tasarımla çoklu ürün çeşitliliği, sıfır hatalı ilk baskı siparişi ve 2. çeyrek kârlılık ritmi.',
      en: 'Unlocking US Printify providers after Day 90, adding the 5-tier printed/framed/canvas upsell ladder to winning listings, multi-product expansion from one 300 DPI design, zero-error fulfillment, and Q2 net-profit rhythm.',
      id: 'Memilih produsen Printify AS setelah Hari ke-90, menambah 5 opsi upsell poster/bingkai/kanvas pada produk pemenang, diversifikasi produk dari satu desain 300 DPI, eksekusi pesanan cetak tanpa kesalahan, dan ritme profit kuartal kedua.',
    },
    sort_order: 5,
    is_published: true,
  },
  {
    slug: 'faz-6-mezuniyet-ve-high-class',
    phaseNumber: 6,
    required_role: LEVEL_1_ROLES,
    title_i18n: {
      tr: 'Faz 6 — Mezuniyet, Sertifika ve High-Class Hazırlığı (Ders 30–31)',
      en: 'Phase 6 — Graduation, QR Certificate & High-Class Preparation (Lessons 30–31)',
      id: 'Fase 6 — Kelulusan, Sertifikat QR & Persiapan High-Class (Pelajaran 30–31)',
    },
    description_i18n: {
      tr: '5 maddelik mezuniyet kontrolü, QR doğrulamalı Digital Art House Katılım Sertifikası ve Amazon US / Walmart / Shopify gibi global kanallar için opsiyonel ABD LLC & Payoneer hazırlığı.',
      en: 'The 5-point graduation checklist, QR-verified Digital Art House Certificate of Participation, and optional US LLC & Payoneer readiness for expanding into Amazon US, Walmart, and Shopify.',
      id: 'Checklist kelulusan 5 poin, Sertifikat Partisipasi Digital Art House terverifikasi QR, serta persiapan opsional US LLC & Payoneer untuk ekspansi ke Amazon US, Walmart, dan Shopify.',
    },
    sort_order: 6,
    is_published: true,
  },
];

export const OFFICIAL_CURRICULUM_LESSONS: OfficialLessonSeed[] = [
  // ===================== FAZ 1 (Ders 00 - 05) =====================
  {
    course_slug: 'faz-1-temel-kurulum',
    lesson_number: 0,
    slug: 'ders-00-baslamadan-once',
    title_i18n: {
      tr: 'Başlamadan Önce',
      en: 'Before You Begin',
      id: 'Sebelum Anda Memulai',
    },
    summary_i18n: {
      tr: '15 yıllık saha tecrübesiyle kurduğumuz eğitim yaklaşımını ve başlamadan önce vermeniz gereken 4 sözü konuşuyoruz: sosyal medya gürültüsünü kapatmak, tahmini araçları bırakmak, 80/20 gerçekçiliğiyle ilerlemek ve izleyici değil uygulayıcı olmak.',
      en: 'Understand the 15-year field methodology behind this academy and the 4 commitments before starting: mute social media noise, drop guesswork tools, embrace realistic 80/20 execution, and take action.',
      id: 'Pahami metodologi lapangan 15 tahun di balik akademi ini dan 4 komitmen sebelum memulai: matikan kebisingan media sosial, tinggalkan alat tebakan, terapkan realistis 80/20, dan langsung praktik.',
    },
    video_path: 'https://www.youtube.com/watch?v=7ZFIeYELUrE',
    duration_seconds: 660,
    is_free_preview: true,
    is_published: true,
    sort_order: 0,
  },
  {
    course_slug: 'faz-1-temel-kurulum',
    lesson_number: 1,
    slug: 'ders-01-hibrit-satis-makinesi-ve-akademi-kurallari',
    title_i18n: {
      tr: 'Hibrit Satış Makinesi ve Akademi Kuralları',
      en: 'The Hybrid Sales Machine & Academy Rules',
      id: 'Mesin Penjualan Hibrida & Aturan Akademi',
    },
    summary_i18n: {
      tr: 'Yeni başlayanların düştüğü 3 klasik tuzağı aşan 2 aşamalı Hibrit Satış Makinesi: ilk 90 gün sıfır reklam/maliyetle $1 dijital giriş + 90. gün sonrası 5 fiziksel baskı seçeneğiyle yüksek kârlı upsell, 30+ araç, 365 Workflow ve akademi kuralları.',
      en: 'Master the 2-stage Hybrid Sales Machine that avoids the 3 classic beginner traps: zero-ad $1 digital entry for the first 90 days, then 5 high-margin physical upsell options after Day 90, plus our 30+ tools, 365 Workflow, and academy rules.',
      id: 'Kuasai Mesin Penjualan Hibrida 2 tahap untuk menghindari 3 jebakan pemula: produk digital $1 tanpa iklan selama 90 hari pertama, lalu 5 opsi upsell cetak fisik margin tinggi setelah Hari ke-90, ditambah 30+ alat, Workflow 365, dan aturan akademi.',
    },
    video_path: 'https://www.youtube.com/watch?v=YQ6zKmdFjDs',
    duration_seconds: 600,
    is_free_preview: false,
    is_published: true,
    sort_order: 1,
  },
  {
    course_slug: 'faz-1-temel-kurulum',
    lesson_number: 2,
    slug: 'ders-02-endonezya-banka-ve-kart-kurulumu',
    title_i18n: {
      tr: 'Endonezya Banka ve Kart Kurulumu (Bank Jago & Jenius)',
      en: 'Indonesia Bank & Card Setup (Bank Jago & Jenius)',
      id: 'Pengaturan Bank & Kartu Indonesia (Bank Jago & Jenius)',
    },
    summary_i18n: {
      tr: 'Etsy Payments Endonezya doğrudan banka entegrasyonu için Bank Jago ve Jenius kurulumunu 4 kritik kural ile tamamlıyoruz: birebir kimlik eşleşmesi, online ve uluslararası ödemeye açık Visa Debit kart, minimum Rp 500.000 bakiye ve boşluksuz hesap numarası.',
      en: 'Prepare Bank Jago or Jenius for direct Etsy Payments Indonesia payouts following 4 strict rules: exact ID name match, online & international Visa Debit enabled, minimum Rp 500,000 balance, and clean spaceless account numbers.',
      id: 'Siapkan Bank Jago atau Jenius untuk pembayaran langsung Etsy Payments Indonesia dengan 4 aturan penting: kecocokan nama KTP persis, kartu Visa Debit aktif online & internasional, saldo minimal Rp 500.000, dan nomor rekening tanpa spasi.',
    },
    video_path: 'https://www.youtube.com/watch?v=hvPSSVrN-G4',
    duration_seconds: 480,
    is_free_preview: false,
    is_published: true,
    sort_order: 2,
  },
  {
    course_slug: 'faz-1-temel-kurulum',
    lesson_number: 3,
    slug: 'ders-03-sifirdan-etsy-magaza-acilisi',
    title_i18n: {
      tr: 'Sıfırdan Etsy Mağaza Açılışı (Kurulum, Banka, Persona ve 2FA)',
      en: 'Opening an Etsy Shop from Scratch (Setup, Bank, Persona & 2FA)',
      id: 'Membuka Toko Etsy dari Nol (Setup, Bank, Persona & 2FA)',
    },
    summary_i18n: {
      tr: 'Masaüstü tarayıcıda VPN olmadan, temiz Gmail ve 40 ücretsiz listeleme davetiyle 6 ekranlı Etsy mağaza kurulumu: English/Indonesia/USD tercihleri, banka ve fatura kartı bağlantısı, Persona Express kimlik + kamera doğrulaması ve Google Authenticator 2FA kilidi.',
      en: 'Complete the 6-step Etsy shop onboarding on desktop without VPN using a clean Gmail and 40 free listings link: English/Indonesia/USD settings, bank & billing card link, Persona Express ID + selfie verification, and Google Authenticator 2FA.',
      id: 'Selesaikan pembukaan toko Etsy 6 tahap di desktop tanpa VPN dengan Gmail bersih dan tautan 40 listing gratis: setelan English/Indonesia/USD, tautan bank & kartu, verifikasi KTP + kamera Persona Express, serta keamanan 2FA Google Authenticator.',
    },
    video_path: 'https://www.youtube.com/watch?v=_MYwNcThCdg',
    duration_seconds: 570,
    is_free_preview: false,
    is_published: true,
    sort_order: 3,
  },
  {
    course_slug: 'faz-1-temel-kurulum',
    lesson_number: 4,
    slug: 'ders-04-endonezya-etsy-kesintileri-ve-cekim-tuzagi',
    title_i18n: {
      tr: 'Endonezya Etsy Kesintileri, Offsite Ads ve Rp 28.000 Çekim Tuzağı',
      en: 'Indonesia Etsy Fees, Offsite Ads & The Rp 28,000 Payout Trap',
      id: 'Biaya Etsy Indonesia, Offsite Ads & Jebakan Penarikan Rp 28.000',
    },
    summary_i18n: {
      tr: '$0.20 listeleme, %6.5 işlem, %4.5 + Rp 7.000 ödeme ve %2.5 kur + KDV kalemlerini netleştiriyor; 1.4 Juta altı çekimlerdeki Rp 28.000 kesintiyi Monthly ayarıyla kapatıyor ve başlangıçta Offsite Ads Opt Out işlemini yapıyoruz.',
      en: 'Break down every Etsy Indonesia fee ($0.20 listing, 6.5% transaction, 4.5% + Rp 7,000 payment, 2.5% FX + VAT), prevent the Rp 28,000 small-deposit fee by setting Monthly payouts, and opt out of Offsite Ads.',
      id: 'Bedah semua potongan Etsy Indonesia ($0.20 listing, 6.5% transaksi, 4.5% + Rp 7.000 pembayaran, 2.5% kurs + PPN), hindari potongan Rp 28.000 di bawah 1,4 juta lewat jadwal Monthly, dan matikan Offsite Ads (Opt Out).',
    },
    video_path: 'https://www.youtube.com/watch?v=_Hs_JKb5z88',
    duration_seconds: 390,
    is_free_preview: false,
    is_published: true,
    sort_order: 4,
  },
  {
    course_slug: 'faz-1-temel-kurulum',
    lesson_number: 5,
    slug: 'ders-05-etsy-kirmizi-cizgileri-ve-risk-azaltma',
    title_i18n: {
      tr: 'Etsy Kırmızı Çizgileri ve Risk Azaltma Disiplini',
      en: 'Etsy Red Lines & Account Risk-Reduction Discipline',
      id: 'Garis Merah Etsy & Disiplin Pengurangan Risiko Akun',
    },
    summary_i18n: {
      tr: 'Hesabınızı suspend riskinden koruyan 4 kırmızı çizgiyi netleştiriyoruz: telif/marka/ünlü/karakter ihlalleri, hazır PLR/kopya içerik yasağı, tek cihaz ve VPN’siz ağ tutarlılığı ile spam yükleme ve aynı ağdan sahte sipariş (shilling) yasağı.',
      en: 'Protect your shop from suspension with 4 non-negotiable red lines: zero trademark/copyright/celebrity infringement, zero copy-paste PLR reselling, consistent single-device non-VPN access, and zero spam uploads or same-network shilling.',
      id: 'Lindungi toko Anda dari suspend dengan 4 garis merah mutlak: nol pelanggaran merek dagang/hak cipta/karakter, nol konten PLR salinan, konsistensi perangkat tanpa VPN, serta nol upload spam atau pesanan palsu satu jaringan (shilling).',
    },
    video_path: 'https://www.youtube.com/watch?v=TSmCl-0hdak',
    duration_seconds: 420,
    is_free_preview: false,
    is_published: true,
    sort_order: 5,
  },

  // ===================== FAZ 2 (Ders 06 - 10) =====================
  {
    course_slug: 'faz-2-nis-ve-veri-analizi',
    lesson_number: 6,
    slug: 'ders-06-podsypro-paneli-ve-365-gunluk-workflow',
    title_i18n: {
      tr: 'PodsyPro Paneli, Mağaza Bağlantısı ve 365 Günlük Workflow',
      en: 'PodsyPro Cockpit, Shop Connection & 365-Day Workflow',
      id: 'Panel PodsyPro, Koneksi Toko & Workflow 365 Hari',
    },
    summary_i18n: {
      tr: 'Tek girişle (SSO) Akademi, Araçlar, Şablonlar ve Topluluk alanlarını yönetmeyi, mağazanızı panele bağlamayı ve masaüstünde günde 45–60 dakikalık 365 Günlük Workflow çalışma ritmini başlatmayı öğreniyoruz.',
      en: 'Navigate the unified SSO workspace (Academy, Tools, Templates, Community), connect your Etsy shop safely, and activate your daily 45–60 minute desktop routine inside the 365-Day Workflow.',
      id: 'Kelola 4 area SSO (Akademi, Alat, Template, Komunitas), hubungkan toko Etsy ke panel, dan mulai ritme kerja desktop 45–60 menit per hari lewat aplikasi Workflow 365 Hari.',
    },
    video_path: 'https://www.youtube.com/watch?v=cge2FtoeARQ',
    duration_seconds: 390,
    is_free_preview: false,
    is_published: true,
    sort_order: 6,
  },
  {
    course_slug: 'faz-2-nis-ve-veri-analizi',
    lesson_number: 7,
    slug: 'ders-07-nis-nedir-nasil-secilir',
    title_i18n: {
      tr: 'Niş Nedir, Nasıl Seçilir? (Niş – Kategori – Ürün Farkları)',
      en: 'What Is a Niche & How to Choose One? (Category vs. Niche vs. Product)',
      id: 'Apa Itu Niche & Cara Memilihnya? (Perbedaan Kategori – Niche – Produk)',
    },
    summary_i18n: {
      tr: '“Tek niş zorunludur” şehir efsanesini yıkıyor, Etsy algoritmasının baktığı 5 teknik kalite metriğini inceliyor; Kategori → Niş → Ürün farkını, Okyanus vs. Çöl vs. Altın Orta dengesini ve 4 niş seçme kuralını öğreniyoruz.',
      en: 'Debunk the single-niche myth, examine the 5 technical quality metrics Etsy actually scores, distinguish Category → Niche → Product, find the Golden Middle between ocean and desert markets, and apply 4 niche rules.',
      id: 'Patahkan mitos wajib satu niche, pahami 5 metrik kualitas algoritma Etsy, bedakan Kategori → Niche → Produk, temukan zona emas antara pasar terlalu ramai dan sepi, serta terapkan 4 aturan memilih niche.',
    },
    video_path: 'https://www.youtube.com/watch?v=mTPL6NY86fE',
    duration_seconds: 480,
    is_free_preview: false,
    is_published: true,
    sort_order: 7,
  },
  {
    course_slug: 'faz-2-nis-ve-veri-analizi',
    lesson_number: 8,
    slug: 'ders-08-nis-birlestirme-ve-100-kanitlanmis-nis',
    title_i18n: {
      tr: 'Niş Birleştirme (Cross-Niching) ve 100 Kanıtlanmış Niş Veritabanı',
      en: 'Cross-Niching & The 100 Proven Niches Database',
      id: 'Cross-Niching & Database 100 Niche Terbukti',
    },
    summary_i18n: {
      tr: 'İki veya üç katmanlı Cross-Niching formülüyle rekabetten sıyrılmayı, 5 canlı hibrit ürün örneğini ve 100 Kanıtlanmış Niş Veritabanı’nı kopyalamadan kendi mağazanıza özel 6–8 özgün aday çıkarmayı uyguluyoruz.',
      en: 'Escape crowded markets with the 2-to-3-layer Cross-Niching formula, inspect 5 hybrid product examples, and turn the 100 Proven Niches Database into 6–8 original winning candidates tailored to your store.',
      id: 'Keluar dari persaingan ketat dengan rumus Cross-Niching 2–3 lapisan, pelajari 5 contoh produk hibrida, dan olah Database 100 Niche Terbukti menjadi 6–8 kandidat orisinal khusus toko Anda.',
    },
    video_path: 'https://www.youtube.com/watch?v=J7uoovolGpI',
    duration_seconds: 510,
    is_free_preview: false,
    is_published: true,
    sort_order: 8,
  },
  {
    course_slug: 'faz-2-nis-ve-veri-analizi',
    lesson_number: 9,
    slug: 'ders-09-podsypro-analiz-market-insights-chrome-uzantisi',
    title_i18n: {
      tr: 'PodsyPro Analiz Aracı, Etsy Market Insights ve Chrome Uzantısı ile Niş Bulma',
      en: 'Niche Validation with PodsyPro Analyzer, Etsy Market Insights & Chrome Extension',
      id: 'Validasi Niche dengan PodsyPro Analyzer, Etsy Market Insights & Ekstensi Chrome',
    },
    summary_i18n: {
      tr: 'Tahmin yerine gerçek Etsy verisiyle 5 adımlı eleme: gizli pencere autocomplete, ilk sayfa profili, 30–90 gün canlılık, fiziksel baskı hibrit testi, Etsy Market Insights (12 aylık resmi veri + Etsy Plus $10) ve Chrome Uzantısı ile Yeşil/Sarı/Kırmızı kararı.',
      en: 'Validate candidates with real Etsy data in 5 steps: incognito autocomplete, page-one profile, 30–90 day freshness, physical hybrid test, Etsy Market Insights (12-month official data via Etsy Plus) and the Chrome Extension Green/Yellow/Red decision rule.',
      id: 'Validasi kandidat dengan data resmi Etsy dalam 5 langkah: autocomplete penyamaran, profil halaman pertama, kesegaran 30–90 hari, uji cetak fisik, Etsy Market Insights (data 12 bulan) & Ekstensi Chrome dengan aturan Hijau/Kuning/Merah.',
    },
    video_path: 'https://www.youtube.com/watch?v=k8xvhTTNp6I',
    duration_seconds: 540,
    is_free_preview: false,
    is_published: true,
    sort_order: 9,
  },
  {
    course_slug: 'faz-2-nis-ve-veri-analizi',
    lesson_number: 10,
    slug: 'ders-10-rakip-ve-listing-takibi',
    title_i18n: {
      tr: 'Rakip ve Listing Takibi',
      en: 'Competitor & Listing Intelligence Tracking',
      id: 'Pelacakan Kompetitor & Analisis Listing',
    },
    summary_i18n: {
      tr: 'Dev mağazalar yerine 5–10 genç ve hızlı büyüyen rakip seçip 5 noktadan röntgen çekiyoruz: kapak görseli, ilk 40 karakter, 13 etiket & fiyat, varyasyonlar ve 1–3 yıldızlı yorum madenciliği — ayrıca Chrome uzantısıyla tek tık Otomatik Rapor.',
      en: 'Track 5–10 fast-growing young competitors across 5 X-ray points—cover visuals, first 40 characters, 13 tags & pricing, variations, and 1–3 star review pain points—plus one-click Automated Reports via the Chrome extension.',
      id: 'Pantau 5–10 kompetitor muda yang tumbuh cepat lewat 5 titik bedah: visual sampul, 40 karakter pertama, 13 tag & harga, variasi, serta tambang keluhan ulasan bintang 1–3, plus Laporan Otomatis satu klik dari ekstensi Chrome.',
    },
    video_path: 'https://www.youtube.com/watch?v=rEEHb5Eoyng',
    duration_seconds: 420,
    is_free_preview: false,
    is_published: true,
    sort_order: 10,
  },

  // ===================== FAZ 3 (Ders 11 - 15) =====================
  {
    course_slug: 'faz-3-vitrin-uretim-ve-seo',
    lesson_number: 11,
    slug: 'ders-11-magaza-vitrini-ve-dijital-iade-politikalari',
    title_i18n: {
      tr: 'Mağaza Vitrini ve Dijital İade Politikaları',
      en: 'Storefront Branding & Digital Return Policies',
      id: 'Etalase Toko & Kebijakan Pengembalian Produk Digital',
    },
    summary_i18n: {
      tr: 'Mükemmeliyetçilikte kaybolmadan 20 dakikada güven veren mağaza vitrini kuruyoruz: Banner & Shop Icon, Shop Title & Announcement, About & Shop Members, dijital ürünler için net iade politikası ve alıcı sorularını önleyen 3 kritik FAQ.',
      en: 'Build a trustworthy Etsy storefront in 20 minutes without overthinking: Banner & Shop Icon, Shop Title & Announcement, About & Shop Members, clear digital non-returnable policy, and 3 essential buyer FAQs.',
      id: 'Bangun etalase toko Etsy yang meyakinkan dalam 20 menit: Banner & Shop Icon, Shop Title & Announcement, About & Shop Members, kebijakan pengembalian digital yang tegas, dan 3 FAQ penting bagi pembeli.',
    },
    video_path: 'https://www.youtube.com/watch?v=ez_f0HcoQ98',
    duration_seconds: 420,
    is_free_preview: false,
    is_published: true,
    sort_order: 11,
  },
  {
    course_slug: 'faz-3-vitrin-uretim-ve-seo',
    lesson_number: 12,
    slug: 'ders-12-podsypro-sablon-araclari-ve-custom-personalization',
    title_i18n: {
      tr: 'PodsyPro Standart Şablon Araçları ve Custom Personalization Gücü',
      en: 'PodsyPro Built-In Studios & The Power of Custom Personalization',
      id: 'Studio Template PodsyPro & Kekuatan Custom Personalization',
    },
    summary_i18n: {
      tr: '30+ tarayıcı içi tasarım aracıyla (Spotify Song, Vinyl, Soundwave, Travel Tag, Album Cover, Digital eBook, Baby Shower vb.) 60 saniyede 300 DPI baskıya hazır üretim yapmayı ve Custom Personalization ile teliften korunup yüksek kâra geçmeyi öğreniyoruz.',
      en: 'Produce print-ready 300 DPI products in 60 seconds using 30+ browser studios (Spotify Song, Vinyl, Soundwave, Travel Tag, Album Cover, Digital eBook, Baby Shower) and leverage Custom Personalization for copyright safety and higher margins.',
      id: 'Produksi file cetak 300 DPI dalam 60 detik memakai 30+ studio browser (Spotify Song, Vinyl, Soundwave, Travel Tag, Album Cover, Digital eBook, Baby Shower) dan manfaatkan Custom Personalization demi keamanan hak cipta serta margin lebih tinggi.',
    },
    video_path: 'https://www.youtube.com/watch?v=BY98p_M_C9w',
    duration_seconds: 570,
    is_free_preview: false,
    is_published: true,
    sort_order: 12,
  },
  {
    course_slug: 'faz-3-vitrin-uretim-ve-seo',
    lesson_number: 13,
    slug: 'ders-13-podsyai-prompt-motoru-google-flow-ve-enhance',
    title_i18n: {
      tr: 'PodsyAI Prompt Motoru, Google Flow ve Enhance Aracı',
      en: 'PodsyAI Prompt Engine, Google Flow & 300 DPI Enhance Workflow',
      id: 'Mesin Prompt PodsyAI, Google Flow & Alat Enhance 300 DPI',
    },
    summary_i18n: {
      tr: '$0 ek maliyetli 3 adımlı görsel üretim hattı: PodsyAI ile profesyonel İngilizce prompt → Google Flow ile ücretsiz 2K/4K görsel → PodsyPro Enhance ile 300 DPI yükseltme. Günde 1 ürün kuralı, Zero-Slop %100 zoom kontrolü ve Etsy AI şeffaflık bildirimi.',
      en: 'Run a $0 extra-cost 3-step creation pipeline: PodsyAI pro English prompts → free 2K/4K generation in Google Flow → 300 DPI upscaling in PodsyPro Enhance. Includes the 1-product/day rule, Zero-Slop 100% zoom inspection, and Etsy AI disclosure.',
      id: 'Jalankan alur produksi 3 langkah tanpa biaya tambahan: prompt Inggris profesional di PodsyAI → generasi 2K/4K gratis di Google Flow → peningkatan 300 DPI di PodsyPro Enhance, lengkap dengan inspeksi Zero-Slop zoom 100% dan transparansi AI Etsy.',
    },
    video_path: 'https://www.youtube.com/watch?v=v_sAwjKIFYA',
    duration_seconds: 540,
    is_free_preview: false,
    is_published: true,
    sort_order: 13,
  },
  {
    course_slug: 'faz-3-vitrin-uretim-ve-seo',
    lesson_number: 14,
    slug: 'ders-14-otomatik-mockup-sistemi-ve-galeri',
    title_i18n: {
      tr: 'Otomatik Mockup Sistemi ve Yüksek Dönüşümlü Galeri',
      en: 'Automated Mockup System & High-Converting Listing Gallery',
      id: 'Sistem Mockup Otomatis & Galeri Listing Berkonversi Tinggi',
    },
    summary_i18n: {
      tr: 'Tasarımınızı tek tıkla gerçekçi mekânlara giydiren Otomatik Mockup Sistemiyle sıralı 4’lü galeri paketi kuruyoruz: Hero Kapak, Lifestyle Bağlam, İnfografik Boyut/Özellik ve Dijital Teslimat Kartları — artı zorunlu İngilizce Alt Text SEO kuralı.',
      en: 'Dress your artwork automatically into realistic room scenes and assemble a high-converting 4-slide gallery: Hero Cover, Lifestyle Context, Infographic Specs, and Digital Delivery Cards — complete with required English Alt Text SEO.',
      id: 'Pasang desain Anda otomatis ke ruang realistis dan susun paket galeri 4 slide berkonversi tinggi: Sampul Hero, Konteks Lifestyle, Infografik Ukuran, dan Kartu Pengiriman Digital — lengkap dengan Alt Text SEO bahasa Inggris.',
    },
    video_path: 'https://www.youtube.com/watch?v=vEQw48fKg1g',
    duration_seconds: 450,
    is_free_preview: false,
    is_published: true,
    sort_order: 14,
  },
  {
    course_slug: 'faz-3-vitrin-uretim-ve-seo',
    lesson_number: 15,
    slug: 'ders-15-otomatik-listing-motoru-ve-2026-etsy-seo',
    title_i18n: {
      tr: 'Otomatik Listing Motoru ile Tam İngilizce SEO (2026 Etsy Rehberi)',
      en: 'Full English SEO with the Auto-Listing Engine (2026 Etsy Guide)',
      id: 'SEO Bahasa Inggris Lengkap dengan Auto-Listing Engine (Panduan Etsy 2026)',
    },
    summary_i18n: {
      tr: '2026 Etsy SEO standartlarına tam uyumlu ilan hazırlığı: max 14 kelime / 100 karakter tekrarsız başlık, modüler açıklama, 13/13 etiket + Attributes + Personalization. Hesap güvenliği için neden Auto-Publish kapalı ve `.txt` indirip 15 saniyelik son kontrolle manuel yüklüyoruz.',
      en: 'Publish listings aligned with 2026 Etsy SEO: clean max 14-word / 100-char titles without repetition, modular descriptions, 13/13 tags, Attributes & Personalization, and why we export `.txt` for a safe manual upload with a 15-second final check.',
      id: 'Susun listing sesuai standar SEO Etsy 2026: judul bersih maks 14 kata / 100 karakter tanpa pengulangan, deskripsi modular, 13/13 tag + Attributes + Personalization, serta alasan ekspor `.txt` untuk unggah manual aman dengan cek 15 detik.',
    },
    video_path: 'https://www.youtube.com/watch?v=a5Mr9TNH9As',
    duration_seconds: 510,
    is_free_preview: false,
    is_published: true,
    sort_order: 15,
  },

  // ===================== FAZ 4 (Ders 16 - 24) =====================
  {
    course_slug: 'faz-4-ilk-90-gun-ve-buyume',
    lesson_number: 16,
    slug: 'ders-16-ilk-90-gun-nakit-akisi-ve-sifir-maliyet',
    title_i18n: {
      tr: 'İlk 90 Gün Nakit Akışı ve Sıfır Maliyet Kuralı',
      en: 'First 90 Days Cash Flow & The Zero-Cost Rule',
      id: 'Arus Kas 90 Hari Pertama & Aturan Nol Biaya Tambahan',
    },
    summary_i18n: {
      tr: '90 günlük sürenin mağaza açılışında değil ilk siparişle başladığını ve 14 günlük ödeme bekleme mekaniğini öğreniyoruz; $1 sembolik girişten $2.99/$4.99/$6.99 basamaklarına geçiş ve 3 finansal disiplin: Etsy Ads kapalı, Monthly çekim, sadece $0.20 listeleme.',
      en: 'Understand why the 90-day clock starts on your first order, how the 14-day payment reserve works, how to step up from $1 entry to $2.99/$4.99/$6.99 tiers, and 3 cash-flow rules: Ads off, Monthly payout, and $0.20 listing fee only.',
      id: 'Pahami bahwa hitungan 90 hari dimulai dari pesanan pertama, cara kerja masa tunggu dana 14 hari, tangga harga dari $1 ke $2.99/$4.99/$6.99, serta 3 disiplin keuangan: iklan mati, penarikan bulanan, dan hanya biaya listing $0.20.',
    },
    video_path: 'https://www.youtube.com/watch?v=9ykhcCSY1-g',
    duration_seconds: 570,
    is_free_preview: false,
    is_published: true,
    sort_order: 16,
  },
  {
    course_slug: 'faz-4-ilk-90-gun-ve-buyume',
    lesson_number: 17,
    slug: 'ders-17-ilk-gercek-siparis-aktivasyonu-ve-ilk-30-gun',
    title_i18n: {
      tr: 'İlk Gerçek Sipariş Aktivasyonu ve İlk 30 Gün Hedefi',
      en: 'First Real Order Activation & First 30-Day Milestone',
      id: 'Aktivasi Pesanan Nyata Pertama & Target 30 Hari Pertama',
    },
    summary_i18n: {
      tr: 'Shilling yasağına %100 uyarak Pinterest köprüsü üzerinden organik ilk satış + ilk doğal yorumla 90 gün sayacını başlatmayı ve ilk 30 günde haftada max 5 ürünle toplam 20 kusursuz listeleme disiplini kurmayı öğreniyoruz.',
      en: 'Trigger your 90-day timer cleanly with a real first sale and genuine review via the Pinterest bridge while strictly respecting anti-shilling rules, and pace your first 30 days at max 5 listings/week to reach 20 polished products.',
      id: 'Mulai hitungan 90 hari secara legal melalui penjualan pertama dan ulasan alami lewat jembatan Pinterest tanpa melanggar aturan anti-shilling, serta bangun disiplin maks 5 listing/minggu hingga 20 produk rapi di 30 hari pertama.',
    },
    video_path: 'https://www.youtube.com/watch?v=-nPM4fsXwu0',
    duration_seconds: 510,
    is_free_preview: false,
    is_published: true,
    sort_order: 17,
  },
  {
    course_slug: 'faz-4-ilk-90-gun-ve-buyume',
    lesson_number: 18,
    slug: 'ders-18-dijital-teslimat-ve-80-mb-siniri-yonetimi',
    title_i18n: {
      tr: 'Dijital Teslimat ve 80 MB / 5 Dosya Sınırı Yönetimi',
      en: 'Digital Delivery & Mastering the 80 MB / 5-File Limit',
      id: 'Pengiriman Digital & Solusi Batas 80 MB / 5 File',
    },
    summary_i18n: {
      tr: 'Etsy’nin 5 dosya / dosya başı 20 MB sınırını Google Drive (`Anyone with the link → Viewer`) + 1.5 MB PDF Teslimat Kartı ile profesyonelce aşıyoruz; Made-to-Order kişiye özel dijital teslimat ve mobil uygulama yerine Safari/Chrome indirme rehberi dahil.',
      en: 'Bypass Etsy’s 5-file / 20 MB cap cleanly with Google Drive (`Anyone with the link → Viewer`) + a branded 1.5 MB PDF Delivery Card, plus Made-to-Order custom fulfillment and Safari/Chrome browser download instructions for mobile buyers.',
      id: 'Atasi batas 5 file / 20 MB Etsy secara rapi dengan Google Drive (`Anyone with the link → Viewer`) + Kartu PDF Pengiriman 1,5 MB, termasuk alur Made-to-Order kustom dan panduan unduh lewat Safari/Chrome bagi pembeli ponsel.',
    },
    video_path: 'https://www.youtube.com/watch?v=KFAnOqPndEI',
    duration_seconds: 420,
    is_free_preview: false,
    is_published: true,
    sort_order: 18,
  },
  {
    course_slug: 'faz-4-ilk-90-gun-ve-buyume',
    lesson_number: 19,
    slug: 'ders-19-bundle-paketleme-taktigi',
    title_i18n: {
      tr: 'Bundle (Paketleme) Taktiği',
      en: 'The Bundle Strategy (3–5× Higher Order Value)',
      id: 'Strategi Bundle (Meningkatkan Nilai Pesanan 3–5×)',
    },
    summary_i18n: {
      tr: 'Yeni ürün tasarlamadan ortalama sepet tutarını (AOV) 3–5 katına çıkaran 3 paketleme modeli: 3’lü/6’lı Gallery Wall Set, Tam Etkinlik Paketi ve Custom ikili/üçlü paketler — 10 tasarımdan 14–15 temiz listeleme üretme mantığı.',
      en: 'Multiply average order value 3–5× without creating brand-new artwork using 3 bundle models: 3- or 6-piece Gallery Wall Sets, Full Event Packs, and Custom Multi-Packs—turning 10 designs into 14–15 clean listings.',
      id: 'Lipatgandakan nilai rata-rata pesanan (AOV) 3–5× tanpa mendesain ulang lewat 3 model bundle: Set Dinding Galeri 3/6 buah, Paket Acara Lengkap, dan Custom Bundle—mengubah 10 desain menjadi 14–15 listing rapi.',
    },
    video_path: 'https://www.youtube.com/watch?v=ViQT-mSnAns',
    duration_seconds: 360,
    is_free_preview: false,
    is_published: true,
    sort_order: 19,
  },
  {
    course_slug: 'faz-4-ilk-90-gun-ve-buyume',
    lesson_number: 20,
    slug: 'ders-20-indirim-belirleme-takvimleme-ve-otomatik-kuponlar',
    title_i18n: {
      tr: 'İndirim Belirleme, Takvimleme ve Otomatik Kuponlar',
      en: 'Strategic Discounting, Scheduling & Automated Coupons',
      id: 'Penentuan Diskon, Penjadwalan & Kupon Otomatis',
    },
    summary_i18n: {
      tr: 'Kârdan yemeyen tersine fiyatlandırma matematiği, 3–7 günlük kısa kampanyalarla min. %20–25 indirim rozetini açma ve yıl boyu 365 gün otomatik satış toplayan 3 kupon kurulumu: Abandoned Cart, Recently Favorited ve Thank You.',
      en: 'Use reverse pricing so discounts never erode margin, run 3–7 day sales with at least 20–25% off for Etsy’s sale badge, and activate the 3 automated 365-day coupon funnels: Abandoned Cart, Recently Favorited, and Thank You.',
      id: 'Terapkan harga terbalik agar diskon tidak menggerus margin, jalankan promo singkat 3–7 hari minimal 20–25%, dan aktifkan 3 kupon otomatis sepanjang tahun: Abandoned Cart, Recently Favorited, serta Thank You.',
    },
    video_path: 'https://www.youtube.com/watch?v=KTOfOL97d7w',
    duration_seconds: 450,
    is_free_preview: false,
    is_published: true,
    sort_order: 20,
  },
  {
    course_slug: 'faz-4-ilk-90-gun-ve-buyume',
    lesson_number: 21,
    slug: 'ders-21-ozel-gunlere-ozel-uretim-ve-abd-takvimi',
    title_i18n: {
      tr: 'Özel Günlere Özel Üretim ve ABD Sezonluk Takvimi',
      en: 'Holiday Production & The US Seasonal Calendar',
      id: 'Produksi Hari Spesial & Kalender Musiman Amerika Serikat',
    },
    summary_i18n: {
      tr: 'Sezonluk aramalar zirveye çıkmadan 45–60 gün önce yayında olma kuralı, Q1–Q4 ABD hediye ve etkinlik takvimi ve mağazanızı 12 ay canlı tutan %70–80 Evergreen + %20–30 Sezonluk portföy dengesi.',
      en: 'Publish seasonal listings 45–60 days before peak demand using our Q1–Q4 US gifting calendar while protecting year-round revenue with a 70–80% Evergreen + 20–30% Seasonal portfolio balance.',
      id: 'Terbitkan produk musiman 45–60 hari sebelum puncak pencarian memakai kalender Q1–Q4 Amerika Serikat, sambil menjaga pendapatan stabil dengan komposisi portofolio 70–80% Evergreen + 20–30% Musiman.',
    },
    video_path: 'https://www.youtube.com/watch?v=TiSFnRr-zVI',
    duration_seconds: 450,
    is_free_preview: false,
    is_published: true,
    sort_order: 21,
  },
  {
    course_slug: 'faz-4-ilk-90-gun-ve-buyume',
    lesson_number: 22,
    slug: 'ders-22-ingilizce-bilmeden-musteri-iletisimi',
    title_i18n: {
      tr: 'İngilizce Bilmeden Müşteri İletişimi',
      en: 'Customer Communication Without Speaking English',
      id: 'Komunikasi Pelanggan Tanpa Mahir Bahasa Inggris',
    },
    summary_i18n: {
      tr: 'Star Seller ve mağaza puanı için kritik 24 saat yanıt kuralı, Etsy Seller bildirim kurulumu, Snippets + PodsyPro İletişim Kiti’ndeki 4 hazır İngilizce şablon ve standart dışı sorulara 20 saniyede kusursuz AI yanıt tekniği.',
      en: 'Hit Etsy’s 24-hour response SLA effortlessly using Seller App alerts, Snippets + the 4 ready-to-paste templates in the PodsyPro Communication Kit, and a 20-second AI workflow for custom buyer questions.',
      id: 'Penuhi standar balas 24 jam Etsy dengan notifikasi Etsy Seller, fitur Snippets + 4 template bahasa Inggris siap pakai di PodsyPro Communication Kit, dan teknik balasan AI 20 detik untuk pertanyaan unik.',
    },
    video_path: 'https://www.youtube.com/watch?v=9j75HJNXZ-w',
    duration_seconds: 390,
    is_free_preview: false,
    is_published: true,
    sort_order: 22,
  },
  {
    course_slug: 'faz-4-ilk-90-gun-ve-buyume',
    lesson_number: 23,
    slug: 'ders-23-5-yildizli-yorum-ve-sifir-zararli-kriz-yonetimi',
    title_i18n: {
      tr: '5 Yıldızlı Yorum Toplama ve Sıfır Zararlı Kriz Yönetimi',
      en: '5-Star Review Systems & Zero-Damage Crisis Management',
      id: 'Mengumpulkan Ulasan Bintang 5 & Manajemen Krisis Tanpa Rugi',
    },
    summary_i18n: {
      tr: 'Etsy’nin review extortion yasağına takılmadan doğal 5 yıldızlı yorum artırmanın 3 yolu (3 saatte hızlı Custom teslimat, sıcak Message to Buyers notu, kusursuz sunum) ve ilk 90 günde $1 dijital ürünlerde tartışmadan anında iade kalkanı.',
      en: 'Earn organic 5-star reviews without risking Etsy’s review-extortion policy through 3-hour custom turnarounds, warm Message to Buyers notes, and crisp delivery—plus the instant-refund shield for $1 digital items during your first 90 days.',
      id: 'Tingkatkan ulasan bintang 5 alami tanpa melanggar kebijakan Etsy lewat pengiriman kustom cepat 3 jam, catatan Message to Buyers hangat, serta perisai refund cepat tanpa debat untuk produk digital $1 di 90 hari pertama.',
    },
    video_path: 'https://www.youtube.com/watch?v=mhx_XDSaPfE',
    duration_seconds: 390,
    is_free_preview: false,
    is_published: true,
    sort_order: 23,
  },
  {
    course_slug: 'faz-4-ilk-90-gun-ve-buyume',
    lesson_number: 24,
    slug: 'ders-24-31-89-gun-etsy-stats-ve-kazanani-cogaltma',
    title_i18n: {
      tr: '31–89. Gün: Etsy Stats Okuma ve Kazananı Çoğaltma',
      en: 'Days 31–89: Reading Etsy Stats & Doubling Down on Winners',
      id: 'Hari 31–89: Membaca Etsy Stats & Menggandakan Produk Pemenang',
    },
    summary_i18n: {
      tr: 'Etsy Stats panelindeki 4 gerçek metriği (Views/Visits, Visits/Orders dönüşüm, Search Terms altın madeni, Favorites) doğru okuyup tutan ürünleri yeni renk paleti, komşu alt niş ve bundle ile sistematik biçimde çoğaltıyoruz.',
      en: 'Read the 4 metrics that actually matter in Etsy Stats (Views/Visits, Visits/Orders conversion, Search Terms goldmine, and Favorites) and systematically Double Down on winners with new palettes, adjacent sub-niches, and bundles.',
      id: 'Baca 4 metrik utama di Etsy Stats (Views/Visits, konversi Visits/Orders, tambang kata kunci Search Terms, dan Favorites) lalu gandakan produk pemenang lewat palet warna baru, sub-niche terdekat, dan bundle.',
    },
    video_path: 'https://www.youtube.com/watch?v=PqyRt6P1ptw',
    duration_seconds: 420,
    is_free_preview: false,
    is_published: true,
    sort_order: 24,
  },

  // ===================== FAZ 5 (Ders 25 - 29) =====================
  {
    course_slug: 'faz-5-fiziksel-baski-printify',
    lesson_number: 25,
    slug: 'ders-25-pod-tedarikci-printify-ve-abd-uretici-secimi',
    title_i18n: {
      tr: 'POD Tedarikçi (Printify) Hesap ve ABD Üretici Seçimi',
      en: 'POD Supplier (Printify) Setup & US Print Provider Selection',
      id: 'Akun Supplier POD (Printify) & Pemilihan Produsen Amerika Serikat',
    },
    summary_i18n: {
      tr: 'Ücretsiz Printify hesabı açılışı, Bank Jago/Jenius kart bağlantısı ve 4 üretici seçim kriteri: United States lokasyonu, ≥9.0/10 puan, 175–200 gsm mat poster / ahşap + akrilik çerçeve / gallery-wrapped kanvas (Sensaria, Jondo, Printify Choice) ve kargo hesabı.',
      en: 'Open a free Printify account, link your Bank Jago/Jenius card, and select top US print providers using 4 strict filters: United States location, ≥9.0/10 rating, museum-grade matte/framed/canvas specs (Sensaria, Jondo, Printify Choice), and shipping math.',
      id: 'Buka akun Printify gratis, tautkan kartu Bank Jago/Jenius, dan pilih produsen AS terbaik dengan 4 aturan ketat: lokasi Amerika Serikat, skor ≥9.0/10, spesifikasi poster matte/bingkai/kanvas premium (Sensaria, Jondo, Printify Choice), dan hitungan ongkir.',
    },
    video_path: 'https://www.youtube.com/watch?v=MO3pTkWamtY',
    duration_seconds: 420,
    is_free_preview: false,
    is_published: true,
    sort_order: 25,
  },
  {
    course_slug: 'faz-5-fiziksel-baski-printify',
    lesson_number: 26,
    slug: 'ders-26-2-faz-atesleme-fiziksel-secenekler-ekleme',
    title_i18n: {
      tr: '2. Faz Ateşleme: Kazanan Ürünlere Ekstra Fiyatlı Fiziksel Seçenekler Ekleme',
      en: 'Igniting Phase 2: Adding High-Margin Physical Upsells to Winning Listings',
      id: 'Menyalakan Fase 2: Menambah Opsi Fisik Margin Tinggi ke Produk Pemenang',
    },
    summary_i18n: {
      tr: '90. gün ödeme kilidi kalktığında ilk 10–15 kazanan dijital ürüne 5’li fiziksel seçenek merdiveni ekliyoruz: Standart & Büyük Basılı Poster, Çerçeveli Poster, Standart & Büyük Kanvas — gerçek kâr marjı ve Free Shipping stratejisiyle.',
      en: 'Once Day-90 payout holds lift, add the 5-tier physical upsell ladder to your top 10–15 winning listings—Standard & Large Prints, Framed Poster, Standard & Large Canvas—with real net-margin and Free Shipping pricing.',
      id: 'Saat batas 90 hari terbuka, tambahkan 5 tangga opsi fisik pada 10–15 produk digital pemenang—Poster Standar & Besar, Poster Berbingkai, Kanvas Standar & Besar—lengkap dengan hitungan margin bersih dan Free Shipping.',
    },
    video_path: 'https://www.youtube.com/watch?v=2CIQwyxOUjE',
    duration_seconds: 480,
    is_free_preview: false,
    is_published: true,
    sort_order: 26,
  },
  {
    course_slug: 'faz-5-fiziksel-baski-printify',
    lesson_number: 27,
    slug: 'ders-27-fiziki-urun-cesitliligi-ayni-tasarim-coklu-urun',
    title_i18n: {
      tr: 'Fiziki Ürün Çeşitliliği: Aynı Tasarım, Birden Fazla Ürün',
      en: 'Physical Product Diversification: One Design, Multiple Products',
      id: 'Diversifikasi Produk Fisik: Satu Desain, Banyak Produk',
    },
    summary_i18n: {
      tr: '300 DPI kazanan tasarımlarınızı yalnızca posterle sınırlamadan Duvar Grubu, Kupa/Yastık, Bez Çanta/Defter ve Giyim (Bella+Canvas / Gildan) kategorilerine estetik uyum kuralıyla yayarak sıfırdan yeni arama havuzlarına açılıyoruz.',
      en: 'Expand proven 300 DPI designs beyond posters into Wall Art, Mugs/Pillows, Tote Bags/Notebooks, and Apparel (Bella+Canvas / Gildan) while respecting visual fit to unlock fresh buyer search pools.',
      id: 'Perluas desain pemenang 300 DPI Anda di luar poster ke Grup Dinding, Mug/Bantal, Tote Bag/Buku Catatan, dan Pakaian (Bella+Canvas / Gildan) dengan aturan kesesuaian estetika untuk membuka pasar pencarian baru.',
    },
    video_path: 'https://www.youtube.com/watch?v=yhI-84vthsw',
    duration_seconds: 330,
    is_free_preview: false,
    is_published: true,
    sort_order: 27,
  },
  {
    course_slug: 'faz-5-fiziksel-baski-printify',
    lesson_number: 28,
    slug: 'ders-28-ilk-baskili-siparis-operasyonu',
    title_i18n: {
      tr: 'İlk Baskılı Sipariş Geldiğinde Adım Adım Operasyon',
      en: 'Step-by-Step Fulfillment for Your First Printed Order',
      id: 'Operasional Langkah demi Langkah Saat Pesanan Cetak Pertama Masuk',
    },
    summary_i18n: {
      tr: 'İlk fiziksel sipariş geldiğinde sıfır hata için 5 adımlı kontrol listesi: detay ve yazım (typo) kontrolü, Printify bleed/safe area & 300 DPI onayı, alıcı adresi & kart ödemesi, Etsy’ye Tracking Number girişi ve hasarlı kargoda ücretsiz Printify Reprint kalkanı.',
      en: 'Fulfill your first physical order with zero mistakes using a 5-step checklist: personalization & typo check, Printify bleed/safe-area & 300 DPI check, buyer address & payment, Tracking Number sync to Etsy, and free Printify Reprints for damaged packages.',
      id: 'Eksekusi pesanan cetak fisik pertama tanpa kesalahan lewat checklist 5 langkah: cek detail & typo, cek bleed/safe area & 300 DPI Printify, alamat & pembayaran, input Tracking Number ke Etsy, serta perisai Reprint gratis Printify.',
    },
    video_path: 'https://www.youtube.com/watch?v=l4XtwcH2VsI',
    duration_seconds: 480,
    is_free_preview: false,
    is_published: true,
    sort_order: 28,
  },
  {
    course_slug: 'faz-5-fiziksel-baski-printify',
    lesson_number: 29,
    slug: 'ders-29-karlilik-kontrolu-ve-365-workflow-2-ceyrek',
    title_i18n: {
      tr: 'Kârlılık Kontrolü ve 365 Workflow 2. Çeyrek Ritmi',
      en: 'Profitability Control & 365 Workflow Q2 Rhythm',
      id: 'Kontrol Profitabilitas & Ritme Kuartal Kedua Workflow 365',
    },
    summary_i18n: {
      tr: 'Ciroya değil gerçek net kâra bakan haftalık finans tablosu, bakiye düzenli olarak 1.4 Juta üstüne çıktığında Monthly’den Weekly/Daily çekime geçiş ve 90–180. günler arasında günde 45–60 dakikalık 2. çeyrek ölçekleme ritmi.',
      en: 'Track real net profit instead of vanity revenue, upgrade from Monthly to Weekly/Daily payouts once your balance consistently clears Rp 1.4M, and lock into the 45–60 min/day Q2 scaling rhythm (Days 90–180).',
      id: 'Pantau profit bersih nyata alih-alih omzet semata, beralih dari penarikan Monthly ke Weekly/Daily saat saldo rutin melampaui 1,4 juta, dan jaga ritme scaling 45–60 menit/hari di kuartal kedua (Hari 90–180).',
    },
    video_path: 'https://www.youtube.com/watch?v=2rfnvbkgfGE',
    duration_seconds: 390,
    is_free_preview: false,
    is_published: true,
    sort_order: 29,
  },

  // ===================== FAZ 6 (Ders 30 - 31) =====================
  {
    course_slug: 'faz-6-mezuniyet-ve-high-class',
    lesson_number: 30,
    slug: 'ders-30-mezuniyet-kontrolu-ve-qr-sertifika',
    title_i18n: {
      tr: 'Mezuniyet Kontrolü ve QR Doğrulamalı Katılım Sertifikası',
      en: 'Graduation Checklist & QR-Verified Certificate of Participation',
      id: 'Checklist Kelulusan & Sertifikat Partisipasi Terverifikasi QR',
    },
    summary_i18n: {
      tr: '5 mezuniyet kriterini gözden geçiriyoruz: politika uyumlu temiz mağaza, 30+ listeleme, 1. çeyrek Workflow tamamlanması, ilk gerçek siparişler ve Printify 2. faz geçişi — ardından QR doğrulamalı sertifika ve 8 global pazaryerlik High-Class önceliği.',
      en: 'Review the 5 graduation milestones—policy-clean shop, 30+ listings, Q1 Workflow completion, real orders, and Printify Phase 2—then unlock your QR-verified Certificate of Participation and priority invitation to High-Class.',
      id: 'Tinjau 5 kriteria kelulusan—toko bersih kebijakan, 30+ listing, penyelesaian Workflow kuartal 1, pesanan nyata, dan aktivasi Printify Fase 2—lalu buka Sertifikat QR terverifikasi serta prioritas undangan High-Class.',
    },
    video_path: 'https://www.youtube.com/watch?v=93CFWDKj7ds',
    duration_seconds: 330,
    is_free_preview: false,
    is_published: true,
    sort_order: 30,
  },
  {
    course_slug: 'faz-6-mezuniyet-ve-high-class',
    lesson_number: 31,
    slug: 'ders-31-high-class-hazirligi-abd-llc-ve-payoneer',
    title_i18n: {
      tr: 'High-Class Hazırlığı: Opsiyonel ABD LLC & Payoneer Kurulumu (ve Büyük Kapanış)',
      en: 'High-Class Readiness: Optional US LLC & Payoneer Setup (Grand Finale)',
      id: 'Persiapan High-Class: Pengaturan Opsional US LLC & Payoneer (Penutup)',
    },
    summary_i18n: {
      tr: 'Yalnızca Etsy için ABD şirketi gerekmediğini netleştiriyor; Amazon US, Walmart ve Shopify + Stripe gibi ileri kanallar için Payoneer + Wyoming/Delaware LLC & EIN hazırlığını, acele etmeme kuralını ve akademi kapanış mesajını paylaşıyoruz.',
      en: 'Clarify why a US company is not required for Etsy alone, explore optional Payoneer + Wyoming/Delaware LLC & EIN readiness for Amazon US, Walmart, and Shopify + Stripe, and close the program with your next long-term roadmap.',
      id: 'Tegaskan bahwa perusahaan AS tidak wajib untuk Etsy saja, pelajari persiapan opsional Payoneer + US LLC (Wyoming/Delaware) & EIN untuk Amazon US, Walmart, serta Shopify + Stripe, dan tutup program dengan peta jalan jangka panjang Anda.',
    },
    video_path: 'https://www.youtube.com/watch?v=NsteOgtOICo',
    duration_seconds: 420,
    is_free_preview: false,
    is_published: true,
    sort_order: 31,
  },
];
