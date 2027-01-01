import { Link } from '@/i18n/navigation';
import {
  ArrowRight,
  Award,
  BookOpen,
  CalendarCheck2,
  CheckCircle2,
  Compass,
  PlayCircle,
  Sparkles,
} from 'lucide-react';
import { CertificateShowcase } from '@/components/CertificateShowcase';
import { FaqAccordion, ScrollReveal, type FaqItem } from '@/components/LandingInteractive';
import { getSubdomainUrl } from '@/lib/config/domains';

interface AcademyLandingViewProps {
  locale: 'en' | 'tr' | 'id';
}

const ACADEMY_COPY = {
  en: {
    metaLine: '6 Phases · 32 Video Lessons (00–31) · 365-Day Workflow · QR Certificate',
    heroTitle: 'Learn the Hybrid Etsy Sales Machine step by step—from zero setup to physical POD scaling.',
    heroSubtitle:
      'Podsy Pro Academy pairs 32 field-tested video lessons across 6 phases with our 365-Day Workflow, 30+ browser studios, real Etsy data validation, and a QR-verified Certificate of Participation.',
    primaryCta: 'View Curriculum Plans',
    secondaryCta: 'Student Sign In',
    imageAlt: 'Independent creator studying digital product design and shop strategy at a sunlit studio desk',
    imageCaption: '6 structured learning phases · 32 video lessons (Ders 00–31) + practical workflows',
    stats: [
      { value: '6 Phases', label: '32 Structured Video Lessons' },
      { value: '365 Days', label: 'Daily 45–60 Min Workflow' },
      { value: '30+ Studios', label: 'Browser Product & Mockup Labs' },
      { value: '100% Online', label: 'Self-Paced Member Access' },
    ],
    syllabusKicker: 'Academy Syllabus',
    syllabusTitle: 'Six progressive phases from clean shop launch to high-margin physical upsells',
    syllabusSubtitle:
      'Every lesson links directly to a practical tool inside your cockpit so you apply each step the same day.',
    phases: [
      {
        num: '01.',
        duration: 'Lessons 00 – 05',
        title: 'Foundation, Banking, Shop Setup & Safety',
        desc: 'Master the Hybrid Sales Machine, Bank Jago/Jenius readiness, clean desktop Etsy launch with Persona & 2FA, Indonesia fee math, and suspension red lines.',
        outcomes: ['4 core commitments & Hybrid model', 'Bank Jago/Jenius + Persona + 2FA', 'Rp 28k fee shield & 4 red lines'],
      },
      {
        num: '02.',
        duration: 'Lessons 06 – 10',
        title: 'Cockpit, Niche Strategy & Data Validation',
        desc: 'Activate your 365-Day Workflow, apply Cross-Niching with the 100 Proven Niches database, and validate markets with Etsy Market Insights + our Chrome extension.',
        outcomes: ['Cross-Niching & 100 Proven Niches', 'Etsy Market Insights 12-month data', '5-point competitor X-ray tracking'],
      },
      {
        num: '03.',
        duration: 'Lessons 11 – 15',
        title: 'Storefront, Creation, Mockups & 2026 SEO',
        desc: 'Set up your storefront in 20 minutes, produce 300 DPI products via 30+ studios & PodsyAI + Google Flow + Enhance, build 4-slide galleries, and apply 2026 Etsy SEO.',
        outcomes: ['30+ studios & Custom Personalization', 'Zero-cost PodsyAI + Flow + 300 DPI', '4-slide gallery & 2026 English SEO'],
      },
      {
        num: '04.',
        duration: 'Lessons 16 – 24',
        title: 'First 90 Days Cash Flow & Organic Growth',
        desc: 'Run zero-ad cash flow, trigger your first real order cleanly, bypass the 80 MB limit, stack bundles & automated coupons, plan US holidays, and double down via Etsy Stats.',
        outcomes: ['Compliant first order & 20-listing pace', 'Bundles, 3 auto-coupons & US calendar', 'Template messaging & Stats mastery'],
      },
      {
        num: '05.',
        duration: 'Lessons 25 – 29',
        title: 'Phase 2 Physical Printing (Printify POD)',
        desc: 'Once Day-90 payout holds lift, connect vetted US Printify providers, add 5 printed/framed/canvas upsell tiers to winners, expand across products, and manage net profit.',
        outcomes: ['US Printify providers (≥9.0 rating)', '5-tier poster/framed/canvas ladder', '5-step zero-error print fulfillment'],
      },
      {
        num: '06.',
        duration: 'Lessons 30 – 31',
        title: 'Graduation, QR Certificate & High-Class',
        desc: 'Complete the 5-point graduation checklist, unlock your QR-verified Digital Art House Certificate, and review optional US LLC & Payoneer readiness for multi-channel expansion.',
        outcomes: ['5-milestone graduation audit', 'QR-verified Participation Certificate', 'Optional US LLC & Payoneer roadmap'],
      },
    ],
    faqTitle: 'Academy Questions & Answers',
    faqs: [
      {
        q: 'Do I need graphic design or e-commerce experience before joining?',
        a: 'No prior experience is needed. Phase 01 starts from Lesson 00 with plain-language fundamentals, and our 30+ browser studios eliminate complex desktop design software.',
      },
      {
        q: 'How much time per day does the 365-Day Workflow require?',
        a: 'The daily desktop routine inside the 365-Day Workflow is structured around 45–60 focused minutes so students and working professionals can build steady momentum.',
      },
      {
        q: 'Are lessons and tools available in my language?',
        a: 'Yes. Members can switch seamlessly between Turkish, English, and Indonesian titles, lesson notes, and studio interfaces inside the cockpit.',
      },
      {
        q: 'How do I receive the QR-verified Certificate of Participation?',
        a: 'Upon completing the 5 graduation milestones covered in Lesson 30, you unlock an individually numbered, QR-verifiable Certificate of Participation issued by Digital Art House.',
      },
    ] satisfies FaqItem[],
    finalKicker: 'Begin Structured Learning',
    finalTitle: 'Build lasting creative and e-commerce skills at your own pace.',
    finalSubtitle:
      'Explore our transparent membership options and enter your unified Academy + 365-Day Seller Cockpit today.',
    finalPrimaryCta: 'Explore Membership Plans',
    finalSecondaryCta: 'Member Portal',
  },
  tr: {
    metaLine: '6 Faz · 32 Video Ders (Ders 00–31) · 365 Günlük Workflow · QR Sertifika',
    heroTitle: 'Sıfırdan ilk satışa ve Printify fiziksel baskı ölçeklemesine kadar Hibrit Etsy sistemini adım adım öğrenin.',
    heroSubtitle:
      'Podsy Pro Akademi; 6 faza bölünmüş 32 uygulamalı video dersi, 365 Günlük Workflow planını, 30+ tarayıcı içi tasarım stüdyosunu ve QR doğrulamalı Katılım Sertifikasını tek kokpitte birleştirir.',
    primaryCta: 'Eğitim Paketlerini İncele',
    secondaryCta: 'Üye Girişi Yap',
    imageAlt: 'Aydınlık çalışma masasında dijital ürün tasarımı ve mağaza stratejisi çalışan bağımsız üretici',
    imageCaption: '6 yapılandırılmış faz · 32 video ders (Ders 00–31) + uygulamalı şablonlar',
    stats: [
      { value: '6 Faz', label: '32 Adım Adım Video Ders' },
      { value: '365 Gün', label: 'Günlük 45–60 Dk Workflow' },
      { value: '30+ Stüdyo', label: 'Ürün & Mockup Laboratuvarı' },
      { value: '%100 Online', label: 'Kendi Hızında Erişim' },
    ],
    syllabusKicker: 'Akademi Müfredatı',
    syllabusTitle: 'Sıfır kurulumdan 2. faz fiziksel baskı ölçeklemesine 6 net faz',
    syllabusSubtitle:
      'Her ders kokpitinizdeki ilgili araca doğrudan bağlanır; öğrendiğiniz adımı aynı gün mağazanızda uygularsınız.',
    phases: [
      {
        num: '01.',
        duration: 'Ders 00 – 05',
        title: 'Temel Kurulum, Banka, Mağaza ve Güvenlik',
        desc: 'Hibrit Satış Makinesi, Bank Jago/Jenius hazırlığı, VPN’siz temiz Etsy mağaza açılışı, Persona + 2FA doğrulaması, Endonezya kesinti matematiği ve kırmızı çizgiler.',
        outcomes: ['4 söz & 2 aşamalı Hibrit model', 'Bank Jago/Jenius + Persona + 2FA', 'Rp 28.000 tuzağı & 4 kırmızı çizgi'],
      },
      {
        num: '02.',
        duration: 'Ders 06 – 10',
        title: 'Sistem, Niş Stratejisi ve Veri Doğrulama',
        desc: 'PodsyPro SSO kokpiti ve 365 Workflow, Cross-Niching + 100 Kanıtlanmış Niş Veritabanı, Etsy Market Insights + Chrome uzantısı ile gerçek veri doğrulama ve rakip röntgeni.',
        outcomes: ['Cross-Niching & 100 Niş Veritabanı', 'Etsy Market Insights 12 aylık veri', '5 noktalı rakip ve listing takibi'],
      },
      {
        num: '03.',
        duration: 'Ders 11 – 15',
        title: 'Vitrin, Ürün Üretimi, Mockup ve 2026 SEO',
        desc: '20 dakikada vitrin & dijital iade politikası, 30+ şablonla Custom Personalization, PodsyAI + Google Flow + 300 DPI Enhance, 4’lü galeri ve 2026 Etsy İngilizce SEO.',
        outcomes: ['30+ şablon & Custom Personalization', 'Ek maliyetsiz PodsyAI + Flow + Enhance', '4’lü galeri & 2026 Etsy SEO kuralları'],
      },
      {
        num: '04.',
        duration: 'Ders 16 – 24',
        title: 'İlk 90 Gün Operasyonu ve Organik Büyüme',
        desc: 'Sıfır reklam nakit akışı, kurala uygun ilk sipariş aktivasyonu, 80 MB teslimat çözümü, Bundle, 3 otomatik kupon, ABD tatil takvimi, hazır İngilizce şablonlar ve Etsy Stats.',
        outcomes: ['İlk sipariş & 30 günde 20 temiz ürün', 'Bundle, 3 otomatik kupon & ABD takvimi', 'İngilizce bilmeden iletişim & Stats'],
      },
      {
        num: '05.',
        duration: 'Ders 25 – 29',
        title: '2. Faz Fiziksel Baskı (Printify POD)',
        desc: '90. gün kilidi kalktığında ABD Printify üretici seçimi, kazananlara 5’li poster/çerçeveli/kanvas upsell merdiveni, çoklu ürün çeşitliliği ve net kâr kontrolü.',
        outcomes: ['ABD Printify üreticileri (≥9.0 puan)', '5’li fiziksel baskı seçenek merdiveni', '5 adımlı sıfır hatalı baskı operasyonu'],
      },
      {
        num: '06.',
        duration: 'Ders 30 – 31',
        title: 'Mezuniyet, QR Sertifika ve High-Class',
        desc: '5 maddelik mezuniyet kontrolü, QR doğrulamalı Digital Art House Katılım Sertifikası ve Amazon/Walmart/Shopify genişlemesi için opsiyonel ABD LLC & Payoneer hazırlığı.',
        outcomes: ['5 kriterli mezuniyet kontrolü', 'QR doğrulamalı Katılım Sertifikası', 'Opsiyonel ABD LLC & Payoneer rehberi'],
      },
    ],
    faqTitle: 'Akademi Hakkında Sık Sorulanlar',
    faqs: [
      {
        q: 'Başlamak için tasarım veya e-ticaret tecrübesi gerekiyor mu?',
        a: 'Hayır. Faz 01 doğrudan Ders 00’dan sıfır bilgi seviyesine göre başlar; 30+ tarayıcı içi tasarım stüdyomuz karmaşık program ihtiyacını ortadan kaldırır.',
      },
      {
        q: '365 Günlük Workflow günde ne kadar zaman gerektirir?',
        a: 'Masaüstünde günlük görevler çalışanlar ve öğrenciler düşünülerek ortalama 45–60 dakikalık sürdürülebilir bir ritme göre planlanmıştır.',
      },
      {
        q: 'Dersler ve arayüz Türkçe olarak erişilebilir mi?',
        a: 'Evet. Tüm 6 faz / 32 ders müfredatı, açıklamalar ve stüdyo panelleri Türkçe, İngilizce ve Endonezce olarak tek tıkla kullanılabilir.',
      },
      {
        q: 'QR doğrulamalı Katılım Sertifikası nasıl alınır?',
        a: 'Ders 30’da yer alan 5 mezuniyet kriterini tamamladığınızda Digital Art House tarafından düzenlenen QR doğrulamalı benzersiz Katılım Sertifikanız açılır.',
      },
    ] satisfies FaqItem[],
    finalKicker: 'Planlı Eğitime Başlayın',
    finalTitle: 'Kendi hızınızda kalıcı e-ticaret ve tasarım becerisi edinin.',
    finalSubtitle:
      'Şeffaf üyelik seçeneklerini inceleyin ve bugün tek kokpitten 32 video derse ve 365 günlük asistana erişin.',
    finalPrimaryCta: 'Üyelik Planlarını Gör',
    finalSecondaryCta: 'Üye Girişi',
  },
  id: {
    metaLine: '6 Fase · 32 Pelajaran Video (00–31) · Workflow 365 Hari · Sertifikat QR',
    heroTitle: 'Pelajari Mesin Penjualan Hibrida Etsy langkah demi langkah—dari buka toko hingga scaling cetak fisik.',
    heroSubtitle:
      'Podsy Pro Academy memadukan 32 pelajaran video praktis dalam 6 fase, Workflow 365 Hari, 30+ studio browser, validasi data asli Etsy, dan Sertifikat Partisipasi terverifikasi QR.',
    primaryCta: 'Lihat Paket Belajar',
    secondaryCta: 'Masuk Anggota',
    imageAlt: 'Kreator independen mempelajari desain produk digital dan strategi toko di meja studio terang',
    imageCaption: '6 fase terstruktur · 32 pelajaran video (Pelajaran 00–31) + panduan praktis',
    stats: [
      { value: '6 Fase', label: '32 Pelajaran Video Terpandu' },
      { value: '365 Hari', label: 'Ritme 45–60 Menit/Hari' },
      { value: '30+ Studio', label: 'Lab Desain & Mockup Browser' },
      { value: '100% Online', label: 'Belajar Sesuai Jadwal' },
    ],
    syllabusKicker: 'Silabus Akademi',
    syllabusTitle: 'Enam fase bertahap dari pembukaan toko hingga upsell cetak fisik margin tinggi',
    syllabusSubtitle:
      'Setiap modul terhubung langsung ke alat praktik di kokpit Anda agar teori langsung dipraktikkan hari itu juga.',
    phases: [
      {
        num: '01.',
        duration: 'Pelajaran 00 – 05',
        title: 'Fondasi, Bank, Pembukaan Toko & Keamanan',
        desc: 'Kuasai model Hibrida, persiapan Bank Jago/Jenius, buka toko Etsy tanpa VPN + Persona & 2FA, hitungan biaya Indonesia, dan 4 garis merah anti-suspend.',
        outcomes: ['4 komitmen & model Hibrida', 'Bank Jago/Jenius + Persona + 2FA', 'Hindari potongan Rp 28.000 & garis merah'],
      },
      {
        num: '02.',
        duration: 'Pelajaran 06 – 10',
        title: 'Sistem, Strategi Niche & Validasi Data',
        desc: 'Aktifkan Workflow 365 Hari, terapkan Cross-Niching dari Database 100 Niche Terbukti, validasi dengan Etsy Market Insights + Ekstensi Chrome, dan audit kompetitor.',
        outcomes: ['Cross-Niching & 100 Niche Terbukti', 'Data 12 bulan Etsy Market Insights', 'Bedah 5 titik kompetitor & listing'],
      },
      {
        num: '03.',
        duration: 'Pelajaran 11 – 15',
        title: 'Etalase, Produksi, Mockup & SEO 2026',
        desc: 'Rapikan etalase & kebijakan digital 20 menit, buat produk 300 DPI dengan 30+ studio & PodsyAI + Google Flow + Enhance, galeri 4 slide, dan SEO Etsy 2026.',
        outcomes: ['30+ studio & Custom Personalization', 'Alur PodsyAI + Google Flow + 300 DPI', 'Galeri 4 slide & SEO Inggris 2026'],
      },
      {
        num: '04.',
        duration: 'Pelajaran 16 – 24',
        title: 'Operasi 90 Hari Pertama & Pertumbuhan Organik',
        desc: 'Kelola arus kas nol iklan, aktivasi pesanan nyata pertama, solusi batas file 80 MB, Bundle, 3 kupon otomatis, kalender AS, template chat Inggris, dan Etsy Stats.',
        outcomes: ['Pesanan pertama aman & target 20 produk', 'Bundle, 3 kupon otomatis & kalender AS', 'Komunikasi template & analisis Stats'],
      },
      {
        num: '05.',
        duration: 'Pelajaran 25 – 29',
        title: 'Fase 2 Cetak Fisik (Printify POD)',
        desc: 'Setelah Hari ke-90, pilih produsen Printify AS, pasang 5 opsi upsell poster/bingkai/kanvas ke produk pemenang, perluas jenis produk, dan kontrol profit bersih.',
        outcomes: ['Produsen Printify AS (skor ≥9.0)', 'Tangga 5 opsi cetak/bingkai/kanvas', 'Checklist 5 langkah pesanan cetak'],
      },
      {
        num: '06.',
        duration: 'Pelajaran 30 – 31',
        title: 'Kelulusan, Sertifikat QR & High-Class',
        desc: 'Selesaikan 5 kriteria kelulusan, buka Sertifikat Partisipasi Digital Art House terverifikasi QR, dan pelajari persiapan opsional US LLC & Payoneer untuk multi-channel.',
        outcomes: ['Audit 5 kriteria kelulusan', 'Sertifikat Partisipasi QR', 'Peta jalan opsional US LLC & Payoneer'],
      },
    ],
    faqTitle: 'Pertanyaan Umum Akademi',
    faqs: [
      {
        q: 'Apakah harus bisa desain grafis sebelum mendaftar?',
        a: 'Tidak perlu. Fase 01 dimulai dari Pelajaran 00 untuk pemula, dan 30+ studio desain di browser memudahkan Anda tanpa software berat.',
      },
      {
        q: 'Berapa lama waktu belajar harian yang dibutuhkan?',
        a: 'Tugas harian di Workflow 365 Hari dirancang sekitar 45–60 menit per hari di desktop agar mudah dijaga konsistensinya.',
      },
      {
        q: 'Apakah materi tersedia dalam Bahasa Indonesia?',
        a: 'Ya. Seluruh 6 fase / 32 pelajaran, ringkasan materi, dan antarmuka kokpit mendukung Bahasa Indonesia, Inggris, dan Turki.',
      },
      {
        q: 'Bagaimana cara memperoleh Certificate of Participation QR?',
        a: 'Setelah menyelesaikan 5 kriteria kelulusan pada Pelajaran 30, sertifikat digital bernomor unik terverifikasi QR dari Digital Art House otomatis terbuka.',
      },
    ] satisfies FaqItem[],
    finalKicker: 'Mulai Belajar Terarah',
    finalTitle: 'Bangun keahlian e-commerce dan desain digital secara bertahap.',
    finalSubtitle:
      'Pilih paket keanggotaan transparan dan akses 32 materi video serta Workflow 365 Hari dari satu tempat.',
    finalPrimaryCta: 'Lihat Paket Keanggotaan',
    finalSecondaryCta: 'Portal Anggota',
  },
} as const;

export function AcademyLandingView({ locale }: AcademyLandingViewProps) {
  const c = ACADEMY_COPY[locale];

  return (
    <div className="bg-[#F5F5F5] text-[#212121] dark:bg-[#0E0E10] dark:text-[#F5F5F5]">
      {/* 1. Editorial Academy Hero */}
      <section className="border-b border-neutral-200 bg-white dark:border-white/10 dark:bg-[#111114]">
        <div className="mx-auto grid max-w-7xl gap-10 px-4 py-14 sm:px-6 lg:grid-cols-12 lg:items-stretch lg:gap-12 lg:px-8 lg:py-20">
          <div className="flex flex-col justify-center lg:col-span-6">
            <p className="text-xs font-medium text-neutral-500 dark:text-neutral-400">
              {c.metaLine}
            </p>
            <h1 className="mt-4 font-display text-[clamp(2.25rem,4vw,3.45rem)] font-extrabold leading-[1.08] tracking-tight text-balance text-[#212121] dark:text-white">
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
                <PlayCircle className="h-4 w-4" aria-hidden="true" />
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
            <div className="relative h-full min-h-[290px] overflow-hidden rounded-2xl border border-neutral-200 bg-gradient-to-br from-[#F5EFEA] to-[#EADFD5] dark:border-white/10 dark:from-[#1A1A1E] dark:to-[#121216]">
              <img
                src="/images/creator-desk.jpg"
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

      {/* 2. Academy Overview Strip */}
      <section className="border-b border-white/10 bg-[#212121] text-white dark:bg-[#141418]">
        <div className="mx-auto grid max-w-7xl grid-cols-2 divide-x divide-y divide-white/10 lg:grid-cols-4 lg:divide-y-0">
          {c.stats.map((stat) => (
            <div key={stat.label} className="px-5 py-7 text-center sm:px-6 lg:text-left">
              <p className="font-display text-2xl font-extrabold text-white tabular-nums sm:text-3xl">
                {stat.value}
              </p>
              <p className="mt-1 text-xs font-medium text-neutral-400">{stat.label}</p>
            </div>
          ))}
        </div>
      </section>

      {/* 3. Structured 4-Phase Curriculum Bento */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8 lg:py-20">
        <div className="max-w-2xl">
          <p className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#F1641E]">
            <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{c.syllabusKicker}</span>
          </p>
          <h2 className="mt-2 font-display text-3xl font-extrabold tracking-tight text-balance text-[#212121] sm:text-4xl dark:text-white">
            {c.syllabusTitle}
          </h2>
          <p className="mt-3 text-sm leading-relaxed text-neutral-600 sm:text-base dark:text-neutral-400">
            {c.syllabusSubtitle}
          </p>
        </div>

        <div className="mt-10 grid gap-5 lg:grid-cols-2">
          {c.phases.map((phase, idx) => {
            const isFinalPhase = idx === c.phases.length - 1;
            const pct = Math.round(((idx + 1) / c.phases.length) * 100);
            return (
              <ScrollReveal key={phase.num} delayMs={idx * 70}>
                <div
                  className={`group flex h-full flex-col justify-between rounded-2xl border p-7 transition-all duration-200 hover:-translate-y-0.5 ${
                    isFinalPhase
                      ? 'border-[#212121] bg-[#212121] text-white hover:border-[#F1641E]/55 dark:border-white/15 dark:bg-[#19191E] dark:hover:border-[#F1641E]/55'
                      : 'border-neutral-200 bg-white hover:border-[#F1641E]/45 dark:border-white/10 dark:bg-[#151518] dark:hover:border-[#F1641E]/45'
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between gap-3">
                      <span className="font-mono text-xs font-bold text-[#F1641E] tabular-nums">
                        {phase.num} {phase.duration}
                      </span>
                      <span className="transition-transform duration-200 group-hover:scale-110">
                        {idx === 0 ? (
                          <Compass className="h-5 w-5 text-[#F1641E]" aria-hidden="true" />
                        ) : idx === 1 || idx === 2 ? (
                          <Sparkles className="h-5 w-5 text-[#F1641E]" aria-hidden="true" />
                        ) : idx === 3 || idx === 4 ? (
                          <CalendarCheck2 className="h-5 w-5 text-[#F1641E]" aria-hidden="true" />
                        ) : (
                          <Award className="h-5 w-5 text-[#F1641E]" aria-hidden="true" />
                        )}
                      </span>
                    </div>
                    <div
                      className={`mt-3 h-1 w-full overflow-hidden rounded-full ${
                        isFinalPhase ? 'bg-white/10' : 'bg-neutral-100 dark:bg-white/10'
                      }`}
                      aria-hidden="true"
                    >
                      <div
                        className="animate-progress-grow h-full rounded-full bg-gradient-to-r from-[#F1641E] to-[#FF8A4C]"
                        style={{
                          width: `${pct}%`,
                          animationDelay: `${idx * 110}ms`,
                        }}
                      />
                    </div>
                    <h3
                      className={`mt-4 font-display text-xl font-bold sm:text-2xl ${
                        isFinalPhase ? 'text-white' : 'text-[#212121] dark:text-white'
                      }`}
                    >
                      {phase.title}
                    </h3>
                    <p
                      className={`mt-2.5 text-sm leading-relaxed ${
                        isFinalPhase ? 'text-neutral-300' : 'text-neutral-600 dark:text-neutral-300'
                      }`}
                    >
                      {phase.desc}
                    </p>
                  </div>

                  <ul
                    className={`mt-6 space-y-2 border-t pt-4 ${
                      isFinalPhase ? 'border-white/10' : 'border-neutral-200 dark:border-white/10'
                    }`}
                  >
                    {phase.outcomes.map((item, oIdx) => (
                      <li
                        key={item}
                        className={`flex items-center gap-2 text-xs font-medium transition-transform duration-200 group-hover:translate-x-0.5 ${
                          isFinalPhase ? 'text-neutral-200' : 'text-neutral-700 dark:text-neutral-300'
                        }`}
                        style={{ transitionDelay: `${oIdx * 40}ms` }}
                      >
                        <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-[#F1641E]" aria-hidden="true" />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </ScrollReveal>
            );
          })}
        </div>
      </section>

      {/* 4. Official Certificate Showcase */}
      <CertificateShowcase locale={locale} />

      {/* 5. Academy FAQ */}
      <section className="mx-auto max-w-4xl px-4 py-16 sm:px-6 lg:px-8 lg:py-20">
        <h2 className="mb-8 text-center font-display text-2xl font-extrabold tracking-tight text-[#212121] sm:text-3xl dark:text-white">
          {c.faqTitle}
        </h2>
        <FaqAccordion faqs={[...c.faqs]} />
      </section>

      {/* 6. Calm Enrollment Footer CTA */}
      <section className="px-4 pb-20 sm:px-6 lg:px-8">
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
