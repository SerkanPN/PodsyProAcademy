import { getSubdomainUrl, type SubdomainKey } from '@/lib/config/domains';
import { normalizeLocale } from '@/lib/i18n/locale';
import type { AppLocale } from '@/lib/types';

export type AssistantPhaseId = 1 | 2 | 3 | 4 | 5;
export type AssistantCategory =
  | 'setup'
  | 'niche'
  | 'creation'
  | 'seo'
  | 'mockup'
  | 'growth'
  | 'compliance';

export interface TrilingualText {
  en: string;
  tr: string;
  id: string;
}

export interface AssistantActionTarget {
  subdomain: SubdomainKey;
  path: string;
  label: TrilingualText;
}

export interface AssistantPhaseMeta {
  id: AssistantPhaseId;
  startDay: number;
  endDay: number;
  title: TrilingualText;
  subtitle: TrilingualText;
  milestone: TrilingualText;
}

export interface DailyMission {
  day: number;
  phase: AssistantPhaseMeta;
  category: AssistantCategory;
  categoryLabel: string;
  estimatedMinutes: number;
  title: string;
  objective: string;
  whyItMatters: string;
  checklist: string[];
  proTip: string;
  actionLabel: string;
  actionHref: string;
  toolSlug?: string;
}

export const ASSISTANT_PHASES: AssistantPhaseMeta[] = [
  {
    id: 1,
    startDay: 1,
    endDay: 30,
    title: {
      en: 'Phase 1 · Zero-to-Launch Foundation',
      tr: 'Faz 1 · Sıfırdan Mağaza Kurulumu',
      id: 'Fase 1 · Fondasi Toko Dari Nol',
    },
    subtitle: {
      en: 'Set up your storefront policies, safety guardrails, and publish your first 20 listings.',
      tr: 'Mağaza politikalarını, marka güvenliğini kurun ve ilk 20 ürününüzü yayına alın.',
      id: 'Siapkan kebijakan toko, keamanan merek, dan terbitkan 20 produk pertama Anda.',
    },
    milestone: {
      en: 'Live storefront + 20 SEO-ready listings',
      tr: 'Aktif mağaza + 20 SEO uyumlu ilan',
      id: 'Toko aktif + 20 listing siap SEO',
    },
  },
  {
    id: 2,
    startDay: 31,
    endDay: 90,
    title: {
      en: 'Phase 2 · Catalog Velocity (21 → 100)',
      tr: 'Faz 2 · Katalog Hızlanması (21 → 100)',
      id: 'Fase 2 · Akselerasi Katalog (21 → 100)',
    },
    subtitle: {
      en: 'Produce high-margin digital suites daily using Podsy Pro generators to reach 100+ listings.',
      tr: '100+ aktif ilana ulaşmak için Podsy Pro üreticileriyle her gün yüksek kârlı ürünler çıkarın.',
      id: 'Buat produk digital margin tinggi setiap hari dengan alat Podsy Pro hingga 100+ listing.',
    },
    milestone: {
      en: '100+ diverse multi-niche products',
      tr: '100+ nişe yayılmış ürün kataloğu',
      id: '100+ produk lintas niche',
    },
  },
  {
    id: 3,
    startDay: 91,
    endDay: 180,
    title: {
      en: 'Phase 3 · SEO, CTR & Conversion',
      tr: 'Faz 3 · SEO, Tıklama ve Dönüşüm',
      id: 'Fase 3 · SEO, CTR & Konversi',
    },
    subtitle: {
      en: 'Sharpen main thumbnail mockups, rotate 13 long-tail Etsy tags, and raise average order value.',
      tr: 'Kapak mockup görsellerini güçlendirin, 13 uzun kuyruklu etiketi optimize edin ve sepet tutarını artırın.',
      id: 'Pertajam mockup utama, rotasi 13 tag long-tail Etsy, dan tingkatkan nilai pesanan rata-rata.',
    },
    milestone: {
      en: 'Higher click-through rate & repeat bundles',
      tr: 'Yüksek tıklanma oranı ve paket satışlar',
      id: 'Rasio klik lebih tinggi & paket bundel',
    },
  },
  {
    id: 4,
    startDay: 181,
    endDay: 270,
    title: {
      en: 'Phase 4 · Gift Waves & Seasonal Scaling',
      tr: 'Faz 4 · Hediye Sezonları ve Ölçekleme',
      id: 'Fase 4 · Gelombang Hadiah & Musiman',
    },
    subtitle: {
      en: 'Capture seasonal buying spikes 60 days early with personalized giftables and digital bundles.',
      tr: 'Kişiselleştirilebilir hediye koleksiyonlarıyla sezonluk talep dalgalarını 60 gün önceden yakalayın.',
      id: 'Tangkap lonjakan belanja musiman 60 hari lebih awal lewat hadiah personal & bundel digital.',
    },
    milestone: {
      en: '250+ catalog depth with seasonal capture',
      tr: '250+ ürün derinliği ve sezonluk satış akışı',
      id: '250+ katalog dengan penangkapan tren musiman',
    },
  },
  {
    id: 5,
    startDay: 271,
    endDay: 365,
    title: {
      en: 'Phase 5 · Brand Authority & Year-1 Goal',
      tr: 'Faz 5 · Marka Otoritesi ve 1. Yıl Hedefi',
      id: 'Fase 5 · Otoritas Merek & Target Tahun-1',
    },
    subtitle: {
      en: 'Double down on winning 20% SKUs, automate customer delivery flows, and lock in your 1-year system.',
      tr: 'En çok kazandıran %20 ürüne odaklanın, teslimat akışlarını otomatize edin ve 1. yıl sisteminizi tamamlayın.',
      id: 'Fokus ganda pada 20% SKU terlaris, otomatisasi pengiriman, dan selesaikan sistem tahun pertama.',
    },
    milestone: {
      en: '365-day automated brand + Participation Certificate',
      tr: '365 günlük otonom marka + Katılım Sertifikası',
      id: 'Merek otomatis 365 hari + Sertifikat Partisipasi',
    },
  },
];

const CATEGORY_LABELS: Record<AssistantCategory, TrilingualText> = {
  setup: { en: 'Store Setup', tr: 'Mağaza Kurulumu', id: 'Setup Toko' },
  niche: { en: 'Niche Research', tr: 'Niş Araştırması', id: 'Riset Niche' },
  creation: { en: 'Product Creation', tr: 'Ürün Üretimi', id: 'Pembuatan Produk' },
  seo: { en: 'Etsy SEO', tr: 'Etsy SEO', id: 'SEO Etsy' },
  mockup: { en: 'Mockups & Visuals', tr: 'Mockup & Görsel', id: 'Mockup & Visual' },
  growth: { en: 'Scaling & Growth', tr: 'Büyüme & Ölçekleme', id: 'Skala & Pertumbuhan' },
  compliance: { en: 'Policy & Safety', tr: 'Politika & Güvenlik', id: 'Kebijakan & Keamanan' },
};

interface SeedBlueprint {
  category: AssistantCategory;
  minutes: number;
  title: TrilingualText;
  objective: TrilingualText;
  whyItMatters: TrilingualText;
  checklist: { en: string[]; tr: string[]; id: string[] };
  proTip: TrilingualText;
  action: AssistantActionTarget;
  toolSlug?: string;
}

function buildUrl(action: AssistantActionTarget, locale: AppLocale): string {
  if (action.subdomain === 'root') {
    const prefix = locale === 'en' ? '' : `/${locale}`;
    const clean = action.path.startsWith('/') ? action.path : `/${action.path}`;
    return getSubdomainUrl('root', clean === '/' ? prefix || '/' : `${prefix}${clean}`);
  }
  return getSubdomainUrl(action.subdomain, action.path);
}

// ============================================================================
// Hand-crafted first 30 days (Day 1 -> Day 30 Launch Bootcamp)
// ============================================================================
const DAYS_1_TO_30: SeedBlueprint[] = [
  {
    category: 'setup',
    minutes: 30,
    title: {
      en: 'Claim Your Niche Identity & Connect Your Storefront Profile',
      tr: 'Mağaza Kimliğini Belirle ve Profilini Sisteme Bağla',
      id: 'Tentukan Identitas Toko & Hubungkan Profil Toko Anda',
    },
    objective: {
      en: 'Review the Podsy Pro Academy onboarding module and register your primary store name and niche inside your dashboard tracker.',
      tr: 'Podsy Pro Akademi başlangıç modülünü inceleyin ve ana mağaza adınız ile niş hedefinizi panelinizdeki mağaza takipçisine kaydedin.',
      id: 'Pelajari modul orientasi Podsy Pro Academy lalu daftarkan nama toko utama dan target niche di dasbor Anda.',
    },
    whyItMatters: {
      en: 'Clarity on day one prevents random product uploads and anchors every tool sprint around one cohesive brand.',
      tr: 'İlk günden net bir mağaza kimliği kurmak rastgele ürün yüklemeyi önler ve tüm yılki üretim hızınızı aynı markada toplar.',
      id: 'Kejelasan di hari pertama mencegah unggahan produk acak dan menyatukan seluruh produksi Anda di bawah satu merek kuat.',
    },
    checklist: {
      en: [
        'Watch Lesson 1 in Academy to map your 365-day execution rhythm.',
        'Pick a clean, memorable brand studio name (avoid trademarked words).',
        'Add your storefront record under My Stores in your Dashboard.',
        'Set your monthly revenue target to stay focused on the 1-year milestone.',
      ],
      tr: [
        '365 günlük çalışma düzenini anlamak için Akademi 1. dersi inceleyin.',
        'Marka tescili içermeyen sade, akılda kalıcı bir stüdyo mağaza adı seçin.',
        'Panelinizdeki Mağazalarım sekmesinden ilk mağaza kaydınızı ekleyin.',
        '1 yıllık hedefiniz için ilk aylık gelir hedefini tanımlayın.',
      ],
      id: [
        'Tonton Pelajaran 1 di Akademi untuk memahami ritme kerja 365 hari.',
        'Pilih nama studio toko yang bersih dan mudah diingat (hindari merek dagang).',
        'Tambahkan data toko Anda di tab Toko Saya pada Dasbor.',
        'Tetapkan target bulanan awal agar fokus pada target 1 tahun.',
      ],
    },
    proTip: {
      en: 'Keep your shop name flexible (e.g., "Studio", "Paperie", "Atelier") so you can sell calendars, posters, and keepsake tickets under one roof.',
      tr: 'Mağaza adınızda "Studio", "Paperie" veya "Atelier" gibi esnek ekler kullanarak aynı mağazada poster, takvim ve bilet satabilirsiniz.',
      id: 'Gunakan akhiran fleksibel seperti "Studio", "Paperie", atau "Atelier" agar Anda bebas menjual poster, kalender, dan tiket dalam satu toko.',
    },
    action: {
      subdomain: 'academy',
      path: '/',
      label: { en: 'Open Academy Onboarding', tr: 'Akademiye Git', id: 'Buka Akademi' },
    },
  },
  {
    category: 'compliance',
    minutes: 25,
    title: {
      en: 'Account Security, 2FA & Clean Verification Setup',
      tr: 'Mağaza Hesap Güvenliği, 2FA ve Temiz Doğrulama Kurulumu',
      id: 'Keamanan Akun, 2FA & Pengaturan Verifikasi Bersih',
    },
    objective: {
      en: 'Harden your Etsy/marketplace login, enable authenticator 2FA, and verify bank/tax identity details without VPN conflicts.',
      tr: 'Etsy/pazaryeri hesabınızda doğrulayıcı tabanlı 2FA açın; banka, kimlik ve vergi bilgilerinizi VPN kullanmadan tutarlı şekilde doğrulayın.',
      id: 'Aktifkan 2FA autentikator pada akun toko Anda dan pastikan data identitas serta rekening bank konsisten tanpa konflik VPN.',
    },
    whyItMatters: {
      en: 'New marketplace accounts trigger automated security flags when device IPs, legal names, or bank details are inconsistent.',
      tr: 'Yeni açılan mağazalarda tutarsız IP veya eksik kimlik bilgileri otomatik hesap askıya alma riskini artırır.',
      id: 'Akun toko baru sering terkena peninjauan otomatis jika IP perangkat, nama identitas, dan data bank tidak sinkron.',
    },
    checklist: {
      en: [
        'Enable app-based Two-Factor Authentication (2FA) on your shop & email.',
        'Confirm your payout bank currency and legal entity match your ID.',
        'Turn off VPN/proxy tools before logging into your seller dashboard.',
        'Save backup recovery codes in an offline password manager.',
      ],
      tr: [
        'E-posta ve satıcı hesabınızda uygulama tabanlı 2FA güvenliğini aktif edin.',
        'Ödeme alacağınız banka hesabı ile kimlik bilgilerinin birebir eşleştiğini doğrulayın.',
        'Satıcı paneline girerken VPN veya ortak proxy kullanmadığınızdan emin olun.',
        'Kurtarma kodlarını güvenli bir parola yöneticisinde yedekleyin.',
      ],
      id: [
        'Aktifkan autentikasi dua faktor (2FA) berbasis aplikasi di email dan toko.',
        'Pastikan nama pemilik rekening bank persis sama dengan kartu identitas.',
        'Matikan VPN atau proxy sebelum masuk ke dasbor penjual.',
        'Simpan kode pemulihan cadangan di pengelola kata sandi aman.',
      ],
    },
    proTip: {
      en: 'Consistency in your first 14 days builds trust score with marketplace fraud systems—stick to one clean browser profile.',
      tr: 'İlk 14 günde tek temiz tarayıcı profili ve sabit bağlantı kullanmak yeni mağaza güven puanını hızla yükseltir.',
      id: 'Konsistensi pada 14 hari pertama membangun skor kepercayaan sistem—gunakan satu profil browser yang bersih.',
    },
    action: {
      subdomain: 'academy',
      path: '/',
      label: { en: 'Review Setup Checklist', tr: 'Kurulum Rehberini Aç', id: 'Buka Panduan Setup' },
    },
  },
  {
    category: 'setup',
    minutes: 30,
    title: {
      en: 'One-Click Store Branding, Policies & Buyer FAQ Copy',
      tr: 'Tek Tıkla Mağaza Markalaması, Politikalar ve SSS Metinleri',
      id: 'Branding Toko Sekali Klik, Kebijakan & Teks FAQ Pembeli',
    },
    objective: {
      en: 'Download starter shop templates and publish clear digital delivery, instant download, and refund policies on your storefront.',
      tr: 'Hazır şablonlar alanından mağaza politika taslaklarını indirin; dijital teslimat, anında indirme ve iade kurallarınızı mağazanıza ekleyin.',
      id: 'Unduh template starter dari perpustakaan dan pasang kebijakan pengunduhan instan, pengiriman digital, serta FAQ di toko Anda.',
    },
    whyItMatters: {
      en: 'Completed shop policies boost buyer confidence and serve as positive quality signals inside Etsy search ranking.',
      tr: 'Eksiksiz mağaza politikaları hem müşteri güvenini artırır hem de Etsy arama sıralamasında pozitif kalite sinyali oluşturur.',
      id: 'Kebijakan toko yang lengkap meningkatkan kepercayaan pembeli sekaligus memberi sinyal kualitas positif pada algoritma Etsy.',
    },
    checklist: {
      en: [
        'Download the storefront policy & thank-you card kit from Templates.',
        'Write a crisp 2-sentence shop announcement explaining instant & custom delivery.',
        'Publish Shop Policies covering non-refundable digital downloads & licensing.',
        'Prepare a matching clean banner & avatar icon for your storefront.',
      ],
      tr: [
        'Şablonlar sayfasından mağaza politikası ve teşekkür kartı kitini indirin.',
        'Anında indirme ve kişiselleştirme süresini net anlatan 2 cümlelik duyuru yazın.',
        'Dijital ürünlerin iade kapsamı ve kişisel kullanım lisansını politikalara ekleyin.',
        'Mağazanız için uyumlu sade bir kapak bannerı ve logo avatarı yükleyin.',
      ],
      id: [
        'Unduh paket kebijakan toko & kartu ucapan dari halaman Template.',
        'Tulis pengumuman toko 2 kalimat yang menjelaskan file instan & kustom.',
        'Terbitkan kebijakan pengembalian dana untuk produk unduhan digital.',
        'Pasang banner toko dan foto profil studio yang selaras.',
      ],
    },
    proTip: {
      en: 'State clearly in your shop announcement: "Digital download — no physical item will be shipped" to avoid confused messages.',
      tr: 'Mağaza duyurunuzda "Dijital indirmedir, fiziksel kargo gönderilmez" ibaresini en başta net yazarak destek mesajlarını %80 azaltın.',
      id: 'Cantumkan jelas: "Unduhan digital — tidak ada barang fisik yang dikirim" di pengumuman toko untuk mencegah kesalahpahaman.',
    },
    action: {
      subdomain: 'templates',
      path: '/',
      label: { en: 'Open Templates Vault', tr: 'Şablonlara Git', id: 'Buka Pustaka Template' },
    },
  },
  {
    category: 'niche',
    minutes: 35,
    title: {
      en: 'Select Your 3 Core Niches & Run Trademark Safety Audit',
      tr: '3 Ana Nişini Seç ve Marka İhlali (Trademark) Kontrolü Yap',
      id: 'Pilih 3 Niche Inti & Jalankan Audit Keamanan Merek Dagang',
    },
    objective: {
      en: 'Choose three proven gift/decor micro-niches from our product suites and verify zero trademarked artist, brand, or movie terms.',
      tr: 'Ürün paketlerimizden kanıtlanmış 3 hediye/dekor mikro nişi seçin; başlık ve etiketlerinizde marka/telif riski olmadığını doğrulayın.',
      id: 'Pilih tiga mikro-niche teruji dari koleksi kami dan pastikan judul maupun tag bebas dari pelanggaran merek dagang.',
    },
    whyItMatters: {
      en: 'Avoiding copyrighted brand names from Day 4 protects your store longevity while keeping your listings evergreen all year.',
      tr: '4. günden itibaren telifli marka adlarından uzak durmak mağazanızı ömür boyu güvende tutar ve yıl boyu istikrarlı trafik getirir.',
      id: 'Menghindari nama merek berhak cipta sejak awal melindungi umur toko Anda dan menjaga trafik organik sepanjang tahun.',
    },
    checklist: {
      en: [
        'Pick Niche 1: Personalized Milestone Gifts (tickets, receipts, coordinates).',
        'Pick Niche 2: Aesthetic Home Wall Art (minimalist calendars, typography).',
        'Pick Niche 3: Pet & Memory Keepsakes (pet passports, polaroid collages).',
        'Double-check niche keywords against public trademark databases before listing.',
      ],
      tr: [
        '1. Nişi seçin: Kişiselleştirilebilir Anı Hediyeleri (bilet, fiş, koordinat).',
        '2. Nişi seçin: Estetik Duvar Dekorasyonu (minimalist takvim, tipografi).',
        '3. Nişi seçin: Evcil Hayvan & Anı Kartları (pet pasaport, polaroid kolaj).',
        'Kullanacağınız anahtar kelimeleri listelemeden önce telif/trademark açısından kontrol edin.',
      ],
      id: [
        'Pilih Niche 1: Hadiah Kenangan Personal (tiket, struk, peta koordinat).',
        'Pilih Niche 2: Dekorasi Dinding Estetik (kalender minimalis, tipografi).',
        'Pilih Niche 3: Kenangan Hewan & Foto (paspor hewan, kolase polaroid).',
        'Periksa kata kunci Anda agar bebas dari merek dagang terdaftar sebelum diterbitkan.',
      ],
    },
    proTip: {
      en: 'Sell the aesthetic style and personalization experience ("retro music print", "custom anniversary ticket") rather than third-party trademarked names.',
      tr: 'Üçüncü taraf marka isimleri yerine tasarım estetiğini ve kişiselleştirme deneyimini ("retro konser bileti", "kişiye özel yıl dönümü fişi") ön plana çıkarın.',
      id: 'Jual gaya desain dan pengalaman personalisasinya ("cetakan musik retro", "tiket hari jadi kustom") tanpa menempelkan merek pihak ketiga.',
    },
    action: {
      subdomain: 'tools',
      path: '/',
      label: { en: 'Explore Tools & Categories', tr: 'Araç Merkezini Gör', id: 'Jelajahi Tools Hub' },
    },
  },
  {
    category: 'creation',
    minutes: 35,
    title: {
      en: 'Build Listing #1: Custom Vintage Movie Ticket Keepsake',
      tr: '1. Ürününü Üret: Kişiselleştirilebilir Vintage Sinema Bileti',
      id: 'Buat Produk #1: Tiket Bioskop Vintage Kustom',
    },
    objective: {
      en: 'Launch the Movie Ticket Creator, craft a personalized anniversary date-night stub, and export high-res artwork ready for mockup.',
      tr: 'Sinema Bileti Oluşturucu aracını açın; çiftlerin ilk buluşması veya yıl dönümü için özelleştirilebilir retro bilet tasarlayıp çıktı alın.',
      id: 'Buka Pembuat Tiket Bioskop, desain tiket kenangan kencan pertama atau hari jadi, lalu ekspor file resolusi tinggi.',
    },
    whyItMatters: {
      en: 'Custom keepsake tickets solve an urgent gifting problem (birthdays, anniversaries) with fast perceived value and 85%+ digital margin.',
      tr: 'Kişiye özel hatıra biletleri doğum günü ve yıl dönümü hediye arayışını düşük maliyet ve yüksek kâr marjıyla çözer.',
      id: 'Tiket kenangan kustom menjawab kebutuhan hadiah mendesak dengan nilai emosional tinggi dan margin digital 85%+.',
    },
    checklist: {
      en: [
        'Open the Movie Ticket Creator studio from Tools Hub.',
        'Pick one classic cream/gold palette and one moody theater noir template.',
        'Customize realistic sample names, date, theater seat, and memory quote.',
        'Export crisp print-ready file and save a watermarked preview for your listing.',
      ],
      tr: [
        'Araçlar merkezinden Sinema Bileti Oluşturucuyu başlatın.',
        'Bir klasik krem/altın ve bir koyu sinema temalı şablon seçin.',
        'Örnek isim, tarih, koltuk numarası ve özel mesaj alanlarını gerçekçi doldurun.',
        'Yüksek çözünürlüklü baskı çıktısını ve ilan önizleme görselini kaydedin.',
      ],
      id: [
        'Buka studio Pembuat Tiket Bioskop di Tools Hub.',
        'Pilih satu palet krem/emas klasik dan satu gaya teater gelap.',
        'Isi contoh nama, tanggal, nomor kursi, dan pesan kenangan realistis.',
        'Ekspor file siap cetak dan simpan pratinjau untuk gambar sampul listing.',
      ],
    },
    proTip: {
      en: 'Offer "Digital Printable File (Self-Edit or Done-For-You Text)" in variations so buyers see immediate convenience.',
      tr: 'Varyasyonlarda müşteriye "İsimleri Ben Yazayım (Kişiselleştirilmiş PDF)" seçeneği sunmak dönüşüm oranını belirgin artırır.',
      id: 'Sertakan opsi variasi "Teks Saya Sesuaikan untuk Anda" agar pembeli merasakan nilai layanan personal tambahan.',
    },
    action: {
      subdomain: 'tools',
      path: '/movie-ticket',
      label: { en: 'Launch Movie Ticket Studio', tr: 'Sinema Bileti Aracını Aç', id: 'Buka Studio Tiket Bioskop' },
    },
    toolSlug: 'movie-ticket',
  },
  {
    category: 'creation',
    minutes: 35,
    title: {
      en: 'Build Listing #2: Thermal Receipt Milestone Poster',
      tr: '2. Ürününü Üret: Estetik Termal Fiş (Receipt) Posteri',
      id: 'Buat Produk #2: Poster Struk Belanja Estetis',
    },
    objective: {
      en: 'Create an ultra-trendy thermal receipt poster (relationship milestones, coffee manifesto, or gym goals) using the Receipt Poster Creator.',
      tr: 'Fiş Poster Oluşturucu ile ilişki dönüm noktaları, kahve rutini veya motivasyon listesi içeren trend bir termal fiş posteri üretin.',
      id: 'Buat poster struk belanja populer (kisah cinta, manifesto kopi, atau target olahraga) memakai Pembuat Poster Struk.',
    },
    whyItMatters: {
      en: 'Thermal receipt prints are viral across TikTok & Pinterest wall-art decor searches and convert fast in modern apartment aesthetics.',
      tr: 'Termal fiş tarzı duvar posterleri sosyal medyada yüksek viral potansiyele sahip olup genç ev dekorasyonu alıcılarında hızlı satılır.',
      id: 'Cetakan struk thermal sedang tren di dekorasi kamar modern dan sangat mudah menarik klik dari trafik Pinterest.',
    },
    checklist: {
      en: [
        'Launch the Receipt Poster Creator.',
        'Write 6–8 witty or heartfelt line items with custom dates and totals.',
        'Generate the barcode footer and test crumpled/clean paper contrast.',
        'Export at full 300 DPI print proportions (A3 / 11x14 / 8x10).',
      ],
      tr: [
        'Fiş Poster Oluşturucuyu başlatın.',
        'Özel tarih ve eğlenceli tutarlarla 6–8 maddelik akıcı bir fiş içeriği yazın.',
        'Barkod alt bilgisini düzenleyip kağıt dokusu kontrastını ayarlayın.',
        'Tam 300 DPI baskı oranlarında (A3 / 8x10 inç) çıktıyı indirin.',
      ],
      id: [
        'Buka Pembuat Poster Struk Belanja.',
        'Tulis 6–8 baris item kreatif lengkap dengan tanggal dan angka subtotal unik.',
        'Atur kode batang di bagian bawah serta kontras tekstur kertas.',
        'Ekspor dalam rasio cetak penuh 300 DPI (A3 / 8x10 inci).',
      ],
    },
    proTip: {
      en: 'Include 3 niche themes in one shop section: Love Receipt, Friendship Receipt, and Cat/Dog Owner Rules Receipt.',
      tr: 'Aynı koleksiyonda Aşk Fişi, Evcil Hayvan Kuralları Fişi ve Kahve Fişi varyasyonlarını ardışık sunmak mağaza içi sepeti büyütür.',
      id: 'Buat variasi serumpun: Struk Cinta, Struk Aturan Kucing/Anjing, dan Struk Pecinta Kopi untuk mendorong pembelian ganda.',
    },
    action: {
      subdomain: 'tools',
      path: '/receipt-poster',
      label: { en: 'Launch Receipt Poster Studio', tr: 'Fiş Posteri Aracını Aç', id: 'Buka Studio Poster Struk' },
    },
    toolSlug: 'receipt-poster',
  },
  {
    category: 'mockup',
    minutes: 30,
    title: {
      en: 'Assemble High-CTR Framed Mockups & Publish Listings #1–#2',
      tr: 'Yüksek Tıklamalı Çerçeve Mockuplarını Hazırla ve İlk 2 İlanı Yayınla',
      id: 'Siapkan Mockup Bingkai CTR Tinggi & Terbitkan Listing #1–#2',
    },
    objective: {
      en: 'Place your first two creations inside crisp interior room mockups, craft 13-tag SEO metadata, and publish your first live listings.',
      tr: 'İlk iki tasarımınızı aydınlık iç mekân çerçeve mockuplarına yerleştirin, 13 Etsy etiketini yazın ve mağazanızın ilk 2 canlı ilanını yayınlayın.',
      id: 'Masukkan dua karya pertama Anda ke mockup interior terang, susun 13 tag SEO, lalu terbitkan 2 listing perdana.',
    },
    whyItMatters: {
      en: 'Shoppers click the image before reading the title. Bright natural-light wall mockups multiply click-through rate on crowded search pages.',
      tr: 'Alıcılar başlığı okumadan önce ana görsele tıklar. Doğal ışıklı net çerçeve mockupları arama sonuçlarında tıklamayı katlar.',
      id: 'Pembeli selalu mengklik gambar sebelum membaca judul. Mockup pencahayaan alami mendongkrak rasio klik secara drastis.',
    },
    checklist: {
      en: [
        'Choose bright, uncluttered Scandinavian/minimalist frame mockup scenes.',
        'Include slide 2 showing size ratios (e.g., 5x7, 8x10, 16x20, A4, A3).',
        'Fill all 13 Etsy tags using multi-word phrases (no single-word waste).',
        'Publish Listing #1 & #2 and confirm delivery PDF downloads cleanly.',
      ],
      tr: [
        'Aydınlık, göz yormayan minimalist çerçeve mockup sahneleri seçin.',
        '2. görselde mutlaka dahil edilen baskı boyutlarını (A4, A3, 8x10 vb.) gösterin.',
        '13 Etsy etiketinin tamamını çok kelimeli niş aramalarla doldurun.',
        'İlk 2 ilanı yayınlayın ve teslimat PDF dosyasının sorunsuz indiğini test edin.',
      ],
      id: [
        'Pilih adegan mockup bingkai minimalis yang terang dan rapi.',
        'Sertakan slide ke-2 yang menampilkan bagan ukuran cetak (A4, A3, 8x10).',
        'Isi seluruh 13 tag Etsy dengan frasa kata kunci multi-kata.',
        'Terbitkan Listing #1 & #2 lalu uji pengunduhan file pengirimannya.',
      ],
    },
    proTip: {
      en: 'Make sure the artwork fills at least 65% of the square thumbnail so buyers can read the style clearly even on mobile phones.',
      tr: 'Mobil ekranda bile tasarımın okunması için ana görselde çerçevenin karenin en az %65’ini kaplamasına dikkat edin.',
      id: 'Pastikan bingkai karya mengisi minimal 65% kanvas thumbnail agar tetap terbaca jelas di layar ponsel.',
    },
    action: {
      subdomain: 'templates',
      path: '/',
      label: { en: 'Get Listing Mockup Kits', tr: 'Mockup Şablonlarını Aç', id: 'Ambil Kit Mockup' },
    },
  },
  {
    category: 'creation',
    minutes: 35,
    title: {
      en: 'Build Listing #3: Custom GPS Coordinates Destination Print',
      tr: '3. Ürününü Üret: Kişiye Özel GPS Koordinat Poster Tasarımı',
      id: 'Buat Produk #3: Poster Koordinat GPS Kustom',
    },
    objective: {
      en: 'Design a minimal Scandinavian GPS coordinates print for a "Where We Met" or "New Home" gift using Coordinates Wall Art Creator.',
      tr: 'Koordinat Poster Oluşturucu ile "Tanıştığımız Yer" veya "Yeni Ev Hediyesi" temalı modern İskandinav tarzı GPS koordinat posteri hazırlayın.',
      id: 'Desain cetakan koordinat GPS minimalis untuk tema "Tempat Kita Bertemu" atau "Rumah Baru" memakai Pembuat Poster Koordinat.',
    },
    whyItMatters: {
      en: 'Housewarming and anniversary coordinate prints enjoy steady evergreen demand across US, UK, EU, and Australia all 12 months.',
      tr: 'Yeni ev ve tanışma yeri koordinat posterleri ABD, İngiltere ve Avrupa pazarında yılın 12 ayı kesintisiz talep görür.',
      id: 'Poster koordinat rumah baru dan momen spesial memiliki permintaan stabil sepanjang 12 bulan di pasar global.',
    },
    checklist: {
      en: [
        'Open the Coordinates Wall Art Creator tool.',
        'Test 3 classic layouts: Minimal Serif, Architectural Grid, and Compass Pin.',
        'Create versions for Wedding Venue, First Date City, and New Home.',
        'Publish Listing #3 with gift-buyer keywords (housewarming, cotton anniversary).',
      ],
      tr: [
        'Koordinat Poster Oluşturucu aracını açın.',
        '3 klasik düzen deneyin: Minimal Serif, Mimari Izgara ve Pusula İğneli.',
        'Düğün Mekanı, İlk Buluşma Şehri ve Yeni Ev için örnek görseller üretin.',
        'Ev hediyesi ve yıl dönümü anahtar kelimeleriyle 3. ilanı yayınlayın.',
      ],
      id: [
        'Buka Pembuat Poster Koordinat Geografis.',
        'Uji 3 tata letak: Serif Minimalis, Grid Arsitektur, dan Pin Kompas.',
        'Siapkan sampel lokasi pernikahan, kencan pertama, dan rumah baru.',
        'Terbitkan Listing #3 dengan kata kunci pembeli hadiah.',
      ],
    },
    proTip: {
      en: 'Include a simple instruction line in the description: "Enter your city/address in personalization—I look up exact coordinates for you."',
      tr: 'Açıklamaya "Sadece adresi/şehri yazın, tam GPS koordinatlarını sizin için ben bulayım" notu eklemek sipariş kararını hızlandırır.',
      id: 'Tulis di deskripsi: "Cukup tulis nama kota/alamat saat memesan—kami carikan titik koordinat pastinya untuk Anda."',
    },
    action: {
      subdomain: 'tools',
      path: '/coordinates-poster',
      label: { en: 'Open Coordinates Studio', tr: 'Koordinat Aracını Aç', id: 'Buka Studio Koordinat' },
    },
    toolSlug: 'coordinates-poster',
  },
  {
    category: 'creation',
    minutes: 35,
    title: {
      en: 'Build Listing #4: Minimalist 2027 Yearly & Monthly Calendar',
      tr: '4. Ürününü Üret: 2027 Minimalist Duvar Takvimi',
      id: 'Buat Produk #4: Kalender Dinding Minimalis 2027',
    },
    objective: {
      en: 'Use the Minimalist Calendar Creator 2027 to publish both a 1-page at-a-glance wall calendar and a 12-month horizontal suite.',
      tr: '2027 Minimalist Takvim Oluşturucu ile hem tek sayfa yıllık planlayıcı hem de 12 aylık şık masa/duvar takvimi seti hazırlayın.',
      id: 'Gunakan Pembuat Kalender Minimalis 2027 untuk merilis kalender 1 halaman sekaligus paket lengkap 12 bulan.',
    },
    whyItMatters: {
      en: 'Wall calendars generate high-repeat seasonal orders and pair naturally with office productivity & aesthetic dorm bundles.',
      tr: 'Minimalist takvimler ev-ofis, öğrenci ve masaüstü düzen kategorilerinde yüksek tekrar sipariş potansiyeli taşır.',
      id: 'Kalender dinding menghasilkan pembelian musiman yang tinggi dan mudah dipaketkan dengan dekorasi meja kerja.',
    },
    checklist: {
      en: [
        'Launch Minimalist Calendar Creator 2027.',
        'Generate Sunday-start (US) and Monday-start (EU/UK/ID/TR) variants.',
        'Style an Earthy Neutrals color edition and a Classic Editorial Black/White edition.',
        'Bundle both formats cleanly into Listing #4.',
      ],
      tr: [
        '2027 Minimalist Takvim Oluşturucuyu başlatın.',
        'Pazar başlangıçlı (ABD) ve Pazartesi başlangıçlı (AB/TR) varyantlar üretin.',
        'Toprak tonları ve Klasik Siyah-Beyaz edisyonlarını oluşturun.',
        'İki formatı birleştirip 4. ilanı mağazanızda yayınlayın.',
      ],
      id: [
        'Buka Pembuat Kalender Minimalis 2027.',
        'Buat varian mulai Minggu (AS) dan mulai Senin (Eropa/Asia).',
        'Rancang edisi warna Netral Hangat dan edisi Hitam-Putih Editorial.',
        'Satukan kedua format dalam Listing #4 di toko Anda.',
      ],
    },
    proTip: {
      en: 'Always mention "Sunday + Monday Start Included" right in the first 60 characters of your calendar listing title.',
      tr: 'Takvim başlığının ilk 60 karakterinde "Monday & Sunday Start" bilgisini geçirmek hem ABD hem Avrupa alıcılarını yakalar.',
      id: 'Selalu tulis "Monday & Sunday Start Included" pada 60 karakter awal judul agar menjangkau pembeli AS dan global.',
    },
    action: {
      subdomain: 'tools',
      path: '/minimalist-calendar',
      label: { en: 'Launch 2027 Calendar Studio', tr: '2027 Takvim Aracını Aç', id: 'Buka Studio Kalender 2027' },
    },
    toolSlug: 'minimalist-calendar',
  },
  {
    category: 'creation',
    minutes: 35,
    title: {
      en: 'Build Listing #5: Custom Night Sky Star Map Print',
      tr: '5. Ürününü Üret: Kişiye Özel Yıldız Haritası Posteri',
      id: 'Buat Produk #5: Poster Peta Bintang Langit Malam',
    },
    objective: {
      en: 'Create an accurate celestial night sky poster for a specific date and city with Custom Star Map Poster Creator.',
      tr: 'Yıldız Haritası Poster Oluşturucu ile özel bir tarih ve şehirdeki gökyüzü dizilimini gösteren astronomik hatıra posteri üretin.',
      id: 'Buat poster rasi bintang akurat untuk tanggal dan lokasi spesial menggunakan Pembuat Poster Peta Bintang.',
    },
    whyItMatters: {
      en: 'Star maps consistently command premium digital pricing for births, weddings, engagements, and memorial keepsakes.',
      tr: 'Yıldız haritaları doğum, nişan, evlilik ve özel anma günleri için en yüksek dönüşüm sağlayan hediyelik duvar sanatlarındandır.',
      id: 'Peta bintang merupakan salah satu hadiah seni dinding bernilai premium untuk kelahiran, pertunangan, dan pernikahan.',
    },
    checklist: {
      en: [
        'Open Custom Star Map Poster Creator.',
        'Generate Deep Midnight Navy, Sage Cream, and Charcoal Gold editions.',
        'Add crisp constellation lines + location & timestamp caption.',
        'Publish Listing #5 with occasion tags (engagement gift, newborn keepsake).',
      ],
      tr: [
        'Yıldız Haritası Oluşturucuyu açın.',
        'Gece Laciverti, Adaçayı Krem ve Antrasit Altın renk serilerini hazırlayın.',
        'Takımyıldız çizgileri ve tarih/saat/konum alt bilgisini hizalayın.',
        'Nişan ve yeni doğan hediyesi etiketleriyle 5. ilanı yayınlayın.',
      ],
      id: [
        'Buka Pembuat Poster Peta Bintang Kustom.',
        'Buat variasi warna Biru Malam, Krem Sage, dan Emas Arang.',
        'Tambahkan garis rasi bintang serta teks lokasi dan waktu yang presisi.',
        'Terbitkan Listing #5 dengan tag acara pertunangan dan kelahiran.',
      ],
    },
    proTip: {
      en: 'Create a dedicated square mockup closeup showing the crisp constellation star labels—zoom clarity sells custom prints.',
      tr: 'Mockup görsellerinden birinde takımyıldız detayına yakın kadraj göstererek baskı netliğini alıcıya kanıtlayın.',
      id: 'Sertakan satu gambar closeup yang menonjolkan detail rasi bintang tajam untuk membangun kepercayaan kualitas cetak.',
    },
    action: {
      subdomain: 'tools',
      path: '/starmap-poster',
      label: { en: 'Launch Star Map Studio', tr: 'Yıldız Haritasını Aç', id: 'Buka Studio Peta Bintang' },
    },
    toolSlug: 'starmap-poster',
  },
  {
    category: 'creation',
    minutes: 35,
    title: {
      en: 'Build Listing #6: Custom Album Cover & Tracklist Poster',
      tr: '6. Ürününü Üret: Kişiselleştirilebilir Albüm Kapağı & Şarkı Listesi Posteri',
      id: 'Buat Produk #6: Poster Sampul Album & Daftar Lagu',
    },
    objective: {
      en: 'Use the Album Cover Poster Creator with live tracklist sync to craft a gallery-grade music wall art print.',
      tr: 'Albüm Kapağı Poster Oluşturucu ve canlı parça listesi özelliğiyle müzik severler için galeri kalitesinde duvar posteri oluşturun.',
      id: 'Gunakan Pembuat Poster Sampul Album untuk merancang poster seni dinding musik lengkap dengan daftar lagu otomatis.',
    },
    whyItMatters: {
      en: 'Music wall art is one of the highest-volume digital print niches among students, apartment decorators, and gift buyers.',
      tr: 'Müzik temalı posterler genç yetişkinler ve oda dekorasyonu arayan alıcılar arasında en hacimli dijital ürün kategorilerinden biridir.',
      id: 'Poster musik merupakan kategori cetakan digital dengan volume pencarian terbesar di kalangan mahasiswa dan dekorator kamar.',
    },
    checklist: {
      en: [
        'Launch Album Cover Poster Creator.',
        'Test both Classic Minimalist and bBoxes/Vinyl styles.',
        'Use original public-domain or custom cover photography in preview mockups.',
        'Publish Listing #6 targeting "custom song wall art" and "music lover print".',
      ],
      tr: [
        'Albüm Kapağı Poster Oluşturucuyu başlatın.',
        'Klasik Minimalist ve Vinyl düzenlerini test edin.',
        'Mağaza önizleme görsellerinde telifsiz/özgün kapak görseli kullanın.',
        '"Kişiye özel şarkı posteri" hedefli 6. ilanı yayınlayın.',
      ],
      id: [
        'Buka Pembuat Poster Sampul Album.',
        'Uji tata letak Minimalis Klasik dan Vinyl.',
        'Gunakan foto bebas hak cipta atau sampul kustom asli untuk gambar mockup.',
        'Terbitkan Listing #6 dengan target kata kunci pecinta musik.',
      ],
    },
    proTip: {
      en: 'Market custom couple/wedding "Our Song" prints alongside bedroom music wall sets for higher average order values.',
      tr: 'Çiftlere özel "Bizim Şarkımız" konsepti ile çoklu 3’lü duvar seti sunmak ortalama sipariş tutarını yükseltir.',
      id: 'Tawarkan konsep "Lagu Kita" untuk pasangan dan paket set 3 poster untuk menaikkan nilai rata-rata keranjang belanja.',
    },
    action: {
      subdomain: 'tools',
      path: '/album-poster',
      label: { en: 'Open Album Poster Studio', tr: 'Albüm Posteri Aracını Aç', id: 'Buka Studio Sampul Album' },
    },
    toolSlug: 'album-poster',
  },
  {
    category: 'creation',
    minutes: 35,
    title: {
      en: 'Build Listing #7: Scannable Song Player & Audio Code Print',
      tr: '7. Ürününü Üret: Kişiye Özel Müzik Çalar & Şarkı Kodu Posteri',
      id: 'Buat Produk #7: Poster Pemutar Musik & Kode Lagu Kustom',
    },
    objective: {
      en: 'Compose a modern glassmorphism or minimalist music player art print via Spotify Song Poster Creator.',
      tr: 'Spotify Şarkı Posteri Oluşturucu ile modern cam efektli veya sade tipografik müzik çalar duvar posteri tasarlayın.',
      id: 'Buat poster pemutar musik modern bergaya kaca atau minimalis melalui Pembuat Poster Lagu Spotify.',
    },
    whyItMatters: {
      en: 'Interactive scannable song gifts bridge digital nostalgia with physical framing, making them top sellers for Valentine’s & birthdays.',
      tr: 'Taranabilir şarkı kodlu tasarımlar hem modern dekor hem hediye kategorisinde yıl boyu yüksek dönüşüm sağlar.',
      id: 'Hadiah lagu yang dapat dipindai menggabungkan nostalgia musik dan dekorasi fisik untuk kado ulang tahun.',
    },
    checklist: {
      en: [
        'Launch Spotify Song Poster Creator.',
        'Build a Custom Photo + Song Player gift layout for couples.',
        'Create a clear light-paper and dark-slate variation.',
        'Publish Listing #7 and cross-link Listing #6 in your description.',
      ],
      tr: [
        'Şarkı Posteri Oluşturucuyu başlatın.',
        'Çiftler için özel fotoğraf + şarkı çalar yerleşimi hazırlayın.',
        'Açık kağıt ve koyu antrasit arka plan varyasyonlarını üretin.',
        '7. ilanı yayınlayın ve açıklamasında 6. ilanınıza iç link verin.',
      ],
      id: [
        'Buka Pembuat Poster Lagu Spotify.',
        'Rancang tata letak foto kustom + pemutar musik untuk hadiah pasangan.',
        'Buat variasi latar belakang terang dan gelap.',
        'Terbitkan Listing #7 dan tautkan silang dengan Listing #6 di deskripsi.',
      ],
    },
    proTip: {
      en: 'Mention in your gallery slide 3 how buyers can send their own photo + favorite song timestamp after purchase.',
      tr: '3. galeri görselinde alıcının satın alma sonrası kendi fotoğrafını ve şarkı dakikasını nasıl ileteceğini 3 kolay adımda gösterin.',
      id: 'Tunjukkan di slide ke-3 cara mudah pembeli mengirim foto mereka dan memilih menit lagu favorit setelah checkout.',
    },
    action: {
      subdomain: 'tools',
      path: '/spotify-poster',
      label: { en: 'Open Song Player Studio', tr: 'Şarkı Posteri Aracını Aç', id: 'Buka Studio Pemutar Musik' },
    },
    toolSlug: 'spotify-poster',
  },
  {
    category: 'creation',
    minutes: 35,
    title: {
      en: 'Build Listing #8: Vintage Boarding Pass & Travel Keepsake',
      tr: '8. Ürününü Üret: Kişiselleştirilebilir Uçak Bilet & Biniş Kartı',
      id: 'Buat Produk #8: Boarding Pass & Tiket Liburan Kustom',
    },
    objective: {
      en: 'Create surprise vacation reveal boarding passes using the Flight & Boarding Pass Creator.',
      tr: 'Uçak Bileti & Biniş Kartı Oluşturucu ile sürpriz tatil hediyesi veya balayı duyurusu için biniş kartı tasarlayın.',
      id: 'Buat kartu boarding pass kejutan liburan atau bulan madu menggunakan Pembuat Boarding Pass Penerbangan.',
    },
    whyItMatters: {
      en: 'Gift-reveal boarding passes convert strongly for birthdays, Christmas/holiday reveals, and honeymoon surprises.',
      tr: 'Sürpriz tatil bileti tasarımları doğum günü, yıldönümü ve tatil hediyesi arayanların anında satın aldığı ürünlerdir.',
      id: 'Tiket kejutan liburan sangat laku untuk hadiah ulang tahun, pengumuman bulan madu, dan liburan keluarga.',
    },
    checklist: {
      en: [
        'Launch Flight & Boarding Pass Creator.',
        'Design a Surprise Paris/Tokyo/Bali sample pass + retro airmail edition.',
        'Create a clear "How to Personalize" instruction graphic.',
        'Publish Listing #8 targeting "surprise trip ticket printable".',
      ],
      tr: [
        'Uçak Bileti Oluşturucuyu başlatın.',
        'Sürpriz Tatil ve Retro Havayolu konseptli iki örnek bilet hazırlayın.',
        'Kişiselleştirme adımlarını anlatan kısa bir bilgi görseli ekleyin.',
        '"Sürpriz tatil bileti" aramaları hedefli 8. ilanı yayınlayın.',
      ],
      id: [
        'Buka Pembuat Boarding Pass Penerbangan.',
        'Desain contoh tiket kejutan liburan dan edisi airmail retro.',
        'Buat infografis singkat cara mengirim detail kota & tanggal.',
        'Terbitkan Listing #8 dengan target kata kunci tiket kejutan liburan.',
      ],
    },
    proTip: {
      en: 'Pair Listing #8 with a matching Travel Luggage Tag (built tomorrow) to cross-sell holiday reveal kits.',
      tr: 'Bu bileti yarın oluşturacağınız Valiz Etiketi ile eşleştirerek tatil sürprizi paketine dönüştürün.',
      id: 'Pasangkan Listing #8 dengan Tag Bagasi Perjalanan (dibuat besok) untuk menjual paket kejutan liburan.',
    },
    action: {
      subdomain: 'tools',
      path: '/flight-ticket',
      label: { en: 'Open Flight Pass Studio', tr: 'Uçak Bileti Aracını Aç', id: 'Buka Studio Boarding Pass' },
    },
    toolSlug: 'flight-ticket',
  },
  {
    category: 'seo',
    minutes: 30,
    title: {
      en: 'Week-2 SEO & Listing Audit: Fix Weak Titles and Tags Early',
      tr: '2. Hafta SEO Denetimi: İlk 8 İlanın Başlık ve Etiketlerini Güçlendir',
      id: 'Audit SEO Minggu-2: Perkuat Judul & Tag 8 Listing Pertama',
    },
    objective: {
      en: 'Review your first 8 listings inside your marketplace stats, sharpen opening 40-character keyword hooks, and eliminate duplicate tags.',
      tr: 'İlk 8 ilanınızın ilk 40 karakterlik başlık kancalarını güçlendirin; tekrarlanan tek kelimelik etiketleri çok kelimeli uzun kuyruklarla değiştirin.',
      id: 'Tinjau 8 listing awal Anda, pertajam 40 karakter pertama judul, dan ganti tag tunggal duplikat dengan frasa panjang.',
    },
    whyItMatters: {
      en: 'Fixing SEO patterns at 8 listings prevents copying weak habits across your next 90 products.',
      tr: 'Henüz 8 ilandayken SEO şablonunu oturtmak, sonraki 90 ürünü çok daha yüksek görünürlükle yayına almanızı sağlar.',
      id: 'Memperbaiki pola SEO saat baru memiliki 8 produk mencegah pengulangan kesalahan di 90 produk berikutnya.',
    },
    checklist: {
      en: [
        'Inspect all 8 titles: put Buyer Intent + Gift Occasion in the first 40 characters.',
        'Replace broad 1-word tags ("poster", "gift") with specific 2–3 word phrases.',
        'Verify every listing has 5–10 rich gallery images (cover + zoom + size chart + steps).',
        'Log notes in your Dashboard on which style feels cleanest.',
      ],
      tr: [
        '8 başlığın ilk 40 karakterini kontrol edin: Ürün Tipi + Hediye Amacı en başta olsun.',
        'Tek kelimelik ("poster", "gift") zayıf etiketleri 2-3 kelimelik öbeklerle değiştirin.',
        'Her ilanda en az 5-8 galeri görseli (kapak, detay, boyut tablosu, teslimat) olsun.',
        'En iyi duran mockup tarzınızı panel notlarınıza kaydedin.',
      ],
      id: [
        'Cek 8 judul awal: pastikan tipe produk & momen hadiah ada di 40 karakter pertama.',
        'Ganti tag 1 kata yang terlalu umum menjadi frasa pencarian 2–3 kata.',
        'Pastikan setiap listing memuat 5–8 gambar galeri lengkap (sampul, detail, ukuran).',
        'Catat gaya mockup terbaik di catatan harian dasbor Anda.',
      ],
    },
    proTip: {
      en: 'Never stuff synonyms in tags when Etsy already matches plural/singular stems automatically—use those slots for new occasions.',
      tr: 'Etsy tekil/çoğul eşleştirmeyi otomatik yapar; aynı kelimenin çoğulunu yazarak etiket hakkı yakmak yerine yeni hediye senaryoları ekleyin.',
      id: 'Etsy otomatis mencocokkan bentuk tunggal/jamak—gunakan slot tag untuk variasi acara hadiah yang berbeda.',
    },
    action: {
      subdomain: 'root',
      path: '/account',
      label: { en: 'Review Store Tracker', tr: 'Mağaza Takibini Aç', id: 'Tinjau Pelacak Toko' },
    },
  },
  {
    category: 'creation',
    minutes: 35,
    title: {
      en: 'Build Listing #9: Pet Passport Adventure Postcard',
      tr: '9. Ürününü Üret: Evcil Hayvan Pasaportu & Seyahat Kartpostalı',
      id: 'Buat Produk #9: Kartu Pos Paspor Hewan Peliharaan',
    },
    objective: {
      en: 'Use the Pet Passport Postcard Creator to launch a charming pet portrait postcard gift for dog and cat parents.',
      tr: 'Evcil Hayvan Pasaport Oluşturucu ile kedi ve köpek sahipleri için dünya şehirleri temalı sevimli hatıra kartpostalı üretin.',
      id: 'Gunakan Pembuat Kartu Pos Paspor Hewan untuk merilis produk hadiah unik bagi pemilik anjing dan kucing.',
    },
    whyItMatters: {
      en: 'Pet owners represent one of the most loyal, price-insensitive gift demographics on Etsy.',
      tr: 'Evcil hayvan sahipleri, duygusal bağ nedeniyle dönüşüm oranı en yüksek ve iade oranı en düşük alıcı kitlesidir.',
      id: 'Pemilik hewan peliharaan adalah segmen pembeli hadiah paling loyal dengan tingkat konversi sangat tinggi di Etsy.',
    },
    checklist: {
      en: [
        'Launch Pet Passport Postcard Creator.',
        'Compose sample postcards across Paris, Kyoto, and New York stamps.',
        'Highlight "Turn your pet photo into a travel keepsake" on thumbnail slide 2.',
        'Publish Listing #9 in a new "Pet Gifts" shop section.',
      ],
      tr: [
        'Evcil Hayvan Pasaport Oluşturucuyu başlatın.',
        'Paris, Tokyo ve New York damgalı örnek kedi/köpek kartpostalları oluşturun.',
        '2. görselde "Evcil dostunuzun fotoğrafını seyahat anısına dönüştürün" mesajını vurgulayın.',
        'Mağazanızda "Pet Gifts" bölümü açıp 9. ilanı yayınlayın.',
      ],
      id: [
        'Buka Pembuat Kartu Pos Paspor Hewan.',
        'Buat contoh kartu pos berstempel Paris, Kyoto, dan New York.',
        'Tonjolkan pesan "Ubah foto anabul Anda menjadi kenangan keliling dunia" di slide 2.',
        'Buat kategori baru "Hadiah Hewan" dan terbitkan Listing #9.',
      ],
    },
    proTip: {
      en: 'Showcase a before/after photo corner on slide 2 so buyers instantly grasp how simple photo upload works.',
      tr: '2. galeri görselinde küçük bir "Önce / Sonra" kolajı göstermek alıcının ürünü zihninde canlandırmasını anında sağlar.',
      id: 'Tampilkan sudut perbandingan "Sebelum / Sesudah" di slide ke-2 agar pembeli langsung paham hasil akhirnya.',
    },
    action: {
      subdomain: 'tools',
      path: '/pet-passport',
      label: { en: 'Open Pet Passport Studio', tr: 'Pet Pasaport Aracını Aç', id: 'Buka Studio Paspor Hewan' },
    },
    toolSlug: 'pet-passport',
  },
  {
    category: 'creation',
    minutes: 35,
    title: {
      en: 'Build Listing #10: Exhibition Art Print (MET Museum Archive)',
      tr: '10. Ürününü Üret: MET Müzesi Sergi Sanat Posteri',
      id: 'Buat Produk #10: Poster Pameran Seni Museum MET',
    },
    objective: {
      en: 'Curate an open-access museum masterpiece with exhibition typography using the MET Museum Art Poster Creator.',
      tr: 'MET Müzesi Sanat Posteri Oluşturucu ile açık arşivden seçilmiş klasik bir eseri galeri tipografisiyle modern poster hâline getirin.',
      id: 'Kurasi karya klasik koleksi terbuka dan tata tipografi pameran menggunakan Pembuat Poster Seni Museum MET.',
    },
    whyItMatters: {
      en: 'Public-domain museum exhibition art carries zero copyright risk while fitting luxury minimalist & maximalist interiors.',
      tr: 'Açık erişimli müze koleksiyonları sıfır telif riskiyle lüks galeri duvar sanatı kategorisinde sürekli satar.',
      id: 'Karya seni museum akses terbuka bebas risiko hak cipta dan sangat digemari untuk dekorasi ruang tamu minimalis.',
    },
    checklist: {
      en: [
        'Launch MET Museum Art Poster Creator.',
        'Select 2 cohesive botanical or impressionist open-access artworks.',
        'Apply gallery museum border + crisp serif exhibition title & year.',
        'Publish Listing #10 and organize as a vertical exhibition poster.',
      ],
      tr: [
        'MET Müzesi Sanat Posteri Oluşturucuyu açın.',
        'Açık arşivden uyumlu 2 botanik veya empresyonist tablo seçin.',
        'Müze sergi çerçevesi, sanatçı adı ve tarih tipografisini düzenleyin.',
        '10. ilanı dikey galeri baskısı olarak yayınlayın.',
      ],
      id: [
        'Buka Pembuat Poster Seni Museum MET.',
        'Pilih 2 lukisan botani atau impresionis koleksi terbuka yang serasi.',
        'Terapkan bingkai galeri museum dan tipografi judul pameran yang rapi.',
        'Terbitkan Listing #10 sebagai cetakan pameran vertikal.',
      ],
    },
    proTip: {
      en: 'Sell single prints individually AND bundle 3 matching artworks together at a 25% discount for higher cart value.',
      tr: 'Tekli posterlerin yanında uyumlu 3’lü müze seti ilanı açarak sepet değerini artırın.',
      id: 'Jual cetakan tunggal sekaligus buat paket bundel 3 poster pameran yang serasi untuk mendongkrak nilai pesanan.',
    },
    action: {
      subdomain: 'tools',
      path: '/met-poster',
      label: { en: 'Open MET Art Studio', tr: 'MET Sanat Aracını Aç', id: 'Buka Studio Museum MET' },
    },
    toolSlug: 'met-poster',
  },
  {
    category: 'creation',
    minutes: 35,
    title: {
      en: 'Build Listing #11: Circular Lyric Vinyl Record Poster',
      tr: '11. Ürününü Üret: Kavisli Tipografik Plak (Vinyl) Posteri',
      id: 'Buat Produk #11: Poster Piringan Hitam Vinyl Kustom',
    },
    objective: {
      en: 'Create a custom wedding-song or anniversary vinyl record lyric print inside the Vinyl Record Poster Creator.',
      tr: 'Plak Poster Oluşturucu ile ilk dans şarkısı veya yıl dönümü sözlerini içeren dairesel tipografili plak posteri üretin.',
      id: 'Buat cetakan lirik piringan hitam vinyl untuk lagu pernikahan pertama memakai Pembuat Poster Vinyl.',
    },
    whyItMatters: {
      en: 'First-year paper anniversary gifts ("1st Anniversary Paper Gift") turn vinyl song lyric prints into year-round bestsellers.',
      tr: '"1. Yıl Kağıt Yıldönümü Hediyesi" aramaları plak söz posterlerini yılın her günü satan klasik bir kategoriye dönüştürür.',
      id: 'Pencarian hadiah ulang tahun pernikahan pertama ("paper anniversary gift") menjadikan poster lirik vinyl produk laris sepanjang tahun.',
    },
    checklist: {
      en: [
        'Launch Vinyl Record Poster Creator.',
        'Style one warm cream linen background and one deep charcoal matte sleeve.',
        'Test spiral circular text readability on both desktop and mobile zoom.',
        'Publish Listing #11 targeting 1st anniversary and wedding song buyers.',
      ],
      tr: [
        'Plak (Vinyl) Poster Oluşturucuyu başlatın.',
        'Sıcak krem keten ve mat kömür arka planlı iki varyant hazırlayın.',
        'Dairesel yazı okunurluğunu mobil önizlemede test edin.',
        '1. yıl dönümü ve düğün şarkısı anahtar kelimeleriyle 11. ilanı yayınlayın.',
      ],
      id: [
        'Buka Pembuat Poster Piringan Hitam Vinyl.',
        'Buat variasi latar krem hangat dan hitam arang matte.',
        'Periksa keterbacaan teks spiral melingkar pada tampilan ponsel.',
        'Terbitkan Listing #11 dengan target pembeli hadiah ulang tahun pernikahan.',
      ],
    },
    proTip: {
      en: 'Use the keyword "First Dance Song Print" alongside "Paper Anniversary Gift" in your title & tags.',
      tr: 'Başlık ve etiketlerde "First Dance Song Print" ve "Paper Anniversary Gift" ikilisini birlikte kullanın.',
      id: 'Gabungkan kata kunci "First Dance Song Print" dan "Paper Anniversary Gift" pada judul dan tag Anda.',
    },
    action: {
      subdomain: 'tools',
      path: '/vinyl-poster',
      label: { en: 'Launch Vinyl Studio', tr: 'Plak Aracını Aç', id: 'Buka Studio Vinyl' },
    },
    toolSlug: 'vinyl-poster',
  },
  {
    category: 'creation',
    minutes: 35,
    title: {
      en: 'Build Listing #12: Personalized Soundwave Voice Note Print',
      tr: '12. Ürününü Üret: Kişiselleştirilebilir Ses Dalgası Posteri',
      id: 'Buat Produk #12: Poster Seni Gelombang Suara Kustom',
    },
    objective: {
      en: 'Turn a heartbeat, wedding vow, or song wave into minimalist wall art with an optional QR link via Soundwave Art Creator.',
      tr: 'Ses Dalgası Poster Oluşturucu ile düğün yemini, kalp atışı veya özel ses kaydını QR bağlantılı sanat eserine dönüştürün.',
      id: 'Ubah rekaman suara, ikrar pernikahan, atau detak jantung menjadi seni gelombang suara bertautan QR melalui Studio Gelombang Suara.',
    },
    whyItMatters: {
      en: 'QR-enabled voice prints offer interactive emotional impact that buyers happily pay higher personalized digital fees for.',
      tr: 'QR kodla dinlenebilen ses dalgası posterleri benzersiz duygusal değer sunarak fiyat rekabetinden sıyrılmanızı sağlar.',
      id: 'Seni gelombang suara bertautan QR menawarkan pengalaman emosional interaktif dengan nilai jual lebih tinggi.',
    },
    checklist: {
      en: [
        'Launch Soundwave Art Poster Creator.',
        'Generate 3 waveform styles (Minimal Bars, Smooth Echo, Gold Foil Gradient).',
        'Add clean QR instruction preview on mockup slide 3.',
        'Publish Listing #12 targeting sentimental voice & anniversary gifts.',
      ],
      tr: [
        'Ses Dalgası Poster Oluşturucuyu başlatın.',
        '3 farklı dalga stili oluşturun (Minimal Çubuk, Yumuşak Eko, Altın Geçiş).',
        '3. görselde QR kodun nasıl çalıştığını sade bir ikonla gösterin.',
        'Duygusal hediye hedefli 12. ilanı yayınlayın.',
      ],
      id: [
        'Buka Pembuat Poster Seni Gelombang Suara.',
        'Buat 3 gaya gelombang (Batang Minimal, Gema Halus, Gradien Emas).',
        'Jelaskan fungsi pemindaian kode QR di slide mockup ke-3.',
        'Terbitkan Listing #12 dengan target hadiah suara sentimental.',
      ],
    },
    proTip: {
      en: 'Offer 3 colorways (Black on Cream, Gold on Navy, Sage on White) right inside your first preview image.',
      tr: 'İlk görsel köşesinde 3 renk seçeneğini küçük renk daireleriyle göstermek varyasyon tıklamasını artırır.',
      id: 'Tampilkan 3 pilihan warna langsung di sudut gambar utama untuk menarik klik pembeli.',
    },
    action: {
      subdomain: 'tools',
      path: '/soundwave-poster',
      label: { en: 'Open Soundwave Studio', tr: 'Ses Dalgası Aracını Aç', id: 'Buka Studio Gelombang Suara' },
    },
    toolSlug: 'soundwave-poster',
  },
  {
    category: 'creation',
    minutes: 35,
    title: {
      en: 'Build Listing #13: Dictionary Definition & Minimalist Quote Art',
      tr: '13. Ürününü Üret: Sözlük Tanımı & Tipografi Posteri',
      id: 'Buat Produk #13: Poster Definisi Kamus & Tipografi',
    },
    objective: {
      en: 'Craft a clean monochrome dictionary definition print (e.g., Family, Home, Coffee, Sister) using Dictionary & Typography Creator.',
      tr: 'Sözlük & Tipografi Oluşturucu ile ev, aile, dostluk veya meslek temalı modern tek renk sözlük tanımı posteri hazırlayın.',
      id: 'Buat cetakan definisi kamus monokrom yang bersih (misal: Family, Home, Coffee) memakai Studio Tipografi & Kamus.',
    },
    whyItMatters: {
      en: 'Typography posters require minimal customization overhead, scale rapidly across family/profession keywords, and deliver instantly.',
      tr: 'Tipografi posterleri anında indirme (Instant Download) olarak teslim edildiği için ek işlem süresi gerektirmeden pasif gelir üretir.',
      id: 'Poster tipografi dapat dikirim secara instan tanpa revisi manual, menjadikannya produk pendapatan pasif murni.',
    },
    checklist: {
      en: [
        'Launch Dictionary & Typography Poster Creator.',
        'Create a Family / Home / Mom definition series with phonetic transcription.',
        'Export in 5 aspect ratios so buyers never need to crop.',
        'Publish Listing #13 as an Instant Download print.',
      ],
      tr: [
        'Sözlük & Tipografi Oluşturucuyu açın.',
        'Fonetik okunuşlu Aile / Ev / Anne tanımı serisi hazırlayın.',
        'Alıcının kırpma yapmaması için 5 farklı baskı oranında çıktı alın.',
        '13. ilanı Anında İndirme (Instant Download) olarak yayınlayın.',
      ],
      id: [
        'Buka Pembuat Poster Tipografi & Kamus.',
        'Buat seri definisi Keluarga / Rumah lengkap dengan transkripsi fonetik.',
        'Ekspor dalam 5 rasio cetak agar pembeli langsung bisa mencetak.',
        'Terbitkan Listing #13 sebagai unduhan instan.',
      ],
    },
    proTip: {
      en: 'Set Instant Download prints cleanly priced for impulse adds—pairs well with Etsy storewide "Buy 2 Get 1 Free" coupons.',
      tr: 'Anında indirme tipografi ürünlerini "3 Al 2 Öde" mağaza kuponunuzla birleştirerek sepet adedini katlayın.',
      id: 'Gabungkan produk unduhan instan ini dengan promo toko "Beli 2 Gratis 1" untuk meningkatkan jumlah item per pesanan.',
    },
    action: {
      subdomain: 'tools',
      path: '/typography-poster',
      label: { en: 'Open Typography Studio', tr: 'Tipografi Aracını Aç', id: 'Buka Studio Tipografi' },
    },
    toolSlug: 'typography-poster',
  },
  {
    category: 'creation',
    minutes: 35,
    title: {
      en: 'Build Listing #14: Top 100 Movies Interactive Checklist Poster',
      tr: '14. Ürününü Üret: En İyi 100 Film Etkileşimli Liste Posteri',
      id: 'Buat Produk #14: Poster Daftar Top 100 Film Interaktif',
    },
    objective: {
      en: 'Compose a curated Top 100 Classics or Couples Date-Night Movie Checklist poster via Top 100 Movies Poster Creator.',
      tr: 'En İyi 100 Film Poster Oluşturucu ile sinema tutkunları veya çiftler için 100 filmlik izleme listesi posteri üretin.',
      id: 'Buat poster daftar tonton Top 100 Film Klasik atau Kencan Pasangan menggunakan Pembuat Poster Top 100 Film.',
    },
    whyItMatters: {
      en: 'Bucket-list posters generate strong gift appeal and naturally encourage social sharing on buyer walls.',
      tr: 'İzleme/yapılacaklar listesi posterleri hem kendi evini dekore edenlere hem hediye arayanlara yüksek kâr marjıyla hitap eder.',
      id: 'Poster bucket-list sangat populer sebagai hadiah unik sekaligus dekorasi ruang keluarga dan home theater.',
    },
    checklist: {
      en: [
        'Launch Top 100 Movies Poster Creator.',
        'Build a Curated Couples Date-Night Edition or Sci-Fi/Horror Niche Edition.',
        'Include crisp 5-star check boxes and clean grid spacing.',
        'Publish Listing #14 targeting movie lovers & home theater decor.',
      ],
      tr: [
        'En İyi 100 Film Poster Oluşturucuyu başlatın.',
        'Çiftlere Özel Film Gecesi veya Korku/Bilimkurgu temalı bir edisyon seçin.',
        'Yıldızlı işaretleme kutularını ve ızgara düzenini hizalayın.',
        'Sinema odası ve hediye aramaları hedefli 14. ilanı yayınlayın.',
      ],
      id: [
        'Buka Pembuat Poster Top 100 Film.',
        'Pilih edisi Malam Kencan Pasangan atau genre Fiksi Ilmiah/Horor.',
        'Pastikan kotak centang dan tata letak kisi terlihat rapi.',
        'Terbitkan Listing #14 dengan target dekorasi ruang film & hadiah.',
      ],
    },
    proTip: {
      en: 'Include a printable PDF sticker check sheet or highlighter legend as an extra bonus page inside the ZIP.',
      tr: 'Teslimat paketine mini bir "İzleme Puanlama Rehberi" sayfası eklemek müşteri yorumlarını 5 yıldıza taşır.',
      id: 'Tambahkan halaman panduan penilaian film bonus di dalam file agar pembeli memberi ulasan bintang 5.',
    },
    action: {
      subdomain: 'tools',
      path: '/top-100-movies',
      label: { en: 'Open Top 100 Movies Studio', tr: 'Top 100 Film Aracını Aç', id: 'Buka Studio Top 100 Film' },
    },
    toolSlug: 'top-100-movies',
  },
  {
    category: 'creation',
    minutes: 40,
    title: {
      en: 'Build Listing #15: Airbnb & Short-Term Rental Host Welcome Kit',
      tr: '15. Ürününü Üret: Airbnb & Tatil Evi Misafir Karşılama Seti',
      id: 'Buat Produk #15: Paket Tanda Tamu Airbnb & Penginapan',
    },
    objective: {
      en: 'Create a B2B hospitality bundle (WiFi sign, Check-out checklist, House rules) using the Airbnb & Guest House Sign Creator.',
      tr: 'Airbnb Bilgi Posteri Oluşturucu ile ev sahipleri için Wi-Fi, ev kuralları ve çıkış hatırlatma seti hazırlayın.',
      id: 'Buat paket B2B untuk pemilik properti (tanda WiFi, aturan rumah, check-out) melalui Pembuat Tanda Airbnb.',
    },
    whyItMatters: {
      en: 'Airbnb hosts purchase digital bundles as a business expense—meaning higher willingness to pay and repeat orders per property.',
      tr: 'Airbnb ev sahipleri iş gideri olarak satın aldıkları için yüksek fiyat direnci göstermez ve her mülk için yeniden sipariş verirler.',
      id: 'Host penginapan membeli paket template sebagai biaya bisnis, sehingga rela membayar harga bundel lebih tinggi.',
    },
    checklist: {
      en: [
        'Launch Airbnb & Guest House Sign Creator.',
        'Build a cohesive 3-piece bundle: Welcome + WiFi, House Rules, Check-Out.',
        'Style in Warm Boho Neutral & Modern Minimalist Slate editions.',
        'Publish Listing #15 targeting B2B hosts and vacation rental owners.',
      ],
      tr: [
        'Airbnb Bilgi Posteri Oluşturucuyu başlatın.',
        '3’lü uyumlu set üretin: Hoş Geldin + Wi-Fi, Ev Kuralları, Çıkış Kuralları.',
        'Sıcak Boho ve Modern Minimalist temalarda iki seri oluşturun.',
        'Tatil evi sahipleri ve Airbnb B2B aramalarıyla 15. ilanı yayınlayın.',
      ],
      id: [
        'Buka Pembuat Tanda Tamu & Airbnb.',
        'Buat bundel 3 lembar serasi: Selamat Datang + WiFi, Tata Tertib, dan Check-Out.',
        'Desain dalam gaya Boho Netral Hangat dan Slate Minimalis Modern.',
        'Terbitkan Listing #15 menargetkan pemilik penginapan dan vila.',
      ],
    },
    proTip: {
      en: 'B2B templates convert 2x better when the cover mockup says "3-Pack Host Bundle · Editable & Ready to Print".',
      tr: 'Kapak görselinde "3-Pack Host Bundle" ibaresini net göstermek B2B alıcıların tıklama oranını iki katına çıkarır.',
      id: 'Cantumkan label "3-Pack Host Bundle · Ready to Print" pada sampul untuk menggandakan klik dari pemilik properti.',
    },
    action: {
      subdomain: 'tools',
      path: '/airbnb-poster',
      label: { en: 'Open Airbnb Host Studio', tr: 'Airbnb Aracını Aç', id: 'Buka Studio Tanda Airbnb' },
    },
    toolSlug: 'airbnb-poster',
  },
  {
    category: 'creation',
    minutes: 35,
    title: {
      en: 'Build Listing #16: Vintage Newspaper Anniversary Front Page',
      tr: '16. Ürününü Üret: Kişiselleştirilebilir Nostaljik Gazete Manşeti',
      id: 'Buat Produk #16: Halaman Depan Koran Vintage Kustom',
    },
    objective: {
      en: 'Produce a keepsake broadsheet front page for milestone birthdays (30th, 40th, 50th) or weddings using Vintage Newspaper Creator.',
      tr: 'Nostaljik Gazete Manşet Oluşturucu ile 30./40./50. yaş doğum günleri ve düğünler için tarihi manşetli gazete posteri üretin.',
      id: 'Buat halaman depan koran kenangan untuk ulang tahun ke-30/40/50 atau pernikahan menggunakan Pembuat Koran Vintage.',
    },
    whyItMatters: {
      en: 'Milestone birthday newspapers ("Born in 1986" / "Wedding Edition") carry massive viral gift appeal across family events.',
      tr: 'Doğum yılı veya düğün günü manşetli gazeteler aile kutlamaları için en yüksek kârlı kişisel ürünlerden biridir.',
      id: 'Koran edisi ulang tahun atau pernikahan memiliki daya tarik viral tinggi untuk acara keluarga.',
    },
    checklist: {
      en: [
        'Launch Vintage Newspaper Front Page Creator.',
        'Create a "The Wedding Times" edition and a "Milestone Birthday Edition".',
        'Test halftone black-and-white photo filter contrast for crisp printing.',
        'Publish Listing #16 with milestone birthday & wedding keywords.',
      ],
      tr: [
        'Nostaljik Gazete Manşet Oluşturucuyu başlatın.',
        '"The Wedding Times" ve "Doğum Günü Manşeti" edisyonlarını tasarlayın.',
        'Siyah-beyaz tramlı fotoğraf kontrastının baskıda net çıkmasını test edin.',
        'Düğün ve yaş günü anahtar kelimeleriyle 16. ilanı yayınlayın.',
      ],
      id: [
        'Buka Pembuat Halaman Depan Koran Vintage.',
        'Buat edisi "The Wedding Times" dan "Milestone Birthday Edition".',
        'Uji kontras filter foto hitam-putih halftone agar tajam saat dicetak.',
        'Terbitkan Listing #16 dengan tag koran pernikahan dan ulang tahun.',
      ],
    },
    proTip: {
      en: 'Offer both 1-page printable poster format and foldable party-table centerpiece format details in your listing.',
      tr: 'İlan açıklamasında hem çerçevelik poster hem masa üstü gazete baskısı olarak kullanılabileceğini belirtin.',
      id: 'Jelaskan bahwa desain cocok dicetak sebagai poster berbingkai maupun properti dekorasi meja pesta.',
    },
    action: {
      subdomain: 'tools',
      path: '/newspaper-poster',
      label: { en: 'Open Newspaper Studio', tr: 'Gazete Aracını Aç', id: 'Buka Studio Koran Vintage' },
    },
    toolSlug: 'newspaper-poster',
  },
  {
    category: 'creation',
    minutes: 35,
    title: {
      en: 'Build Listing #17: Nostalgic Typewriter Vows & Poetry Print',
      tr: '17. Ürününü Üret: Daktilo Şiir & Evlilik Yemini Posteri',
      id: 'Buat Produk #17: Poster Surat & Ikrar Mesin Tik Vintage',
    },
    objective: {
      en: 'Design an archival typewriter vow or love-letter wall print using Typewriter Poetry & Letter Creator.',
      tr: 'Daktilo Şiir & Mektup Oluşturucu ile evlilik yemini, aşk mektubu veya edebi alıntı içeren otantik duvar baskısı hazırlayın.',
      id: 'Buat cetakan ikrar pernikahan atau surat cinta bergaya mesin tik antik melalui Pembuat Surat Mesin Tik.',
    },
    whyItMatters: {
      en: 'Minimalist typewriter vow prints sell year-round for cotton/paper anniversaries without complex graphical setup.',
      tr: 'Minimalist daktilo baskıları düğün ve yıl dönümü kategorisinde yüksek algılanan değerle sade ve hızlı satılır.',
      id: 'Cetakan ikrar mesin tik minimalis laris sepanjang tahun untuk kado pernikahan dengan gaya klasik tak lekang waktu.',
    },
    checklist: {
      en: [
        'Launch Typewriter Poetry & Letter Creator.',
        'Create one Wedding Vows print and one Song Lyric / Poem print.',
        'Style authentic archival cotton-paper tone and subtle ink texture.',
        'Publish Listing #17 and link your Vinyl / Star Map prints as matching gifts.',
      ],
      tr: [
        'Daktilo Şiir & Mektup Oluşturucuyu açın.',
        'Bir Evlilik Yemini ve bir Şiir/Şarkı Sözü tasarımı oluşturun.',
        'Otantik pamuk kağıt tonu ve daktilo mürekkep dokusunu ayarlayın.',
        '17. ilanı yayınlayın ve Plak/Yıldız Haritası ilanlarınızla ilişkilendirin.',
      ],
      id: [
        'Buka Pembuat Surat & Puisi Mesin Tik.',
        'Buat satu edisi Ikrar Pernikahan dan satu edisi Kutipan Puisi.',
        'Atur warna kertas katun arsip dan tekstur tinta mesin tik yang alami.',
        'Terbitkan Listing #17 dan hubungkan dengan koleksi hadiah pasangan lainnya.',
      ],
    },
    proTip: {
      en: 'Include a tiny deckle-edge or gold-frame room mockup to highlight the literary heirloom aesthetic.',
      tr: 'İnce pirinç/altın çerçeveli aydınlık duvar mockupu daktilo baskının nostaljik havasını öne çıkarır.',
      id: 'Gunakan mockup bingkai tipis emas atau kayu hangat untuk menonjolkan kesan klasik dan berkelas.',
    },
    action: {
      subdomain: 'tools',
      path: '/typewriter-poster',
      label: { en: 'Open Typewriter Studio', tr: 'Daktilo Aracını Aç', id: 'Buka Studio Mesin Tik' },
    },
    toolSlug: 'typewriter-poster',
  },
  {
    category: 'creation',
    minutes: 35,
    title: {
      en: 'Build Listing #18: Patent Blueprint Tech & Hobby Poster',
      tr: '18. Ürününü Üret: Tarihi Patent & Teknik Şema (Blueprint) Posteri',
      id: 'Buat Produk #18: Poster Cetak Biru Paten & Hobi',
    },
    objective: {
      en: 'Use Patent Blueprint Art Creator to launch a 3-piece office/man-cave wall art set (espresso machine, vintage camera, guitar).',
      tr: 'Patent Poster Oluşturucu ile ev-ofis ve hobi odaları için 3’lü klasik patent çizim seti (kahve makinesi, kamera, gitar vb.) oluşturun.',
      id: 'Gunakan Pembuat Poster Paten untuk merilis set 3 poster ruang kerja (mesin kopi, kamera klasik, gitar).',
    },
    whyItMatters: {
      en: 'Blueprint patent sets target the underserved masculine office, coffee-bar, and studio decor buyer market.',
      tr: 'Patent çizimleri ev-ofis, kahve köşesi ve erkek hediyesi kategorilerinde rekabetin daha dengeli olduğu yüksek kârlı bir niştir.',
      id: 'Set paten cetak biru menyasar pasar dekorasi ruang kerja, sudut kopi, dan hadiah pria yang marginnya sangat baik.',
    },
    checklist: {
      en: [
        'Launch Patent Blueprint Art Creator.',
        'Compose matching Blueprint Navy, Chalkboard Black, and Aged Parchment sets.',
        'Group 3 related inventions into one high-AOV downloadable pack.',
        'Publish Listing #18 targeting home office & Father’s Day decor.',
      ],
      tr: [
        'Patent Poster Oluşturucuyu başlatın.',
        'Klasik Blueprint Lacivert, Kara Tahta Siyahı ve Eskitme Parşömen varyasyonlarını üretin.',
        'Birbiriyle uyumlu 3 icat çizimini tek sette toplayın.',
        'Ofis dekoru ve babalar günü hediyesi etiketleriyle 18. ilanı yayınlayın.',
      ],
      id: [
        'Buka Pembuat Poster Cetak Biru Paten.',
        'Buat variasi warna Biru Blueprint, Hitam Papan Tulis, dan Perkamen Antik.',
        'Kelompokkan 3 ilustrasi penemuan senada dalam satu bundel bernilai tinggi.',
        'Terbitkan Listing #18 menargetkan dekorasi kantor rumah dan hadiah hobi.',
      ],
    },
    proTip: {
      en: 'Bundle sets of 3–4 prints let you price 2x higher than single posters with zero extra design time.',
      tr: 'Tekli yerine 3’lü veya 4’lü set hâlinde listelemek tasarım sürenizi artırmadan birim satış fiyatınızı ikiye katlar.',
      id: 'Menjual paket isi 3–4 poster memungkinkan harga 2x lebih tinggi daripada poster satuan tanpa kerja tambahan.',
    },
    action: {
      subdomain: 'tools',
      path: '/patent-poster',
      label: { en: 'Open Patent Blueprint Studio', tr: 'Patent Aracını Aç', id: 'Buka Studio Paten' },
    },
    toolSlug: 'patent-poster',
  },
  {
    category: 'creation',
    minutes: 40,
    title: {
      en: 'Build Listing #19: Niche Digital E-Book / Recipe Guide Product',
      tr: '19. Ürününü Üret: Niş Dijital E-Kitap veya Tarif Rehberi',
      id: 'Buat Produk #19: E-Book Digital atau Buku Resep Niche',
    },
    objective: {
      en: 'Draft, style, and export a 12–16 page digital mini-guide or family recipe e-book via the E-Book & Recipe Book Creator.',
      tr: 'E-Kitap & Tarif Kitabı Oluşturucu ile nişinize uygun 12-16 sayfalık dijital mini rehber veya aile tarif kitabı şablonu hazırlayın.',
      id: 'Susun dan ekspor e-book mini 12–16 halaman atau buku resep keluarga menggunakan Pembuat E-Book & Buku Resep.',
    },
    whyItMatters: {
      en: 'E-books & printable recipe planners diversify your catalog beyond wall art and raise customer lifetime value.',
      tr: 'Dijital rehberler ve tarif kitapları mağazanızı yalnızca poster bağımlılığından çıkarıp yüksek marjlı bilgi ürünü kategorisine taşır.',
      id: 'E-book dan buku resep digital memperluas katalog Anda melampaui seni dinding serta menaikkan nilai transaksi.',
    },
    checklist: {
      en: [
        'Launch E-Book & Recipe Book Creator.',
        'Use the structured wizard to draft a clean table of contents & 5 core spreads.',
        'Design an editorial front cover with cohesive typography.',
        'Publish Listing #19 as an instant PDF digital workbook.',
      ],
      tr: [
        'E-Kitap & Tarif Kitabı Oluşturucuyu başlatın.',
        'İçindekiler ve 5 ana içerik sayfasından oluşan temiz bir taslak oluşturun.',
        'Dergi kalitesinde sade bir kapak tasarlayın.',
        '19. ilanı anında indirilebilir PDF dijital kitapçık olarak yayınlayın.',
      ],
      id: [
        'Buka Pembuat E-Book & Buku Resep.',
        'Susun daftar isi rapi dan 5 halaman isi utama yang bernilai guna.',
        'Desain sampul editorial yang menarik dan mudah dibaca.',
        'Terbitkan Listing #19 sebagai panduan digital PDF siap unduh.',
      ],
    },
    proTip: {
      en: 'Show 4 fanned interior spreads in your listing mockup so buyers can judge layout cleanliness before purchasing.',
      tr: 'Kapak görselinde kapağın yanında 3-4 iç sayfa önizlemesi göstermek dijital kitap dönüşümünü belirgin artırır.',
      id: 'Tampilkan 3–4 pratinjau halaman dalam di samping sampul utama agar pembeli yakin dengan kualitas tata letaknya.',
    },
    action: {
      subdomain: 'tools',
      path: '/ebook-creator',
      label: { en: 'Open E-Book Studio', tr: 'E-Kitap Aracını Aç', id: 'Buka Studio E-Book' },
    },
    toolSlug: 'ebook-creator',
  },
  {
    category: 'creation',
    minutes: 35,
    title: {
      en: 'Build Listing #20: Milestone Celebration & Event Ticket Pack',
      tr: '20. Ürününü Üret: Özel Gün & Kutlama Bileti Paketi',
      id: 'Buat Produk #20: Paket Tiket Acara & Perayaan Spesial',
    },
    objective: {
      en: 'Publish your 20th storefront product using the Special Events & Celebration Ticket Creator (baby shower, graduation, or concert reveal).',
      tr: 'Özel Gün Bileti Oluşturucu ile baby shower, mezuniyet veya doğum günü sürprizi temalı 20. mağaza ürününüzü yayına alın.',
      id: 'Rilis produk ke-20 Anda memakai Pembuat Tiket Acara Spesial untuk acara kelulusan, ulang tahun, atau baby shower.',
    },
    whyItMatters: {
      en: 'Hitting 20 live listings signals active store momentum to marketplace algorithms and gives you real impression data across 5+ niches.',
      tr: '20 aktif ilana ulaşmak pazaryeri algoritmasına ciddi mağaza sinyali gönderir ve 5 farklı nişten gerçek gösterim verisi toplamanızı sağlar.',
      id: 'Mencapai 20 listing aktif mengirim sinyal toko serius ke algoritma dan memberi data impresi nyata lintas niche.',
    },
    checklist: {
      en: [
        'Launch Special Events & Celebration Ticket Creator.',
        'Build a Surprise Concert/Birthday Gift Ticket + Printable Envelope Insert.',
        'Publish Listing #20 to reach your Phase 1 target of 20 active SKUs.',
        'Review your top-viewed listings in Dashboard.',
      ],
      tr: [
        'Özel Gün Bileti Oluşturucuyu başlatın.',
        'Sürpriz Doğum Günü/Konser Hediyesi bileti ile zarf içi kart tasarlayın.',
        '20. ilanı yayınlayarak Faz 1 ürün adedi hedefine ulaşın.',
        'Panelinizden ilk 20 ürünün özet performansını kontrol edin.',
      ],
      id: [
        'Buka Pembuat Tiket Acara Spesial.',
        'Buat tiket kejutan ulang tahun/konser plus kartu amplop cetak.',
        'Terbitkan Listing #20 untuk mencapai target produk Fase 1.',
        'Tinjau performa impresi awal ke-20 listing di dasbor Anda.',
      ],
    },
    proTip: {
      en: 'Celebrate reaching 20 listings! Consistency beats perfection—every published SKU is another fishing hook in search results.',
      tr: '20 ilana ulaştığınız için kendinizi kutlayın! Yayınladığınız her kaliteli ürün arama sonuçlarında yeni bir yakalama kancasıdır.',
      id: 'Selamat telah mencapai 20 listing! Konsistensi selalu mengalahkan perfeksionisme—setiap SKU baru memperluas jangkauan pencarian.',
    },
    action: {
      subdomain: 'tools',
      path: '/special-ticket',
      label: { en: 'Open Celebration Ticket Studio', tr: 'Kutlama Bileti Aracını Aç', id: 'Buka Studio Tiket Acara' },
    },
    toolSlug: 'special-ticket',
  },
  {
    category: 'mockup',
    minutes: 30,
    title: {
      en: 'Visual Consistency Pass: Unify Storefront Aesthetic Across 20 SKUs',
      tr: 'Görsel Bütünlük Turu: İlk 20 Ürünün Mağaza Vitrini Uyumunu Sağla',
      id: 'Penyelarasan Visual: Satukan Estetika Etalase 20 Produk',
    },
    objective: {
      en: 'View your storefront as a first-time buyer: standardize cover framing, brightness, and font badges across your first 20 listings.',
      tr: 'Mağazanızı ilk kez giren bir alıcı gözüyle inceleyin; ilk 20 ilanın kapak aydınlığı, çerçeve açısı ve rozet dilini tekdüze hâle getirin.',
      id: 'Lihat etalase toko Anda dari mata pembeli baru: selaraskan pencahayaan sampul, bingkai, dan tata letak ke-20 listing.',
    },
    whyItMatters: {
      en: 'Cohesive storefronts look like boutique design brands—making shoppers browse 4–6 items instead of bouncing after one click.',
      tr: 'Görsel olarak tutarlı mağazalar butik tasarım markası algısı yaratır; alıcı tek ürüne bakıp çıkmak yerine mağazada 4-6 ürünü gezer.',
      id: 'Etalase yang seragam memancarkan kredibilitas merek butik—membuat pengunjung betah menjelajah banyak produk.',
    },
    checklist: {
      en: [
        'Open your storefront grid on mobile view and scan top 20 thumbnails.',
        'Upgrade any dark, cramped, or low-contrast cover mockup immediately.',
        'Sort listings into clean Shop Sections (Wall Art, Keepsake Tickets, Calendars, Hosts).',
        'Pin your strongest 4 featured items to the top row.',
      ],
      tr: [
        'Mağaza vitrininizi mobilde açıp ilk 20 küçük görseli yan yana inceleyin.',
        'Karanlık, sıkışık veya okunması zor kapak görsellerini hemen yenileyin.',
        'İlanları temiz Mağaza Bölümlerine (Duvar Sanatı, Hatıra Bilet, Takvim vb.) ayırın.',
        'En güçlü 4 tasarımınızı üst sıraya "Featured" olarak sabitleyin.',
      ],
      id: [
        'Buka halaman toko Anda di ponsel dan periksa 20 thumbnail berjajar.',
        'Ganti sampul yang tampak gelap, penuh sesak, atau kurang kontras.',
        'Kelompokkan listing ke kategori etalase yang rapi (Wall Art, Tiket, Kalender).',
        'Sematkan 4 produk terkuat di baris paling atas sebagai Featured.',
      ],
    },
    proTip: {
      en: 'Use no more than 1–2 short badge phrases on cover photos—let the artwork itself breathe.',
      tr: 'Kapak görseli üzerine 1-2 kısa etiket dışında yazı boğmayın; ürünün kendi estetiği nefes alsın.',
      id: 'Batasi teks tambahan pada sampul maksimal 1–2 frasa pendek agar desain produk tetap menonjol.',
    },
    action: {
      subdomain: 'templates',
      path: '/',
      label: { en: 'Refine Mockup Scenes', tr: 'Mockup Kitlerini Aç', id: 'Perbarui Mockup' },
    },
  },
  {
    category: 'seo',
    minutes: 30,
    title: {
      en: 'Configure Cart Abandonment & Favorite Item Coupon Funnel',
      tr: 'Sepet Terk Etme ve Favori Kupon Otomasyonunu Kur',
      id: 'Atur Kupon Otomatis Keranjang & Favorit Pembeli',
    },
    objective: {
      en: 'Set up targeted 10%–15% thank-you, favorite-item, and abandoned-cart coupons to convert window shoppers into first orders.',
      tr: 'Mağazanızdaki beğenen ve sepette bırakan ziyaretçileri ilk siparişe dönüştürmek için %10-%15 indirim otomasyonlarını tanımlayın.',
      id: 'Aktifkan kampanye kupon diskon 10%–15% untuk pembeli yang menyukai item atau meninggalkan keranjang.',
    },
    whyItMatters: {
      en: 'Digital products carry 80%+ margin, so strategic 15% automated coupons convert hesitant browsers without hurting profitability.',
      tr: 'Dijital ürünlerde kâr marjınız %80+ olduğu için otomatik %15 kuponlar kârlılığı bozmadan ilk satışları hızlandırır.',
      id: 'Dengan margin digital 80%+, kupon otomatis 15% sangat efektif menutup penjualan pertama tanpa menggerus laba.',
    },
    checklist: {
      en: [
        'Enable the "Abandoned Cart Offer" (10–15% off) in Sales & Discounts.',
        'Enable the "Recently Favorited Offer" so collectors get a nudge.',
        'Create a "Thank You Repeat Buyer" coupon for post-delivery inserts.',
        'Verify your base listing prices leave plenty of healthy room after coupons + fees.',
      ],
      tr: [
        'Satış ve İndirimler bölümünden "Sepette Bırakılanlar" teklifini açın.',
        'Ürünü favorileyen alıcılar için "Favori Kuponu"nu aktif edin.',
        'Teslimat PDF’ine eklenecek "Tekrar Alım Teşekkür" kuponu oluşturun.',
        'İndirim ve komisyon sonrası birim fiyatlarınızın kârlı kaldığını kontrol edin.',
      ],
      id: [
        'Aktifkan penawaran "Abandoned Cart" (diskon 10–15%) di menu Pemasaran.',
        'Aktifkan penawaran "Recently Favorited" untuk memicu pembelian cepat.',
        'Buat kode kupon "Terima Kasih Pembeli Berulang" untuk disisipkan di file PDF.',
        'Pastikan harga dasar listing tetap sehat setelah dipotong kupon dan biaya.',
      ],
    },
    proTip: {
      en: 'Price slightly above rock-bottom ($5.90–$12.90 for prints, $14–$24 for bundles) so a 15–20% sale still feels premium and profitable.',
      tr: 'Taban fiyat yerine $5.90-$12.90 (tekli) ve $14-$24 (set) bandında konumlanmak kampanyalarda marjınızı korur.',
      id: 'Tetapkan harga yang sehat ($5.90–$12.90 satuan, $14–$24 bundel) agar tetap sangat menguntungkan saat promo.',
    },
    action: {
      subdomain: 'academy',
      path: '/',
      label: { en: 'Pricing & Funnel Lesson', tr: 'Fiyatlama Dersini Aç', id: 'Buka Pelajaran Harga' },
    },
  },
  {
    category: 'creation',
    minutes: 35,
    title: {
      en: 'Build a Matching 3-Piece Wall Art Bundle Set',
      tr: 'Uyumlu 3’lü Duvar Sanatı Seti (Yüksek Sepet Tutarı) Üret',
      id: 'Buat Bundel Set 3 Poster Dinding Senada',
    },
    objective: {
      en: 'Combine 3 complementary designs (Pantone swatch + Typography + Coordinates or Album art) into a high-value Trio Set.',
      tr: 'Pantone Kartela + Tipografi + Koordinat veya Müzik temalarından uyumlu 3 tasarımı birleştirip yüksek fiyatlı 3’lü galeri seti yayınlayın.',
      id: 'Gabungkan 3 desain saling melengkapi (Pantone + Tipografi + Koordinat/Musik) menjadi set trio bernilai tinggi.',
    },
    whyItMatters: {
      en: 'Gallery wall sets allow buyers to finish an entire room in one click while doubling your revenue per transaction.',
      tr: 'Tek tek ürün satmak yerine 3’lü duvar seti sunmak aynı reklam ve aynı tıklamadan 2-3 kat daha fazla ciro üretir.',
      id: 'Set dinding galeri memudahkan pembeli mendekorasi ruangan sekaligus menggandakan pendapatan per transaksi.',
    },
    checklist: {
      en: [
        'Use Color Swatch & Pantone Creator + Typography Creator to match exact HEX tones.',
        'Mock up all 3 frames side-by-side above a clean sofa or desk scene.',
        'Include 5 print sizes for every frame inside clearly labeled folders.',
        'Publish as a "Set of 3 Printable Gallery Wall Prints".',
      ],
      tr: [
        'Pantone Oluşturucu ve Tipografi aracını aynı HEX renk paletiyle eşleştirin.',
        '3 çerçeveyi yan yana sade bir kanepe veya masa üstü sahnesine yerleştirin.',
        'Her çerçeve için 5 baskı boyutunu düzenli klasörlere ayırın.',
        '"Set of 3 Printable Wall Art" başlığıyla yayınlayın.',
      ],
      id: [
        'Samakan kode warna HEX antara Pembuat Poster Pantone dan Tipografi.',
        'Pasang ketiga bingkai berdampingan di mockup atas sofa atau meja kerja.',
        'Rapikan 5 ukuran cetak per desain dalam folder terstruktur.',
        'Terbitkan dengan judul "Set of 3 Printable Gallery Wall Prints".',
      ],
    },
    proTip: {
      en: 'Consistent HEX color palettes across 3 prints look custom-curated by an interior designer—buyers love not having to match frames themselves.',
      tr: 'Aynı renk kodunu paylaşan 3’lü setler iç mimar elinden çıkmış hissi verir; alıcılar renk uydurma zahmetinden kurtulur.',
      id: 'Palet warna HEX yang konsisten di ketiga poster membuat pembeli merasa membeli kurasi desainer interior.',
    },
    action: {
      subdomain: 'tools',
      path: '/pantone-poster',
      label: { en: 'Open Pantone Swatch Studio', tr: 'Pantone Aracını Aç', id: 'Buka Studio Pantone' },
    },
    toolSlug: 'pantone-poster',
  },
  {
    category: 'growth',
    minutes: 30,
    title: {
      en: 'Streamline Custom Order Delivery & Buyer Instructions PDF',
      tr: 'Sipariş Teslimat Şablonunu ve Müşteri Rehber PDF’ini Hazırla',
      id: 'Buat PDF Panduan Pengunduhan & Alur Pesanan Kustom',
    },
    objective: {
      en: 'Build a clean 1-page Welcome & Download Guide PDF covering Canva/link access, recommended print paper weights, and support hours.',
      tr: 'Teslimatlarda gönderilecek kağıt gramajı önerileri, boyut seçimi, destek saatleri ve kupon içeren tek sayfalık teslimat PDF’i oluşturun.',
      id: 'Buat file PDF 1 halaman berisi panduan cetak, jenis kertas yang disarankan, serta kode kupon terima kasih.',
    },
    whyItMatters: {
      en: 'Proactive buyer instructions eliminate 90% of "How do I print this?" messages and turn beginners into repeat 5-star reviewers.',
      tr: 'Net basım talimatı sunmak "Bunu nasıl/hangi kağıda basmalıyım?" sorularını önler ve memnun müşteri yorumlarını artırır.',
      id: 'Instruksi cetak yang jelas memangkas pertanyaan teknis pembeli hingga 90% dan mendorong ulasan bintang 5.',
    },
    checklist: {
      en: [
        'Download or customize the Thank-You Delivery PDF template.',
        'Recommend 200–250gsm matte archival cardstock for home/local printing.',
        'Add your Repeat-Buyer discount code cleanly at the bottom.',
        'Attach this guide to all downloadable listings.',
      ],
      tr: [
        'Şablonlar alanından Teşekkür ve Teslimat PDF taslağını uyarlayın.',
        'Evde veya matbaada baskı için 200-250gr mat kağıt önerisini ekleyin.',
        'Sayfa altına sonraki alışveriş için tekrar alım indirim kodunuzu koyun.',
        'Bu rehberi tüm dijital indirme ilanlarınıza ek dosya olarak bağlayın.',
      ],
      id: [
        'Sesuaikan template PDF Panduan Unduhan & Terima Kasih.',
        'Cantumkan saran kertas matte 200–250gsm untuk hasil cetak terbaik.',
        'Tambahkan kode kupon pesanan berikutnya di bagian bawah halaman.',
        'Lampirkan panduan ini pada seluruh listing unduhan digital Anda.',
      ],
    },
    proTip: {
      en: 'Include a friendly line inviting happy customers to share a photo of their framed print in their review!',
      tr: 'Müşterileri çerçevelenmiş duvar fotoğrafını yorumda paylaşmaya nazikçe davet etmek mağazanıza ücretsiz gerçek kanıt kazandırır.',
      id: 'Ajak pembeli dengan ramah untuk mengunggah foto bingkai terpasang di ulasan agar toko mendapat bukti sosial nyata.',
    },
    action: {
      subdomain: 'templates',
      path: '/',
      label: { en: 'Open Delivery Templates', tr: 'Teslimat Şablonlarını Aç', id: 'Buka Template Pengiriman' },
    },
  },
  {
    category: 'creation',
    minutes: 35,
    title: {
      en: 'Build Milestone Keepsake: Toddler Birthday & Polaroid Collage',
      tr: 'Bebek Yaş Günü veya Polaroid Fotoğraf Kolaj Posteri Üret',
      id: 'Buat Poster Ulang Tahun Anak atau Kolase Polaroid',
    },
    objective: {
      en: 'Expand into family milestone wall prints using either the Toddler Birthday Creator or Polaroid Photo Collage Creator.',
      tr: 'Çocuk Yaş Günü Oluşturucu veya Polaroid Kolaj Oluşturucu ile aile ve doğum günü hediyesi kategorisinde yüksek talep gören bir ürün çıkarın.',
      id: 'Perluas katalog ke hadiah keluarga memakai Pembuat Poster Ulang Tahun Anak atau Kolase Foto Polaroid.',
    },
    whyItMatters: {
      en: 'Family and milestone decor orders trigger organic word-of-mouth referrals at birthday parties and baby showers.',
      tr: 'Yaş günü ve anı kolajları aile kutlamalarında sergilendiği için doğal tavsiye ve tekrar sipariş üretir.',
      id: 'Poster acara keluarga sering dipajang di pesta sehingga mengundang pembeli baru dari kalangan tamu undangan.',
    },
    checklist: {
      en: [
        'Open Toddler Milestone Creator or Polaroid Collage Creator.',
        'Compose a joyful, legible layout with clear whitespace.',
        'Preview both framed table-stand display and wall gallery mockups.',
        'Publish to a dedicated "Family & Milestone Prints" shop section.',
      ],
      tr: [
        'Bebek Yaş Günü veya Polaroid Kolaj Oluşturucuyu başlatın.',
        'Yüksek okunurluğa ve ferah boşluklara sahip neşeli bir düzen oluşturun.',
        'Masa üstü çerçeve ve duvar galerisi mockuplarında test edin.',
        '"Family & Milestones" bölümünde yeni ilanı yayınlayın.',
      ],
      id: [
        'Buka Pembuat Poster Ulang Tahun Anak atau Kolase Polaroid.',
        'Susun tata letak ceria dengan ruang kosong yang bersih dan terbaca.',
        'Tampilkan mockup di atas meja pesta dan di dinding kamar.',
        'Terbitkan ke kategori "Family & Milestones" di toko Anda.',
      ],
    },
    proTip: {
      en: 'For milestone boards, highlight "Ready in 24 Hours — Urgent Birthday Rush Friendly" if you provide custom text turnaround.',
      tr: 'Son dakika doğum günü hediyesi arayanlar için "24 Saat İçinde Hızlı Teslimat" vurgusu dönüşümü belirgin yükseltir.',
      id: 'Tambahkan keterangan "Selesai Cepat 24 Jam" untuk menarik pembeli hadiah ulang tahun mendadak.',
    },
    action: {
      subdomain: 'tools',
      path: '/polaroid-poster',
      label: { en: 'Open Polaroid Collage Studio', tr: 'Polaroid Aracını Aç', id: 'Buka Studio Polaroid' },
    },
    toolSlug: 'polaroid-poster',
  },
  {
    category: 'creation',
    minutes: 35,
    title: {
      en: 'Create Aesthetic Photo Calendar 2027 & Retro Cassette Print',
      tr: 'Fotoğraflı Estetik 2027 Takvimi & Vintage Kaset Posteri Üret',
      id: 'Buat Kalender Foto Estetik 2027 & Poster Kaset Retro',
    },
    objective: {
      en: 'Use the 2027 Aesthetic Photo Calendar Creator and Vintage Cassette Creator to target personalized lifestyle gift buyers.',
      tr: '2027 Fotoğraflı Takvim ve Vintage Kaset Poster araçlarını kullanarak kişiselleştirilebilir yaşam tarzı hediyeleri ekleyin.',
      id: 'Gunakan Studio Kalender Foto 2027 dan Poster Kaset Vintage untuk menjangkau pembeli hadiah gaya hidup personal.',
    },
    whyItMatters: {
      en: 'Photo calendars sell strongly every quarter for family gifts, while 80s/90s cassette mixtape prints tap evergreen retro nostalgia.',
      tr: 'Fotoğraflı takvimler her dönemde aile hediyesi olarak satarken retro kaset posterleri nostalji arayan müzik kitlesini yakalar.',
      id: 'Kalender foto laku sepanjang tahun untuk keluarga, sementara kaset pita retro memikat segmen nostalgia musik.',
    },
    checklist: {
      en: [
        'Create a 12-month Aesthetic Photo Calendar layout with clean snap alignment.',
        'Build a Custom Mixtape Cassette poster in Retro 90s Neon & Warm Cream styles.',
        'Export crisp print samples and generate clean square cover thumbnails.',
        'Publish both items with clear occasion-specific tags.',
      ],
      tr: [
        '2027 Fotoğraflı Takvimde hizalı ve temiz 12 aylık şablon hazırlayın.',
        'Retro Kaset Oluşturucu ile 90’lar ve Krem temalı mixtape posteri çıkarın.',
        'Net baskı örnekleri ve temiz kare kapak görselleri hazırlayın.',
        'Her iki ürünü de hedef odaklı etiketlerle mağazanıza ekleyin.',
      ],
      id: [
        'Buat template Kalender Foto 12 bulan dengan tata letak kisi presisi.',
        'Desain poster Kaset Mixtape gaya Retro 90-an dan Krem Hangat.',
        'Ekspor sampel resolusi tinggi dan siapkan thumbnail persegi yang tajam.',
        'Terbitkan kedua item dengan tag acara yang spesifik.',
      ],
    },
    proTip: {
      en: 'Position the photo calendar as "Custom Family Photo Calendar Gift" for Mother’s Day, Father’s Day, and New Year waves.',
      tr: 'Fotoğraflı takvimi Anneler/Babalar Günü ve Yılbaşı hediyesi aramalarını da kapsayacak etiketlerle konumlandırın.',
      id: 'Posisikan kalender foto sebagai hadiah Hari Ibu, Hari Ayah, dan Tahun Baru dalam tag Anda.',
    },
    action: {
      subdomain: 'tools',
      path: '/aesthetic-calendar',
      label: { en: 'Open Photo Calendar Studio', tr: 'Fotoğraflı Takvimi Aç', id: 'Buka Studio Kalender Foto' },
    },
    toolSlug: 'aesthetic-calendar',
  },
  {
    category: 'growth',
    minutes: 30,
    title: {
      en: 'Month-1 Review, Affiliate Setup & Phase 2 Blueprint',
      tr: '1. Ay Kapanış Değerlendirmesi, Ortaklık Kurulumu ve Faz 2 Planı',
      id: 'Evaluasi Bulan-1, Setup Mitra & Rencana Fase 2',
    },
    objective: {
      en: 'Audit your Month-1 storefront progress (20+ listings live), explore Podsy Pro Partners, and prepare your daily sprint cadence for Phase 2.',
      tr: 'İlk 30 günlük mağaza ilerlemenizi (20+ canlı ilan) gözden geçirin, Podsy Pro Ortaklar sayfasını inceleyin ve Faz 2 hızlanma düzenini kurun.',
      id: 'Evaluasi pencapaian 30 hari pertama (20+ listing aktif), jelajahi halaman Mitra Podsy Pro, dan siapkan ritme Fase 2.',
    },
    whyItMatters: {
      en: 'Storefronts that survive the first 30 days with 20+ quality listings cross the hardest drop-off hurdle in e-commerce.',
      tr: 'İlk 30 günü 20+ kaliteli ürünle tamamlayan mağazalar, dijital ticaretteki en büyük bırakma eşiğini aşmış demektir.',
      id: 'Toko yang menyelesaikan 30 hari pertama dengan 20+ listing berkualitas telah melewati rintangan tersulit dalam e-commerce.',
    },
    checklist: {
      en: [
        'Verify at least 20 active SEO-optimized listings in your storefront.',
        'Note your top 3 highest-impression items inside your Dashboard store notes.',
        'Review Podsy Pro Partner tools and print-on-demand expansion resources.',
        'Commit to publishing 1–2 focused listings per day through Day 90.',
      ],
      tr: [
        'Mağazanızda en az 20 aktif SEO uyumlu ilanın yayında olduğunu doğrulayın.',
        'En çok görüntülenme alan ilk 3 ürününüzü mağaza notlarınıza kaydedin.',
        'Podsy Pro Ortaklar sayfasındaki baskı ve büyüme araçlarını inceleyin.',
        '90. güne kadar günde 1-2 odaklı ürün ekleme ritmini planlayın.',
      ],
      id: [
        'Pastikan minimal 20 listing ber-SEO aktif di etalase toko Anda.',
        'Catat 3 produk dengan impresi tertinggi di catatan toko dasbor.',
        'Jelajahi sumber daya pertumbuhan di halaman Mitra Podsy Pro.',
        'Tetapkan ritme rutin menerbitkan 1–2 produk terarah per hari hingga Hari 90.',
      ],
    },
    proTip: {
      en: 'Winning stores repeat variations of what already gets clicks—double down on the top 2 styles from Month 1 during Phase 2.',
      tr: 'Kazanan mağazalar sıfırdan icat çıkarmak yerine ilk ayda en çok tıklanan 2 tasarım dilinin yeni varyasyonlarını çoğaltır.',
      id: 'Toko pemenang menggandakan variasi dari 2 gaya desain yang sudah mendapat klik terbanyak di bulan pertama.',
    },
    action: {
      subdomain: 'partners',
      path: '/',
      label: { en: 'Explore Podsy Pro Partners', tr: 'Ortaklar Sayfasını Aç', id: 'Buka Halaman Mitra' },
    },
  },
];

// ============================================================================
// Structured Multi-Niche & Tool Rotation Matrix for Days 31 -> 365
// ============================================================================
interface StudioSlot {
  slug: string;
  toolName: TrilingualText;
  niches: {
    en: string;
    tr: string;
    id: string;
    buyerHook: TrilingualText;
  }[];
}

const STUDIO_MATRIX: StudioSlot[] = [
  {
    slug: 'movie-ticket',
    toolName: { en: 'Movie Ticket Studio', tr: 'Sinema Bileti Stüdyosu', id: 'Studio Tiket Bioskop' },
    niches: [
      {
        en: 'First Date Anniversary Keepsake',
        tr: 'İlk Buluşma Yıl Dönümü Hatırası',
        id: 'Kenangan Kencan Pertama',
        buyerHook: {
          en: 'Couples celebrating milestones & paper anniversaries',
          tr: 'Özel tarihlerini ölümsüzleştirmek isteyen çiftler',
          id: 'Pasangan yang merayakan hari jadi spesial',
        },
      },
      {
        en: 'Surprise Cinema Night Gift Reveal',
        tr: 'Sürpriz Sinema Gecesi Hediyesi',
        id: 'Kejutan Malam Nonton Bioskop',
        buyerHook: {
          en: 'Last-minute printable birthday & date gift buyers',
          tr: 'Hızlı yazdırılabilir doğum günü ve buluşma hediyesi arayanlar',
          id: 'Pembeli hadiah mendadak siap cetak di rumah',
        },
      },
    ],
  },
  {
    slug: 'concert-ticket',
    toolName: { en: 'Concert Pass Studio', tr: 'Konser Bileti Stüdyosu', id: 'Studio Tiket Konser' },
    niches: [
      {
        en: 'Surprise Live Tour Gift Ticket',
        tr: 'Sürpriz Konser Hediyesi Bileti',
        id: 'Tiket Kejutan Hadiah Konser',
        buyerHook: {
          en: 'Fans gifting digital event passes in envelopes',
          tr: 'Dijital bileti fiziksel hatıra zarfında sunmak isteyenler',
          id: 'Pembeli yang ingin memberi hadiah konser dalam amplop fisik',
        },
      },
      {
        en: 'VIP Festival & Jazz Night Keepsake',
        tr: 'VIP Festival ve Caz Gecesi Hatıra Bileti',
        id: 'Kenangan Festival & Malam Jazz VIP',
        buyerHook: {
          en: 'Scrapbookers and live-music collectors',
          tr: 'Anı defteri ve konser koleksiyoncuları',
          id: 'Kolektor kenangan konser dan scrapbook',
        },
      },
    ],
  },
  {
    slug: 'flight-ticket',
    toolName: { en: 'Flight Pass Studio', tr: 'Uçak Bileti Stüdyosu', id: 'Studio Boarding Pass' },
    niches: [
      {
        en: 'Surprise City Break Boarding Pass',
        tr: 'Sürpriz Şehir Tatili Biniş Kartı',
        id: 'Boarding Pass Kejutan Liburan Kota',
        buyerHook: {
          en: 'Partners surprising loved ones with weekend getaways',
          tr: 'Sevgilisine veya ailesine tatil sürprizi hazırlayanlar',
          id: 'Pembeli kejutan liburan untuk pasangan atau orang tua',
        },
      },
      {
        en: 'Honeymoon Reveal Keepsake Pass',
        tr: 'Balayı Sürprizi Biniş Kartı',
        id: 'Tiket Kejutan Bulan Madu',
        buyerHook: {
          en: 'Brides, grooms, and wedding party gift planners',
          tr: 'Gelin-damat ve düğün hediyesi planlayıcıları',
          id: 'Perencana hadiah pernikahan dan bulan madu',
        },
      },
    ],
  },
  {
    slug: 'travel-tag',
    toolName: { en: 'Travel Tag Studio', tr: 'Valiz Etiketi Stüdyosu', id: 'Studio Tag Bagasi' },
    niches: [
      {
        en: 'Retro Destination Luggage Tag Set',
        tr: 'Retro Şehir Kodlu Valiz Etiketi Seti',
        id: 'Set Tag Bagasi Destinasi Retro',
        buyerHook: {
          en: 'Frequent flyers & travel party favor planners',
          tr: 'Sık seyahat edenler ve tatil konseptli etkinlik sahipleri',
          id: 'Pelancong dan penyelenggara acara bertema liburan',
        },
      },
    ],
  },
  {
    slug: 'special-ticket',
    toolName: { en: 'Celebration Ticket Studio', tr: 'Kutlama Bileti Stüdyosu', id: 'Studio Tiket Acara' },
    niches: [
      {
        en: 'Graduation & Baby Shower Keepsake',
        tr: 'Mezuniyet ve Baby Shower Hatıra Kartı',
        id: 'Tiket Kenangan Wisuda & Baby Shower',
        buyerHook: {
          en: 'Family event hosts looking for custom party favors',
          tr: 'Aile kutlamaları için özel konsept davetiye arayanlar',
          id: 'Tuan rumah acara keluarga yang mencari suvenir unik',
        },
      },
    ],
  },
  {
    slug: 'album-poster',
    toolName: { en: 'Album Poster Studio', tr: 'Albüm Posteri Stüdyosu', id: 'Studio Poster Album' },
    niches: [
      {
        en: 'Minimalist Music Gallery Wall Edition',
        tr: 'Minimalist Müzik Galeri Duvar Serisi',
        id: 'Edisi Galeri Dinding Musik Minimalis',
        buyerHook: {
          en: 'Dorm, studio, and modern apartment decorators',
          tr: 'Modern ev, stüdyo ve genç odası dekorasyonu yapanlar',
          id: 'Dekorator apartemen modern dan studio musik',
        },
      },
    ],
  },
  {
    slug: 'spotify-poster',
    toolName: { en: 'Song Player Studio', tr: 'Şarkı Posteri Stüdyosu', id: 'Studio Lagu Spotify' },
    niches: [
      {
        en: 'Custom Couple Photo + Our Song Frame',
        tr: 'Çift Fotoğraflı "Bizim Şarkımız" Posteri',
        id: 'Poster Foto Pasangan + Lagu Spesial',
        buyerHook: {
          en: 'Sentimental anniversary and Valentine buyers',
          tr: 'Sevgililer günü ve yıl dönümü hediyesi arayanlar',
          id: 'Pembeli hadiah romantis hari jadi',
        },
      },
    ],
  },
  {
    slug: 'vinyl-poster',
    toolName: { en: 'Vinyl Poster Studio', tr: 'Plak Posteri Stüdyosu', id: 'Studio Poster Vinyl' },
    niches: [
      {
        en: 'First-Dance Wedding Lyric Vinyl Print',
        tr: 'İlk Dans Şarkısı Plak Söz Posteri',
        id: 'Cetakan Lirik Vinyl Tarian Pertama',
        buyerHook: {
          en: '1st wedding anniversary & newlywed gift shoppers',
          tr: '1. yıl kağıt yıl dönümü hediyesi arayan çiftler',
          id: 'Pembeli kado pernikahan tahun pertama',
        },
      },
    ],
  },
  {
    slug: 'soundwave-poster',
    toolName: { en: 'Soundwave Studio', tr: 'Ses Dalgası Stüdyosu', id: 'Studio Gelombang Suara' },
    niches: [
      {
        en: 'Voice Recording QR Keepsake Print',
        tr: 'Ses Kaydı QR Kodlu Anı Posteri',
        id: 'Cetakan QR Rekaman Suara Bermakna',
        buyerHook: {
          en: 'Family heirloom & baby-first-words keepsake buyers',
          tr: 'Bebeğin ilk sözleri veya özel ses kaydı hediye eden aileler',
          id: 'Keluarga yang mengabadikan suara orang tersayang',
        },
      },
    ],
  },
  {
    slug: 'met-poster',
    toolName: { en: 'MET Museum Studio', tr: 'MET Müzesi Stüdyosu', id: 'Studio Museum MET' },
    niches: [
      {
        en: 'Botanical & Vintage Exhibition Pair',
        tr: 'Botanik ve Klasik Sergi Çift Poster',
        id: 'Pasangan Poster Pameran Botani & Klasik',
        buyerHook: {
          en: 'Living room and hallway art collectors',
          tr: 'Salon ve antre duvarı için zarif klasik sanat arayanlar',
          id: 'Kolektor seni dinding ruang tamu dan lorong',
        },
      },
    ],
  },
  {
    slug: 'receipt-poster',
    toolName: { en: 'Receipt Poster Studio', tr: 'Fiş Posteri Stüdyosu', id: 'Studio Poster Struk' },
    niches: [
      {
        en: 'Pet Rules & Coffee Lover Receipt',
        tr: 'Evcil Hayvan Kuralları & Kahve Fişi',
        id: 'Struk Aturan Hewan & Pecinta Kopi',
        buyerHook: {
          en: 'Kitchen bar and trendy studio gift shoppers',
          tr: 'Mutfak köşesi ve trend esprili hediye arayanlar',
          id: 'Dekorator sudut kopi dapur & hadiah unik',
        },
      },
    ],
  },
  {
    slug: 'typography-poster',
    toolName: { en: 'Typography Studio', tr: 'Tipografi Stüdyosu', id: 'Studio Tipografi' },
    niches: [
      {
        en: 'Home / Kitchen / Office Dictionary Series',
        tr: 'Ev / Mutfak / Ofis Sözlük Tanım Serisi',
        id: 'Seri Definisi Kamus Rumah & Kantor',
        buyerHook: {
          en: 'Housewarming and minimalist workspace buyers',
          tr: 'Yeni ev ve minimalist çalışma masası alıcıları',
          id: 'Pembeli hadiah pindahan rumah dan meja kerja',
        },
      },
    ],
  },
  {
    slug: 'coordinates-poster',
    toolName: { en: 'Coordinates Studio', tr: 'Koordinat Stüdyosu', id: 'Studio Koordinat' },
    niches: [
      {
        en: 'Favorite Travel City / Cabin Coordinates',
        tr: 'Favori Tatil Şehri / Dağ Evi Koordinatı',
        id: 'Koordinat Kota Liburan & Rumah Kebun',
        buyerHook: {
          en: 'Vacation homeowners and travel couples',
          tr: 'Yazlık ev sahipleri ve seyahat sever çiftler',
          id: 'Pemilik vila liburan dan pasangan traveler',
        },
      },
    ],
  },
  {
    slug: 'starmap-poster',
    toolName: { en: 'Star Map Studio', tr: 'Yıldız Haritası Stüdyosu', id: 'Studio Peta Bintang' },
    niches: [
      {
        en: 'Newborn Nursery Celestial Night Sky',
        tr: 'Yeni Doğan Bebek Odası Gökyüzü Haritası',
        id: 'Peta Langit Kelahiran Kamar Bayi',
        buyerHook: {
          en: 'New parents and baby shower gift givers',
          tr: 'Yeni anne-babalar ve bebek odası hediyesi arayanlar',
          id: 'Orang tua baru dan pembeli hadiah kelahiran bayi',
        },
      },
    ],
  },
  {
    slug: 'cassette-poster',
    toolName: { en: 'Cassette Studio', tr: 'Kaset Posteri Stüdyosu', id: 'Studio Poster Kaset' },
    niches: [
      {
        en: '80s/90s Nostalgic Mixtape Playlist Art',
        tr: '80ler/90lar Nostaljik Mixtape Posteri',
        id: 'Poster Mixtape Nostalgia Era 80/90-an',
        buyerHook: {
          en: 'Retro music studio & birthday year gift buyers',
          tr: 'Retro oda dekoru ve doğduğu yıl temalı hediye arayanlar',
          id: 'Pembeli dekorasi retro dan kado tahun kelahiran',
        },
      },
    ],
  },
  {
    slug: 'typewriter-poster',
    toolName: { en: 'Typewriter Studio', tr: 'Daktilo Stüdyosu', id: 'Studio Mesin Tik' },
    niches: [
      {
        en: 'Literary Quote & Love Letter Heirloom',
        tr: 'Edebi Alıntı & Aşk Mektubu Baskısı',
        id: 'Kutipan Sastra & Surat Cinta Klasik',
        buyerHook: {
          en: 'Booklovers and sentimental anniversary buyers',
          tr: 'Kitapseverler ve sade estetik arayan çiftler',
          id: 'Pecinta buku dan hadiah hari jadi bernuansa sastra',
        },
      },
    ],
  },
  {
    slug: 'polaroid-poster',
    toolName: { en: 'Polaroid Studio', tr: 'Polaroid Stüdyosu', id: 'Studio Kolase Polaroid' },
    niches: [
      {
        en: 'Year-in-Review 6-Photo Memory Grid',
        tr: 'Yılın Özeti 6 Fotoğraflı Anı Kolajı',
        id: 'Kolase Kenangan 6 Foto Setahun',
        buyerHook: {
          en: 'Best friend birthday & graduation memory gifts',
          tr: 'Yakın arkadaş doğum günü ve mezuniyet hediyeleri',
          id: 'Hadiah ulang tahun sahabat dan momen kelulusan',
        },
      },
    ],
  },
  {
    slug: 'patent-poster',
    toolName: { en: 'Patent Studio', tr: 'Patent Stüdyosu', id: 'Studio Cetak Biru Paten' },
    niches: [
      {
        en: 'Coffee Bar & Architecture Blueprint Trio',
        tr: 'Kahve Köşesi & Mimari Patent 3’lü Seti',
        id: 'Set Trio Paten Sudut Kopi & Arsitektur',
        buyerHook: {
          en: 'Home office & hobby workshop decorators',
          tr: 'Çalışma odası ve kahve barı düzenleyenler',
          id: 'Dekorator ruang kerja dan bar kopi rumah',
        },
      },
    ],
  },
  {
    slug: 'pantone-poster',
    toolName: { en: 'Pantone Studio', tr: 'Pantone Stüdyosu', id: 'Studio Kartu Warna' },
    niches: [
      {
        en: 'Coastal / Sage / Terracotta Color Trio',
        tr: 'Sahil / Adaçayı / Terracotta Renk Seti',
        id: 'Trio Palet Warna Coastal / Sage / Terracotta',
        buyerHook: {
          en: 'Interior palette shoppers & design studios',
          tr: 'İç mekân renk uyumuna önem veren dekorasyon alıcıları',
          id: 'Pembeli dekorasi berbasis palet warna ruangan',
        },
      },
    ],
  },
  {
    slug: 'newspaper-poster',
    toolName: { en: 'Newspaper Studio', tr: 'Gazete Stüdyosu', id: 'Studio Koran Vintage' },
    niches: [
      {
        en: 'Milestone 30th/40th/50th Birthday Front Page',
        tr: '30/40/50. Yaş Doğum Günü Gazetesi',
        id: 'Koran Ulang Tahun Ke-30/40/50',
        buyerHook: {
          en: 'Party planners & keepsake table centerpieces',
          tr: 'Parti organizatörleri ve doğum günü sürprizi hazırlayanlar',
          id: 'Perencana pesta ulang tahun spesial',
        },
      },
    ],
  },
  {
    slug: 'heart-poster',
    toolName: { en: 'Heart Word Cloud Studio', tr: 'Kalp Kelime Stüdyosu', id: 'Studio Hati Awan Kata' },
    niches: [
      {
        en: 'Spiral Lyrics & Family Names Heart Print',
        tr: 'Aile İsimleri & Şarkı Sözlü Kalp Posteri',
        id: 'Poster Siluet Hati Nama Keluarga & Lirik',
        buyerHook: {
          en: 'Mother’s Day, anniversary, and couple gifts',
          tr: 'Anneler günü ve evlilik yıl dönümü alıcıları',
          id: 'Pembeli hadiah Hari Ibu dan pasangan',
        },
      },
    ],
  },
  {
    slug: 'airbnb-poster',
    toolName: { en: 'Airbnb Host Studio', tr: 'Airbnb Stüdyosu', id: 'Studio Tanda Airbnb' },
    niches: [
      {
        en: 'Cabin / Beach House Hospitality Bundle',
        tr: 'Dağ Evi / Yazlık Konaklama Bilgi Seti',
        id: 'Bundel Panduan Tamu Vila & Penginapan',
        buyerHook: {
          en: 'Superhosts upgrading guest welcome books',
          tr: 'Misafir deneyimini profesyonelleştiren ev sahipleri',
          id: 'Pengelola penginapan yang merapikan buku panduan tamu',
        },
      },
    ],
  },
  {
    slug: 'toddler-poster',
    toolName: { en: 'Milestone Birthday Studio', tr: 'Yaş Günü Stüdyosu', id: 'Studio Poster Balita' },
    niches: [
      {
        en: '1st–5th Birthday Favorites Chalkboard',
        tr: '1-5 Yaş Çocuk Hatıra Panosu',
        id: 'Papan Statistik Ulang Tahun 1–5 Tahun',
        buyerHook: {
          en: 'Parents planning milestone birthday tables',
          tr: 'İlk yaş günü masası hazırlayan ebeveynler',
          id: 'Orang tua yang menyiapkan pesta ulang tahun anak',
        },
      },
    ],
  },
  {
    slug: 'minimalist-calendar',
    toolName: { en: 'Minimalist Calendar Studio', tr: 'Minimalist Takvim Stüdyosu', id: 'Studio Kalender Minimalis' },
    niches: [
      {
        en: 'Q3/Q4 Academic & Desk Planner Suite',
        tr: 'Akademik Yıl & Masaüstü Planlayıcı Seti',
        id: 'Paket Perencana Meja & Akademik',
        buyerHook: {
          en: 'Teachers, students, and minimalist planners',
          tr: 'Öğretmenler, öğrenciler ve planlı çalışanlar',
          id: 'Guru, mahasiswa, dan penggemar perencanaan minimalis',
        },
      },
    ],
  },
  {
    slug: 'top-100-movies',
    toolName: { en: 'Top 100 Movies Studio', tr: 'Top 100 Film Stüdyosu', id: 'Studio Top 100 Film' },
    niches: [
      {
        en: 'Genre Edition Bucket-List Poster',
        tr: 'Tür Bazlı 100 Film İzleme Listesi',
        id: 'Poster Daftar Tonton Genre Spesifik',
        buyerHook: {
          en: 'Cinema fans & cozy movie-night gift buyers',
          tr: 'Sinema odası ve film gecesi hediyesi arayanlar',
          id: 'Penggemar film dan hadiah malam nonton bersama',
        },
      },
    ],
  },
  {
    slug: 'ebook-creator',
    toolName: { en: 'E-Book & Recipe Studio', tr: 'E-Kitap Stüdyosu', id: 'Studio E-Book & Resep' },
    niches: [
      {
        en: 'Printable Kitchen Recipe Binder Template',
        tr: 'Yazdırılabilir Aile Tarif Defteri Seti',
        id: 'Template Buku Resep Keluarga Siap Cetak',
        buyerHook: {
          en: 'Home cooks and bridal kitchen shower gifts',
          tr: 'Yemek tutkunları ve çeyiz/mutfak hediyesi arayanlar',
          id: 'Penghobi masak dan kado pengantin baru',
        },
      },
    ],
  },
  {
    slug: 'pet-passport',
    toolName: { en: 'Pet Passport Studio', tr: 'Pet Pasaport Stüdyosu', id: 'Studio Paspor Hewan' },
    niches: [
      {
        en: 'Seasonal Holiday Pet Adventure Postcard',
        tr: 'Sezonluk Evcil Hayvan Macera Kartpostalı',
        id: 'Kartu Pos Petualangan Hewan Musiman',
        buyerHook: {
          en: 'Dog & cat parents shopping personalized keepsakes',
          tr: 'Kedi-köpek sahipleri için kişiye özel anı hediyesi arayanlar',
          id: 'Pemilik anjing dan kucing pencari hadiah personal',
        },
      },
    ],
  },
  {
    slug: 'aesthetic-calendar',
    toolName: { en: 'Photo Calendar Studio', tr: 'Fotoğraflı Takvim Stüdyosu', id: 'Studio Kalender Foto' },
    niches: [
      {
        en: 'Monthly Family Photo Wall Calendar',
        tr: 'Aylık Aile Fotoğraflı Duvar Takvimi',
        id: 'Kalender Dinding Foto Keluarga Bulanan',
        buyerHook: {
          en: 'Grandparent & seasonal holiday gift shoppers',
          tr: 'Büyükanne-büyükbaba ve yılbaşı hediyesi alıcıları',
          id: 'Pembeli hadiah keluarga untuk akhir tahun & hari spesial',
        },
      },
    ],
  },
];

// Periodic operational cadence across Days 31..365 (every 7th day is an audit/optimization sprint)
function buildPeriodicOperationalDay(day: number, phase: AssistantPhaseMeta, locale: AppLocale): DailyMission {
  const weekNum = Math.ceil(day / 7);
  const slotIndex = (day - 1) % 4; // 0: SEO/CTR audit, 1: Mockup refresh, 2: Bundle & pricing, 3: Store & Milestone review

  if (slotIndex === 0) {
    return {
      day,
      phase,
      category: 'seo',
      categoryLabel: CATEGORY_LABELS.seo[locale],
      estimatedMinutes: 30,
      title: {
        en: `Week ${weekNum} SEO Sprint: Refresh 5 Zero-Click Titles & Tags`,
        tr: `${weekNum}. Hafta SEO Turu: Düşük Tıklamalı 5 İlanın Başlık ve Etiketini Yenile`,
        id: `Sprint SEO Minggu ${weekNum}: Perbarui 5 Judul & Tag Tanpa Klik`,
      }[locale],
      objective: {
        en: 'Inspect your bottom 5 listings by 30-day impressions, test fresher long-tail buyer intent in the opening 40 characters, and rotate stale tags.',
        tr: 'Son 30 günde en az gösterim veya tıklama alan 5 ilanı açın; başlığın ilk 40 karakterine daha net satın alma niyeti taşıyan uzun kuyruklar yazın.',
        id: 'Tinjau 5 listing dengan impresi terendah 30 hari terakhir, perbarui 40 karakter awal judul, dan rotasi tag yang kurang aktif.',
      }[locale],
      whyItMatters: {
        en: 'Systematic weekly pruning shifts impressions away from dead keywords toward terms actual buyers search this season.',
        tr: 'Haftalık düzenli etiket temizliği ölü kelimeleri eleyip mağazanızı o ay gerçek alıcıların aradığı terimlere yönlendirir.',
        id: 'Pembaruan mingguan yang terukur memindahkan visibilitas dari kata kunci mati ke pencarian pembeli aktif.',
      }[locale],
      checklist: {
        en: [
          'Filter shop stats by lowest impressions/clicks over the past 14–30 days.',
          'Swap generic 1-word tags for occasion + recipient + format phrases.',
          'Rewrite opening 40 title characters to read smoothly for humans.',
          'Record updated listings in your daily note so you track rebound.',
        ],
        tr: [
          'Mağaza istatistiklerinden son 14-30 günde en zayıf kalan 5 ilanı belirleyin.',
          'Tek kelimelik genel etiketleri "hediye amacı + alıcı + dijital format" öbekleriyle değiştirin.',
          'Başlığın ilk 40 karakterini insan okuyucuya akıcı ve net olacak şekilde düzenleyin.',
          'Güncellediğiniz 5 ürünü aşağıdaki günlük notunuza kaydedip 14 gün sonra ölçün.',
        ],
        id: [
          'Saring statistik toko untuk menemukan 5 listing dengan klik terendah.',
          'Ganti tag 1 kata umum dengan frasa momen hadiah + penerima + format digital.',
          'Tulis ulang 40 karakter pembuka judul agar jelas dibaca pembeli.',
          'Catat ID listing yang diperbarui agar bisa dipantau dua minggu lagi.',
        ],
      }[locale],
      proTip: {
        en: 'Wait 10–14 days before touching a freshly edited listing again so search indexing has time to settle.',
        tr: 'Düzenlediğiniz ilana algoritmanın yeniden indeksleme yapması için en az 10-14 gün dokunmadan veri bekleyin.',
        id: 'Beri waktu 10–14 hari setelah mengedit listing agar mesin pencari selesai mengindeks perubahan.',
      }[locale],
      actionLabel: {
        en: 'Review Store Tracker',
        tr: 'Mağaza Panelini Aç',
        id: 'Tinjau Pelacak Toko',
      }[locale],
      actionHref: buildUrl({ subdomain: 'root', path: '/account', label: { en: '', tr: '', id: '' } }, locale),
    };
  }

  if (slotIndex === 1) {
    return {
      day,
      phase,
      category: 'mockup',
      categoryLabel: CATEGORY_LABELS.mockup[locale],
      estimatedMinutes: 35,
      title: {
        en: `Week ${weekNum} CTR Upgrade: Replace 4 Weak Thumbnail Covers`,
        tr: `${weekNum}. Hafta Tıklama Turu: 4 Zayıf Kapak Mockup Görselini Yenile`,
        id: `Upgrade CTR Minggu ${weekNum}: Ganti 4 Gambar Sampul Lemah`,
      }[locale],
      objective: {
        en: 'Audit high-impression, low-click listings and swap dark or distant cover images for bright, zoomed-in hero mockups.',
        tr: 'Yüksek gösterim alıp az tıklanan 4 ilanı tespit edin; karanlık veya uzakta kalan kapakları parlak ve yakın kadraj çerçevelerle değiştirin.',
        id: 'Temukan 4 produk ber-impresi tinggi namun minim klik, lalu ganti sampulnya dengan mockup terang berskala besar.',
      }[locale],
      whyItMatters: {
        en: 'Doubling click-through rate from 1% to 2% doubles your traffic without creating a single extra product.',
        tr: 'Tıklama oranını %1’den %2’ye çıkarmak yeni ürün eklemeden aynı gösterimden iki kat ziyaretçi almak demektir.',
        id: 'Menaikkan CTR dari 1% menjadi 2% menggandakan kunjungan toko Anda tanpa menambah satu pun produk baru.',
      }[locale],
      checklist: {
        en: [
          'Spot 4 items with high impressions but low click-through rate.',
          'Increase frame/art scale on slide 1 so typography pops on mobile.',
          'Check that color contrast stands out cleanly next to competing thumbnails.',
          'Upload updated covers and monitor clicks over the next 7 days.',
        ],
        tr: [
          'Çok görüntülenip az tıklanan 4 ürünü listeleyin.',
          '1. görseldeki tasarım/çerçeve boyutunu mobil ekranda öne çıkacak kadar büyütün.',
          'Arama sonuçlarındaki rakiplerin yanında renk kontrastının ayrıştığından emin olun.',
          'Yeni kapakları yükleyip 7 günlük tıklama değişimini takip edin.',
        ],
        id: [
          'Pilih 4 item dengan impresi tinggi tetapi CTR di bawah rata-rata toko.',
          'Perbesar skala bingkai karya pada foto utama agar langsung terbaca di ponsel.',
          'Pastikan warna latar belakang menonjol dibanding pesaing di halaman pencarian.',
          'Unggah sampul baru dan pantau perkembangan klik dalam 7 hari ke depan.',
        ],
      }[locale],
      proTip: {
        en: 'Keep slide 2 identical in style across the whole shop—showing exact aspect ratios and delivery steps builds instant buyer trust.',
        tr: 'Tüm mağazada 2. görseli (boyut ve indirme adımları grafiği) aynı şablonda tutmak alıcı güvenini otomatikleştirir.',
        id: 'Pertahankan slide ke-2 yang konsisten (bagan rasio ukuran & langkah unduh) untuk mempercepat keputusan beli.',
      }[locale],
      actionLabel: {
        en: 'Open Mockup Templates',
        tr: 'Mockup Şablonlarını Aç',
        id: 'Buka Template Mockup',
      }[locale],
      actionHref: buildUrl({ subdomain: 'templates', path: '/', label: { en: '', tr: '', id: '' } }, locale),
    };
  }

  if (slotIndex === 2) {
    return {
      day,
      phase,
      category: 'growth',
      categoryLabel: CATEGORY_LABELS.growth[locale],
      estimatedMinutes: 35,
      title: {
        en: `Week ${weekNum} AOV Booster: Package a High-Margin 3-in-1 Collection`,
        tr: `${weekNum}. Hafta Sepet Büyütme: Yüksek Kârlı 3’lü Koleksiyon Paketi Kur`,
        id: `Dongkrak AOV Minggu ${weekNum}: Paketkan Koleksi 3-in-1 Margin Tinggi`,
      }[locale],
      objective: {
        en: 'Take 3 related winners from your existing catalog, package them into a discounted curated bundle, and cross-link the bundle inside single-item descriptions.',
        tr: 'Mevcut kataloğunuzdan uyumlu 3 tasarımı seçip tek avantajlı paket ilanı oluşturun; tekli ürün açıklamalarından bu sete link verin.',
        id: 'Ambil 3 desain terbaik yang serasi, jadikan satu listing paket hemat, lalu tautkan di deskripsi masing-masing produk satuan.',
      }[locale],
      whyItMatters: {
        en: 'Bundles convert single-print browsers into higher-ticket orders, accelerating progress toward your 1-year milestone.',
        tr: 'Paket ilanlar tek ürün almak üzere gelen ziyaretçiyi daha yüksek sepet tutarına taşıyarak 1 yıllık ciro hedefinizi hızlandırır.',
        id: 'Listing bundel mengubah pembeli satuan menjadi pesanan bernilai lebih tinggi tanpa biaya produksi tambahan.',
      }[locale],
      checklist: {
        en: [
          'Pick 3 matching designs that share an occasion or interior color palette.',
          'Create a crisp side-by-side 3-frame showcase mockup.',
          'Price the bundle ~25% cheaper than buying all 3 individually.',
          'Add the bundle link to the top of all 3 individual listing descriptions.',
        ],
        tr: [
          'Aynı özel günü veya renk paletini paylaşan 3 uyumlu ürününüzü seçin.',
          '3 çerçeveyi yan yana gösteren temiz bir set kapak görseli hazırlayın.',
          'Set fiyatını 3 ürünü tek tek almaya göre ~%25 avantajlı konumlandırın.',
          'Bu set linkini ilgili 3 tekli ürünün açıklamasının üst kısmına ekleyin.',
        ],
        id: [
          'Pilih 3 desain dari katalog yang berbagi tema acara atau palet warna.',
          'Buat mockup gabungan 3 bingkai berdampingan yang rapi.',
          'Pasang harga bundel ~25% lebih hemat dibanding membeli 3 produk terpisah.',
          'Tambahkan tautan bundel di bagian atas deskripsi ke-3 produk satuan.',
        ],
      }[locale],
      proTip: {
        en: 'Name your bundles clearly ("Gallery Wall Set of 3") because buyers filter Etsy specifically for multi-print sets.',
        tr: 'Başlıkta "Gallery Wall Set of 3" ifadesini geçirin; birçok alıcı arama yaparken doğrudan çoklu set arar.',
        id: 'Cantumkan frasa "Gallery Wall Set of 3" di judul karena banyak pembeli khusus mencari paket multi-poster.',
      }[locale],
      actionLabel: {
        en: 'Browse Community & Tips',
        tr: 'Topluluk İpuçlarını Gör',
        id: 'Lihat Tips Komunitas',
      }[locale],
      actionHref: buildUrl({ subdomain: 'community', path: '/', label: { en: '', tr: '', id: '' } }, locale),
    };
  }

  return {
    day,
    phase,
    category: 'compliance',
    categoryLabel: CATEGORY_LABELS.compliance[locale],
    estimatedMinutes: 25,
    title: {
      en: `Day ${day} Milestone Check: Margins, Delivery Speed & Shop Health`,
      tr: `${day}. Gün Durum Kontrolü: Kâr Marjı, Teslimat Hızı ve Mağaza Sağlığı`,
      id: `Cek Pencapaian Hari ${day}: Margin Laba, Kecepatan & Kesehatan Toko`,
    }[locale],
    objective: {
      en: 'Audit your active listing count, verify digital delivery files, clear buyer messages, and lock in next week’s priority niches.',
      tr: 'Aktif ilan sayınızı, dosya indirme bağlantılarını ve müşteri mesaj kutunuzu kontrol edip gelecek haftanın öncelikli nişlerini belirleyin.',
      id: 'Periksa jumlah listing aktif, uji file unduhan digital, balas pesan pembeli, dan kunci fokus niche minggu depan.',
    }[locale],
    whyItMatters: {
      en: 'Fast message response times and zero broken download files keep Star Seller badges within reach.',
      tr: 'Hızlı mesaj yanıtı ve hatasız teslimat dosyaları mağazanızı "Star Seller" rozetine ve üst sıralara taşır.',
      id: 'Respon pesan cepat dan file unduhan tanpa error menjaga performa toko menuju lencana Star Seller.',
    }[locale],
    checklist: {
      en: [
        'Reply to all open buyer personalization notes & inquiries within 12 hours.',
        'Double-check recent listings for copyright/trademark-safe phrasing.',
        'Update your store progress metrics and target in Dashboard -> My Stores.',
        'Confirm your next 6 daily product slots match upcoming seasonal trends (60 days ahead).',
      ],
      tr: [
        'Açık müşteri mesajlarını ve kişiselleştirme taleplerini 12 saat içinde yanıtlayın.',
        'Son yüklenen ilanlarda marka/telif riski taşıyan ifade olmadığını kontrol edin.',
        'Panel -> Mağazalarım üzerinden aktif mağaza hedef ve notlarınızı güncelleyin.',
        'Önümüzdeki 60 günün sezonluk talebine uygun sonraki 6 günlük nişleri seçin.',
      ],
      id: [
        'Balas semua pesan dan permintaan kustomisasi pembeli dalam 12 jam.',
        'Pastikan listing terbaru tetap aman dari kata kunci merek dagang.',
        'Perbarui catatan progres di Dasbor -> Toko Saya.',
        'Cocokkan 6 jadwal produk berikutnya dengan tren musiman 60 hari ke depan.',
      ],
    }[locale],
    proTip: {
      en: 'Etsy seasonal traffic rises 45–60 days before a holiday—publish Mother’s Day, Graduation, Q4, or New Year sets two months early.',
      tr: 'Sezonluk aramalar tatilden 45-60 gün önce başlar; Anneler Günü, Mezuniyet veya Yılbaşı ürünlerini daima 2 ay önceden yükleyin.',
      id: 'Trafik musiman Etsy mulai naik 45–60 hari sebelum hari besar—selalu rilis koleksi musiman 2 bulan lebih awal.',
    }[locale],
    actionLabel: {
      en: 'Open Academy & Guides',
      tr: 'Akademiyi Aç',
      id: 'Buka Akademi',
    }[locale],
    actionHref: buildUrl({ subdomain: 'academy', path: '/', label: { en: '', tr: '', id: '' } }, locale),
  };
}

function buildPhaseCreationMission(day: number, phase: AssistantPhaseMeta, locale: AppLocale): DailyMission {
  const studioIndex = (day * 7 + phase.id * 3) % STUDIO_MATRIX.length;
  const studio = STUDIO_MATRIX[studioIndex];
  const niche = studio.niches[day % studio.niches.length];
  const styleEdition = day % 3;

  const editionMeta: TrilingualText[] = [
    { en: 'Warm Minimalist Cream Edition', tr: 'Sıcak Minimalist Krem Edisyonu', id: 'Edisi Krem Minimalis Hangat' },
    { en: 'Editorial Midnight & Gold Edition', tr: 'Gece Siyahı & Altın Edisyonu', id: 'Edisi Hitam Malam & Emas' },
    { en: 'Modern Pastel & Sage Edition', tr: 'Modern Pastel & Adaçayı Edisyonu', id: 'Edisi Pastel Modern & Sage' },
  ];
  const chosenStyle = editionMeta[styleEdition];

  const categoryCycle: AssistantCategory[] =
    phase.id === 2 ? ['creation', 'creation', 'mockup', 'seo'] :
    phase.id === 3 ? ['seo', 'creation', 'mockup', 'growth'] :
    phase.id === 4 ? ['creation', 'mockup', 'growth', 'creation'] :
    ['growth', 'creation', 'seo', 'mockup'];
  const category = categoryCycle[day % categoryCycle.length];

  const estimatedMinutes = phase.id === 5 ? 40 : 35;

  const titleByPhase: Record<number, TrilingualText> = {
    2: {
      en: `Sprint Day ${day}: Launch "${niche.en}" via ${studio.toolName.en}`,
      tr: `${day}. Gün Üretim: ${studio.toolName.tr} ile "${niche.tr}"`,
      id: `Hari ${day}: Rilis "${niche.id}" di ${studio.toolName.id}`,
    },
    3: {
      en: `Conversion Day ${day}: Optimize & Expand "${niche.en}"`,
      tr: `${day}. Gün Dönüşüm: "${niche.tr}" Varyasyonu & SEO Paketi`,
      id: `Hari ${day}: Optimasi & Variasi "${niche.id}"`,
    },
    4: {
      en: `Seasonal Wave Day ${day}: Giftable "${niche.en}" (${chosenStyle.en})`,
      tr: `${day}. Gün Sezon Dalgası: Hediyelik "${niche.tr}"`,
      id: `Hari ${day}: Koleksi Hadiah "${niche.id}"`,
    },
    5: {
      en: `Scale Day ${day}: High-AOV Suite for "${niche.en}"`,
      tr: `${day}. Gün Ölçekleme: "${niche.tr}" Çoklu Set & Marka Serisi`,
      id: `Hari ${day}: Skala Merek untuk "${niche.id}"`,
    },
  };

  const objectiveByPhase: Record<number, TrilingualText> = {
    2: {
      en: `Generate a fresh ${chosenStyle.en} listing using ${studio.toolName.en}, tailored specifically for ${niche.buyerHook.en.toLowerCase()}.`,
      tr: `${studio.toolName.tr} kullanarak ${niche.tr} nişine ve "${niche.buyerHook.tr}" hedef kitlesine özel ${chosenStyle.tr} tarzında yeni bir ürün yayınlayın.`,
      id: `Buat listing baru bergaya ${chosenStyle.id} lewat ${studio.toolName.id} khusus untuk ${niche.buyerHook.id.toLowerCase()}.`,
    },
    3: {
      en: `Produce an upgraded ${chosenStyle.en} variant of ${niche.en} in ${studio.toolName.en} with sharpened 13-tag SEO and a zoomable size chart slide.`,
      tr: `${studio.toolName.tr} içinde "${niche.tr}" için ${chosenStyle.tr} varyantını üretin; 13 uzun kuyruklu etiket ve net boyut grafiğiyle yayınlayın.`,
      id: `Hasilkan varian ${chosenStyle.id} untuk "${niche.id}" di ${studio.toolName.id} lengkap dengan 13 tag SEO baru dan bagan ukuran cetak.`,
    },
    4: {
      en: `Publish a gift-ready ${chosenStyle.en} print or bundle in ${studio.toolName.en} aimed at upcoming seasonal gift searches 60 days early.`,
      tr: `Sezonluk hediye aramalarını 60 gün önceden yakalamak için ${studio.toolName.tr} ile "${niche.tr}" konseptinde hediyelik edisyon oluşturun.`,
      id: `Terbitkan produk siap hadiah di ${studio.toolName.id} untuk menangkap lonjakan pencarian musiman 60 hari lebih awal.`,
    },
    5: {
      en: `Double down on proven buyer demand: craft a flagship multi-print or gift bundle for ${niche.en} and connect it to your store repeat-buyer funnel.`,
      tr: `Kanıtlanmış alıcı talebine odaklanın: "${niche.tr}" nişinde yüksek sepet tutarlı ana paket çıkarın ve tekrar alım kuponuna bağlayın.`,
      id: `Fokus pada permintaan yang terbukti: buat bundel unggulan untuk "${niche.id}" dan hubungkan dengan kupon pembeli berulang.`,
    },
  };

  const checklist: string[] = {
    en: [
      `Open ${studio.toolName.en} and compose "${niche.en}" in ${chosenStyle.en}.`,
      'Export 300 DPI print files across core aspect ratios (4:5, 3:4, ISO A4/A3).',
      'Create a bright mobile-first hero mockup + 2nd slide size & delivery breakdown.',
      `Write 13 multi-word Etsy tags targeting ${niche.buyerHook.en.toLowerCase()} and publish.`,
    ],
    tr: [
      `${studio.toolName.tr} aracını açıp "${niche.tr}" temasını ${chosenStyle.tr} olarak tasarlayın.`,
      'Temel baskı oranlarında (4:5, 3:4, ISO A4/A3) 300 DPI temiz çıktı alın.',
      'Mobil uyumlu net bir kapak mockupu + 2. görsel olarak boyut/teslimat kartı ekleyin.',
      `"${niche.buyerHook.tr}" aramalarına yönelik 13 çok kelimeli etiket yazıp yayınlayın.`,
    ],
    id: [
      `Buka ${studio.toolName.id} dan rancang "${niche.id}" dalam gaya ${chosenStyle.id}.`,
      'Ekspor file 300 DPI siap cetak untuk rasio utama (4:5, 3:4, ISO A4/A3).',
      'Siapkan mockup utama yang terang untuk layar ponsel plus slide ke-2 panduan ukuran.',
      `Lengkapi 13 tag multi-kata untuk ${niche.buyerHook.id.toLowerCase()} lalu terbitkan.`,
    ],
  }[locale];

  const proTips: TrilingualText[] = [
    {
      en: `Keep your file folders labeled cleanly (e.g., "8x10_Print.pdf", "A3_Print.pdf")—organized ZIP downloads are a top driver of 5-star reviews.`,
      tr: `İndirme klasörlerini net isimlendirin (ör. "A4_Baski.pdf", "8x10_Inc.pdf")—düzenli teslimat dosyaları 5 yıldızlı yorumların baş sebebidir.`,
      id: `Beri nama folder file dengan sangat rapi (misal "A4_Cetak.pdf", "8x10_Inci.pdf") untuk memastikan ulasan bintang 5.`,
    },
    {
      en: 'Cross-link 2 sister listings inside the bottom of your description so buyers discover matching gifts in your own shop.',
      tr: 'Açıklamanın alt kısmına mağazanızdaki uyumlu 2 kardeş ürünün linkini koyarak ziyaretçiyi mağazanızda tutun.',
      id: 'Sematkan tautan ke 2 produk serumpun di akhir deskripsi agar pengunjung berbelanja lebih dari satu item.',
    },
    {
      en: 'Never recycle exact titles across variations—give every new colorway or niche angle a fresh opening 40-character search hook.',
      tr: 'Varyasyonlarda aynı başlığı kopyalamayın; her yeni renk veya hedef kitle açısına farklı bir ilk 40 karakterlik arama kancası verin.',
      id: 'Jangan salin judul yang sama persis antar variasi—beri variasi kata kunci baru pada 40 karakter pembuka.',
    },
  ];

  // Special Day 365 Graduation Day
  if (day === 365) {
    return {
      day: 365,
      phase,
      category: 'growth',
      categoryLabel: CATEGORY_LABELS.growth[locale],
      estimatedMinutes: 45,
      title: {
        en: 'Day 365 Graduation: Full Year Store Review & Participation Certificate',
        tr: '365. Gün Mezuniyeti: 1. Yıl Mağaza Özeti ve Katılım Sertifikası',
        id: 'Hari 365 Kelulusan: Evaluasi 1 Tahun & Sertifikat Partisipasi',
      }[locale],
      objective: {
        en: 'Review your full 365-day store transformation, audit your top 20% evergreen winners, and claim your Podsy Pro Participation Certificate.',
        tr: '365 günlük mağaza dönüşümünüzü gözden geçirin, en çok satan %20 kazanan ürününüzü işaretleyin ve Digital Art House LTD Katılım Sertifikanızı alın.',
        id: 'Tinjau transformasi toko 365 hari penuh Anda, catat 20% produk pemenang teratas, dan klaim Sertifikat Partisipasi Anda.',
      }[locale],
      whyItMatters: {
        en: 'You built a real, scalable digital asset with disciplined daily action over an entire year—now set your Year-2 growth playbook.',
        tr: 'Tam bir yıl boyunca disiplinli günlük adımlarla gerçek ve ölçeklenebilir bir dijital varlık inşa ettiniz—artık 2. yıl büyüme düzenine geçiyorsunuz.',
        id: 'Anda telah membangun aset bisnis digital nyata dengan konsistensi satu tahun penuh—saatnya merencanakan ekspansi tahun kedua.',
      }[locale],
      checklist: {
        en: [
          'Open Dashboard and review your Certificate of Participation status.',
          'List your top 10 highest-performing products and schedule Year-2 spin-offs.',
          'Export a full backup of your storefront graphics, templates, and customer guides.',
          'Share your Day 365 milestone with fellow builders in Podsy Pro Community.',
        ],
        tr: [
          'Panelinizden Katılım Sertifikası durumunuzu kontrol edip sertifikanızı alın.',
          'En iyi performans gösteren ilk 10 ürününüzü işaretleyip 2. yıl varyasyonlarını planlayın.',
          'Tüm mağaza görsellerinizin ve teslimat şablonlarınızın tam yedeğini alın.',
          '365. gün başarınızı Podsy Pro Topluluğundaki diğer kurucularla paylaşın.',
        ],
        id: [
          'Buka Dasbor untuk memeriksa dan mengklaim Sertifikat Partisipasi Anda.',
          'Daftar 10 produk terlaris tahun ini untuk dikembangkan di tahun kedua.',
          'Cadangkan seluruh arsip grafis, template, dan panduan pelanggan toko Anda.',
          'Bagikan pencapaian Hari 365 Anda bersama anggota lain di Komunitas Podsy Pro.',
        ],
      }[locale],
      proTip: {
        en: '80% of Year-2 revenue typically comes from duplicating and refining the top 20% winners you discovered during Days 1–365.',
        tr: '2. yıl gelirinin %80’i genellikle ilk 365 günde keşfettiğiniz en güçlü %20 ürünün yeni edisyonlarından gelir.',
        id: '80% pendapatan tahun kedua biasanya berasal dari pengembangan variasi 20% produk pemenang yang Anda temukan di tahun pertama.',
      }[locale],
      actionLabel: {
        en: 'Open Dashboard & Certificate',
        tr: 'Panel ve Sertifikaya Git',
        id: 'Buka Dasbor & Sertifikat',
      }[locale],
      actionHref: buildUrl({ subdomain: 'root', path: '/account', label: { en: '', tr: '', id: '' } }, locale),
    };
  }

  return {
    day,
    phase,
    category,
    categoryLabel: CATEGORY_LABELS[category][locale],
    estimatedMinutes,
    title: titleByPhase[phase.id][locale],
    objective: objectiveByPhase[phase.id][locale],
    whyItMatters: {
      en: `Consistent daily catalog execution builds topical store authority around ${niche.en.toLowerCase()} while keeping margins above 80%.`,
      tr: `Her gün düzenli niş ürün eklemek, mağazanızın "${niche.tr}" konusundaki algoritmik otoritesini %80+ kâr marjıyla güçlendirir.`,
      id: `Eksekusi katalog harian yang konsisten membangun otoritas topik toko di niche ${niche.id.toLowerCase()} dengan margin di atas 80%.`,
    }[locale],
    checklist,
    proTip: proTips[day % proTips.length][locale],
    actionLabel: {
      en: `Launch ${studio.toolName.en}`,
      tr: `${studio.toolName.tr} Aç`,
      id: `Buka ${studio.toolName.id}`,
    }[locale],
    actionHref: buildUrl({ subdomain: 'tools', path: `/${studio.slug}`, label: { en: '', tr: '', id: '' } }, locale),
    toolSlug: studio.slug,
  };
}

export function getPhaseForDay(day: number): AssistantPhaseMeta {
  const clamped = Math.max(1, Math.min(365, Math.floor(day)));
  return (
    ASSISTANT_PHASES.find((p) => clamped >= p.startDay && clamped <= p.endDay) ||
    ASSISTANT_PHASES[0]
  );
}

export function getDailyMission(day: number, rawLocale?: string | null): DailyMission {
  const locale = normalizeLocale(rawLocale);
  const clamped = Math.max(1, Math.min(365, Math.floor(day)));
  const phase = getPhaseForDay(clamped);

  if (clamped <= DAYS_1_TO_30.length) {
    const bp = DAYS_1_TO_30[clamped - 1];
    return {
      day: clamped,
      phase,
      category: bp.category,
      categoryLabel: CATEGORY_LABELS[bp.category][locale],
      estimatedMinutes: bp.minutes,
      title: bp.title[locale],
      objective: bp.objective[locale],
      whyItMatters: bp.whyItMatters[locale],
      checklist: bp.checklist[locale],
      proTip: bp.proTip[locale],
      actionLabel: bp.action.label[locale],
      actionHref: buildUrl(bp.action, locale),
      toolSlug: bp.toolSlug,
    };
  }

  // Every 7th day (days 35, 42, 49, ... 364) runs a structured operational/SEO/CTR/AOV audit
  if (clamped % 7 === 0 && clamped < 365) {
    return buildPeriodicOperationalDay(clamped, phase, locale);
  }

  return buildPhaseCreationMission(clamped, phase, locale);
}

export function getAllDailyMissions(rawLocale?: string | null): DailyMission[] {
  const locale = normalizeLocale(rawLocale);
  const out: DailyMission[] = [];
  for (let d = 1; d <= 365; d++) {
    out.push(getDailyMission(d, locale));
  }
  return out;
}
