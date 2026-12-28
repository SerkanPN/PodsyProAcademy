'use client';

import { useEffect, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Award,
  BookOpen,
  Calendar,
  Check,
  CheckCircle2,
  Cpu,
  Globe2,
  Laptop,
  ShieldCheck,
  Sparkles,
  Users,
  Video,
  X,
} from 'lucide-react';
import { FunnelShell } from '@/components/funnel/FunnelShell';
import { FaqAccordion, ScrollReveal, type FaqItem } from '@/components/LandingInteractive';
import {
  buildFunnelLink,
  PRIORITY_READER_CODE,
  type StudentAutoDecision,
} from '@/lib/funnel/types';
import type { FoundingSeatStats } from '@/lib/seats';

const ACCEPTED_ITEMS = [
  'Nol pengalaman e-commerce dan desain grafis',
  'Memiliki laptop atau PC dan koneksi internet stabil',
  'Siap disiplin meluangkan 45–60 menit setiap hari',
  'Siap mengikuti alur kerja sistematis dari awal hingga akhir',
];

const REJECTED_ITEMS = [
  {
    text: 'Desainer grafis profesional atau penjual marketplace aktif',
    linkNote: 'silakan daftar di waitlist.podsy.pro',
  },
  { text: 'Hanya mengandalkan HP (smartphone) untuk bekerja' },
  { text: 'Mencari cara cepat kaya instan dalam 30 hari tanpa usaha' },
  { text: 'Tidak bersedia mengikuti aturan dan tahapan praktik' },
];

const INCLUDED_COMPONENTS = [
  {
    num: '01',
    icon: Video,
    title: 'Kurikulum Video Lengkap Bahasa Indonesia',
    desc: 'Langkah demi langkah dari nol: pembukaan toko dari Indonesia, riset, produksi, optimasi etalase, hingga operasional harian. Tidak bisa Bahasa Inggris bukan halangan.',
  },
  {
    num: '02',
    icon: Cpu,
    title: 'Akses 30+ Software Produksi PodsyPro',
    desc: 'Sistem template dan alat produksi otomatis untuk produk cetak & Custom Personalization berstandar pasar AS & Eropa — karena pelanggan membeli emosi, bukan sekadar desain.',
  },
  {
    num: '03',
    icon: Globe2,
    title: 'Sistem Etalase & SEO Otomatis',
    desc: 'Bantu menyusun judul, deskripsi, dan aset visual sesuai kaidah algoritma Etsy terbaru tanpa ribet.',
  },
  {
    num: '04',
    icon: Calendar,
    title: '365-Day Workflow App',
    desc: 'Peta kerja harian terukur selama 1 tahun penuh (45–60 menit/hari) agar Anda selalu tahu persis apa yang harus dikerjakan setiap hari.',
  },
  {
    num: '05',
    icon: Users,
    title: 'Live Zoom Rutin & Komunitas 24/7',
    desc: 'Sesi evaluasi berkala bersama tim Digital Art House dan ruang diskusi aktif sesama peserta.',
  },
  {
    num: '06',
    icon: Award,
    title: 'Sertifikat Kelulusan Terverifikasi QR',
    desc: 'Sertifikat resmi yang hanya diberikan kepada peserta yang benar-benar menyelesaikan kurikulum dan membangun toko aktif — sekaligus prioritas masuk ke High-Class Level.',
  },
];

const PRICING_POINTS = [
  'Kurikulum Video Lengkap (Bahasa Indonesia)',
  'Akses Penuh 30+ Software Produksi PodsyPro',
  'Akses 365-Day Workflow App',
  'Sesi Live Zoom Rutin & Komunitas 24/7',
  'Sertifikat Kelulusan Terverifikasi QR',
  'Prioritas Kode Pembaca E-Book (BOOK2027)',
];

const STUDENT_FAQS: FaqItem[] = [
  {
    q: 'Apakah benar bisa mulai dari Indonesia tanpa Payoneer atau perusahaan AS?',
    a: 'Ya. Indonesia sudah masuk cakupan Etsy Payments secara langsung. Anda cukup menggunakan rekening bank lokal dengan kartu debit Visa internasional seperti Bank Jago atau Jenius.',
  },
  {
    q: 'Saya tidak bisa Bahasa Inggris sama sekali, apakah tetap bisa ikut?',
    a: 'Bisa. Seluruh video pembelajaran, komunitas, dan Live Zoom menggunakan Bahasa Indonesia. Untuk kebutuhan etalase dan SEO pasar global, sistem PodsyPro sudah membantu menyiapkannya.',
  },
  {
    q: 'Saya nol pengalaman desain dan tidak punya Canva Pro/Photoshop, bagaimana?',
    a: 'Justru program ini dirancang untuk Anda. Anda tidak perlu jago menggambar atau membayar langganan aplikasi desain karena sudah tersedia 30+ software produksi berbasis template di dalam PodsyPro.',
  },
  {
    q: 'Apakah ada jaminan pasti laris atau 100% anti-suspend?',
    a: 'Kami jujur sejak awal: di e-commerce global tidak ada jaminan kaya instan atau jaminan 100% anti-suspend. Yang kami berikan adalah sistem, data, dan disiplin kerja berbasis aturan 80/20 dari pengalaman 15 tahun agar risiko Anda ditekan serendah mungkin.',
  },
  {
    q: 'Kenapa ada proses seleksi kalau program ini berbayar?',
    a: 'Karena di Angkatan Pendiri kami membatasi hanya 100 pemula murni agar pendampingan berjalan efektif dan komunitas diisi orang-orang yang serius praktik.',
  },
];

export function StudentJoinClient({ seatStats }: { seatStats: FoundingSeatStats }) {
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [whatsapp, setWhatsapp] = useState('');
  const [city, setCity] = useState('');
  const [priorityCode, setPriorityCode] = useState('');
  const [experienceLevel, setExperienceLevel] = useState<
    'zero' | 'tried_little' | 'active_seller_designer' | ''
  >('');
  const [deviceType, setDeviceType] = useState<'laptop_pc' | 'phone_only' | ''>('');
  const [dailyCommitment, setDailyCommitment] = useState<'ready_daily' | 'unsure' | ''>('');
  const [motivation, setMotivation] = useState('');
  const [website, setWebsite] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submissionResult, setSubmissionResult] = useState<{
    name: string;
    email: string;
    decision: StudentAutoDecision;
    deadlineLabel: string | null;
  } | null>(null);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const params = new URLSearchParams(window.location.search);
    const code = params.get('code');
    const name = params.get('name');
    const mail = params.get('email');
    const wa = params.get('wa');
    const domisili = params.get('city');
    if (code) setPriorityCode(code.toUpperCase());
    if (name) setFullName(name);
    if (mail) setEmail(mail);
    if (wa) setWhatsapp(wa);
    if (domisili) setCity(domisili);
  }, []);

  const waitlistBaseUrl = buildFunnelLink('waitlist');
  const waitlistPrefillUrl = buildFunnelLink('waitlist', {
    code: priorityCode || undefined,
    name: fullName || undefined,
    email: email || undefined,
    wa: whatsapp || undefined,
    from: 'join_redirect',
  });
  const formUrl = buildFunnelLink('form');
  const isPriorityCodeMatched =
    priorityCode.trim().toUpperCase() === PRIORITY_READER_CODE;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    if (!experienceLevel || !deviceType || !dailyCommitment) {
      setError('Mohon pilih jawaban pada seluruh pertanyaan seleksi di atas.');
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
          kind: 'student_apply',
          fullName,
          email,
          whatsapp,
          city,
          priorityCode,
          experienceLevel,
          deviceType,
          dailyCommitment,
          motivation,
          website,
          utmSource: searchParams?.get('utm_source') || '',
          utmMedium: searchParams?.get('utm_medium') || '',
          utmCampaign: searchParams?.get('utm_campaign') || '',
        }),
      });

      const payload = (await res.json().catch(() => ({}))) as {
        error?: string;
        decision?: StudentAutoDecision;
        deadlineLabel?: string | null;
      };
      if (!res.ok) {
        setError(payload.error || 'Gagal mengirim pendaftaran. Mohon periksa kembali data Anda.');
        return;
      }

      setSubmissionResult({
        name: fullName.trim(),
        email: email.trim().toLowerCase(),
        decision: payload.decision || 'approved_2h',
        deadlineLabel: payload.deadlineLabel || null,
      });
    } catch {
      setError('Terjadi kendala koneksi. Mohon coba beberapa saat lagi.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <FunnelShell
      activePage="join"
      ctaLabel="Ajukan Seleksi"
      ctaHref="#apply-form"
    >
      {/* BÖLÜM 1: HERO */}
      <section className="relative overflow-hidden bg-[#212121] text-white">
        <div
          aria-hidden="true"
          className="saas-dot-grid-dark pointer-events-none absolute inset-0 opacity-60"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-28 left-1/2 h-[420px] w-[720px] -translate-x-1/2 rounded-full bg-[radial-gradient(circle,rgba(241,100,30,0.22)_0%,transparent_72%)] blur-2xl"
        />

        <div className="relative mx-auto max-w-5xl px-4 pb-16 pt-12 text-center sm:px-6 lg:px-8 lg:pb-24 lg:pt-16">
          <p className="inline-flex flex-wrap items-center justify-center gap-2 rounded-lg border border-[#F1641E]/40 bg-[#F1641E]/10 px-3.5 py-1.5 font-mono text-[11px] font-bold uppercase tracking-[0.14em] text-[#FF9B6B]">
            <span className="animate-step-pulse h-1.5 w-1.5 rounded-full bg-[#F1641E]" />
            PENDAFTARAN SELEKSI • ANGKATAN PENDIRI (BATCH 1) • KUOTA TERBATAS 100 ORANG
          </p>

          <h1 className="mx-auto mt-6 max-w-4xl font-display text-3xl font-extrabold leading-[1.08] tracking-[-0.03em] text-balance text-white sm:text-5xl">
            Student Level — Bangun Toko Etsy Berstandar Global dari Nol, Tanpa Menebak Sendiri
          </h1>

          <p className="mx-auto mt-5 max-w-2xl text-base leading-relaxed text-neutral-300 sm:text-lg">
            Program praktik intensif khusus bagi pemula murni di Indonesia. Semua materi video dalam{' '}
            <strong className="text-white">Bahasa Indonesia</strong>, didukung{' '}
            <strong className="text-white">30+ software produksi</strong>,{' '}
            <strong className="text-white">365-Day Workflow App</strong>, komunitas 24/7, dan Live Zoom rutin — tanpa biaya bulanan tersembunyi.
          </p>

          {/* Pricing Summary Band */}
          <div className="mx-auto mt-8 max-w-2xl rounded-2xl border border-[#F1641E]/40 bg-[#17171A] p-5 text-left shadow-[0_24px_60px_-20px_rgba(241,100,30,0.35)] sm:p-6">
            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
              <div>
                <p className="font-mono text-xs text-neutral-400 line-through">
                  Harga Normal: Rp 3.000.000
                </p>
                <p className="mt-1 font-display text-lg font-extrabold text-white sm:text-xl">
                  Harga Angkatan Pendiri (100 Orang Pertama):{' '}
                  <span className="text-[#F1641E]">Rp 1.000.000</span>
                </p>
                <p className="mt-1 text-xs text-neutral-300">
                  Sekali Bayar • Akses Seumur Hidup • Tanpa Biaya Bulanan Tersembunyi
                </p>
              </div>
              <div className="shrink-0 rounded-xl border border-white/10 bg-white/[0.04] px-4 py-3 text-center">
                <p className="font-mono text-2xl font-extrabold text-[#F1641E] tabular-nums">
                  {seatStats.remaining}/{seatStats.total}
                </p>
                <p className="font-mono text-[10px] uppercase tracking-wider text-neutral-400">
                  Kuota Tersisa
                </p>
              </div>
            </div>
          </div>

          <div className="mt-8 flex flex-col items-center justify-center gap-3">
            <a
              href="#apply-form"
              className="btn-shimmer inline-flex items-center gap-2 rounded-xl bg-[#F1641E] px-8 py-4 text-sm font-bold text-white shadow-[0_14px_32px_-10px_rgba(241,100,30,0.65)] transition hover:-translate-y-0.5 hover:bg-[#D95314]"
            >
              <span>Ajukan Pendaftaran Seleksi</span>
              <ArrowRight className="h-4 w-4" />
            </a>

            <p className="max-w-xl text-xs leading-relaxed text-neutral-400">
              Sudah punya pengalaman desain atau jualan e-commerce aktif? Jalur Anda bukan di sini — daftar waitlist High-Class Level di{' '}
              <a
                href={waitlistBaseUrl}
                className="font-semibold text-[#FF9B6B] underline decoration-[#F1641E]/60 underline-offset-4 transition hover:text-white"
              >
                waitlist.podsy.pro
              </a>
              .
            </p>
          </div>
        </div>
      </section>

      {/* BÖLÜM 2: SELECTIVITY & 2-COLUMN CRITERIA TABLE */}
      <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6 lg:px-8 lg:py-24">
        <ScrollReveal>
          <div className="max-w-3xl">
            <p className="font-mono text-xs font-bold uppercase tracking-[0.16em] text-[#F1641E]">
              SELEKSI ANGKATAN PENDIRI
            </p>
            <h2 className="mt-3 font-display text-3xl font-extrabold tracking-tight text-[#212121] sm:text-4xl">
              Kuota 100 Orang Bukan Gimik. Kami Memilih Peserta yang Siap Praktik.
            </h2>
            <p className="mt-4 text-base leading-relaxed text-neutral-600">
              Tujuan kami bukan menjual kelas sebanyak-banyaknya lalu membiarkan peserta kebingungan. Di Angkatan Pendiri ini, kami hanya menerima{' '}
              <strong className="text-[#212121]">100 orang pemula dari nol</strong> agar pendampingan, kualitas komunitas, dan hasil nyata benar-benar terjaga.
            </p>
          </div>
        </ScrollReveal>

        <div className="mt-10 grid gap-5 md:grid-cols-2">
          {/* Accepted */}
          <ScrollReveal delayMs={40}>
            <div className="h-full rounded-2xl border-2 border-[#F1641E]/45 bg-white p-6 shadow-xs sm:p-8">
              <div className="flex items-center gap-2.5 border-b border-neutral-200 pb-4">
                <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#F1641E] text-white">
                  <Check className="h-4 w-4" strokeWidth={2.8} />
                </span>
                <h3 className="font-mono text-xs font-extrabold uppercase tracking-[0.14em] text-[#C94B0F]">
                  DITERIMA (STUDENT LEVEL)
                </h3>
              </div>
              <ul className="mt-5 space-y-3.5">
                {ACCEPTED_ITEMS.map((item) => (
                  <li key={item} className="flex items-start gap-3 text-sm font-medium text-[#212121]">
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#F1641E]" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          </ScrollReveal>

          {/* Not Accepted */}
          <ScrollReveal delayMs={90}>
            <div className="h-full rounded-2xl border border-black/10 bg-[#EBEBEB]/70 p-6 sm:p-8">
              <div className="flex items-center gap-2.5 border-b border-black/10 pb-4">
                <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#212121] text-white">
                  <X className="h-4 w-4" strokeWidth={2.8} />
                </span>
                <h3 className="font-mono text-xs font-extrabold uppercase tracking-[0.14em] text-[#212121]">
                  TIDAK DITERIMA
                </h3>
              </div>
              <ul className="mt-5 space-y-3.5">
                {REJECTED_ITEMS.map((item) => (
                  <li key={item.text} className="flex items-start gap-3 text-sm text-neutral-700">
                    <X className="mt-0.5 h-4 w-4 shrink-0 text-neutral-500" />
                    <span>
                      {item.text}{' '}
                      {item.linkNote && (
                        <a
                          href={waitlistBaseUrl}
                          className="font-semibold text-[#F1641E] underline underline-offset-2 hover:text-[#C94B0F]"
                        >
                          ({item.linkNote})
                        </a>
                      )}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          </ScrollReveal>
        </div>
      </section>

      {/* BÖLÜM 3: 6 INCLUDED COMPONENTS */}
      <section className="border-y border-black/[0.08] bg-white">
        <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 lg:px-8 lg:py-24">
          <ScrollReveal>
            <div className="max-w-3xl">
              <p className="font-mono text-xs font-bold uppercase tracking-[0.16em] text-[#F1641E]">
                PAKET LENGKAP STUDENT LEVEL
              </p>
              <h2 className="mt-3 font-display text-3xl font-extrabold tracking-tight text-[#212121] sm:text-4xl">
                Satu Kali Bayar. Semua Sistem &amp; Pendampingan Sudah Termasuk.
              </h2>
              <p className="mt-4 text-base leading-relaxed text-neutral-600">
                Tidak ada upsell software wajib di dalam kelas, tidak ada langganan Canva Pro/Photoshop, dan tidak ada biaya langganan tool riset bulanan.
              </p>
            </div>
          </ScrollReveal>

          <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {INCLUDED_COMPONENTS.map((comp, idx) => {
              const Icon = comp.icon;
              return (
                <ScrollReveal key={comp.num} delayMs={idx * 55}>
                  <div className="flex h-full flex-col rounded-2xl border border-black/[0.08] bg-[#F5F5F5] p-6 transition hover:border-[#F1641E]/50 hover:bg-white">
                    <div className="flex items-center justify-between">
                      <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#212121] text-[#F1641E]">
                        <Icon className="h-5 w-5" />
                      </span>
                      <span className="font-mono text-xs font-bold text-neutral-400">
                        {comp.num}
                      </span>
                    </div>
                    <h3 className="mt-4 font-display text-base font-bold text-[#212121]">
                      {comp.title}
                    </h3>
                    <p className="mt-2 text-sm leading-relaxed text-neutral-600">
                      {comp.desc}
                    </p>
                  </div>
                </ScrollReveal>
              );
            })}
          </div>
        </div>
      </section>

      {/* BÖLÜM 4: TRANSPARENT PRICING CARD */}
      <section className="mx-auto max-w-4xl px-4 py-16 sm:px-6 lg:px-8">
        <ScrollReveal>
          <div className="relative overflow-hidden rounded-3xl border border-[#212121] bg-[#212121] p-7 text-white shadow-[0_32px_80px_-28px_rgba(33,33,33,0.55)] sm:p-10">
            <span
              aria-hidden="true"
              className="animate-gold-sheen pointer-events-none absolute inset-y-0 left-0 w-1/3 bg-gradient-to-r from-transparent via-[#F1641E]/[0.08] to-transparent"
            />
            <div className="relative z-10 grid gap-8 lg:grid-cols-12 lg:items-center">
              <div className="lg:col-span-6">
                <p className="font-mono text-[11px] font-bold uppercase tracking-[0.16em] text-[#FF9B6B]">
                  HARGA TRANSPARAN • BATCH 1
                </p>
                <h2 className="mt-2 font-display text-2xl font-extrabold text-white sm:text-3xl">
                  Student Level — Angkatan Pendiri (Batch 1)
                </h2>
                <div className="mt-5 flex items-baseline gap-3">
                  <span className="font-mono text-base text-neutral-400 line-through">
                    Rp 3.000.000
                  </span>
                  <span className="font-display text-4xl font-extrabold text-[#F1641E] tabular-nums">
                    Rp 1.000.000
                  </span>
                </div>
                <p className="mt-2 text-xs font-semibold text-neutral-300">
                  Sekali Bayar • Akses Seumur Hidup • Tanpa Biaya Bulanan Tersembunyi
                </p>

                <a
                  href="#apply-form"
                  className="btn-shimmer mt-6 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#F1641E] px-6 py-3.5 text-sm font-bold text-white transition hover:bg-[#D95314] sm:w-auto"
                >
                  <span>Isi Formulir Seleksi</span>
                  <ArrowRight className="h-4 w-4" />
                </a>
              </div>

              <div className="rounded-2xl border border-white/10 bg-white/[0.04] p-5 lg:col-span-6">
                <ul className="space-y-3">
                  {PRICING_POINTS.map((pt) => (
                    <li key={pt} className="flex items-start gap-2.5 text-sm text-neutral-200">
                      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#F1641E]" />
                      <span>{pt}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            <p className="relative z-10 mt-6 border-t border-white/10 pt-5 text-xs leading-relaxed text-neutral-400">
              <em>
                Catatan: Biaya pembukaan toko resmi dari Etsy (~Rp 350.000–Rp 400.000 sekali bayar) dan biaya listing $0,20/produk dibayarkan langsung ke Etsy saat Anda membuka toko, bukan ke PodsyPro.
              </em>
            </p>
          </div>
        </ScrollReveal>
      </section>

      {/* BÖLÜM 5 & 7: APPLICATION FORM / THANK YOU */}
      <section id="apply-form" className="bg-[#18181B] py-16 text-white sm:py-24">
        <div className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8">
          {!submissionResult ? (
            <div className="overflow-hidden rounded-3xl border border-white/15 bg-white text-[#212121] shadow-2xl">
              <div className="border-b border-black/[0.08] bg-[#212121] px-6 py-7 text-white sm:px-10">
                <p className="font-mono text-[11px] font-bold uppercase tracking-[0.16em] text-[#FF9B6B]">
                  SELEKSI OTOMATIS • KUOTA 100 PEMULA
                </p>
                <h2 className="mt-2 font-display text-2xl font-extrabold sm:text-3xl">
                  Formulir Seleksi Student Level (Batch 1)
                </h2>
                <p className="mt-2 text-sm text-neutral-300">
                  Lengkapi data dengan jujur. Sistem kami memeriksa kriteria secara otomatis dan langsung mengirimkan hasil seleksi serta tautan pembayaran ke email Anda dalam hitungan detik.
                </p>
              </div>

              <form onSubmit={handleSubmit} className="space-y-6 p-6 sm:p-10">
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
                      htmlFor="join-fullname"
                      className="block text-xs font-bold uppercase tracking-wider text-neutral-700"
                    >
                      Nama Lengkap <span className="text-[#F1641E]">*</span>
                    </label>
                    <input
                      id="join-fullname"
                      type="text"
                      required
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      placeholder="Sesuai identitas Anda"
                      className="mt-1.5 w-full rounded-xl border border-neutral-300 bg-[#F5F5F5] px-4 py-3 text-sm outline-none transition focus:border-[#F1641E] focus:bg-white focus:ring-2 focus:ring-[#F1641E]/20"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="join-email"
                      className="block text-xs font-bold uppercase tracking-wider text-neutral-700"
                    >
                      Email Aktif <span className="text-[#F1641E]">*</span>
                    </label>
                    <input
                      id="join-email"
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="nama@email.com"
                      className="mt-1.5 w-full rounded-xl border border-neutral-300 bg-[#F5F5F5] px-4 py-3 text-sm outline-none transition focus:border-[#F1641E] focus:bg-white focus:ring-2 focus:ring-[#F1641E]/20"
                    />
                  </div>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor="join-wa"
                      className="block text-xs font-bold uppercase tracking-wider text-neutral-700"
                    >
                      Nomor WhatsApp Aktif <span className="text-[#F1641E]">*</span>
                    </label>
                    <input
                      id="join-wa"
                      type="tel"
                      required
                      value={whatsapp}
                      onChange={(e) => setWhatsapp(e.target.value)}
                      placeholder="0812-xxxx-xxxx"
                      className="mt-1.5 w-full rounded-xl border border-neutral-300 bg-[#F5F5F5] px-4 py-3 text-sm outline-none transition focus:border-[#F1641E] focus:bg-white focus:ring-2 focus:ring-[#F1641E]/20"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="join-city"
                      className="block text-xs font-bold uppercase tracking-wider text-neutral-700"
                    >
                      Kota Domisili <span className="text-[#F1641E]">*</span>
                    </label>
                    <input
                      id="join-city"
                      type="text"
                      required
                      value={city}
                      onChange={(e) => setCity(e.target.value)}
                      placeholder="Contoh: Bandung"
                      className="mt-1.5 w-full rounded-xl border border-neutral-300 bg-[#F5F5F5] px-4 py-3 text-sm outline-none transition focus:border-[#F1641E] focus:bg-white focus:ring-2 focus:ring-[#F1641E]/20"
                    />
                  </div>
                </div>

                {/* Priority Code */}
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <label
                      htmlFor="join-code"
                      className="block text-xs font-bold uppercase tracking-wider text-neutral-700"
                    >
                      Kode Prioritas Pembaca E-Book{' '}
                      <span className="font-normal text-neutral-400">(Opsional)</span>
                    </label>
                    {isPriorityCodeMatched && (
                      <span className="inline-flex items-center gap-1 rounded-md bg-emerald-100 px-2 py-0.5 font-mono text-[10px] font-bold text-emerald-800">
                        <Check className="h-3 w-3" />
                        Prioritas E-Book Aktif
                      </span>
                    )}
                  </div>
                  <input
                    id="join-code"
                    type="text"
                    value={priorityCode}
                    onChange={(e) => setPriorityCode(e.target.value.toUpperCase())}
                    placeholder="Masukkan kode dari halaman 10 (mis. BOOK2027)"
                    className="mt-1.5 w-full rounded-xl border border-neutral-300 bg-[#F5F5F5] px-4 py-3 font-mono text-sm uppercase outline-none transition focus:border-[#F1641E] focus:bg-white focus:ring-2 focus:ring-[#F1641E]/20"
                  />
                </div>

                {/* Question 6: Experience Radio + Smart Redirect to Waitlist */}
                <fieldset className="space-y-2.5">
                  <legend className="text-xs font-bold uppercase tracking-wider text-neutral-700">
                    Pengalaman E-Commerce / Desain Saat Ini <span className="text-[#F1641E]">*</span>
                  </legend>
                  {[
                    {
                      val: 'zero' as const,
                      label: 'Benar-benar dari nol (belum pernah jualan / desain)',
                    },
                    {
                      val: 'tried_little' as const,
                      label: 'Pernah coba sedikit tapi belum jalan',
                    },
                    {
                      val: 'active_seller_designer' as const,
                      label: 'Sudah aktif sebagai desainer / penjual marketplace',
                    },
                  ].map((opt) => (
                    <label
                      key={opt.val}
                      className={`flex cursor-pointer items-center gap-3 rounded-xl border px-4 py-3 text-sm transition ${
                        experienceLevel === opt.val
                          ? 'border-[#F1641E] bg-[#FFF6F1] font-semibold text-[#212121]'
                          : 'border-neutral-200 bg-[#F5F5F5] text-neutral-700 hover:border-neutral-300'
                      }`}
                    >
                      <input
                        type="radio"
                        name="experienceLevel"
                        value={opt.val}
                        checked={experienceLevel === opt.val}
                        onChange={() => setExperienceLevel(opt.val)}
                        className="h-4 w-4 accent-[#F1641E]"
                      />
                      <span>{opt.label}</span>
                    </label>
                  ))}

                  {experienceLevel === 'active_seller_designer' && (
                    <div className="animate-card-enter rounded-xl border border-[#F1641E]/55 bg-[#FFF4EE] p-4">
                      <div className="flex items-start gap-3">
                        <Sparkles className="mt-0.5 h-5 w-5 shrink-0 text-[#F1641E]" />
                        <div className="space-y-2">
                          <p className="text-xs font-bold text-[#212121]">
                            Rekomendasi Jalur Khusus: High-Class Level
                          </p>
                          <p className="text-xs leading-relaxed text-neutral-700">
                            Karena Anda sudah aktif sebagai desainer atau penjual marketplace, materi dasar Student Level bukan untuk Anda. Jalur ekspansi multi-marketplace (Amazon, Walmart, eBay, Etsy, Shopee, Tokopedia, Lazada) tersedia di <strong>waitlist.podsy.pro</strong>.
                          </p>
                          <a
                            href={waitlistPrefillUrl}
                            className="inline-flex items-center gap-1.5 rounded-lg bg-[#212121] px-4 py-2 text-xs font-bold text-white transition hover:bg-neutral-800"
                          >
                            <span>Pindah ke Waitlist High-Class Level</span>
                            <ArrowRight className="h-3.5 w-3.5 text-[#F1641E]" />
                          </a>
                        </div>
                      </div>
                    </div>
                  )}
                </fieldset>

                {/* Question 7: Device Radio + Laptop/PC Warning */}
                <fieldset className="space-y-2.5">
                  <legend className="text-xs font-bold uppercase tracking-wider text-neutral-700">
                    Perangkat yang Anda Miliki <span className="text-[#F1641E]">*</span>
                  </legend>
                  {[
                    {
                      val: 'laptop_pc' as const,
                      label: 'Saya memiliki Laptop / PC & internet stabil',
                    },
                    {
                      val: 'phone_only' as const,
                      label: 'Saya hanya memiliki HP',
                    },
                  ].map((opt) => (
                    <label
                      key={opt.val}
                      className={`flex cursor-pointer items-center gap-3 rounded-xl border px-4 py-3 text-sm transition ${
                        deviceType === opt.val
                          ? 'border-[#F1641E] bg-[#FFF6F1] font-semibold text-[#212121]'
                          : 'border-neutral-200 bg-[#F5F5F5] text-neutral-700 hover:border-neutral-300'
                      }`}
                    >
                      <input
                        type="radio"
                        name="deviceType"
                        value={opt.val}
                        checked={deviceType === opt.val}
                        onChange={() => setDeviceType(opt.val)}
                        className="h-4 w-4 accent-[#F1641E]"
                      />
                      <span>{opt.label}</span>
                    </label>
                  ))}

                  {deviceType === 'phone_only' && (
                    <div className="animate-card-enter flex items-start gap-3 rounded-xl border border-amber-400/70 bg-amber-50 p-4 text-xs leading-relaxed text-amber-950">
                      <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-amber-600" />
                      <div>
                        <p className="font-bold">Perhatian: Laptop atau PC Wajib Dimiliki</p>
                        <p className="mt-1">
                          Seluruh 30+ software produksi PodsyPro, penyusunan mockup resolusi tinggi, dan pengelolaan dashboard Etsy Seller membutuhkan <strong>Laptop atau PC</strong>. Peserta yang hanya memakai HP tidak dapat lolos seleksi Student Level.
                        </p>
                      </div>
                    </div>
                  )}
                </fieldset>

                {/* Question 8: Daily Commitment */}
                <fieldset className="space-y-2.5">
                  <legend className="text-xs font-bold uppercase tracking-wider text-neutral-700">
                    Komitmen Waktu Harian <span className="text-[#F1641E]">*</span>
                  </legend>
                  {[
                    {
                      val: 'ready_daily' as const,
                      label: 'Ya, saya siap disiplin 45–60 menit setiap hari',
                    },
                    {
                      val: 'unsure' as const,
                      label: 'Belum yakin bisa rutin setiap hari',
                    },
                  ].map((opt) => (
                    <label
                      key={opt.val}
                      className={`flex cursor-pointer items-center gap-3 rounded-xl border px-4 py-3 text-sm transition ${
                        dailyCommitment === opt.val
                          ? 'border-[#F1641E] bg-[#FFF6F1] font-semibold text-[#212121]'
                          : 'border-neutral-200 bg-[#F5F5F5] text-neutral-700 hover:border-neutral-300'
                      }`}
                    >
                      <input
                        type="radio"
                        name="dailyCommitment"
                        value={opt.val}
                        checked={dailyCommitment === opt.val}
                        onChange={() => setDailyCommitment(opt.val)}
                        className="h-4 w-4 accent-[#F1641E]"
                      />
                      <span>{opt.label}</span>
                    </label>
                  ))}
                </fieldset>

                {/* Question 9: Motivation */}
                <div>
                  <label
                    htmlFor="join-motivation"
                    className="block text-xs font-bold uppercase tracking-wider text-neutral-700"
                  >
                    Mengapa Anda ingin bergabung di Angkatan Pendiri ini?{' '}
                    <span className="text-[#F1641E]">*</span>
                  </label>
                  <textarea
                    id="join-motivation"
                    required
                    rows={4}
                    value={motivation}
                    onChange={(e) => setMotivation(e.target.value)}
                    placeholder="Ceritakan singkat target dan kesiapan Anda (2–3 kalimat)"
                    className="mt-1.5 w-full rounded-xl border border-neutral-300 bg-[#F5F5F5] px-4 py-3 text-sm outline-none transition focus:border-[#F1641E] focus:bg-white focus:ring-2 focus:ring-[#F1641E]/20"
                  />
                </div>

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
                  <span>
                    {submitting ? 'Mengirim Pendaftaran Seleksi...' : 'Kirim Pendaftaran Seleksi'}
                  </span>
                  <ArrowRight className="h-4 w-4" />
                </button>

                <p className="flex items-start justify-center gap-2 text-center text-xs text-neutral-500">
                  <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#F1641E]" />
                  <span>
                    Belum ada pembayaran di tahap ini. Tautan pembayaran hanya dikirimkan kepada pendaftar yang lolos seleksi kuota 100 orang.
                  </span>
                </p>
              </form>
            </div>
          ) : (
            /* BÖLÜM 7: INSTANT AUTOMATED SCREENING RESULT (EMAIL-ONLY) */
            <div className="animate-card-enter rounded-3xl border border-[#F1641E]/45 bg-white p-8 text-[#212121] shadow-2xl sm:p-10">
              {submissionResult.decision === 'approved_2h' ? (
                <>
                  <div className="inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-100 text-emerald-700">
                    <CheckCircle2 className="h-6 w-6" />
                  </div>
                  <p className="mt-4 font-mono text-xs font-bold uppercase tracking-[0.14em] text-emerald-700">
                    LOLOS SELEKSI OTOMATIS • KURSI DITAHAN 2 JAM
                  </p>
                  <h2 className="mt-2 font-display text-2xl font-extrabold text-[#212121] sm:text-3xl">
                    Selamat, {submissionResult.name}! Cek Email Anda Sekarang.
                  </h2>
                  <p className="mt-3 text-sm leading-relaxed text-neutral-600 sm:text-base">
                    Sistem kami telah menahan <strong>1 kursi dari kuota 100 orang</strong> untuk Anda selama{' '}
                    <strong className="text-[#F1641E]">2 jam</strong>
                    {submissionResult.deadlineLabel ? ` (hingga ${submissionResult.deadlineLabel})` : ''}. Tautan pribadi untuk pembayaran (Transfer Bank, GoPay, ShopeePay, atau USDT) dan unggah bukti transfer telah kami kirimkan ke email{' '}
                    <strong className="text-[#212121]">{submissionResult.email}</strong>.
                  </p>
                  <div className="mt-5 rounded-xl border border-amber-300 bg-amber-50 p-4 text-xs leading-relaxed text-amber-950">
                    <strong>Penting:</strong> Pembayaran dan unggah bukti transfer wajib diselesaikan melalui tautan di email Anda dalam waktu 2 jam agar reservasi kuota Anda tidak otomatis dibatalkan. Periksa juga folder Spam / Promotions bila belum terlihat di kotak masuk.
                  </div>
                </>
              ) : submissionResult.decision === 'rejected_experienced' ? (
                <>
                  <div className="inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-[#FFF1EB] text-[#F1641E]">
                    <Sparkles className="h-6 w-6" />
                  </div>
                  <p className="mt-4 font-mono text-xs font-bold uppercase tracking-[0.14em] text-[#C94B0F]">
                    REKOMENDASI JALUR KHUSUS
                  </p>
                  <h2 className="mt-2 font-display text-2xl font-extrabold text-[#212121] sm:text-3xl">
                    Jalur High-Class Level Lebih Tepat untuk Profil Anda
                  </h2>
                  <p className="mt-3 text-sm leading-relaxed text-neutral-600 sm:text-base">
                    Halo <strong className="text-[#212121]">{submissionResult.name}</strong>, Student Level dikhususkan 100% untuk pemula murni dari nol. Detail hasil seleksi telah kami kirimkan ke{' '}
                    <strong className="text-[#212121]">{submissionResult.email}</strong>. Silakan amankan posisi gratis di daftar tunggu prioritas <strong>High-Class Level</strong>:
                  </p>
                  <div className="mt-6">
                    <a
                      href={waitlistPrefillUrl}
                      className="inline-flex items-center gap-2 rounded-xl bg-[#212121] px-6 py-3.5 text-sm font-bold text-white transition hover:bg-neutral-800"
                    >
                      <span>Daftar Waitlist High-Class (waitlist.podsy.pro)</span>
                      <ArrowRight className="h-4 w-4 text-[#F1641E]" />
                    </a>
                  </div>
                </>
              ) : submissionResult.decision === 'quota_full' ? (
                <>
                  <div className="inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-amber-100 text-amber-700">
                    <Users className="h-6 w-6" />
                  </div>
                  <p className="mt-4 font-mono text-xs font-bold uppercase tracking-[0.14em] text-amber-800">
                    KUOTA BATCH 1 PENUH • DAFTAR PRIORITAS
                  </p>
                  <h2 className="mt-2 font-display text-2xl font-extrabold text-[#212121] sm:text-3xl">
                    Anda Tercatat di Daftar Prioritas Student Level
                  </h2>
                  <p className="mt-3 text-sm leading-relaxed text-neutral-600 sm:text-base">
                    Terima kasih, <strong className="text-[#212121]">{submissionResult.name}</strong>. Kuota 100 kursi Batch 1 saat ini sudah terisi penuh. Konfirmasi daftar prioritas telah dikirim ke{' '}
                    <strong className="text-[#212121]">{submissionResult.email}</strong> — bila ada kursi yang dilepas setelah 2 jam atau saat Batch 2 dibuka, Anda akan langsung mendapat kabar melalui email.
                  </p>
                </>
              ) : (
                <>
                  <div className="inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-neutral-200 text-neutral-700">
                    <AlertTriangle className="h-6 w-6" />
                  </div>
                  <p className="mt-4 font-mono text-xs font-bold uppercase tracking-[0.14em] text-neutral-600">
                    HASIL SELEKSI OTOMATIS
                  </p>
                  <h2 className="mt-2 font-display text-2xl font-extrabold text-[#212121] sm:text-3xl">
                    Belum Memenuhi Kriteria Student Level Saat Ini
                  </h2>
                  <p className="mt-3 text-sm leading-relaxed text-neutral-600 sm:text-base">
                    Terima kasih, <strong className="text-[#212121]">{submissionResult.name}</strong>. Penjelasan lengkap telah kami kirimkan ke{' '}
                    <strong className="text-[#212121]">{submissionResult.email}</strong>. Laptop/PC dengan internet stabil dan kesiapan disiplin 45–60 menit per hari merupakan syarat wajib untuk menjalankan 30+ software produksi PodsyPro.
                  </p>
                </>
              )}

              <div className="mt-7 flex flex-wrap items-center gap-3 border-t border-neutral-200 pt-6">
                <a
                  href={formUrl}
                  className="inline-flex items-center gap-2 rounded-xl border border-neutral-300 bg-[#F5F5F5] px-5 py-3 text-xs font-bold text-[#212121] transition hover:border-[#212121] hover:bg-white"
                >
                  <BookOpen className="h-4 w-4 text-[#F1641E]" />
                  <span>Belum punya Panduan PDF 2027? Unduh Gratis</span>
                </a>
                <span className="inline-flex items-center gap-1.5 text-xs text-neutral-500">
                  <Laptop className="h-4 w-4 text-neutral-400" />
                  Semua hasil dan tautan resmi hanya dikirim melalui Email.
                </span>
              </div>
            </div>
          )}
        </div>
      </section>

      {/* BÖLÜM 6: FAQ */}
      <section className="mx-auto max-w-4xl px-4 py-16 sm:px-6 lg:px-8 lg:py-24">
        <ScrollReveal>
          <div className="mb-10 text-center">
            <p className="font-mono text-xs font-bold uppercase tracking-[0.16em] text-[#F1641E]">
              PERTANYAAN UMUM (FAQ)
            </p>
            <h2 className="mt-3 font-display text-3xl font-extrabold tracking-tight text-[#212121] sm:text-4xl">
              Jawaban Jujur Sebelum Anda Mendaftar
            </h2>
          </div>
          <FaqAccordion faqs={STUDENT_FAQS} />
        </ScrollReveal>
      </section>
    </FunnelShell>
  );
}
