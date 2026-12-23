import { Link } from '@/i18n/navigation';
import {
  ArrowRight,
  CalendarCheck2,
  GraduationCap,
  Lock,
  Palette,
  Printer,
  ShieldCheck,
} from 'lucide-react';
import heroStudioImg from '@/assets/images/hero_etsy_maker_studio_1798049860205.jpg';
import { FaqAccordion, type FaqItem } from '@/components/LandingInteractive';
import { EtsyConsultationWidget } from '@/components/landing/EtsyConsultationWidget';

interface EtsyReviewLandingViewProps {
  locale: 'en' | 'tr' | 'id';
}

const REVIEW_COPY = {
  en: {
    metaLine: 'Etsy Seller Operations · Buyer Personalization Studios · Free Seller Training',
    heroTitle: 'Daily tools, buyer personalization studios, and compliant workflows for Etsy sellers.',
    heroSubtitle:
      'Podsy Pro equips independent Etsy shop owners with a structured 365-Day Seller Operations App, browser-based product personalization builders, upcoming Print-on-Demand fulfillment, and complimentary training and consultation.',
    primaryCta: 'Request Free Consultation',
    secondaryCta: 'Member Workspace Sign In',
    imageAlt: 'Independent craft studio desk with framed botanical art prints and design workspace',
    imageCaption: 'Original custom print preparation & shop operations studio',
    pillarsKicker: 'Core Platform Capabilities',
    pillarsTitle: 'Four compliant tools built for authentic Etsy shops',
    pillarsSubtitle:
      'Every feature respects Etsy API Terms of Use, seller-owned shop isolation, and Creativity Standards.',
    pillar1Num: '01. Store Operations',
    pillar1Title: '365-Day Guided Etsy Seller App',
    pillar1Desc:
      'A structured daily calendar of 20-minute routines covering shop policies, photo clarity checks, buyer communication SLAs, and seasonal catalog planning—without automation spam.',
    pillar1Foot: 'Daily checklists · Progress tracking · Seller-confirmed actions',
    pillar2Num: '02. Buyer Personalization',
    pillar2Title: '28+ Product Personalization Design Studios',
    pillar2Desc:
      'Interactive browser studios that help makers fulfill custom buyer requests—personalized name prints, pet travel keepsakes, minimalist calendars, event stationery, and printable planners in crisp 300 DPI.',
    pillar2Foot: 'Made-to-order customization · High-res PNG & PDF · Original layouts',
    pillar3Num: '03. Upcoming Fulfillment',
    pillar3Title: 'Print-on-Demand (POD) Print Service — Coming Soon',
    pillar3Desc:
      'Our dedicated archival fine-art printing and solid-wood framing fulfillment service is preparing to launch with transparent Etsy Production Partner disclosure and clean order routing.',
    pillar3Foot: 'Archival matte papers · Real mockup framing · Production Partner ready',
    pillar4Num: '04. Free Education & Advisory',
    pillar4Title: 'Complimentary Etsy Seller Training & Consultation',
    pillar4Desc:
      'New and growing shop owners receive open educational guides on intellectual property awareness, clear buyer descriptions, pricing fundamentals, and free 1-on-1 store onboarding consultations.',
    pillar4Foot: 'Free guides · 1-on-1 consultations · support@podsy.pro',
    complianceKicker: 'Etsy API Security & Compliance',
    complianceTitle: 'Explicit OAuth 2.0 Authorization & Seller Privacy',
    complianceCards: [
      {
        title: 'Strict Seller OAuth Permissions',
        body: 'Shops connect exclusively via official Etsy OAuth 2.0 PKCE. We request only scopes needed by the seller (shops_r, listings_r, listings_w, transactions_r) and never scrape private data.',
      },
      {
        title: 'Per-Shop Account Isolation',
        body: 'Every shop connection, receipt log, and draft listing belongs strictly to the authenticated member account. Zero cross-shop data sharing or unauthorized automation.',
      },
      {
        title: 'Official Etsy Trademark Notice',
        body: 'The term "Etsy" is a trademark of Etsy, Inc. This application uses the Etsy API to help sellers manage their own shops and is not endorsed or certified by Etsy, Inc.',
      },
    ],
    faqTitle: 'Frequently Asked Questions',
    faqs: [
      {
        q: 'How does Podsy Pro connect to my Etsy shop?',
        a: 'Podsy Pro uses Etsy’s official OAuth 2.0 PKCE flow. You explicitly authorize your own shop inside Etsy and can revoke access at any time from your Etsy Shop Manager → Apps settings.',
      },
      {
        q: 'Do the personalization tools violate Etsy handmade or creativity standards?',
        a: 'No. Our 28+ studios act as browser-based graphic design tools where sellers craft original or buyer-personalized digital artwork (custom names, dates, pet details, printable planners) rather than copying third-party listings.',
      },
      {
        q: 'When will the Print-on-Demand (POD) fulfillment service launch?',
        a: 'Our archival fine-art print and framing service is finalizing quality testing. Once launched, sellers can list Podsy Pro transparently as their Production Partner on Etsy.',
      },
      {
        q: 'How do free Etsy training and seller consultations work?',
        a: 'Any independent Etsy seller can submit the consultation form above or email support@podsy.pro to access complimentary policy checklists and schedule an onboarding call.',
      },
    ] satisfies FaqItem[],
  },
  tr: {
    metaLine: 'Etsy Satıcı Operasyonları · Kişiselleştirme Tasarım Stüdyoları · Ücretsiz Eğitim & Danışmanlık',
    heroTitle: 'Etsy satıcıları için günlük yönetim uygulaması, kişiselleştirme araçları ve uyumlu iş akışı.',
    heroSubtitle:
      'Podsy Pro; bağımsız Etsy mağaza sahiplerine 365 Gün Satıcı Uygulaması, müşteriye özel ürün kişiselleştirme stüdyoları, yakında devreye girecek Print-on-Demand baskı altyapısı ile ücretsiz eğitim ve danışmanlık sunar.',
    primaryCta: 'Ücretsiz Danışmanlık Talep Et',
    secondaryCta: 'Üye Paneline Giriş Yap',
    imageAlt: 'Çerçeveli botanik posterler ve ürün hazırlama masası içeren yaratıcı satıcı stüdyosu',
    imageCaption: 'Özgün baskı hazırlığı ve mağaza operasyon stüdyosu',
    pillarsKicker: 'Platform Yetenekleri',
    pillarsTitle: 'Etsy kurallarıyla tam uyumlu dört temel modül',
    pillarsSubtitle:
      'Tüm araçlar Etsy API Kullanım Koşulları, mağaza veri izolasyonu ve Yaratıcılık Standartları gözetilerek tasarlanmıştır.',
    pillar1Num: '01. Mağaza Operasyonları',
    pillar1Title: '365 Günlük Etsy Satıcı Uygulaması',
    pillar1Desc:
      'Mağaza politikası uyumu, görsel netliği kontrolü, müşteri yanıt süresi disiplini ve sezonluk ürün takvimini günlük 20 dakikalık net adımlara bölen yardımcı uygulama.',
    pillar1Foot: 'Günlük kontrol listeleri · İlerleme takibi · Satıcı onaylı adımlar',
    pillar2Num: '02. Kişiye Özel Tasarım',
    pillar2Title: '28+ Kişiselleştirme ve Özgün Ürün Stüdyosu',
    pillar2Desc:
      'Alıcı sipariş notlarına göre tarayıcı içinde özgün kişiselleştirilmiş tasarımlar üretin: isimli aile/evcil hayvan baskıları, minimalist takvimler, davetiye ve dijital planlayıcılar (300 DPI).',
    pillar2Foot: 'Siparişe özel üretim · Yüksek çözünürlüklü PNG & PDF · Özgün şablonlar',
    pillar3Num: '03. Yaklaşan Baskı Hizmeti',
    pillar3Title: 'Print-on-Demand (POD) Baskı Hizmetimiz — Yakında',
    pillar3Desc:
      'Fiziksel mağazalar için arşiv kalitesinde sanat baskısı ve ahşap çerçeveli kargo hizmetimiz yakında açılıyor. Etsy Production Partner şeffaflık kurallarıyla birebir uyumlu çalışır.',
    pillar3Foot: 'Müze kalite kağıt · Birebir mock-up sahneleri · Şeffaf üretim partneri',
    pillar4Num: '04. Ücretsiz Eğitim & Destek',
    pillar4Title: 'Ücretsiz Etsy Satıcı Eğitimi ve 1-e-1 Danışmanlık',
    pillar4Desc:
      'Etsy politikaları, fikri mülkiyet farkındalığı, doğru ürün açıklamaları ve mağaza açılışı konularında herkese açık ücretsiz başlangıç rehberleri ve danışmanlık görüşmeleri sunuyoruz.',
    pillar4Foot: 'Ücretsiz rehberler · 1-e-1 görüşme · support@podsy.pro',
    complianceKicker: 'Etsy API Güvenliği & Yasal Uyum',
    complianceTitle: 'Açık OAuth 2.0 Yetkilendirmesi ve Veri İzolasyonu',
    complianceCards: [
      {
        title: 'Yalnızca Satıcı Onaylı Yetkiler',
        body: 'Mağazanız resmi Etsy OAuth 2.0 PKCE akışıyla bağlanır. Yalnızca satıcının kendi mağazası için gerekli izinler (shops_r, listings_r, listings_w, transactions_r) kullanılır.',
      },
      {
        title: 'Mağaza Bazlı İzolasyon',
        body: 'Her kullanıcının mağaza bilgileri, sipariş kayıtları ve taslak ürünleri yalnızca kendi hesabına izole edilir. Hesaplar arası veri paylaşımı veya izinsiz veri kazıma yapılmaz.',
      },
      {
        title: 'Resmi Etsy Marka Bildirimi',
        body: '"Etsy" kelimesi Etsy, Inc. şirketinin tescilli markasıdır. Bu uygulama Etsy API altyapısını kullanır ancak Etsy, Inc. tarafından onaylanmamış veya sertifikalandırılmamıştır.',
      },
    ],
    faqTitle: 'Sık Sorulan Sorular',
    faqs: [
      {
        q: 'Podsy Pro, Etsy mağazama nasıl bağlanır?',
        a: 'Bağlantı tamamen Etsy’nin resmi OAuth 2.0 PKCE ekranı üzerinden satıcının açık izniyle gerçekleşir. Yetkiyi istediğiniz an Etsy Shop Manager → Apps menüsünden kaldırabilirsiniz.',
      },
      {
        q: 'Kişiselleştirme tasarım araçları Etsy kurallarına uygun mu?',
        a: 'Evet. 28+ tasarım stüdyosu, satıcıların müşteriden gelen isim, tarih veya özel bilgi taleplerine göre sıfırdan özgün dijital veya baskı tasarımları hazırladığı yardımcı araçlardır.',
      },
      {
        q: 'Print-on-Demand (POD) baskı hizmeti ne zaman açılacak?',
        a: 'Baskı ve paketleme partneri kalite testlerimiz tamamlanmak üzeredir. Açıldığında satıcılar Etsy üzerinde Podsy Pro’yu şeffaf Production Partner olarak gösterebilecektir.',
      },
      {
        q: 'Ücretsiz eğitim ve danışmanlıktan nasıl yararlanabilirim?',
        a: 'Yukarıdaki ücretsiz danışmanlık formunu doldurarak veya support@podsy.pro adresine yazarak mağaza kurulumunuz için ücretsiz rehber ve görüşme talep edebilirsiniz.',
      },
    ] satisfies FaqItem[],
  },
  id: {
    metaLine: 'Operasional Penjual Etsy · Studio Personalisasi Produk · Edukasi & Konsultasi Gratis',
    heroTitle: 'Aplikasi harian, studio personalisasi pembeli, dan alur kerja patuh kebijakan untuk penjual Etsy.',
    heroSubtitle:
      'Podsy Pro menyediakan Aplikasi Operasional 365 Hari, studio desain personalisasi berbasis browser, layanan cetak Print-on-Demand yang segera hadir, serta edukasi dan konsultasi gratis bagi pemilik toko Etsy.',
    primaryCta: 'Ajukan Konsultasi Gratis',
    secondaryCta: 'Masuk ke Ruang Kerja',
    imageAlt: 'Meja studio kreator dengan cetakan seni botani berbingkai dan ruang kerja desain',
    imageCaption: 'Studio persiapan cetak orisinal & operasional toko',
    pillarsKicker: 'Kemampuan Inti Platform',
    pillarsTitle: 'Empat modul patuh aturan untuk toko Etsy autentik',
    pillarsSubtitle:
      'Setiap fitur dirancang mengikuti Ketentuan Penggunaan Etsy API, isolasi data tiap toko, dan Standar Kreativitas Etsy.',
    pillar1Num: '01. Operasional Toko',
    pillar1Title: 'Aplikasi Penjual Etsy Terpandu 365 Hari',
    pillar1Desc:
      'Jadwal harian terstruktur berisi langkah 20 menit untuk kesiapan kebijakan toko, audit foto, kecepatan balasan pembeli, dan kalender musiman tanpa otomatisasi spam.',
    pillar1Foot: 'Daftar periksa harian · Pelacakan progres · Kontrol penuh penjual',
    pillar2Num: '02. Personalisasi Pembeli',
    pillar2Title: '28+ Studio Desain Kustom & Personalisasi Produk',
    pillar2Desc:
      'Alat desain browser untuk memenuhi pesanan kustom pembeli: cetakan nama dan tanggal spesial, kartu paspor hewan peliharaan, kalender minimalis, undangan, dan planner 300 DPI.',
    pillar2Foot: 'Produk made-to-order · Ekspor PNG & PDF 300 DPI · Karya orisinal',
    pillar3Num: '03. Pemenuhan Cetak',
    pillar3Title: 'Layanan Print-on-Demand (POD) — Segera Hadir',
    pillar3Desc:
      'Layanan cetak seni berkualitas arsip dan bingkai kayu solid kami segera diluncurkan dengan dukungan deklarasi Production Partner Etsy yang transparan.',
    pillar3Foot: 'Kertas matte arsip · Mock-up ukuran nyata · Siap Production Partner',
    pillar4Num: '04. Edukasi & Konsultasi Gratis',
    pillar4Title: 'Pelatihan & Konsultasi Penjual Etsy Tanpa Biaya',
    pillar4Desc:
      'Penjual baru dapat mengakses panduan gratis mengenai kesadaran hak cipta, deskripsi produk yang jujur, perhitungan harga, serta sesi konsultasi persiapan toko 1-on-1.',
    pillar4Foot: 'Panduan gratis · Sesi 1-on-1 · support@podsy.pro',
    complianceKicker: 'Keamanan & Kepatuhan Etsy API',
    complianceTitle: 'Otorisasi OAuth 2.0 Eksplisit & Privasi Toko',
    complianceCards: [
      {
        title: 'Izin Resmi OAuth 2.0 PKCE',
        body: 'Koneksi toko dilakukan lewat otorisasi resmi Etsy OAuth 2.0 PKCE dengan izin yang diperlukan saja (shops_r, listings_r, listings_w, transactions_r).',
      },
      {
        title: 'Isolasi Data Per Toko',
        body: 'Data toko, pesanan, dan draf listing hanya dapat diakses oleh pemilik akun terautentikasi. Tidak ada berbagi data antar pengguna.',
      },
      {
        title: 'Pernyataan Merek Dagang Etsy',
        body: 'Istilah "Etsy" adalah merek dagang Etsy, Inc. Aplikasi ini menggunakan Etsy API tetapi tidak didukung atau disertifikasi oleh Etsy, Inc.',
      },
    ],
    faqTitle: 'Pertanyaan Umum',
    faqs: [
      {
        q: 'Bagaimana Podsy Pro terhubung ke toko Etsy saya?',
        a: 'Melalui alur resmi OAuth 2.0 PKCE milik Etsy. Anda dapat mencabut izin kapan saja dari menu Etsy Shop Manager → Apps.',
      },
      {
        q: 'Apakah studio personalisasi sesuai dengan standar kreativitas Etsy?',
        a: 'Ya. Ke-28 studio desain kami membantu penjual membuat karya digital atau cetak orisinal sesuai pesanan personalisasi pembeli.',
      },
      {
        q: 'Kapan layanan Print-on-Demand (POD) akan dibuka?',
        a: 'Layanan cetak sedang dalam tahap uji kualitas akhir dan akan hadir dengan transparansi Production Partner resmi di Etsy.',
      },
      {
        q: 'Bagaimana cara mendapatkan edukasi dan konsultasi gratis?',
        a: 'Isi formulir konsultasi di atas atau kirim email ke support@podsy.pro untuk mendapatkan panduan gratis dan jadwal pendampingan.',
      },
    ] satisfies FaqItem[],
  },
} as const;

export function EtsyReviewLandingView({ locale }: EtsyReviewLandingViewProps) {
  const c = REVIEW_COPY[locale];

  return (
    <div className="bg-[#F5F5F5] text-[#212121] dark:bg-[#0E0E10] dark:text-[#F5F5F5]">
      {/* 1. Editorial Hero Section (No Urgent Scarcity Banners or Income Claims) */}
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
                src={heroStudioImg.src}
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

      {/* 2. Four Core Seller Capabilities */}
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
          {/* 01. 365-Day Seller App */}
          <div className="flex flex-col justify-between rounded-2xl border border-neutral-200 bg-white p-7 lg:col-span-7 dark:border-white/10 dark:bg-[#151518]">
            <div>
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-neutral-500 dark:text-neutral-400">
                  {c.pillar1Num}
                </span>
                <CalendarCheck2 className="h-5 w-5 text-[#F1641E]" aria-hidden="true" />
              </div>
              <h3 className="mt-4 font-display text-2xl font-bold text-[#212121] dark:text-white">
                {c.pillar1Title}
              </h3>
              <p className="mt-2.5 text-sm leading-relaxed text-neutral-600 dark:text-neutral-300">
                {c.pillar1Desc}
              </p>
            </div>
            <p className="mt-6 border-t border-neutral-200 pt-4 text-xs text-neutral-500 dark:border-white/10 dark:text-neutral-400">
              {c.pillar1Foot}
            </p>
          </div>

          {/* 02. Personalization Design Studios */}
          <div className="flex flex-col justify-between rounded-2xl border border-neutral-200 bg-white p-7 lg:col-span-5 dark:border-white/10 dark:bg-[#151518]">
            <div>
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-neutral-500 dark:text-neutral-400">
                  {c.pillar2Num}
                </span>
                <Palette className="h-5 w-5 text-[#F1641E]" aria-hidden="true" />
              </div>
              <h3 className="mt-4 font-display text-2xl font-bold text-[#212121] dark:text-white">
                {c.pillar2Title}
              </h3>
              <p className="mt-2.5 text-sm leading-relaxed text-neutral-600 dark:text-neutral-300">
                {c.pillar2Desc}
              </p>
            </div>
            <p className="mt-6 border-t border-neutral-200 pt-4 text-xs text-neutral-500 dark:border-white/10 dark:text-neutral-400">
              {c.pillar2Foot}
            </p>
          </div>

          {/* 03. Print-on-Demand Coming Soon */}
          <div className="flex flex-col justify-between rounded-2xl border border-neutral-200 bg-[#212121] p-7 text-white lg:col-span-6 dark:border-white/10 dark:bg-[#19191E]">
            <div>
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-neutral-400">{c.pillar3Num}</span>
                <Printer className="h-5 w-5 text-[#F1641E]" aria-hidden="true" />
              </div>
              <h3 className="mt-4 font-display text-2xl font-bold">{c.pillar3Title}</h3>
              <p className="mt-2.5 text-sm leading-relaxed text-neutral-300">{c.pillar3Desc}</p>
            </div>
            <p className="mt-6 border-t border-white/10 pt-4 text-xs text-neutral-400">
              {c.pillar3Foot}
            </p>
          </div>

          {/* 04. Free Training & Seller Consultation */}
          <div className="flex flex-col justify-between rounded-2xl border border-neutral-200 bg-white p-7 lg:col-span-6 dark:border-white/10 dark:bg-[#151518]">
            <div>
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-neutral-500 dark:text-neutral-400">
                  {c.pillar4Num}
                </span>
                <GraduationCap className="h-5 w-5 text-[#F1641E]" aria-hidden="true" />
              </div>
              <h3 className="mt-4 font-display text-2xl font-bold text-[#212121] dark:text-white">
                {c.pillar4Title}
              </h3>
              <p className="mt-2.5 text-sm leading-relaxed text-neutral-600 dark:text-neutral-300">
                {c.pillar4Desc}
              </p>
            </div>
            <p className="mt-6 border-t border-neutral-200 pt-4 text-xs text-neutral-500 dark:border-white/10 dark:text-neutral-400">
              {c.pillar4Foot}
            </p>
          </div>
        </div>
      </section>

      {/* 3. Interactive Workflow Explorer + Free Consultation Form */}
      <section className="mx-auto max-w-7xl px-4 pb-16 sm:px-6 lg:px-8 lg:pb-20">
        <EtsyConsultationWidget locale={locale} />
      </section>

      {/* 4. Etsy API Privacy, OAuth Transparency & Official Trademark Disclaimer */}
      <section className="border-y border-neutral-200 bg-white dark:border-white/10 dark:bg-[#111114]">
        <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
          <div className="max-w-2xl">
            <p className="text-xs font-semibold text-[#F1641E]">{c.complianceKicker}</p>
            <h2 className="mt-2 font-display text-2xl font-extrabold tracking-tight text-[#212121] sm:text-3xl dark:text-white">
              {c.complianceTitle}
            </h2>
          </div>

          <div className="mt-8 grid gap-5 md:grid-cols-3">
            {c.complianceCards.map((card, i) => (
              <div
                key={card.title}
                className="rounded-xl border border-neutral-200 bg-[#F5F5F5] p-6 dark:border-white/10 dark:bg-[#151518]"
              >
                {i === 2 ? (
                  <ShieldCheck className="h-5 w-5 text-[#F1641E]" aria-hidden="true" />
                ) : (
                  <Lock className="h-5 w-5 text-[#F1641E]" aria-hidden="true" />
                )}
                <h3 className="mt-4 font-display text-base font-bold text-[#212121] dark:text-white">
                  {card.title}
                </h3>
                <p className="mt-2 text-xs leading-relaxed text-neutral-600 dark:text-neutral-400">
                  {card.body}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 5. Policy-Safe FAQ */}
      <section className="mx-auto max-w-4xl px-4 py-16 sm:px-6 lg:px-8 lg:py-20">
        <h2 className="mb-8 text-center font-display text-2xl font-extrabold tracking-tight text-[#212121] sm:text-3xl dark:text-white">
          {c.faqTitle}
        </h2>
        <FaqAccordion faqs={[...c.faqs]} />
      </section>
    </div>
  );
}
