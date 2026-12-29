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
    metaLine: 'Structured Video Curriculum · 365-Day Daily Playbook · UK Issued Certificate',
    heroTitle: 'Learn Etsy storefront craft step by step—from first design to daily operations.',
    heroSubtitle:
      'Podsy Pro Academy pairs clear, zero-fluff video lessons with a guided 365-Day daily routine, original personalization workflows, and an officially numbered Certificate of Participation.',
    primaryCta: 'View Curriculum Plans',
    secondaryCta: 'Student Sign In',
    imageAlt: 'Independent creator studying digital product design and shop strategy at a sunlit studio desk',
    imageCaption: '4 structured learning phases · Video tutorials + downloadable PDF playbooks',
    stats: [
      { value: '4 Phases', label: 'Guided Video Syllabus' },
      { value: '365 Days', label: 'Daily 20-Min Practice' },
      { value: '28+ Studios', label: 'Hands-On Design Labs' },
      { value: '100% Online', label: 'Self-Paced Member Access' },
    ],
    syllabusKicker: 'Academy Syllabus',
    syllabusTitle: 'Four progressive stages from zero experience to confident shop operations',
    syllabusSubtitle:
      'Every phase links directly to a practical tool inside your cockpit so you apply each lesson the same day.',
    phases: [
      {
        num: '01.',
        duration: 'Weeks 1 – 2',
        title: 'Storefront Foundations & Best Practices',
        desc: 'Understand Etsy buyer psychology, trademark & copyright safety, clean shop branding, and step-by-step account setup without guesswork.',
        outcomes: ['Shop identity & banner checklist', 'Brand & copyright essentials', 'Shop connection walkthrough'],
      },
      {
        num: '02.',
        duration: 'Weeks 3 – 6',
        title: 'Personalization Craft & Design Labs',
        desc: 'Practice creating original printable planners, name prints, pet keepsakes, and typography posters using our 28+ built-in browser studios.',
        outcomes: ['300 DPI print-ready export workflow', 'Custom order handling templates', 'Cohesive mock-up photography rules'],
      },
      {
        num: '03.',
        duration: 'Months 2 – 4',
        title: 'Search Visibility, Pricing & Conversion',
        desc: 'Learn keyword intent mapping, clean 13-tag architecture, transparent profit margin calculations, and persuasive buyer descriptions.',
        outcomes: ['Keyword & tag planning worksheets', 'Interactive pricing & fee calculation', 'Listing photo sequence rubric'],
      },
      {
        num: '04.',
        duration: 'Months 5 – 12',
        title: '365-Day Consistency & Production Scaling',
        desc: 'Maintain momentum with daily 20-minute guided tasks, seasonal holiday calendars, and preparation for transparent Print-on-Demand fulfillment.',
        outcomes: ['Daily habit streak & milestones', 'Seasonal catalog launch calendar', 'Completion Certificate unlock'],
      },
    ],
    faqTitle: 'Academy Questions & Answers',
    faqs: [
      {
        q: 'Do I need graphic design or e-commerce experience before joining?',
        a: 'No prior experience is needed. Phase 01 starts with plain-language fundamentals, and our browser-based studios eliminate complex desktop design software.',
      },
      {
        q: 'How much time per day does the 365-Day program require?',
        a: 'Each day inside the 365-Day Assistant is scoped to roughly 20–30 minutes so students, parents, and full-time workers can stay consistent.',
      },
      {
        q: 'Are video lessons available in my language?',
        a: 'Yes. Members can switch seamlessly between English, Turkish, and Indonesian captions, worksheets, and interactive studio interfaces inside the cockpit.',
      },
      {
        q: 'How do I receive the Certificate of Participation?',
        a: 'Upon completing your structured track inside the Academy cockpit, you unlock an individually numbered digital Certificate of Participation issued by Digital Art House.',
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
    metaLine: 'Yapılandırılmış Video Müfredatı · 365 Günlük Çalışma Disiplini · Katılım Sertifikası',
    heroTitle: 'Sıfırdan ilk satışa ve günlük mağaza yönetimine kadar Etsy zanaatını adım adım öğrenin.',
    heroSubtitle:
      'Podsy Pro Akademi; sade ve uygulamalı video dersleri, 365 Günlük rehber çalışma planını, tarayıcı içi kişiselleştirme stüdyolarını ve doğrulanabilir Katılım Sertifikasını tek kokpitte birleştirir.',
    primaryCta: 'Eğitim Paketlerini İncele',
    secondaryCta: 'Üye Girişi Yap',
    imageAlt: 'Aydınlık çalışma masasında dijital ürün tasarımı ve mağaza stratejisi çalışan bağımsız üretici',
    imageCaption: '4 aşamalı yapılandırılmış müfredat · Video eğitimler + PDF çalışma kılavuzları',
    stats: [
      { value: '4 Faz', label: 'Adım Adım Video Müfredat' },
      { value: '365 Gün', label: 'Günlük 20 Dk Uygulama' },
      { value: '28+ Stüdyo', label: 'Uygulamalı Tasarım Laboratuvarı' },
      { value: '%100 Online', label: 'Kendi Hızında Erişim' },
    ],
    syllabusKicker: 'Akademi Müfredatı',
    syllabusTitle: 'Sıfır bilgiden sistemli mağaza yönetimine dört net aşama',
    syllabusSubtitle:
      'Her eğitim fazı kokpitinizdeki ilgili araca doğrudan bağlanır; öğrendiğiniz konuyu aynı gün uygulamaya dökersiniz.',
    phases: [
      {
        num: '01.',
        duration: '1 – 2. Hafta',
        title: 'Mağaza Temelleri ve Doğru Kurulum',
        desc: 'Etsy alıcı psikolojisini, marka/telif hakkı güvenliğini, doğru mağaza kimliği kurulumunu ve sıfırdan mağaza açılışını net adımlarla öğrenin.',
        outcomes: ['Mağaza kimliği & banner kontrol listesi', 'Marka ve telif hakkı temelleri', 'Adım adım mağaza bağlantı rehberi'],
      },
      {
        num: '02.',
        duration: '3 – 6. Hafta',
        title: 'Kişiselleştirme Zanaatı ve Tasarım Laboratuvarları',
        desc: '28+ dahili tasarım stüdyosuyla 300 DPI yazdırılabilir planlayıcılar, isimli aile/evcil hayvan baskıları ve tipografi posterleri üretme pratiği yapın.',
        outcomes: ['300 DPI baskıya hazır dışa aktarım', 'Kişiye özel sipariş karşılama akışı', 'Tutarlı mock-up sunum standartları'],
      },
      {
        num: '03.',
        duration: '2 – 4. Ay',
        title: 'Arama Görünürlüğü, Fiyatlandırma ve Dönüşüm',
        desc: 'Alıcı arama niyeti okuma, 13 etiket mimarisi, net kâr marjı hesaplama ve ikna edici ürün açıklamaları yazma becerisi kazanın.',
        outcomes: ['Anahtar kelime & etiket çalışma şablonları', 'Etsy kesinti ve kâr marjı analizi', '10 görsellik ilan sıralama kuralı'],
      },
      {
        num: '04.',
        duration: '5 – 12. Ay',
        title: '365 Gün Süreklilik ve Ölçekleme',
        desc: 'Günlük 20 dakikalık görev serisiyle disiplininizi koruyun, sezonluk tatil takvimlerine hazırlanın ve şeffaf POD üretimine geçin.',
        outcomes: ['Günlük seri ve kilometre taşı takibi', 'Yıllık sezonluk ürün takvimi', 'Katılım Sertifikası hak edişi'],
      },
    ],
    faqTitle: 'Akademi Hakkında Sık Sorulanlar',
    faqs: [
      {
        q: 'Başlamak için tasarım veya e-ticaret tecrübesi gerekiyor mu?',
        a: 'Hayır. 01. Faz en temel kavramlardan başlar ve tarayıcı içi tasarım stüdyolarımız karmaşık grafik programlarına olan ihtiyacı ortadan kaldırır.',
      },
      {
        q: '365 Günlük program günde ne kadar zaman ayırmamı gerektirir?',
        a: 'Günlük görevler çalışanlar ve öğrenciler düşünülerek ortalama 20–30 dakikada tamamlanacak şekilde planlanmıştır.',
      },
      {
        q: 'Dersler ve arayüz Türkçe olarak erişilebilir mi?',
        a: 'Evet. Tüm müfredat, görev açıklamaları ve stüdyo panelleri Türkçe, İngilizce ve Endonezce olarak tek tıkla kullanılabilir.',
      },
      {
        q: 'Katılım Sertifikası nasıl alınır?',
        a: 'Akademi kokpitindeki modül takibinizi tamamladığınızda Digital Art House (Tasarım ve Teknoloji Topluluğu) tarafından düzenlenen benzersiz numaralı Katılım Sertifikanız açılır.',
      },
    ] satisfies FaqItem[],
    finalKicker: 'Planlı Eğitime Başlayın',
    finalTitle: 'Kendi hızınızda kalıcı e-ticaret ve tasarım becerisi edinin.',
    finalSubtitle:
      'Şeffaf üyelik seçeneklerini inceleyin ve bugün tek kokpitten video derslere ve 365 günlük asistana erişin.',
    finalPrimaryCta: 'Üyelik Planlarını Gör',
    finalSecondaryCta: 'Üye Girişi',
  },
  id: {
    metaLine: 'Kurikulum Video Terstruktur · Rencana Harian 365 Hari · Sertifikat Partisipasi',
    heroTitle: 'Pelajari keterampilan toko Etsy langkah demi langkah—dari desain pertama hingga operasional harian.',
    heroSubtitle:
      'Podsy Pro Academy menggabungkan video tutorial praktis, rutinitas terpandu 365 Hari, studio personalisasi berbasis browser, dan Certificate of Participation bernomor unik.',
    primaryCta: 'Lihat Paket Belajar',
    secondaryCta: 'Masuk Anggota',
    imageAlt: 'Kreator independen mempelajari desain produk digital dan strategi toko di meja studio terang',
    imageCaption: '4 fase kurikulum terstruktur · Video pembelajaran + panduan PDF praktis',
    stats: [
      { value: '4 Fase', label: 'Silabus Video Terpandu' },
      { value: '365 Hari', label: 'Praktik 20 Menit/Hari' },
      { value: '28+ Studio', label: 'Lab Desain Praktis' },
      { value: '100% Online', label: 'Belajar Sesuai Jadwal' },
    ],
    syllabusKicker: 'Silabus Akademi',
    syllabusTitle: 'Empat tahap bertahap dari pemula hingga siap mengelola toko global',
    syllabusSubtitle:
      'Setiap modul terhubung langsung ke alat praktik di kokpit Anda agar teori langsung dipraktikkan hari itu juga.',
    phases: [
      {
        num: '01.',
        duration: 'Minggu 1 – 2',
        title: 'Fondasi Toko & Persiapan Awal',
        desc: 'Pahami cara kerja Etsy, keamanan hak cipta & merek dagang, identitas toko yang rapi, dan persiapan akun dari nol.',
        outcomes: ['Checklist identitas & banner toko', 'Dasar merek & hak cipta', 'Panduan menghubungkan toko'],
      },
      {
        num: '02.',
        duration: 'Minggu 3 – 6',
        title: 'Keahlian Personalisasi & Lab Desain',
        desc: 'Latihan membuat planner cetak 300 DPI, poster nama keluarga/hewan peliharaan, dan tipografi modern lewat 28+ studio browser.',
        outcomes: ['Ekspor file cetak 300 DPI', 'Alur pengerjaan pesanan kustom', 'Standar foto & mock-up konsisten'],
      },
      {
        num: '03.',
        duration: 'Bulan 2 – 4',
        title: 'Visibilitas Pencarian, Harga & Konversi',
        desc: 'Kuasai pemetaan niat pencari, struktur 13 tag, perhitungan margin keuntungan bersih, dan deskripsi produk yang jelas.',
        outcomes: ['Lembar kerja riset kata kunci', 'Simulasi biaya & margin Etsy', 'Urutan 10 gambar produk optimal'],
      },
      {
        num: '04.',
        duration: 'Bulan 5 – 12',
        title: 'Konsistensi 365 Hari & Skala Produksi',
        desc: 'Pertahankan momentum harian 20 menit, persiapkan katalog musiman, dan siapkan layanan Print-on-Demand transparan.',
        outcomes: ['Pelacakan streak harian', 'Kalender peluncuran musiman', 'Sertifikat Kelulusan Program'],
      },
    ],
    faqTitle: 'Pertanyaan Umum Akademi',
    faqs: [
      {
        q: 'Apakah harus bisa desain grafis sebelum mendaftar?',
        a: 'Tidak perlu. Fase 01 dimulai dari dasar, dan ke-28 studio desain di browser memudahkan Anda tanpa software berat.',
      },
      {
        q: 'Berapa lama waktu belajar harian yang dibutuhkan?',
        a: 'Tugas harian di Asisten 365 Hari dirancang cukup 20–30 menit per hari agar cocok untuk pekerja maupun mahasiswa.',
      },
      {
        q: 'Apakah materi tersedia dalam Bahasa Indonesia?',
        a: 'Ya. Seluruh antarmuka kokpit, panduan harian, dan materi pendukung mendukung Bahasa Indonesia, Inggris, dan Turki.',
      },
      {
        q: 'Bagaimana cara memperoleh Certificate of Participation?',
        a: 'Setelah menyelesaikan jalur pembelajaran di kokpit Akademi, sertifikat digital bernomor unik dari Digital Art House (Komunitas Desain & Teknologi) otomatis terbuka.',
      },
    ] satisfies FaqItem[],
    finalKicker: 'Mulai Belajar Terarah',
    finalTitle: 'Bangun keahlian e-commerce dan desain digital secara bertahap.',
    finalSubtitle:
      'Pilih paket keanggotaan transparan dan akses materi video serta Asisten 365 Hari dari satu tempat.',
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
          {c.phases.map((phase, idx) => (
            <ScrollReveal key={phase.num} delayMs={idx * 80}>
              <div
                className={`group flex h-full flex-col justify-between rounded-2xl border p-7 transition-all duration-200 hover:-translate-y-0.5 ${
                  idx === 3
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
                      ) : idx === 1 ? (
                        <Sparkles className="h-5 w-5 text-[#F1641E]" aria-hidden="true" />
                      ) : idx === 2 ? (
                        <CalendarCheck2 className="h-5 w-5 text-[#F1641E]" aria-hidden="true" />
                      ) : (
                        <Award className="h-5 w-5 text-[#F1641E]" aria-hidden="true" />
                      )}
                    </span>
                  </div>
                  <div
                    className={`mt-3 h-1 w-full overflow-hidden rounded-full ${
                      idx === 3 ? 'bg-white/10' : 'bg-neutral-100 dark:bg-white/10'
                    }`}
                    aria-hidden="true"
                  >
                    <div
                      className="animate-progress-grow h-full rounded-full bg-gradient-to-r from-[#F1641E] to-[#FF8A4C]"
                      style={{
                        width: `${(idx + 1) * 25}%`,
                        animationDelay: `${idx * 140}ms`,
                      }}
                    />
                  </div>
                  <h3
                    className={`mt-4 font-display text-xl font-bold sm:text-2xl ${
                      idx === 3 ? 'text-white' : 'text-[#212121] dark:text-white'
                    }`}
                  >
                    {phase.title}
                  </h3>
                  <p
                    className={`mt-2.5 text-sm leading-relaxed ${
                      idx === 3 ? 'text-neutral-300' : 'text-neutral-600 dark:text-neutral-300'
                    }`}
                  >
                    {phase.desc}
                  </p>
                </div>

                <ul
                  className={`mt-6 space-y-2 border-t pt-4 ${
                    idx === 3 ? 'border-white/10' : 'border-neutral-200 dark:border-white/10'
                  }`}
                >
                  {phase.outcomes.map((item, oIdx) => (
                    <li
                      key={item}
                      className={`flex items-center gap-2 text-xs font-medium transition-transform duration-200 group-hover:translate-x-0.5 ${
                        idx === 3 ? 'text-neutral-200' : 'text-neutral-700 dark:text-neutral-300'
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
          ))}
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
