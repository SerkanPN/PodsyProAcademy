import { Link } from '@/i18n/navigation';
import {
  ArrowRight,
  CalendarCheck2,
  CheckCircle2,
  Globe2,
  Palette,
  Printer,
  ShieldCheck,
  Wallet,
} from 'lucide-react';
import {
  FaqAccordion,
  ProfitMarginCalculator,
  ScrollReveal,
  type CalculatorLabels,
  type FaqItem,
} from '@/components/LandingInteractive';
import {
  PersonalizationStudiosVisual,
  PodFulfillmentVisual,
  SellerApp365Visual,
} from '@/components/landing/AnimatedCardVisuals';
import { FALLBACK_FX_RATES, formatMoneyFromUsd, YEARLY_GOAL_USD, type GeoPricing } from '@/lib/geo';
import { getSubdomainUrl } from '@/lib/config/domains';

interface IndonesiaLandingViewProps {
  locale: 'en' | 'tr' | 'id';
  geoPricing: GeoPricing;
}

const INDONESIA_COPY = {
  id: {
    metaLine: 'Khusus Kreator Indonesia · Penghasilan USD ke Rupiah · GoPay, QRIS & Bank Lokal',
    heroTitle: 'Bangun toko Etsy berpenghasilan Dolar dari rumah, dipandu 365 hari langkah demi langkah.',
    heroSubtitle:
      'Dirancang untuk pembuat karya, mahasiswa, dan pekerja WFH di Indonesia. Dapatkan Aplikasi Harian 365 Hari, 28+ studio desain siap cetak, layanan Print-on-Demand yang segera rilis, serta pembayaran lokal mudah via GoPay, ShopeePay, QRIS, dan Transfer Bank.',
    primaryCta: 'Mulai Sekarang (Bayar Lokal IDR)',
    secondaryCta: 'Masuk ke Ruang Kerja',
    imageAlt: 'Desainer Indonesia mengerjakan produk digital dan cetakan seni dari meja kerja rumah',
    imageCaption: 'Jual ke pasar AS & Eropa dalam USD · Kelola dari laptop Anda di Indonesia',
    paymentStrip: [
      { label: 'GoPay & ShopeePay', sub: 'Aktivasi Instan via Midtrans' },
      { label: 'QRIS & Transfer Bank', sub: 'BCA, Mandiri, BNI, BRI' },
      { label: 'Target 1 Tahun (IDR)', sub: 'Terukur dalam Rupiah' },
      { label: 'Bahasa Indonesia 100%', sub: 'Video, Panduan & Kokpit' },
    ],
    featuresKicker: 'Keunggulan Untuk Kreator Indonesia',
    featuresTitle: 'Modal laptop, kuasai pasar global tanpa perlu stok gudang fisik',
    features: [
      {
        num: '01. Operasi Harian',
        title: 'Aplikasi Asisten Toko 365 Hari',
        desc: 'Setiap hari hanya 20 menit menjalankan checklist Bahasa Indonesia: dari riset topik musiman AS hingga jadwal unggah produk yang rapi.',
      },
      {
        num: '02. Studio Desain Tanpa Software Berat',
        title: '28+ Studio Personalisasi Siap Ekspor 300 DPI',
        desc: 'Buat poster nama kustom, planner harian, kartu hewan peliharaan, dan wall art langsung di browser ringan tanpa perlu langganan software mahal.',
      },
      {
        num: '03. Segera Hadir Untuk Pasar Global',
        title: 'Layanan Print-on-Demand (POD) Terintegrasi',
        desc: 'Kirim cetakan berbingkai ke pembeli di AS dan Eropa tanpa mengurus pengiriman luar negeri secara manual.',
      },
    ],
    calculator: {
      tag: 'Simulasi Pendapatan Rupiah',
      title: 'Hitung potensi margin produk digital & cetak dalam Rupiah',
      subtitle:
        'Sesuaikan jumlah pesanan bulanan, rata-rata harga jual (USD dikonversi ke IDR), dan margin keuntungan untuk melihat proyeksi 12 bulan.',
      ordersLabel: 'Pesanan Bulanan',
      aovLabel: 'Nilai Rata-rata Pesanan (USD)',
      marginLabel: 'Estimasi Margin (%)',
      monthlyRevenue: 'Omzet Bulanan',
      monthlyProfit: 'Estimasi Laba / Bulan',
      yearlyProfit: 'Proyeksi 1 Tahun',
      goalLabel: 'Progress Target 1 Tahun (100 Juta+)',
      goalReached: 'Target tahunan tercapai!',
      disclaimer:
        'Simulasi bersifat edukatif berdasarkan kurs indikatif IDR; hasil aktual bergantung pada konsistensi, kualitas karya, dan strategi masing-masing penjual.',
    } satisfies CalculatorLabels,
    faqTitle: 'Pertanyaan Kreator Indonesia',
    faqs: [
      {
        q: 'Metode pembayaran apa saja yang didukung di Indonesia?',
        a: 'Anda dapat membayar dengan GoPay, ShopeePay, QRIS, maupun Transfer Bank lokal (BCA, Mandiri, BNI, BRI) dalam Rupiah tanpa memerlukan kartu kredit internasional.',
      },
      {
        q: 'Apakah saya harus fasih berbahasa Inggris?',
        a: 'Tidak harus. Seluruh ruang kerja Podsy Pro, Asisten 365 Hari, panduan video, dan pembuat deskripsi produk tersedia dengan dukungan Bahasa Indonesia penuh.',
      },
      {
        q: 'Apakah perlu modal besar untuk stok barang fisik?',
        a: 'Tidak. Anda bisa mulai dari produk unduhan digital (printable 300 DPI) dengan margin bersih di atas 80%, lalu menambahkan Print-on-Demand saat siap.',
      },
      {
        q: 'Bisakah saya konsultasi dulu sebelum membuka toko?',
        a: 'Tentu. Tim kami menyediakan panduan persiapan toko serta verifikasi pembayaran yang transparan langsung dari dashboard Anda.',
      },
    ] satisfies FaqItem[],
    finalKicker: 'Mulai Dari Indonesia ke Pasar Dunia',
    finalTitle: 'Siap membangun sumber penghasilan Dolar yang rapi dari rumah?',
    finalSubtitle:
      'Daftar dalam hitungan menit menggunakan pembayaran lokal Indonesia dan akses seluruh ekosistem Podsy Pro.',
    finalPrimaryCta: 'Pilih Paket IDR',
    finalSecondaryCta: 'Masuk Akun',
  },
  tr: {
    metaLine: 'Global Etsy Satışı · 365 Gün Rehber · GoPay, QRIS & Yerel Ödeme',
    heroTitle: 'Evden global Etsy mağazanızı kurun ve 365 gün boyunca adım adım büyütün.',
    heroSubtitle:
      '365 Günlük Asistan, 28+ tasarım stüdyosu, yakında açılacak Print-on-Demand baskı ağı ve yerel ödeme kolaylığıyla dijital ürün ve sanat baskısı satmaya bugün başlayın.',
    primaryCta: 'Paketleri İncele',
    secondaryCta: 'Giriş Yap',
    imageAlt: 'Ev stüdyosundan küresel dijital ürün ve sanat baskısı hazırlayan üretici',
    imageCaption: 'Evden ABD & Avrupa’ya USD satış · Tek panelden yönetim',
    paymentStrip: [
      { label: 'GoPay & ShopeePay', sub: 'Anında Yerel Ödeme' },
      { label: 'QRIS & Banka Havalesi', sub: 'BCA, Mandiri, BNI, BRI' },
      { label: '1 Yıllık Hedef (IDR)', sub: 'Rp Bazlı Takip' },
      { label: 'Çoklu Dil Desteği', sub: 'EN · TR · ID' },
    ],
    featuresKicker: 'Nasıl Çalışır?',
    featuresTitle: 'Fiziksel stok maliyeti olmadan global alıcılara ulaşın',
    features: [
      {
        num: '01. Günlük Rehber',
        title: '365 Günlük Mağaza Asistanı',
        desc: 'Günde yalnızca 20 dakika ayırarak günlük kontrol listeleriyle mağaza kurulumu, sezonluk ürün takvimi ve SEO adımlarını tamamlayın.',
      },
      {
        num: '02. Tarayıcı İçi Üretim',
        title: '28+ Kişiselleştirme ve Baskı Tasarım Stüdyosu',
        desc: 'Ağır masaüstü yazılımlara gerek duymadan tarayıcıda 300 DPI dijital planlayıcılar ve kişiye özel duvar sanatları hazırlayın.',
      },
      {
        num: '03. Yakında Devrede',
        title: 'Print-on-Demand (POD) Baskı & Kargo Altyapısı',
        desc: 'Yakında açılacak baskı ağımız sayesinde uluslararası kargo operasyonuyla uğraşmadan çerçeveli ürünleri alıcıya gönderin.',
      },
    ],
    calculator: {
      tag: 'IDR Gelir Simülatörü',
      title: 'Aylık sipariş ve kâr marjınızı Rupiah (IDR) cinsinden hesaplayın',
      subtitle:
        'Aylık sipariş adedini ve ortalama sepet tutarını kaydırarak yıllık projeksiyonu inceleyin.',
      ordersLabel: 'Aylık Sipariş',
      aovLabel: 'Ortalama Sipariş Tutarı (USD)',
      marginLabel: 'Tahmini Kâr Marjı (%)',
      monthlyRevenue: 'Aylık Ciro',
      monthlyProfit: 'Aylık Kâr',
      yearlyProfit: '12 Aylık Projeksiyon',
      goalLabel: '1 Yıllık Hedef İlerlemesi',
      goalReached: 'Yıllık hedefe ulaşıldı!',
      disclaimer:
        'Hesaplama gösterge niteliğindedir; gerçekleşen sonuçlar mağaza tutarlılığına ve ürün kalitesine bağlıdır.',
    } satisfies CalculatorLabels,
    faqTitle: 'Sık Sorulan Sorular',
    faqs: [
      {
        q: 'Hangi ödeme yöntemleriyle kayıt olunabiliyor?',
        a: 'GoPay, ShopeePay, QRIS ve yerel banka transferleriyle (BCA, Mandiri, BNI, BRI) IDR üzerinden kolayca ödeme yapılabilir.',
      },
      {
        q: 'İngilizce bilmeden kullanmak mümkün mü?',
        a: 'Evet. Tüm panel, 365 günlük görevler ve tasarım stüdyoları Türkçe, İngilizce ve Endonezce olarak kullanılabilir.',
      },
      {
        q: 'Fiziksel stok veya depo tutmak gerekiyor mu?',
        a: 'Hayır. Yüksek kâr marjlı dijital indirme ürünleriyle başlayıp, hazır olduğunuzda Print-on-Demand seçeneklerini ekleyebilirsiniz.',
      },
      {
        q: 'Destek ve danışmanlık hizmeti dahil mi?',
        a: 'Evet. Başlangıç rehberleri ve danışmanlık desteği üye paneli içinden erişilebilir durumdadır.',
      },
    ] satisfies FaqItem[],
    finalKicker: 'Küresel Pazara Açılın',
    finalTitle: 'Evden global Etsy mağazanızı başlatın.',
    finalSubtitle: '365 günlük rehber ve 28+ tasarım stüdyosuyla bugünden başlayın.',
    finalPrimaryCta: 'Paketleri Gör',
    finalSecondaryCta: 'Giriş Yap',
  },
  en: {
    metaLine: 'Global Etsy Store · Earn in USD, Pay in IDR · GoPay, QRIS & Local Banks',
    heroTitle: 'Build a USD-earning Etsy shop from home—guided daily for 365 days.',
    heroSubtitle:
      'Built for makers, students, and home-based creators: the 365-Day Daily Assistant, 28+ browser personalization studios, upcoming Print-on-Demand fulfillment, and easy local payments via GoPay, ShopeePay, QRIS, and bank transfers.',
    primaryCta: 'View IDR Plans',
    secondaryCta: 'Member Workspace Sign In',
    imageAlt: 'Indonesian creator designing custom digital prints at a home studio desk',
    imageCaption: 'Sell globally in USD · Manage effortlessly from Indonesia in Bahasa Indonesia',
    paymentStrip: [
      { label: 'GoPay & ShopeePay', sub: 'Instant IDR Checkout' },
      { label: 'QRIS & Bank Transfer', sub: 'BCA, Mandiri, BNI, BRI' },
      { label: '1-Year Target (IDR)', sub: 'Tracked in Rupiah' },
      { label: 'Full Bahasa Support', sub: 'Videos, Guides & Cockpit' },
    ],
    featuresKicker: 'How It Works',
    featuresTitle: 'Reach global US & European buyers from your laptop with zero physical inventory',
    features: [
      {
        num: '01. Daily Operations',
        title: '365-Day Indonesian-Friendly Store Assistant',
        desc: 'Spend 20 focused minutes each day following clear Bahasa Indonesia checklists covering US seasonal demand and catalog hygiene.',
      },
      {
        num: '02. Browser Studios',
        title: '28+ Personalization & Printable Design Labs',
        desc: 'Produce crisp 300 DPI planners, custom family prints, and pet keepsakes right in a lightweight browser—no heavy desktop software needed.',
      },
      {
        num: '03. Upcoming Fulfillment',
        title: 'Global Print-on-Demand (POD) — Coming Soon',
        desc: 'Ship archival fine-art prints directly to international buyers without dealing with overseas parcel logistics yourself.',
      },
    ],
    calculator: {
      tag: 'Rupiah Margin Simulator',
      title: 'Estimate your digital & print profit potential in Indonesian Rupiah',
      subtitle:
        'Adjust monthly orders, average order value, and estimated margin to preview a 12-month Rupiah projection.',
      ordersLabel: 'Monthly Orders',
      aovLabel: 'Average Order Value (USD)',
      marginLabel: 'Estimated Margin (%)',
      monthlyRevenue: 'Monthly Revenue',
      monthlyProfit: 'Monthly Profit',
      yearlyProfit: '1-Year Projection',
      goalLabel: '1-Year Milestone (100 Juta+ IDR)',
      goalReached: 'Annual milestone reached!',
      disclaimer:
        'Educational estimate only; actual results depend on creator effort, originality, and marketplace demand.',
    } satisfies CalculatorLabels,
    faqTitle: 'Frequently Asked Questions',
    faqs: [
      {
        q: 'Which Indonesian payment methods are supported?',
        a: 'Members in Indonesia can check out locally in IDR using GoPay, ShopeePay, QRIS, or BCA/Mandiri/BNI/BRI bank transfers without an international credit card.',
      },
      {
        q: 'Is the platform available in Bahasa Indonesia?',
        a: 'Yes. The entire workspace, 365-day daily guide, video subtitles, and design builders work natively in Bahasa Indonesia.',
      },
      {
        q: 'Do I need upfront warehouse inventory?',
        a: 'No. Start with high-margin downloadable artwork (300 DPI PDF/PNG) and optionally expand into Print-on-Demand once launched.',
      },
      {
        q: 'Can beginners ask for help setting up their shop?',
        a: 'Yes. Free onboarding checklists and consultation guides are built into the platform for new Indonesian sellers.',
      },
    ] satisfies FaqItem[],
    finalKicker: 'Indonesia to the Global Marketplace',
    finalTitle: 'Start building a structured USD storefront from home today.',
    finalSubtitle: 'Pay effortlessly in IDR and unlock the full 365-day cockpit and design studios.',
    finalPrimaryCta: 'Explore IDR Plans',
    finalSecondaryCta: 'Sign In',
  },
} as const;

export function IndonesiaLandingView({ locale, geoPricing }: IndonesiaLandingViewProps) {
  const c = INDONESIA_COPY[locale];
  // Force IDR conversion display on the Indonesia-focused calculator if visitor isn't already using IDR
  const idrCurrency = 'IDR';
  const idrRate =
    geoPricing.currency === 'IDR' ? geoPricing.rate : FALLBACK_FX_RATES.IDR || 16200;
  const formattedGoalIdr = 'Rp 100.000.000';
  const idrGoalUsd = Math.round(100_000_000 / idrRate);

  return (
    <div className="bg-[#F5F5F5] text-[#212121] dark:bg-[#0E0E10] dark:text-[#F5F5F5]">
      {/* 1. Indonesia Market Hero */}
      <section className="border-b border-neutral-200 bg-white dark:border-white/10 dark:bg-[#111114]">
        <div className="mx-auto grid max-w-7xl gap-10 px-4 py-14 sm:px-6 lg:grid-cols-12 lg:items-stretch lg:gap-12 lg:px-8 lg:py-20">
          <div className="flex flex-col justify-center lg:col-span-6">
            <p className="text-xs font-medium text-neutral-500 dark:text-neutral-400">
              {c.metaLine}
            </p>
            <h1 className="mt-4 font-display text-[clamp(2.2rem,4vw,3.4rem)] font-extrabold leading-[1.08] tracking-tight text-balance text-[#212121] dark:text-white">
              {c.heroTitle}
            </h1>
            <p className="mt-5 max-w-xl text-base leading-relaxed text-neutral-600 dark:text-neutral-300">
              {c.heroSubtitle}
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-3.5">
              <a
                href={getSubdomainUrl('join')}
                className="inline-flex items-center gap-2 rounded-xl bg-[#F1641E] px-6 py-3.5 text-sm font-semibold text-white transition hover:bg-[#D95314] whitespace-nowrap shrink-0"
              >
                <Wallet className="h-4 w-4" aria-hidden="true" />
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
            <div className="grid h-full gap-4 sm:grid-cols-12">
              <div className="relative min-h-[260px] overflow-hidden rounded-2xl border border-neutral-200 bg-gradient-to-br from-[#F5EFEA] to-[#EADFD5] sm:col-span-8 dark:border-white/10 dark:from-[#1A1A1E] dark:to-[#121216]">
                <img
                  src="/images/creator-desk.jpg"
                  alt={c.imageAlt}
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover"
                />
                <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 via-black/35 to-transparent p-4">
                  <p className="text-xs font-medium text-white">{c.imageCaption}</p>
                </div>
              </div>
              <div className="flex flex-col justify-between gap-4 sm:col-span-4">
                <div className="relative min-h-[140px] flex-1 overflow-hidden rounded-2xl border border-neutral-200 bg-neutral-100 dark:border-white/10 dark:bg-[#19191E]">
                  <img
                    src="/images/hero-studio.jpg"
                    alt={c.imageAlt}
                    referrerPolicy="no-referrer"
                    className="h-full w-full object-cover"
                  />
                </div>
                <div className="rounded-2xl bg-[#212121] p-4 text-white dark:border dark:border-white/10 dark:bg-[#19191E]">
                  <p className="text-[11px] font-medium text-neutral-400">
                    {locale === 'tr' ? '1 Yıllık Hedef' : locale === 'id' ? 'Target 1 Tahun' : '1-Year Target'}
                  </p>
                  <p className="mt-1 font-display text-lg font-extrabold text-[#F1641E] tabular-nums">
                    {formattedGoalIdr}
                  </p>
                  <p className="mt-1 flex items-center gap-1.5 text-[11px] text-neutral-300">
                    <ShieldCheck className="h-3.5 w-3.5 text-[#F1641E]" aria-hidden="true" />
                    <span>GoPay · QRIS · Bank IDR</span>
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 2. Local Payments & Market Strip */}
      <section className="border-b border-white/10 bg-[#212121] text-white dark:bg-[#141418]">
        <div className="mx-auto grid max-w-7xl grid-cols-2 divide-x divide-y divide-white/10 lg:grid-cols-4 lg:divide-y-0">
          {c.paymentStrip.map((item) => (
            <div key={item.label} className="px-5 py-6 text-center sm:px-6 lg:text-left">
              <p className="font-display text-base font-bold text-white sm:text-lg">
                {item.label}
              </p>
              <p className="mt-1 text-xs text-neutral-400">{item.sub}</p>
            </div>
          ))}
        </div>
      </section>

      {/* 3. Three Indonesia Creator Advantages */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8 lg:py-20">
        <div className="max-w-2xl">
          <p className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#F1641E]">
            <Globe2 className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{c.featuresKicker}</span>
          </p>
          <h2 className="mt-2 font-display text-3xl font-extrabold tracking-tight text-balance text-[#212121] sm:text-4xl dark:text-white">
            {c.featuresTitle}
          </h2>
        </div>

        <div className="mt-10 grid gap-5 lg:grid-cols-3">
          {c.features.map((feat, idx) => (
            <ScrollReveal key={feat.num} delayMs={idx * 80}>
              <div
                className={`group flex h-full flex-col justify-between rounded-2xl border p-7 transition-all duration-200 hover:-translate-y-0.5 ${
                  idx === 2
                    ? 'border-[#212121] bg-[#212121] text-white hover:border-[#F1641E]/55 dark:border-white/10 dark:bg-[#19191E]'
                    : 'border-neutral-200 bg-white hover:border-[#F1641E]/45 dark:border-white/10 dark:bg-[#151518]'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between">
                    <span
                      className={`text-xs font-semibold ${
                        idx === 2 ? 'text-neutral-400' : 'text-neutral-500 dark:text-neutral-400'
                      }`}
                    >
                      {feat.num}
                    </span>
                    <span className="transition-transform duration-200 group-hover:scale-110">
                      {idx === 0 ? (
                        <CalendarCheck2 className="h-5 w-5 text-[#F1641E]" aria-hidden="true" />
                      ) : idx === 1 ? (
                        <Palette className="h-5 w-5 text-[#F1641E]" aria-hidden="true" />
                      ) : (
                        <Printer className="h-5 w-5 text-[#F1641E]" aria-hidden="true" />
                      )}
                    </span>
                  </div>
                  <h3
                    className={`mt-4 font-display text-xl font-bold ${
                      idx === 2 ? 'text-white' : 'text-[#212121] dark:text-white'
                    }`}
                  >
                    {feat.title}
                  </h3>
                  <p
                    className={`mt-2.5 text-sm leading-relaxed ${
                      idx === 2 ? 'text-neutral-300' : 'text-neutral-600 dark:text-neutral-300'
                    }`}
                  >
                    {feat.desc}
                  </p>
                  {idx === 0 ? (
                    <SellerApp365Visual locale={locale} />
                  ) : idx === 1 ? (
                    <PersonalizationStudiosVisual locale={locale} />
                  ) : (
                    <PodFulfillmentVisual locale={locale} />
                  )}
                </div>
                <div
                  className={`mt-6 flex items-center gap-2 border-t pt-4 text-xs font-medium ${
                    idx === 2
                      ? 'border-white/10 text-neutral-400'
                      : 'border-neutral-200 text-neutral-500 dark:border-white/10 dark:text-neutral-400'
                  }`}
                >
                  <CheckCircle2 className="h-3.5 w-3.5 text-[#F1641E]" aria-hidden="true" />
                  <span>Indonesia Workspace Ready</span>
                </div>
              </div>
            </ScrollReveal>
          ))}
        </div>

        {/* 4. Interactive Rupiah Simulator */}
        <div className="mt-12">
          <ProfitMarginCalculator
            labels={c.calculator}
            currency={idrCurrency}
            rate={idrRate}
            locale="id"
            goalUsd={idrGoalUsd}
          />
        </div>
      </section>

      {/* 5. Indonesia FAQ */}
      <section className="border-t border-neutral-200 bg-white dark:border-white/10 dark:bg-[#111114]">
        <div className="mx-auto max-w-4xl px-4 py-16 sm:px-6 lg:px-8 lg:py-20">
          <h2 className="mb-8 text-center font-display text-2xl font-extrabold tracking-tight text-[#212121] sm:text-3xl dark:text-white">
            {c.faqTitle}
          </h2>
          <FaqAccordion faqs={[...c.faqs]} />
        </div>
      </section>

      {/* 6. Final CTA */}
      <section className="px-4 py-16 sm:px-6 lg:px-8">
        <div className="mx-auto flex max-w-7xl flex-col items-start justify-between gap-6 rounded-3xl bg-[#212121] px-6 py-12 text-white sm:px-10 lg:flex-row lg:items-center dark:border dark:border-white/10 dark:bg-[#19191E]">
          <div className="max-w-2xl">
            <p className="text-xs font-semibold text-[#FF8A4C]">{c.finalKicker}</p>
            <h2 className="mt-2 font-display text-2xl font-extrabold tracking-tight text-balance sm:text-3xl">
              {c.finalTitle}
            </h2>
            <p className="mt-2.5 text-sm leading-relaxed text-neutral-300">{c.finalSubtitle}</p>
          </div>
          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <a
              href={getSubdomainUrl('join')}
              className="inline-flex items-center gap-2 rounded-xl bg-[#F1641E] px-6 py-3.5 text-sm font-bold text-white transition hover:bg-[#D95314] whitespace-nowrap shrink-0"
            >
              <span>{c.finalPrimaryCta}</span>
              <ArrowRight className="h-4 w-4" />
            </a>
            <Link
              href="/login"
              className="inline-flex items-center rounded-xl border border-white/20 px-6 py-3.5 text-sm font-semibold text-white transition hover:bg-white/10 whitespace-nowrap shrink-0"
            >
              {c.finalSecondaryCta}
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
