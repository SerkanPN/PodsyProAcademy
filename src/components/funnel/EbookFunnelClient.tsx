'use client';

import { useState } from 'react';
import {
  ArrowRight,
  Award,
  BarChart3,
  BookOpen,
  Calendar,
  Check,
  CheckCircle2,
  Copy,
  Cpu,
  Download,
  ExternalLink,
  Gift,
  Globe2,
  Layers,
  Lock,
  ShieldCheck,
  Sparkles,
  Users,
  Video,
} from 'lucide-react';
import { FunnelShell } from '@/components/funnel/FunnelShell';
import { ScrollReveal } from '@/components/LandingInteractive';
import { buildFunnelLink, PRIORITY_READER_CODE } from '@/lib/funnel/types';

const PROFESSION_OPTIONS = [
  'Karyawan',
  'Mahasiswa',
  'Freelancer',
  'Ibu Rumah Tangga',
  'Pengusaha / Wiraswasta',
  'Lainnya',
] as const;

const HERO_KPIS = [
  { value: '15+ Tahun', label: 'Pengalaman Lapangan E-Commerce Global' },
  { value: '400+', label: 'Toko Amazon & Etsy Dikelola' },
  { value: '200+', label: 'Analisis Data Toko Asli' },
  { value: '0', label: 'Jualan Mimpi & Janji Kaya Instan' },
];

const INSIDE_CARDS = [
  {
    num: '01',
    title: 'Realita Modal Awal di Indonesia',
    desc: 'Berapa biaya sebenarnya untuk mulai dari Indonesia menggunakan rekening lokal (Bank Jago / Jenius) tanpa stok, tanpa gudang, dan tanpa bakar uang iklan.',
  },
  {
    num: '02',
    title: '10 Mitos vs. Fakta Terbesar di Etsy',
    desc: 'Fakta asli di balik isu Payoneer/perusahaan AS, mitos toko satu niche, keharusan upload ratusan produk, langganan tool mahal, Canva Pro, hingga kendala Bahasa Inggris.',
  },
  {
    num: '03',
    title: 'Mengenal Ekosistem PodsyPro Academy',
    desc: 'Bagaimana pemula tanpa latar belakang desain maupun e-commerce membangun toko berstandar pasar AS & Eropa dengan sistem kerja terstruktur.',
  },
  {
    num: '04',
    title: 'Hadiah Kejutan di Halaman Terakhir',
    desc: 'Kalender Hari Spesial Etsy AS 2027 (lengkap dengan jadwal persiapan 45–60 hari sebelumnya) + Kode Prioritas Pembaca untuk akses khusus.',
    highlight: true,
  },
];

const ECOSYSTEM_FEATURES = [
  {
    icon: Cpu,
    title: '30+ Software Produksi Otomatis',
    desc: 'Buat produk cetak & Custom Personalization berstandar pasar AS tanpa Canva Pro atau Photoshop.',
  },
  {
    icon: Globe2,
    title: 'Etalase & SEO Otomatis',
    desc: 'Struktur judul, tag, dan visual mengikuti standar Etsy terbaru tanpa perlu fasih Bahasa Inggris.',
  },
  {
    icon: BarChart3,
    title: 'Analisis Data Toko Asli',
    desc: 'Riset berbasis data nyata tanpa harus langganan tool riset mahal setiap bulan.',
  },
  {
    icon: Calendar,
    title: '365-Day Workflow App',
    desc: 'Panduan tugas harian jelas selama 45–60 menit per hari sepanjang tahun.',
  },
  {
    icon: Video,
    title: 'Live Zoom & Komunitas 24/7',
    desc: 'Pendampingan aktif dan sesi tanya-jawab rutin dalam Bahasa Indonesia.',
  },
  {
    icon: Award,
    title: 'Sertifikat Kelulusan QR',
    desc: 'Diberikan khusus bagi lulusan yang benar-benar membangun toko aktif.',
  },
];

export function EbookFunnelClient() {
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [email, setEmail] = useState('');
  const [whatsapp, setWhatsapp] = useState('');
  const [city, setCity] = useState('');
  const [professionChoice, setProfessionChoice] = useState('');
  const [customProfession, setCustomProfession] = useState('');
  const [website, setWebsite] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copiedCode, setCopiedCode] = useState(false);

  const [submittedState, setSubmittedState] = useState<{
    firstName: string;
    fullName: string;
    email: string;
    whatsapp: string;
    city: string;
    downloadUrl: string;
    viewUrl: string;
    priorityCode: string;
  } | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    const finalProfession =
      professionChoice === 'Lainnya' ? customProfession.trim() : professionChoice.trim();

    if (!finalProfession) {
      setError('Mohon pilih atau isi profesi / kesibukan Anda saat ini.');
      return;
    }

    setSubmitting(true);
    try {
      const searchParams =
        typeof window !== 'undefined' ? new URLSearchParams(window.location.search) : null;

      const res = await fetch('/api/funnel/submit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          kind: 'ebook',
          firstName,
          lastName,
          email,
          whatsapp,
          city,
          profession: finalProfession,
          website,
          utmSource: searchParams?.get('utm_source') || '',
          utmMedium: searchParams?.get('utm_medium') || '',
          utmCampaign: searchParams?.get('utm_campaign') || '',
        }),
      });

      const payload = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(payload.error || 'Gagal mengirim formulir. Mohon periksa kembali data Anda.');
        return;
      }

      setSubmittedState({
        firstName: firstName.trim(),
        fullName: `${firstName.trim()} ${lastName.trim()}`.trim(),
        email: email.trim(),
        whatsapp: whatsapp.trim(),
        city: city.trim(),
        downloadUrl: payload.downloadUrl || '/api/funnel/ebook',
        viewUrl: payload.viewUrl || '/api/funnel/ebook?view=1',
        priorityCode: payload.priorityCode || PRIORITY_READER_CODE,
      });
    } catch {
      setError('Terjadi kendala koneksi. Mohon coba beberapa saat lagi.');
    } finally {
      setSubmitting(false);
    }
  }

  function handleCopyCode(code: string) {
    if (typeof navigator !== 'undefined' && navigator.clipboard) {
      navigator.clipboard.writeText(code).catch(() => {});
      setCopiedCode(true);
      window.setTimeout(() => setCopiedCode(false), 2000);
    }
  }

  return (
    <FunnelShell
      activePage="form"
      ctaLabel="Unduh PDF Gratis"
      ctaHref="#lead-form"
    >
      {/* BÖLÜM 1: HERO */}
      <section className="relative overflow-hidden bg-[#212121] text-white">
        <div
          aria-hidden="true"
          className="saas-dot-grid-dark pointer-events-none absolute inset-0 opacity-60"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 right-0 h-[440px] w-[520px] rounded-full bg-[radial-gradient(circle,rgba(241,100,30,0.22)_0%,transparent_70%)] blur-2xl"
        />

        <div className="relative mx-auto max-w-6xl px-4 pb-16 pt-12 sm:px-6 lg:px-8 lg:pb-24 lg:pt-16">
          <div className="grid items-center gap-12 lg:grid-cols-12">
            {/* Left Copy */}
            <div className="lg:col-span-7">
              <p className="inline-flex flex-wrap items-center gap-2 border-l-2 border-[#F1641E] pl-3 font-mono text-[11px] font-bold uppercase tracking-[0.14em] text-[#FF9B6B]">
                PANDUAN VISUAL GRATIS • EDISI 2027 • DIGITAL ART HOUSE × PODSYPRO ACADEMY
              </p>

              <h1 className="mt-5 font-display text-3xl font-extrabold leading-[1.08] tracking-[-0.03em] text-balance text-white sm:text-5xl">
                Cara Berjualan di Etsy Tahun{' '}
                <span className="text-[#F1641E]">2027</span> — Rahasia Menghasilkan Dolar dari Indonesia
              </h1>

              <p className="mt-5 max-w-2xl text-base leading-relaxed text-neutral-300 sm:text-lg">
                Panduan ringkas 10 halaman bergaya infografis yang membongkar 10 mitos terbesar media sosial, realita modal awal di Indonesia, dan langkah realistis memulai dari nol tanpa janji kaya instan.
              </p>

              <div className="mt-8 flex flex-col items-start gap-3 sm:flex-row sm:items-center">
                <a
                  href="#lead-form"
                  className="btn-shimmer inline-flex items-center gap-2 rounded-xl bg-[#F1641E] px-7 py-4 text-sm font-bold text-white shadow-[0_14px_32px_-10px_rgba(241,100,30,0.65)] transition hover:-translate-y-0.5 hover:bg-[#D95314]"
                >
                  <span>Unduh Panduan Gratis Sekarang</span>
                  <ArrowRight className="h-4 w-4" />
                </a>
              </div>

              <p className="mt-3.5 flex flex-wrap items-center gap-2 text-xs text-neutral-400">
                <BookOpen className="h-3.5 w-3.5 text-[#F1641E]" />
                <span>
                  Format PDF Visual (10 Halaman) • Langsung dikirim &amp; bisa langsung diunduh • 100% Gratis
                </span>
              </p>
            </div>

            {/* Right Authentic E-Book Cover Visual (matches Page 1 of the PDF) */}
            <div className="lg:col-span-5">
              <div className="relative mx-auto max-w-[340px]">
                {/* Offset book spine depth */}
                <div
                  aria-hidden="true"
                  className="absolute inset-0 translate-x-3 translate-y-3 rounded-2xl border border-white/10 bg-[#141416]"
                />
                <div className="relative overflow-hidden rounded-2xl border border-white/15 bg-[#19191C] p-6 shadow-[0_32px_70px_-20px_rgba(0,0,0,0.8)]">
                  <span
                    aria-hidden="true"
                    className="animate-gold-sheen pointer-events-none absolute inset-y-0 left-0 w-1/3 bg-gradient-to-r from-transparent via-white/[0.08] to-transparent"
                  />

                  {/* Architectural top corner ticks */}
                  <div className="mb-5 flex items-center justify-center">
                    <span className="rounded-full border border-[#F1641E]/60 px-3 py-1 font-mono text-[9px] font-bold uppercase tracking-[0.16em] text-neutral-200">
                      DIGITAL ART HOUSE • PODSYPRO ACADEMY
                    </span>
                  </div>

                  <div className="space-y-1 font-display text-[32px] font-black leading-[1.02] tracking-tight text-white">
                    <div>CARA</div>
                    <div>BERJUALAN</div>
                    <div>DI ETSY</div>
                    <div>
                      TAHUN <span className="text-[#F1641E]">2027</span>
                    </div>
                  </div>

                  {/* Orange geometric hairline divider */}
                  <div className="relative my-5 h-px w-full overflow-hidden bg-[#F1641E]/40">
                    <span className="animate-flow-slide absolute inset-y-0 left-0 w-1/3 bg-[#F1641E]" />
                  </div>

                  <p className="text-xs leading-relaxed text-neutral-300">
                    Rahasia Menghasilkan Dolar — 10 Fakta yang Tidak Diceritakan Penjual Mimpi &amp; Panduan Memulai dari Nol
                  </p>

                  <div className="mt-5 flex items-start gap-2.5 rounded-xl border border-[#F1641E]/60 bg-[#F1641E]/10 p-3">
                    <Gift className="mt-0.5 h-4 w-4 shrink-0 text-[#F1641E]" />
                    <p className="text-[11px] leading-snug text-neutral-200">
                      <strong className="text-white">CATATAN PENTING:</strong> Baca sampai halaman terakhir — Kalender Hari Spesial Etsy AS 2027 menantimu di sana.
                    </p>
                  </div>

                  <div className="mt-4 flex items-center justify-between text-[10px] font-mono text-neutral-500">
                    <span>10 Halaman Visual PDF</span>
                    <span className="text-neutral-300">podsy.pro</span>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* 4 KPI Trust Strip */}
          <div className="mt-12 grid grid-cols-2 gap-3.5 lg:grid-cols-4">
            {HERO_KPIS.map((kpi, idx) => (
              <div
                key={kpi.label}
                style={{ animationDelay: `${idx * 70}ms` }}
                className="animate-card-enter rounded-xl border border-white/10 bg-[#18181B] p-5"
              >
                <p className="font-display text-2xl font-extrabold text-[#F1641E] tabular-nums sm:text-3xl">
                  {kpi.value}
                </p>
                <p className="mt-1.5 text-xs leading-snug text-neutral-300">
                  {kpi.label}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* BÖLÜM 2: ANTI-HYPE BLOCK + 4 CONTENT CARDS */}
      <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6 lg:px-8 lg:py-24">
        <ScrollReveal>
          <div className="max-w-3xl">
            <p className="font-mono text-xs font-bold uppercase tracking-[0.16em] text-[#F1641E]">
              PENDAHULUAN • FAKTA LAPANGAN
            </p>
            <h2 className="mt-3 font-display text-3xl font-extrabold tracking-tight text-[#212121] sm:text-4xl">
              Bukan Teori dari Media Sosial. Ini Fakta Lapangan.
            </h2>
            <p className="mt-4 text-base leading-relaxed text-neutral-600">
              Di TikTok, Instagram, dan YouTube, banyak orang berbicara soal &ldquo;dolar dari Etsy&rdquo; padahal belum pernah mengelola satu toko asli pun. Panduan ini ditulis untuk meluruskan informasi yang salah — langsung dari pengalaman 15 tahun di dapur e-commerce global bersama{' '}
              <strong className="font-semibold text-[#212121]">Digital Art House</strong>.
            </p>
          </div>
        </ScrollReveal>

        <div className="mt-10 grid gap-5 md:grid-cols-2">
          {INSIDE_CARDS.map((card, idx) => (
            <ScrollReveal key={card.num} delayMs={idx * 60}>
              <div
                className={`flex h-full flex-col justify-between rounded-2xl border p-6 transition-all duration-200 hover:-translate-y-0.5 ${
                  card.highlight
                    ? 'border-[#F1641E]/45 bg-[#FFF6F1] shadow-[0_14px_34px_-20px_rgba(241,100,30,0.35)]'
                    : 'border-black/10 bg-white shadow-xs'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center rounded-md bg-[#212121] px-2.5 py-1 font-mono text-[11px] font-bold text-[#F1641E]">
                      BAB {card.num}
                    </span>
                    {card.highlight && (
                      <span className="inline-flex items-center gap-1 font-mono text-[10px] font-bold uppercase tracking-wider text-[#F1641E]">
                        <Gift className="h-3.5 w-3.5" />
                        Bonus Hal. 9 &amp; 10
                      </span>
                    )}
                  </div>
                  <h3 className="mt-4 font-display text-xl font-bold text-[#212121]">
                    {card.title}
                  </h3>
                  <p className="mt-2.5 text-sm leading-relaxed text-neutral-600">
                    {card.desc}
                  </p>
                </div>
              </div>
            </ScrollReveal>
          ))}
        </div>
      </section>

      {/* BÖLÜM 3: PODSYPRO ECOSYSTEM SUMMARY */}
      <section className="border-y border-black/[0.08] bg-white">
        <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 lg:px-8 lg:py-24">
          <ScrollReveal>
            <div className="max-w-3xl">
              <p className="font-mono text-xs font-bold uppercase tracking-[0.16em] text-[#F1641E]">
                EKOSISTEM PODSYPRO ACADEMY
              </p>
              <h2 className="mt-3 font-display text-3xl font-extrabold tracking-tight text-[#212121] sm:text-4xl">
                Dibangun di Atas Sistem Nyata, Bukan Tebak-Tebakan
              </h2>
              <p className="mt-4 text-base leading-relaxed text-neutral-600">
                Panduan ini adalah pintu masuk menuju ekosistem{' '}
                <strong className="font-semibold text-[#212121]">PodsyPro Academy</strong> yang dirancang khusus untuk Indonesia:
              </p>
            </div>
          </ScrollReveal>

          <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {ECOSYSTEM_FEATURES.map((item, idx) => {
              const Icon = item.icon;
              return (
                <ScrollReveal key={item.title} delayMs={idx * 50}>
                  <div className="h-full rounded-2xl border border-black/[0.08] bg-[#F5F5F5] p-6 transition hover:border-[#F1641E]/50 hover:bg-white">
                    <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-[#212121] text-[#F1641E]">
                      <Icon className="h-5 w-5" />
                    </span>
                    <h3 className="mt-4 font-display text-base font-bold text-[#212121]">
                      {item.title}
                    </h3>
                    <p className="mt-2 text-sm leading-relaxed text-neutral-600">
                      {item.desc}
                    </p>
                  </div>
                </ScrollReveal>
              );
            })}
          </div>
        </div>
      </section>

      {/* BÖLÜM 4 & 5: LEAD CAPTURE FORM / THANK YOU + SMART ROUTING */}
      <section
        id="lead-form"
        className="relative overflow-hidden bg-[#212121] py-16 text-white sm:py-24"
      >
        <div
          aria-hidden="true"
          className="saas-dot-grid-dark pointer-events-none absolute inset-0 opacity-50"
        />

        <div className="relative mx-auto max-w-3xl px-4 sm:px-6 lg:px-8">
          {!submittedState ? (
            <div className="overflow-hidden rounded-3xl border border-white/15 bg-white text-[#212121] shadow-[0_32px_90px_-24px_rgba(0,0,0,0.75)]">
              <div className="border-b border-black/[0.08] bg-[#18181B] px-6 py-7 text-white sm:px-10">
                <span className="inline-flex items-center gap-1.5 font-mono text-[11px] font-bold uppercase tracking-[0.14em] text-[#FF9B6B]">
                  <Download className="h-3.5 w-3.5 text-[#F1641E]" />
                  100% GRATIS • LANGSUNG UNDUH PDF
                </span>
                <h2 className="mt-2 font-display text-2xl font-extrabold tracking-tight sm:text-3xl">
                  Dapatkan Panduan Visual Etsy 2027 (PDF Gratis)
                </h2>
                <p className="mt-2 text-sm text-neutral-300">
                  Isi data singkat di bawah ini untuk langsung mengunduh file PDF dan menerima salinannya.
                </p>
              </div>

              <form onSubmit={handleSubmit} className="space-y-5 p-6 sm:p-10">
                {/* Honeypot */}
                <input
                  type="text"
                  name="website"
                  value={website}
                  onChange={(e) => setWebsite(e.target.value)}
                  tabIndex={-1}
                  autoComplete="off"
                  className="hidden"
                  aria-hidden="true"
                />

                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor="ebook-first-name"
                      className="block text-xs font-bold uppercase tracking-wider text-neutral-700"
                    >
                      Nama Depan <span className="text-[#F1641E]">*</span>
                    </label>
                    <input
                      id="ebook-first-name"
                      type="text"
                      required
                      value={firstName}
                      onChange={(e) => setFirstName(e.target.value)}
                      placeholder="Contoh: Budi"
                      className="mt-1.5 w-full rounded-xl border border-neutral-300 bg-[#F5F5F5] px-4 py-3 text-sm text-[#212121] outline-none transition focus:border-[#F1641E] focus:bg-white focus:ring-2 focus:ring-[#F1641E]/20"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="ebook-last-name"
                      className="block text-xs font-bold uppercase tracking-wider text-neutral-700"
                    >
                      Nama Belakang <span className="text-[#F1641E]">*</span>
                    </label>
                    <input
                      id="ebook-last-name"
                      type="text"
                      required
                      value={lastName}
                      onChange={(e) => setLastName(e.target.value)}
                      placeholder="Contoh: Santoso"
                      className="mt-1.5 w-full rounded-xl border border-neutral-300 bg-[#F5F5F5] px-4 py-3 text-sm text-[#212121] outline-none transition focus:border-[#F1641E] focus:bg-white focus:ring-2 focus:ring-[#F1641E]/20"
                    />
                  </div>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor="ebook-email"
                      className="block text-xs font-bold uppercase tracking-wider text-neutral-700"
                    >
                      Email Aktif <span className="text-[#F1641E]">*</span>
                    </label>
                    <input
                      id="ebook-email"
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="nama@email.com"
                      className="mt-1.5 w-full rounded-xl border border-neutral-300 bg-[#F5F5F5] px-4 py-3 text-sm text-[#212121] outline-none transition focus:border-[#F1641E] focus:bg-white focus:ring-2 focus:ring-[#F1641E]/20"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="ebook-whatsapp"
                      className="block text-xs font-bold uppercase tracking-wider text-neutral-700"
                    >
                      Nomor WhatsApp <span className="text-[#F1641E]">*</span>
                    </label>
                    <input
                      id="ebook-whatsapp"
                      type="tel"
                      required
                      value={whatsapp}
                      onChange={(e) => setWhatsapp(e.target.value)}
                      placeholder="0812-xxxx-xxxx"
                      className="mt-1.5 w-full rounded-xl border border-neutral-300 bg-[#F5F5F5] px-4 py-3 text-sm text-[#212121] outline-none transition focus:border-[#F1641E] focus:bg-white focus:ring-2 focus:ring-[#F1641E]/20"
                    />
                  </div>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor="ebook-city"
                      className="block text-xs font-bold uppercase tracking-wider text-neutral-700"
                    >
                      Kota Domisili <span className="text-[#F1641E]">*</span>
                    </label>
                    <input
                      id="ebook-city"
                      type="text"
                      required
                      value={city}
                      onChange={(e) => setCity(e.target.value)}
                      placeholder="Contoh: Bandung, Jakarta, Surabaya"
                      className="mt-1.5 w-full rounded-xl border border-neutral-300 bg-[#F5F5F5] px-4 py-3 text-sm text-[#212121] outline-none transition focus:border-[#F1641E] focus:bg-white focus:ring-2 focus:ring-[#F1641E]/20"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="ebook-profession"
                      className="block text-xs font-bold uppercase tracking-wider text-neutral-700"
                    >
                      Profesi / Kesibukan Saat Ini <span className="text-[#F1641E]">*</span>
                    </label>
                    <select
                      id="ebook-profession"
                      required
                      value={professionChoice}
                      onChange={(e) => setProfessionChoice(e.target.value)}
                      className="mt-1.5 w-full rounded-xl border border-neutral-300 bg-[#F5F5F5] px-4 py-3 text-sm text-[#212121] outline-none transition focus:border-[#F1641E] focus:bg-white focus:ring-2 focus:ring-[#F1641E]/20"
                    >
                      <option value="" disabled>
                        Pilih profesi / kesibukan Anda...
                      </option>
                      {PROFESSION_OPTIONS.map((opt) => (
                        <option key={opt} value={opt}>
                          {opt}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                {professionChoice === 'Lainnya' && (
                  <div>
                    <label
                      htmlFor="ebook-custom-prof"
                      className="block text-xs font-bold uppercase tracking-wider text-neutral-700"
                    >
                      Tuliskan Profesi / Kesibukan Anda <span className="text-[#F1641E]">*</span>
                    </label>
                    <input
                      id="ebook-custom-prof"
                      type="text"
                      required
                      value={customProfession}
                      onChange={(e) => setCustomProfession(e.target.value)}
                      placeholder="Contoh: Guru, Arsitek, Pegawai Negeri"
                      className="mt-1.5 w-full rounded-xl border border-neutral-300 bg-[#F5F5F5] px-4 py-3 text-sm text-[#212121] outline-none transition focus:border-[#F1641E] focus:bg-white focus:ring-2 focus:ring-[#F1641E]/20"
                    />
                  </div>
                )}

                {error && (
                  <div className="rounded-xl border border-rose-300 bg-rose-50 px-4 py-3 text-xs font-semibold text-rose-700">
                    {error}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={submitting}
                  className="btn-shimmer inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#F1641E] px-6 py-4 text-sm font-bold text-white shadow-[0_14px_30px_-10px_rgba(241,100,30,0.65)] transition hover:-translate-y-0.5 hover:bg-[#D95314] disabled:cursor-not-allowed disabled:opacity-65"
                >
                  <span>{submitting ? 'Menyiapkan Panduan PDF...' : 'Kirim & Unduh PDF Sekarang'}</span>
                  <ArrowRight className="h-4 w-4" />
                </button>

                <p className="flex items-center justify-center gap-1.5 text-center text-xs text-neutral-500">
                  <Lock className="h-3.5 w-3.5 text-neutral-400" />
                  <span>Data Anda aman dan tidak akan dibagikan ke pihak ketiga. Tidak ada spam.</span>
                </p>
              </form>
            </div>
          ) : (
            /* BÖLÜM 5: THANK YOU + INSTANT PDF DOWNLOAD + SMART NEXT-STEP ROUTING */
            <div className="animate-card-enter space-y-6">
              <div className="overflow-hidden rounded-3xl border border-[#F1641E]/40 bg-white p-7 text-[#212121] shadow-[0_32px_90px_-24px_rgba(0,0,0,0.75)] sm:p-10">
                <div className="inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-100 text-emerald-700">
                  <CheckCircle2 className="h-6 w-6" />
                </div>

                <h2 className="mt-4 font-display text-2xl font-extrabold tracking-tight text-[#212121] sm:text-3xl">
                  Panduan Anda Sudah Siap!
                </h2>
                <p className="mt-2.5 text-sm leading-relaxed text-neutral-600 sm:text-base">
                  Terima kasih, <strong className="text-[#212121]">{submittedState.firstName}</strong>. Klik tombol di bawah ini untuk langsung mengunduh{' '}
                  <strong className="text-[#212121]">
                    Panduan Berjualan di Etsy Tahun 2027 (PDF 10 Halaman)
                  </strong>
                  .
                </p>

                <div className="mt-6 flex flex-col gap-3 sm:flex-row">
                  <a
                    href={submittedState.downloadUrl}
                    download="PodsyPro-Panduan-Etsy-2027-ID.pdf"
                    className="btn-shimmer inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-[#F1641E] px-6 py-4 text-sm font-bold text-white shadow-[0_14px_30px_-10px_rgba(241,100,30,0.65)] transition hover:-translate-y-0.5 hover:bg-[#D95314]"
                  >
                    <Download className="h-4 w-4" />
                    <span>Unduh PDF Panduan Etsy 2027 →</span>
                  </a>

                  <a
                    href={submittedState.viewUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center justify-center gap-2 rounded-xl border border-neutral-300 bg-[#F5F5F5] px-5 py-4 text-sm font-bold text-[#212121] transition hover:border-[#212121] hover:bg-white"
                  >
                    <ExternalLink className="h-4 w-4" />
                    <span>Baca di Browser</span>
                  </a>
                </div>

                {/* Catatan Penting + Reader Priority Code */}
                <div className="mt-6 rounded-2xl border border-dashed border-[#F1641E]/60 bg-[#FFF6F1] p-5">
                  <div className="flex flex-wrap items-start justify-between gap-4">
                    <div className="max-w-lg">
                      <p className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#C94B0F]">
                        <Gift className="h-4 w-4 text-[#F1641E]" />
                        Catatan Penting
                      </p>
                      <p className="mt-1.5 text-sm leading-relaxed text-neutral-700">
                        Pastikan Anda membaca sampai halaman terakhir (<strong>Halaman 9 &amp; 10</strong>). Di sana ada{' '}
                        <strong>Kalender Hari Spesial Etsy AS 2027</strong> dan{' '}
                        <strong>Kode Prioritas Pembaca</strong> untuk pendaftaran angkatan pertama.
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => handleCopyCode(submittedState.priorityCode)}
                      className="inline-flex items-center gap-2 rounded-xl border border-[#F1641E]/40 bg-white px-4 py-2.5 font-mono text-sm font-extrabold text-[#F1641E] shadow-xs transition hover:border-[#F1641E]"
                    >
                      <span>{submittedState.priorityCode}</span>
                      {copiedCode ? (
                        <Check className="h-4 w-4 text-emerald-600" />
                      ) : (
                        <Copy className="h-4 w-4" />
                      )}
                    </button>
                  </div>
                </div>
              </div>

              {/* Smart Next-Step Path Routing (Page 10 of PDF) */}
              <div className="rounded-3xl border border-white/15 bg-[#18181B] p-6 sm:p-8">
                <p className="font-mono text-[11px] font-bold uppercase tracking-[0.16em] text-[#FF9B6B]">
                  LANGKAH SELANJUTNYA • PILIH JALUR ANDA
                </p>
                <h3 className="mt-2 font-display text-xl font-extrabold text-white sm:text-2xl">
                  Sudah Siap Melangkah Setelah Membaca Panduan?
                </h3>

                <div className="mt-5 grid gap-4 sm:grid-cols-2">
                  {/* Path 1: Student Level -> join.podsy.pro */}
                  <div className="flex flex-col justify-between rounded-2xl border border-[#F1641E]/55 bg-[#212121] p-5">
                    <div>
                      <span className="inline-flex items-center gap-1.5 rounded-md bg-[#F1641E]/15 px-2.5 py-1 font-mono text-[10px] font-bold uppercase tracking-wider text-[#FF9B6B]">
                        <Users className="h-3.5 w-3.5" />
                        JALUR 1 • PEMULA DARI NOL
                      </span>
                      <h4 className="mt-3 font-display text-lg font-bold text-white">
                        Student Level (Angkatan Pendiri)
                      </h4>
                      <p className="mt-1.5 text-xs leading-relaxed text-neutral-300">
                        Khusus 100 pemula pertama tanpa pengalaman desain/e-commerce. Rp 1.000.000 sekali bayar, akses seumur hidup. Kode{' '}
                        <strong className="font-mono text-[#FF9B6B]">{submittedState.priorityCode}</strong> otomatis terisi.
                      </p>
                    </div>
                    <a
                      href={buildFunnelLink('join', {
                        code: submittedState.priorityCode,
                        name: submittedState.fullName,
                        email: submittedState.email,
                        wa: submittedState.whatsapp,
                        city: submittedState.city,
                        from: 'ebook',
                      })}
                      className="mt-5 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#F1641E] px-4 py-3 text-xs font-bold text-white transition hover:bg-[#D95314]"
                    >
                      <span>Daftar Seleksi Student Level</span>
                      <ArrowRight className="h-3.5 w-3.5" />
                    </a>
                  </div>

                  {/* Path 2: High-Class Waitlist -> waitlist.podsy.pro */}
                  <div className="flex flex-col justify-between rounded-2xl border border-white/15 bg-white p-5 text-[#212121]">
                    <div>
                      <span className="inline-flex items-center gap-1.5 rounded-md bg-[#212121] px-2.5 py-1 font-mono text-[10px] font-bold uppercase tracking-wider text-white">
                        <Sparkles className="h-3.5 w-3.5 text-[#F1641E]" />
                        JALUR 2 • DESAINER / SELLER AKTIF
                      </span>
                      <h4 className="mt-3 font-display text-lg font-bold text-[#212121]">
                        Waitlist High-Class Level
                      </h4>
                      <p className="mt-1.5 text-xs leading-relaxed text-neutral-600">
                        Sudah aktif desain atau berjualan di Shopee, Tokopedia, Etsy, Amazon, Walmart, eBay? Amankan posisi prioritas ekspansi multi-marketplace.
                      </p>
                    </div>
                    <a
                      href={buildFunnelLink('waitlist', {
                        code: submittedState.priorityCode,
                        name: submittedState.fullName,
                        email: submittedState.email,
                        wa: submittedState.whatsapp,
                        from: 'ebook',
                      })}
                      className="mt-5 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#212121] px-4 py-3 text-xs font-bold text-white transition hover:bg-neutral-800"
                    >
                      <span>Masuk Waitlist High-Class</span>
                      <ArrowRight className="h-3.5 w-3.5" />
                    </a>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </section>
    </FunnelShell>
  );
}
