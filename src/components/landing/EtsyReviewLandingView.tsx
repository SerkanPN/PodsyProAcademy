import { Link } from '@/i18n/navigation';
import {
  ArrowRight,
  CalendarCheck2,
  GraduationCap,
  Palette,
  Printer,
} from 'lucide-react';
import { FaqAccordion, ScrollReveal, type FaqItem } from '@/components/LandingInteractive';
import { EtsyConsultationWidget } from '@/components/landing/EtsyConsultationWidget';
import {
  PersonalizationStudiosVisual,
  PodFulfillmentVisual,
  SecurityCardVisual,
  SellerApp365Visual,
  TrainingAdvisoryVisual,
} from '@/components/landing/AnimatedCardVisuals';

interface EtsyReviewLandingViewProps {
  locale: 'en' | 'tr' | 'id';
}

const REVIEW_COPY = {
  en: {
    metaLine: '365-Day Seller App · Personalization Studios · Free Training',
    heroTitle: 'Daily tools, custom design studios, and calm workflows for Etsy sellers.',
    heroSubtitle:
      'Podsy Pro brings together a 365-Day guided seller app, browser-based personalization design studios, upcoming Print-on-Demand fulfillment, and free training with 1-on-1 consultations.',
    primaryCta: 'Request Free Consultation',
    secondaryCta: 'Sign In',
    imageAlt: 'Studio desk with framed botanical art prints and laptop',
    imageCaption: 'Original custom print preparation & daily shop workspace',
    pillarsKicker: 'What’s Inside',
    pillarsTitle: 'Four focused tools for independent Etsy shops',
    pillarsSubtitle:
      'Everything you need to plan your catalog, fulfill custom buyer requests, and grow steadily day by day.',
    pillar1Num: '01. Daily Operations',
    pillar1Title: '365-Day Etsy Seller App',
    pillar1Desc:
      'A structured daily calendar of 20-minute routines covering shop upkeep, listing quality checks, buyer messaging, and seasonal catalog planning.',
    pillar1Foot: 'Daily checklists · Progress tracking · Calm cadence',
    pillar2Num: '02. Custom Design',
    pillar2Title: '28+ Personalization Design Studios',
    pillar2Desc:
      'Interactive browser studios to fulfill made-to-order buyer requests—custom name prints, pet travel keepsakes, minimalist calendars, event stationery, and printable planners in crisp 300 DPI.',
    pillar2Foot: 'Made-to-order edits · 300 DPI PNG & PDF · Ready templates',
    pillar3Num: '03. Upcoming Printing',
    pillar3Title: 'Print-on-Demand (POD) Service — Coming Soon',
    pillar3Desc:
      'Fine-art archival printing and solid-wood framing fulfillment is launching soon, letting physical shops route custom artwork straight to production with live tracking.',
    pillar3Foot: 'Archival matte papers · Wood framing · Studio mock-ups',
    pillar4Num: '04. Free Training & Support',
    pillar4Title: 'Complimentary Seller Training & 1-on-1 Consultation',
    pillar4Desc:
      'Practical starter guides on shop setup, brand safety, clear descriptions, and pricing fundamentals—plus complimentary 1-on-1 consultations with our team.',
    pillar4Foot: 'Free guides · 1-on-1 calls · support@podsy.pro',
    securityKicker: 'Security & Privacy',
    securityTitle: 'Connect your shop safely and keep full control',
    securityCards: [
      {
        title: 'Official Etsy Sign-In',
        body: 'Connect directly through Etsy’s own authorization screen. You can disconnect your shop anytime in your Etsy Shop Manager settings.',
      },
      {
        title: 'Private Workspace',
        body: 'Your shop metrics, orders, drafts, and PodsyPro AI outputs stay private inside your personal workspace.',
      },
      {
        title: 'Always in Your Control',
        body: 'Listings save as drafts first so you review every image, price, and description before publishing live.',
      },
    ],
    faqTitle: 'Frequently Asked Questions',
    faqs: [
      {
        q: 'How do I connect my Etsy shop?',
        a: 'Click Connect Shop inside your dashboard to authorize directly through Etsy’s official login screen. You can revoke access anytime from Etsy Shop Manager → Apps.',
      },
      {
        q: 'Do I need desktop design software for the personalization studios?',
        a: 'No. All 28+ studios run directly in your browser and export crisp 300 DPI PNG and PDF files for names, dates, pet portraits, calendars, and printables.',
      },
      {
        q: 'When will the Print-on-Demand (POD) printing service launch?',
        a: 'Final print and packaging quality checks are underway. You can join early access using the consultation form above to be notified first.',
      },
      {
        q: 'How do I join the free training and consultation?',
        a: 'Submit the form above or email support@podsy.pro and our team will share free starter guides and arrange a 1-on-1 call.',
      },
    ] satisfies FaqItem[],
    trademarkNotice:
      'The term "Etsy" is a trademark of Etsy, Inc. This application uses the Etsy API but is not endorsed or certified by Etsy, Inc.',
  },
  tr: {
    metaLine: '365 Gün Satıcı Uygulaması · Kişiselleştirme Stüdyoları · Ücretsiz Eğitim',
    heroTitle: 'Etsy satıcıları için günlük çalışma uygulaması, kişiselleştirme araçları ve sade iş akışı.',
    heroSubtitle:
      'Podsy Pro; 365 Günlük Satıcı Uygulamasını, tarayıcı içi kişiselleştirme tasarım stüdyolarını, yakında açılacak Print-on-Demand baskı hizmetini ve ücretsiz eğitim & danışmanlık desteğini tek çatı altında sunar.',
    primaryCta: 'Ücretsiz Danışmanlık Talep Et',
    secondaryCta: 'Giriş Yap',
    imageAlt: 'Çerçeveli botanik posterler ve dizüstü bilgisayar bulunan yaratıcı çalışma masası',
    imageCaption: 'Özgün baskı hazırlığı ve günlük mağaza çalışma alanı',
    pillarsKicker: 'Platform İçeriği',
    pillarsTitle: 'Etsy mağazanız için dört temel araç',
    pillarsSubtitle:
      'Ürün kataloğunuzu planlamak, kişiye özel siparişleri hızla hazırlamak ve her gün düzenli ilerlemek için gereken her şey.',
    pillar1Num: '01. Günlük Operasyon',
    pillar1Title: '365 Günlük Etsy Satıcı Uygulaması',
    pillar1Desc:
      'Mağaza bakımı, ürün görseli ve açıklama kontrolleri, müşteri iletişimi ve sezonluk ürün takvimini günlük 20 dakikalık net adımlara bölen rehber uygulama.',
    pillar1Foot: 'Günlük kontrol listeleri · İlerleme takibi · Net plan',
    pillar2Num: '02. Kişiye Özel Tasarım',
    pillar2Title: '28+ Kişiselleştirme ve Tasarım Stüdyosu',
    pillar2Desc:
      'Sipariş notlarına göre tarayıcı içinden hızlıca kişiselleştirilmiş tasarımlar üretin: isimli aile ve evcil hayvan baskıları, minimalist takvimler, davetiyeler ve 300 DPI dijital planlayıcılar.',
    pillar2Foot: 'Siparişe özel düzenleme · 300 DPI PNG & PDF · Hazır şablonlar',
    pillar3Num: '03. Yaklaşan Baskı Hizmeti',
    pillar3Title: 'Print-on-Demand (POD) Baskı Hizmetimiz — Yakında',
    pillar3Desc:
      'Arşiv kalitesinde sanat baskısı ve ahşap çerçeveli kargo hizmetimiz yakında açılıyor. Tasarımlarınızı doğrudan baskıya gönderip kargo sürecini tek panelden takip edebileceksiniz.',
    pillar3Foot: 'Müze kalite kağıt · Masif ahşap çerçeve · Stüdyo mock-up sahneleri',
    pillar4Num: '04. Ücretsiz Eğitim & Destek',
    pillar4Title: 'Ücretsiz Etsy Satıcı Eğitimi ve 1-e-1 Danışmanlık',
    pillar4Desc:
      'Mağaza açılışı, marka güvenliği, doğru ürün açıklamaları ve fiyatlandırma üzerine ücretsiz başlangıç rehberleri ve ekibimizle 1-e-1 danışmanlık görüşmeleri.',
    pillar4Foot: 'Ücretsiz rehberler · 1-e-1 görüşme · support@podsy.pro',
    securityKicker: 'Güvenlik ve Gizlilik',
    securityTitle: 'Mağazanızı güvenle bağlayın, kontrol sizde kalsın',
    securityCards: [
      {
        title: 'Resmi Etsy Girişi',
        body: 'Mağazanızı doğrudan Etsy’nin kendi onay ekranı üzerinden bağlarsınız. İstediğiniz zaman Etsy mağaza ayarlarınızdan bağlantıyı kaldırabilirsiniz.',
      },
      {
        title: 'Size Özel Çalışma Alanı',
        body: 'Mağaza metrikleriniz, siparişleriniz, taslaklarınız ve PodsyPro AI çıktılarınız yalnızca kendi hesabınızda görüntülenir.',
      },
      {
        title: 'Kontrol Her Zaman Sizde',
        body: 'Oluşturduğunuz ilanlar önce taslak olarak kaydedilir; fiyat, görsel ve açıklamaları inceledikten sonra yayına alırsınız.',
      },
    ],
    faqTitle: 'Sık Sorulan Sorular',
    faqs: [
      {
        q: 'Etsy mağazamı nasıl bağlarım?',
        a: 'Panel içindeki Mağaza Bağla butonuna tıklayarak doğrudan Etsy’nin resmi giriş ekranından onay verebilirsiniz. Yetkiyi istediğiniz an Etsy Shop Manager → Apps menüsünden kaldırabilirsiniz.',
      },
      {
        q: 'Tasarım stüdyoları için ek grafik programı gerekir mi?',
        a: 'Hayır. 28+ tasarım stüdyosunun tamamı doğrudan tarayıcıda çalışır ve isim, tarih, evcil hayvan portresi, takvim ve planlayıcılar için 300 DPI PNG/PDF çıktısı verir.',
      },
      {
        q: 'Print-on-Demand (POD) baskı hizmeti ne zaman açılacak?',
        a: 'Baskı ve paketleme kalite testlerimiz tamamlanmak üzere. Yukarıdaki formdan ön kayıt bırakarak açılışta ilk haberdar olanlar arasına katılabilirsiniz.',
      },
      {
        q: 'Ücretsiz eğitim ve danışmanlıktan nasıl yararlanırım?',
        a: 'Yukarıdaki formu doldurabilir veya support@podsy.pro adresine yazarak ücretsiz başlangıç rehberlerini ve 1-e-1 görüşme randevunuzu talep edebilirsiniz.',
      },
    ] satisfies FaqItem[],
    trademarkNotice:
      '"Etsy" kelimesi Etsy, Inc. şirketinin tescilli markasıdır. Bu uygulama Etsy API altyapısını kullanır ancak Etsy, Inc. tarafından onaylanmamış veya sertifikalandırılmamıştır.',
  },
  id: {
    metaLine: 'Aplikasi Penjual 365 Hari · Studio Personalisasi · Edukasi Gratis',
    heroTitle: 'Alat harian, studio desain kustom, dan alur kerja praktis untuk penjual Etsy.',
    heroSubtitle:
      'Podsy Pro menghadirkan Aplikasi Penjual 365 Hari, studio desain personalisasi berbasis browser, layanan cetak Print-on-Demand yang segera hadir, serta edukasi dan konsultasi gratis 1-on-1.',
    primaryCta: 'Ajukan Konsultasi Gratis',
    secondaryCta: 'Masuk',
    imageAlt: 'Meja studio dengan cetakan seni botani berbingkai dan laptop',
    imageCaption: 'Persiapan cetak orisinal & ruang kerja toko harian',
    pillarsKicker: 'Fitur Utama',
    pillarsTitle: 'Empat modul fokus untuk toko Etsy independen',
    pillarsSubtitle:
      'Semua kebutuhan Anda untuk merencanakan katalog, mengerjakan pesanan kustom pembeli, dan bertumbuh konsisten setiap hari.',
    pillar1Num: '01. Operasional Harian',
    pillar1Title: 'Aplikasi Penjual Etsy 365 Hari',
    pillar1Desc:
      'Jadwal harian terstruktur berdurasi 20 menit untuk perawatan toko, audit kualitas listing, komunikasi pembeli, dan perencanaan musiman.',
    pillar1Foot: 'Checklist harian · Pelacakan progres · Ritme konsisten',
    pillar2Num: '02. Desain Personalisasi',
    pillar2Title: '28+ Studio Desain & Personalisasi Produk',
    pillar2Desc:
      'Studio interaktif di browser untuk pesanan kustom pembeli—cetakan nama spesial, kartu hewan peliharaan, kalender minimalis, undangan, dan planner 300 DPI.',
    pillar2Foot: 'Edit pesanan kustom · PNG & PDF 300 DPI · Template siap pakai',
    pillar3Num: '03. Layanan Cetak Mendatang',
    pillar3Title: 'Layanan Print-on-Demand (POD) — Segera Hadir',
    pillar3Desc:
      'Layanan cetak seni berkualitas arsip dan bingkai kayu solid segera diluncurkan agar pesanan cetak kustom langsung terhubung ke produksi.',
    pillar3Foot: 'Kertas matte arsip · Bingkai kayu · Mock-up studio',
    pillar4Num: '04. Edukasi & Dukungan Gratis',
    pillar4Title: 'Pelatihan Penjual & Konsultasi 1-on-1 Gratis',
    pillar4Desc:
      'Panduan awal mengenai persiapan toko, keamanan merek, penulisan deskripsi, dan strategi harga—dilengkapi sesi konsultasi 1-on-1 tanpa biaya.',
    pillar4Foot: 'Panduan gratis · Sesi 1-on-1 · support@podsy.pro',
    securityKicker: 'Keamanan & Privasi',
    securityTitle: 'Koneksi aman dengan kendali penuh di tangan Anda',
    securityCards: [
      {
        title: 'Otorisasi Resmi Etsy',
        body: 'Hubungkan toko langsung lewat layar otorisasi resmi Etsy. Akses dapat dicabut kapan saja dari pengaturan Etsy Shop Manager Anda.',
      },
      {
        title: 'Ruang Kerja Pribadi',
        body: 'Metrik toko, pesanan, draf listing, dan hasil PodsyPro AI tersimpan pribadi di dalam akun Anda.',
      },
      {
        title: 'Kendali Penuh Sebelum Terbit',
        body: 'Setiap listing disimpan sebagai draf terlebih dahulu agar Anda dapat meninjau harga, foto, dan deskripsi sebelum tayang.',
      },
    ],
    faqTitle: 'Pertanyaan Umum',
    faqs: [
      {
        q: 'Bagaimana cara menghubungkan toko Etsy saya?',
        a: 'Klik tombol Hubungkan Toko di dashboard untuk memberikan izin langsung di halaman resmi Etsy. Akses dapat dicabut kapan saja melalui Etsy Shop Manager → Apps.',
      },
      {
        q: 'Apakah perlu software desain berat untuk studio personalisasi?',
        a: 'Tidak. Seluruh 28+ studio berjalan langsung di browser dan menghasilkan file PNG & PDF 300 DPI siap pakai.',
      },
      {
        q: 'Kapan layanan Print-on-Demand (POD) akan dibuka?',
        a: 'Tahap uji kualitas cetak dan kemasan hampir selesai. Daftar akses awal lewat formulir di atas untuk mendapat kabar pertama.',
      },
      {
        q: 'Bagaimana cara mengikuti edukasi dan konsultasi gratis?',
        a: 'Isi formulir konsultasi di atas atau kirim email ke support@podsy.pro untuk mendapatkan panduan gratis dan jadwal sesi 1-on-1.',
      },
    ] satisfies FaqItem[],
    trademarkNotice:
      'Istilah "Etsy" adalah merek dagang Etsy, Inc. Aplikasi ini menggunakan Etsy API tetapi tidak didukung atau disertifikasi oleh Etsy, Inc.',
  },
} as const;

export function EtsyReviewLandingView({ locale }: EtsyReviewLandingViewProps) {
  const c = REVIEW_COPY[locale];

  return (
    <div className="bg-[#F5F5F5] text-[#212121] dark:bg-[#0E0E10] dark:text-[#F5F5F5]">
      {/* 1. Editorial Hero Section */}
      <section className="border-b border-neutral-200 bg-white dark:border-white/10 dark:bg-[#111114]">
        <div className="mx-auto grid max-w-7xl gap-10 px-4 py-14 sm:px-6 lg:grid-cols-12 lg:items-stretch lg:gap-12 lg:px-8 lg:py-20">
          <div className="flex flex-col justify-center lg:col-span-6">
            <p className="text-xs font-medium text-neutral-500 dark:text-neutral-400">
              {c.metaLine}
            </p>

            <h1 className="mt-4 font-display text-[clamp(2.25rem,4vw,3.5rem)] font-extrabold leading-[1.08] tracking-tight text-balance text-[#212121] dark:text-white">
              {c.heroTitle}
            </h1>

            <p className="mt-5 max-w-xl text-base leading-relaxed text-neutral-600 dark:text-neutral-300">
              {c.heroSubtitle}
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-3.5">
              <a
                href="#consultation"
                className="inline-flex items-center gap-2 rounded-xl bg-[#F1641E] px-6 py-3.5 text-sm font-semibold text-white transition hover:bg-[#D95314] whitespace-nowrap shrink-0"
              >
                <span>{c.primaryCta}</span>
                <ArrowRight className="h-4 w-4" />
              </a>
              <Link
                href="/login"
                className="inline-flex items-center rounded-xl border border-neutral-300 bg-white px-6 py-3.5 text-sm font-semibold text-[#212121] transition hover:border-[#212121] dark:border-white/15 dark:bg-white/[0.06] dark:text-white dark:hover:border-white/35 whitespace-nowrap shrink-0"
              >
                {c.secondaryCta}
              </Link>
            </div>
          </div>

          <div className="lg:col-span-6">
            <div className="relative h-full min-h-[280px] overflow-hidden rounded-2xl border border-neutral-200 bg-gradient-to-br from-[#F5EFEA] to-[#EADFD5] dark:border-white/10 dark:from-[#1A1A1E] dark:to-[#121216]">
              <img
                src="/images/hero-studio.jpg"
                alt={c.imageAlt}
                referrerPolicy="no-referrer"
                className="h-full w-full object-cover"
              />
              <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/75 via-black/35 to-transparent p-5">
                <p className="text-xs font-medium text-white/95">{c.imageCaption}</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 2. Four Core Tools */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8 lg:py-20">
        <div className="max-w-2xl">
          <p className="text-xs font-semibold text-[#F1641E]">{c.pillarsKicker}</p>
          <h2 className="mt-2 font-display text-3xl font-extrabold tracking-tight text-balance text-[#212121] sm:text-4xl dark:text-white">
            {c.pillarsTitle}
          </h2>
          <p className="mt-3 text-sm leading-relaxed text-neutral-600 sm:text-base dark:text-neutral-400">
            {c.pillarsSubtitle}
          </p>
        </div>

        <div className="mt-10 grid gap-5 lg:grid-cols-12">
          <ScrollReveal className="lg:col-span-7" delayMs={40}>
            <div className="group flex h-full flex-col justify-between rounded-2xl border border-neutral-200 bg-white p-7 transition-all duration-200 hover:-translate-y-0.5 hover:border-[#F1641E]/45 dark:border-white/10 dark:bg-[#151518] dark:hover:border-[#F1641E]/45">
              <div>
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-neutral-500 dark:text-neutral-400">
                    {c.pillar1Num}
                  </span>
                  <CalendarCheck2
                    className="h-5 w-5 text-[#F1641E] transition-transform duration-200 group-hover:scale-110"
                    aria-hidden="true"
                  />
                </div>
                <h3 className="mt-4 font-display text-2xl font-bold text-[#212121] dark:text-white">
                  {c.pillar1Title}
                </h3>
                <p className="mt-2.5 text-sm leading-relaxed text-neutral-600 dark:text-neutral-300">
                  {c.pillar1Desc}
                </p>
                <SellerApp365Visual locale={locale} />
              </div>
              <p className="mt-6 border-t border-neutral-200 pt-4 text-xs text-neutral-500 dark:border-white/10 dark:text-neutral-400">
                {c.pillar1Foot}
              </p>
            </div>
          </ScrollReveal>

          <ScrollReveal className="lg:col-span-5" delayMs={100}>
            <div className="group flex h-full flex-col justify-between rounded-2xl border border-neutral-200 bg-white p-7 transition-all duration-200 hover:-translate-y-0.5 hover:border-[#F1641E]/45 dark:border-white/10 dark:bg-[#151518] dark:hover:border-[#F1641E]/45">
              <div>
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-neutral-500 dark:text-neutral-400">
                    {c.pillar2Num}
                  </span>
                  <Palette
                    className="h-5 w-5 text-[#F1641E] transition-transform duration-200 group-hover:scale-110"
                    aria-hidden="true"
                  />
                </div>
                <h3 className="mt-4 font-display text-2xl font-bold text-[#212121] dark:text-white">
                  {c.pillar2Title}
                </h3>
                <p className="mt-2.5 text-sm leading-relaxed text-neutral-600 dark:text-neutral-300">
                  {c.pillar2Desc}
                </p>
                <PersonalizationStudiosVisual locale={locale} />
              </div>
              <p className="mt-6 border-t border-neutral-200 pt-4 text-xs text-neutral-500 dark:border-white/10 dark:text-neutral-400">
                {c.pillar2Foot}
              </p>
            </div>
          </ScrollReveal>

          <ScrollReveal className="lg:col-span-6" delayMs={140}>
            <div className="group flex h-full flex-col justify-between rounded-2xl border border-neutral-200 bg-[#212121] p-7 text-white transition-all duration-200 hover:-translate-y-0.5 hover:border-[#F1641E]/55 dark:border-white/10 dark:bg-[#19191E] dark:hover:border-[#F1641E]/55">
              <div>
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-neutral-400">{c.pillar3Num}</span>
                  <Printer
                    className="h-5 w-5 text-[#F1641E] transition-transform duration-200 group-hover:scale-110"
                    aria-hidden="true"
                  />
                </div>
                <h3 className="mt-4 font-display text-2xl font-bold">{c.pillar3Title}</h3>
                <p className="mt-2.5 text-sm leading-relaxed text-neutral-300">{c.pillar3Desc}</p>
                <PodFulfillmentVisual locale={locale} />
              </div>
              <p className="mt-6 border-t border-white/10 pt-4 text-xs text-neutral-400">
                {c.pillar3Foot}
              </p>
            </div>
          </ScrollReveal>

          <ScrollReveal className="lg:col-span-6" delayMs={180}>
            <div className="group flex h-full flex-col justify-between rounded-2xl border border-neutral-200 bg-white p-7 transition-all duration-200 hover:-translate-y-0.5 hover:border-[#F1641E]/45 dark:border-white/10 dark:bg-[#151518] dark:hover:border-[#F1641E]/45">
              <div>
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-neutral-500 dark:text-neutral-400">
                    {c.pillar4Num}
                  </span>
                  <GraduationCap
                    className="h-5 w-5 text-[#F1641E] transition-transform duration-200 group-hover:scale-110"
                    aria-hidden="true"
                  />
                </div>
                <h3 className="mt-4 font-display text-2xl font-bold text-[#212121] dark:text-white">
                  {c.pillar4Title}
                </h3>
                <p className="mt-2.5 text-sm leading-relaxed text-neutral-600 dark:text-neutral-300">
                  {c.pillar4Desc}
                </p>
                <TrainingAdvisoryVisual locale={locale} />
              </div>
              <p className="mt-6 border-t border-neutral-200 pt-4 text-xs text-neutral-500 dark:border-white/10 dark:text-neutral-400">
                {c.pillar4Foot}
              </p>
            </div>
          </ScrollReveal>
        </div>
      </section>

      {/* 3. Interactive Workflow Explorer + Free Consultation Form */}
      <section className="mx-auto max-w-7xl px-4 pb-16 sm:px-6 lg:px-8 lg:pb-20">
        <EtsyConsultationWidget locale={locale} />
      </section>

      {/* 4. Security & Privacy */}
      <section className="border-y border-neutral-200 bg-white dark:border-white/10 dark:bg-[#111114]">
        <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
          <div className="max-w-2xl">
            <p className="text-xs font-semibold text-[#F1641E]">{c.securityKicker}</p>
            <h2 className="mt-2 font-display text-2xl font-extrabold tracking-tight text-[#212121] sm:text-3xl dark:text-white">
              {c.securityTitle}
            </h2>
          </div>

          <div className="mt-8 grid gap-5 md:grid-cols-3">
            {c.securityCards.map((card, i) => {
              const variant = i === 0 ? 'oauth' : i === 1 ? 'vault' : 'draft';
              return (
                <ScrollReveal key={card.title} delayMs={i * 75}>
                  <div className="h-full rounded-xl border border-neutral-200 bg-[#F5F5F5] p-6 transition-all duration-200 hover:-translate-y-0.5 hover:border-[#F1641E]/40 dark:border-white/10 dark:bg-[#151518] dark:hover:border-[#F1641E]/40">
                    <SecurityCardVisual variant={variant} locale={locale} />
                    <h3 className="mt-5 font-display text-base font-bold text-[#212121] dark:text-white">
                      {card.title}
                    </h3>
                    <p className="mt-2 text-xs leading-relaxed text-neutral-600 dark:text-neutral-400">
                      {card.body}
                    </p>
                  </div>
                </ScrollReveal>
              );
            })}
          </div>
        </div>
      </section>

      {/* 5. FAQ */}
      <section className="mx-auto max-w-4xl px-4 py-16 sm:px-6 lg:px-8 lg:py-20">
        <h2 className="mb-8 text-center font-display text-2xl font-extrabold tracking-tight text-[#212121] sm:text-3xl dark:text-white">
          {c.faqTitle}
        </h2>
        <FaqAccordion faqs={[...c.faqs]} />
        <p className="mt-10 text-center text-[11px] text-neutral-500 dark:text-neutral-500">
          {c.trademarkNotice}
        </p>
      </section>
    </div>
  );
}
