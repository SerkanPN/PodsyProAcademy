'use client';

import { useEffect, useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  Check,
  CheckCircle2,
  Cpu,
  Globe2,
  Layers,
  ShieldCheck,
  Sparkles,
  TrendingUp,
  Users,
} from 'lucide-react';
import { FunnelShell } from '@/components/funnel/FunnelShell';
import { ScrollReveal } from '@/components/LandingInteractive';
import {
  buildFunnelLink,
  HIGH_CLASS_MARKETPLACES,
  PRIORITY_READER_CODE,
} from '@/lib/funnel/types';

const HERO_PLATFORMS = [
  'Amazon',
  'Walmart',
  'eBay',
  'Etsy Scale',
  'Shopee',
  'Lazada',
  'Tokopedia',
  'AliExpress',
  'Alibaba',
];

const FOCUS_CARDS = [
  {
    num: '01',
    icon: Globe2,
    title: 'Arsitektur Multi-Marketplace (Global & Lokal)',
    desc: 'Strategi lintas platform untuk menjangkau pasar internasional (Amazon, Walmart, eBay, Etsy) sekaligus mengoptimalkan kanal regional (Shopee, Lazada, Tokopedia) dan rantai pasok (AliExpress, Alibaba).',
  },
  {
    num: '02',
    icon: Cpu,
    title: 'Otomasi Produksi & Katalog Skala Besar',
    desc: 'Memanfaatkan sistem software produksi PodsyPro untuk memangkas waktu pengerjaan desain, variasi produk, dan optimasi listing secara drastis.',
  },
  {
    num: '03',
    icon: TrendingUp,
    title: 'Pengalaman Operasional 15+ Tahun',
    desc: 'Pembahasan langsung dari pengalaman mengelola 400+ toko di ekosistem e-commerce global bersama Digital Art House.',
  },
  {
    num: '04',
    icon: Users,
    title: 'Jaringan Praktisi & Akses Prioritas',
    desc: 'Lingkungan diskusi setara bersama sesama desainer, pemilik brand, dan seller berpengalaman — bukan forum pertanyaan dasar.',
  },
];

const IDEAL_FOR = [
  'Anda sudah aktif berjualan di Shopee, Tokopedia, Lazada, Etsy, eBay, atau Amazon dan ingin ekspansi lintas pasar.',
  'Anda adalah desainer grafis / kreator POD yang ingin memonetisasi karya langsung ke pasar global (USD) dengan sistem kerja lebih cepat.',
  'Anda sudah memahami dasar operasional e-commerce dan mencari strategi scale-up berbasis data serta otomasi.',
];

const SELLER_PROFILES = [
  { value: 'graphic_designer_pod', label: 'Desainer Grafis / Kreator POD' },
  {
    value: 'local_marketplace_seller',
    label: 'Penjual Marketplace Lokal (Shopee/Tokopedia/Lazada)',
  },
  {
    value: 'global_marketplace_seller',
    label: 'Penjual Marketplace Global (Etsy/Amazon/eBay/Walmart)',
  },
  { value: 'brand_owner_team', label: 'Pemilik Brand / Tim E-Commerce' },
] as const;

export function WaitlistFunnelClient() {
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [whatsapp, setWhatsapp] = useState('');
  const [sellerProfile, setSellerProfile] = useState<string>('');
  const [marketplaces, setMarketplaces] = useState<string[]>(['Etsy', 'Amazon']);
  const [priorityCode, setPriorityCode] = useState('');
  const [biggestChallenge, setBiggestChallenge] = useState('');
  const [website, setWebsite] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submittedName, setSubmittedName] = useState<string | null>(null);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const params = new URLSearchParams(window.location.search);
    const code = params.get('code');
    const name = params.get('name');
    const mail = params.get('email');
    const wa = params.get('wa');
    if (code) setPriorityCode(code.toUpperCase());
    if (name) setFullName(name);
    if (mail) setEmail(mail);
    if (wa) setWhatsapp(wa);
  }, []);

  const joinUrl = buildFunnelLink('join', {
    code: priorityCode || undefined,
    name: fullName || undefined,
    email: email || undefined,
    wa: whatsapp || undefined,
  });
  const formUrl = buildFunnelLink('form');
  const isPriorityCodeMatched =
    priorityCode.trim().toUpperCase() === PRIORITY_READER_CODE;

  function toggleMarketplace(mp: string) {
    setMarketplaces((prev) =>
      prev.includes(mp) ? prev.filter((item) => item !== mp) : [...prev, mp]
    );
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    if (!sellerProfile) {
      setError('Mohon pilih profil Anda saat ini.');
      return;
    }
    if (marketplaces.length === 0) {
      setError('Pilih minimal satu marketplace yang sedang atau ingin Anda jalankan.');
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
          kind: 'highclass_waitlist',
          fullName,
          email,
          whatsapp,
          sellerProfile,
          marketplaces,
          priorityCode,
          biggestChallenge,
          website,
          utmSource: searchParams?.get('utm_source') || '',
          utmMedium: searchParams?.get('utm_medium') || '',
          utmCampaign: searchParams?.get('utm_campaign') || '',
        }),
      });

      const payload = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(payload.error || 'Gagal mencatat waitlist. Mohon periksa kembali data Anda.');
        return;
      }

      setSubmittedName(fullName.trim());
    } catch {
      setError('Terjadi kendala koneksi. Mohon coba beberapa saat lagi.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <FunnelShell
      activePage="waitlist"
      ctaLabel="Masuk Waitlist"
      ctaHref="#waitlist-form"
    >
      {/* BÖLÜM 1: HERO */}
      <section className="relative overflow-hidden bg-[#161619] text-white">
        <div
          aria-hidden="true"
          className="saas-dot-grid-dark pointer-events-none absolute inset-0 opacity-60"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 left-1/2 h-[440px] w-[760px] -translate-x-1/2 rounded-full bg-[radial-gradient(circle,rgba(241,100,30,0.20)_0%,transparent_70%)] blur-2xl"
        />

        <div className="relative mx-auto max-w-5xl px-4 pb-16 pt-12 text-center sm:px-6 lg:px-8 lg:pb-24 lg:pt-16">
          <p className="inline-flex flex-wrap items-center justify-center gap-2 rounded-lg border border-amber-300/35 bg-amber-400/10 px-3.5 py-1.5 font-mono text-[11px] font-bold uppercase tracking-[0.14em] text-amber-200">
            <Sparkles className="h-3.5 w-3.5 text-[#F1641E]" />
            WAITLIST EKSKLUSIF • KHUSUS DESAINER &amp; PELAKU E-COMMERCE AKTIF
          </p>

          <h1 className="mx-auto mt-6 max-w-4xl font-display text-3xl font-extrabold leading-[1.08] tracking-[-0.03em] text-balance text-white sm:text-5xl">
            High-Class Level — Sistem Ekspansi Multi-Marketplace untuk Pelaku Serius
          </h1>

          <p className="mx-auto mt-5 max-w-2xl text-base leading-relaxed text-neutral-300 sm:text-lg">
            Dirancang khusus bagi desainer grafis, kreator POD, dan penjual e-commerce berpengalaman yang ingin meningkatkan skala bisnis lintas marketplace global &amp; lokal menggunakan sistem otomasi dan arsitektur{' '}
            <strong className="text-white">Digital Art House</strong>.
          </p>

          {/* Target Platform Strip */}
          <div className="mx-auto mt-8 flex max-w-3xl flex-wrap items-center justify-center gap-2">
            {HERO_PLATFORMS.map((platform) => (
              <span
                key={platform}
                className="rounded-lg border border-white/15 bg-white/[0.05] px-3.5 py-1.5 font-mono text-xs font-semibold text-neutral-200 transition hover:border-[#F1641E]/60 hover:text-white"
              >
                {platform}
              </span>
            ))}
          </div>

          <div className="mt-9">
            <a
              href="#waitlist-form"
              className="btn-shimmer inline-flex items-center gap-2 rounded-xl bg-[#F1641E] px-8 py-4 text-sm font-bold text-white shadow-[0_14px_32px_-10px_rgba(241,100,30,0.65)] transition hover:-translate-y-0.5 hover:bg-[#D95314]"
            >
              <span>Masuk Daftar Tunggu Prioritas</span>
              <ArrowRight className="h-4 w-4" />
            </a>
          </div>
        </div>
      </section>

      {/* BÖLÜM 2: STUDENT VS HIGH-CLASS SEPARATION + 4 FOCUS CARDS */}
      <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6 lg:px-8 lg:py-24">
        <ScrollReveal>
          <div className="max-w-3xl">
            <p className="font-mono text-xs font-bold uppercase tracking-[0.16em] text-[#F1641E]">
              SISTEM SKALA • BUKAN KELAS PEMULA
            </p>
            <h2 className="mt-3 font-display text-3xl font-extrabold tracking-tight text-[#212121] sm:text-4xl">
              Anda Tidak Membutuhkan Materi Dasar Lagi. Anda Membutuhkan Sistem Skala.
            </h2>
            <p className="mt-4 text-base leading-relaxed text-neutral-600">
              Di PodsyPro Academy, kami sengaja memisahkan pemula murni (<em>Student Level</em>) dengan praktisi aktif (<em>High-Class Level</em>). Jika Anda sudah terbiasa mendesain atau sudah berjualan di marketplace, fokus Anda bukan lagi cara membuka toko — melainkan efisiensi produksi, ekspansi kanal global, manajemen multi-toko, dan margin jangka panjang.
            </p>
          </div>
        </ScrollReveal>

        <div className="mt-10 grid gap-5 md:grid-cols-2">
          {FOCUS_CARDS.map((card, idx) => {
            const Icon = card.icon;
            return (
              <ScrollReveal key={card.num} delayMs={idx * 60}>
                <div className="flex h-full flex-col rounded-2xl border border-black/10 bg-white p-6 shadow-xs transition hover:-translate-y-0.5 hover:border-[#F1641E]/50 sm:p-7">
                  <div className="flex items-center justify-between">
                    <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#212121] text-[#F1641E]">
                      <Icon className="h-5 w-5" />
                    </span>
                    <span className="font-mono text-xs font-bold text-neutral-400">
                      {card.num}
                    </span>
                  </div>
                  <h3 className="mt-4 font-display text-xl font-bold text-[#212121]">
                    {card.title}
                  </h3>
                  <p className="mt-2.5 text-sm leading-relaxed text-neutral-600">
                    {card.desc}
                  </p>
                </div>
              </ScrollReveal>
            );
          })}
        </div>
      </section>

      {/* BÖLÜM 3: WHO SHOULD JOIN + BEGINNER REDIRECT BOX */}
      <section className="border-y border-black/[0.08] bg-white">
        <div className="mx-auto max-w-5xl px-4 py-16 sm:px-6 lg:px-8">
          <ScrollReveal>
            <div className="grid gap-8 lg:grid-cols-12 lg:items-center">
              <div className="lg:col-span-7">
                <p className="font-mono text-xs font-bold uppercase tracking-[0.16em] text-[#F1641E]">
                  PROFIL PESERTA HIGH-CLASS
                </p>
                <h2 className="mt-3 font-display text-2xl font-extrabold text-[#212121] sm:text-3xl">
                  Cocok Untuk Anda Jika:
                </h2>
                <ul className="mt-6 space-y-4">
                  {IDEAL_FOR.map((item) => (
                    <li key={item} className="flex items-start gap-3 text-sm leading-relaxed text-neutral-700">
                      <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-[#F1641E]" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>

              {/* Beginner Redirect Box */}
              <div className="lg:col-span-5">
                <div className="rounded-2xl border border-[#F1641E]/40 bg-[#FFF6F1] p-6">
                  <span className="inline-flex items-center gap-1.5 font-mono text-[10px] font-bold uppercase tracking-wider text-[#C94B0F]">
                    <Layers className="h-3.5 w-3.5 text-[#F1641E]" />
                    JALUR PEMULA DARI NOL
                  </span>
                  <p className="mt-3 text-sm leading-relaxed text-neutral-700">
                    <em>
                      Baru mulai dari nol dan belum pernah berjualan atau mendesain sebelumnya? Jalur Anda ada di{' '}
                      <strong className="text-[#212121]">Student Level (Angkatan Pendiri)</strong>
                    </em>
                  </p>
                  <a
                    href={joinUrl}
                    className="mt-5 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#212121] px-4 py-3 text-xs font-bold text-white transition hover:bg-neutral-800"
                  >
                    <span>Daftar di join.podsy.pro</span>
                    <ArrowRight className="h-3.5 w-3.5 text-[#F1641E]" />
                  </a>
                </div>
              </div>
            </div>
          </ScrollReveal>
        </div>
      </section>

      {/* BÖLÜM 4 & 5: WAITLIST FORM / THANK YOU */}
      <section id="waitlist-form" className="bg-[#212121] py-16 text-white sm:py-24">
        <div className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8">
          {!submittedName ? (
            <div className="overflow-hidden rounded-3xl border border-white/15 bg-white text-[#212121] shadow-2xl">
              <div className="border-b border-black/[0.08] bg-[#161619] px-6 py-7 text-white sm:px-10">
                <p className="font-mono text-[11px] font-bold uppercase tracking-[0.16em] text-amber-300">
                  UNDANGAN PRIORITAS • GRATIS DAFTAR TUNGGU
                </p>
                <h2 className="mt-2 font-display text-2xl font-extrabold sm:text-3xl">
                  Daftar Waitlist High-Class Level
                </h2>
                <p className="mt-2 text-sm text-neutral-300">
                  Anggota waitlist mendapatkan akses undangan lebih awal dan penawaran khusus sebelum program dibuka untuk umum.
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
                      htmlFor="wl-fullname"
                      className="block text-xs font-bold uppercase tracking-wider text-neutral-700"
                    >
                      Nama Lengkap <span className="text-[#F1641E]">*</span>
                    </label>
                    <input
                      id="wl-fullname"
                      type="text"
                      required
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      placeholder="Nama Anda"
                      className="mt-1.5 w-full rounded-xl border border-neutral-300 bg-[#F5F5F5] px-4 py-3 text-sm outline-none transition focus:border-[#F1641E] focus:bg-white focus:ring-2 focus:ring-[#F1641E]/20"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="wl-email"
                      className="block text-xs font-bold uppercase tracking-wider text-neutral-700"
                    >
                      Email Aktif <span className="text-[#F1641E]">*</span>
                    </label>
                    <input
                      id="wl-email"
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
                      htmlFor="wl-wa"
                      className="block text-xs font-bold uppercase tracking-wider text-neutral-700"
                    >
                      Nomor WhatsApp Aktif <span className="text-[#F1641E]">*</span>
                    </label>
                    <input
                      id="wl-wa"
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
                      htmlFor="wl-profile"
                      className="block text-xs font-bold uppercase tracking-wider text-neutral-700"
                    >
                      Profil Anda Saat Ini <span className="text-[#F1641E]">*</span>
                    </label>
                    <select
                      id="wl-profile"
                      required
                      value={sellerProfile}
                      onChange={(e) => setSellerProfile(e.target.value)}
                      className="mt-1.5 w-full rounded-xl border border-neutral-300 bg-[#F5F5F5] px-4 py-3 text-sm outline-none transition focus:border-[#F1641E] focus:bg-white focus:ring-2 focus:ring-[#F1641E]/20"
                    >
                      <option value="" disabled>
                        Pilih profil Anda...
                      </option>
                      {SELLER_PROFILES.map((prof) => (
                        <option key={prof.value} value={prof.value}>
                          {prof.label}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                {/* Multi-select Marketplaces */}
                <fieldset>
                  <legend className="text-xs font-bold uppercase tracking-wider text-neutral-700">
                    Marketplace yang Sedang / Ingin Dijalankan{' '}
                    <span className="text-[#F1641E]">*</span>
                  </legend>
                  <div className="mt-2.5 grid grid-cols-2 gap-2.5 sm:grid-cols-3">
                    {HIGH_CLASS_MARKETPLACES.map((mp) => {
                      const selected = marketplaces.includes(mp);
                      return (
                        <button
                          key={mp}
                          type="button"
                          onClick={() => toggleMarketplace(mp)}
                          aria-pressed={selected}
                          className={`flex items-center justify-between rounded-xl border px-3.5 py-2.5 text-left text-xs font-semibold transition ${
                            selected
                              ? 'border-[#F1641E] bg-[#FFF6F1] text-[#212121] ring-1 ring-[#F1641E]/30'
                              : 'border-neutral-200 bg-[#F5F5F5] text-neutral-600 hover:border-neutral-300 hover:bg-white'
                          }`}
                        >
                          <span>{mp}</span>
                          <span
                            className={`flex h-4 w-4 items-center justify-center rounded border ${
                              selected
                                ? 'border-[#F1641E] bg-[#F1641E] text-white'
                                : 'border-neutral-300 bg-white'
                            }`}
                          >
                            {selected && <Check className="h-3 w-3" strokeWidth={3} />}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </fieldset>

                {/* Priority Code */}
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <label
                      htmlFor="wl-code"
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
                    id="wl-code"
                    type="text"
                    value={priorityCode}
                    onChange={(e) => setPriorityCode(e.target.value.toUpperCase())}
                    placeholder="BOOK2027 (jika datang dari e-book)"
                    className="mt-1.5 w-full rounded-xl border border-neutral-300 bg-[#F5F5F5] px-4 py-3 font-mono text-sm uppercase outline-none transition focus:border-[#F1641E] focus:bg-white focus:ring-2 focus:ring-[#F1641E]/20"
                  />
                </div>

                {/* Biggest Challenge */}
                <div>
                  <label
                    htmlFor="wl-challenge"
                    className="block text-xs font-bold uppercase tracking-wider text-neutral-700"
                  >
                    Tantangan Terbesar Anda Saat Ini{' '}
                    <span className="font-normal text-neutral-400">(Opsional)</span>
                  </label>
                  <textarea
                    id="wl-challenge"
                    rows={3}
                    value={biggestChallenge}
                    onChange={(e) => setBiggestChallenge(e.target.value)}
                    placeholder="Contoh: Ingin ekspansi ke pasar AS, mempercepat produksi katalog, atau optimasi multi-toko"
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
                    {submitting ? 'Mencatat Posisi Anda...' : 'Amankan Posisi di Waitlist'}
                  </span>
                  <ArrowRight className="h-4 w-4" />
                </button>

                <p className="flex items-center justify-center gap-1.5 text-center text-xs text-neutral-500">
                  <ShieldCheck className="h-4 w-4 shrink-0 text-[#F1641E]" />
                  <span>
                    Gratis masuk daftar tunggu. Kami hanya menghubungi Anda saat batch High-Class Level resmi dibuka.
                  </span>
                </p>
              </form>
            </div>
          ) : (
            /* BÖLÜM 5: THANK YOU STATE */
            <div className="animate-card-enter rounded-3xl border border-[#F1641E]/45 bg-white p-8 text-[#212121] shadow-2xl sm:p-10">
              <div className="inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-100 text-emerald-700">
                <CheckCircle2 className="h-6 w-6" />
              </div>

              <h2 className="mt-5 font-display text-2xl font-extrabold text-[#212121] sm:text-3xl">
                Posisi Anda di Waitlist High-Class Level Sudah Tercatat!
              </h2>

              <p className="mt-3 text-sm leading-relaxed text-neutral-600 sm:text-base">
                Terima kasih, <strong className="text-[#212121]">{submittedName}</strong>. Anda sekarang berada di daftar prioritas{' '}
                <strong className="text-[#212121]">High-Class Level — PodsyPro Academy</strong>. Email konfirmasi telah dikirim ke kotak masuk Anda, dan saat pendaftaran resmi dibuka Anda akan menjadi kelompok pertama yang menerima undangan langsung melalui{' '}
                <strong className="text-[#212121]">Email</strong>.
              </p>

              <div className="mt-7 flex flex-wrap items-center gap-3 border-t border-neutral-200 pt-6">
                <a
                  href={formUrl}
                  className="inline-flex items-center gap-2 rounded-xl border border-neutral-300 bg-[#F5F5F5] px-5 py-3 text-xs font-bold text-[#212121] transition hover:border-[#212121] hover:bg-white"
                >
                  <BookOpen className="h-4 w-4 text-[#F1641E]" />
                  <span>Unduh Panduan Visual Etsy 2027 (Gratis)</span>
                </a>
              </div>
            </div>
          )}
        </div>
      </section>
    </FunnelShell>
  );
}
