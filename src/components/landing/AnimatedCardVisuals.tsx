'use client';

import { useEffect, useState } from 'react';
import {
  FileCheck2,
  Frame,
  Headphones,
  Layers,
  Lock,
  PackageCheck,
  ShieldCheck,
  SlidersHorizontal,
} from 'lucide-react';

type UiLocale = 'en' | 'tr' | 'id';

function useReducedMotion(): boolean {
  const [reduced, setReduced] = useState(false);

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    setReduced(mq.matches);
    const handler = (e: MediaQueryListEvent) => setReduced(e.matches);
    mq.addEventListener('change', handler);
    return () => mq.removeEventListener('change', handler);
  }, []);

  return reduced;
}

/* ───────────────────────────────────────────────────────────────────────────
 * 01. 365-Day Etsy Seller App — Animated Daily Routine & Streak Visual
 * ─────────────────────────────────────────────────────────────────────────── */
const DAILY_ROUTINES: Record<
  UiLocale,
  {
    dayLabel: string;
    durationLabel: string;
    tasks: Array<{ title: string; mins: string }>;
  }
> = {
  en: {
    dayLabel: 'Day 18 · Routine',
    durationLabel: '20 min total',
    tasks: [
      { title: 'Audit hero listing photo & crop', mins: '6m' },
      { title: 'Refresh 3 seasonal search tags', mins: '8m' },
      { title: 'Reply to custom buyer notes', mins: '6m' },
    ],
  },
  tr: {
    dayLabel: '18. Gün · Rutin',
    durationLabel: 'Toplam 20 dk',
    tasks: [
      { title: 'Kapak görseli ve kadraj kontrolü', mins: '6 dk' },
      { title: '3 sezonluk arama etiketini güncelle', mins: '8 dk' },
      { title: 'Kişiye özel sipariş notlarını yanıtla', mins: '6 dk' },
    ],
  },
  id: {
    dayLabel: 'Hari 18 · Rutinitas',
    durationLabel: 'Total 20 mnt',
    tasks: [
      { title: 'Audit foto utama & tata letak listing', mins: '6 mnt' },
      { title: 'Perbarui 3 tag pencarian musiman', mins: '8 mnt' },
      { title: 'Balas catatan pesanan kustom', mins: '6 mnt' },
    ],
  },
};

export function SellerApp365Visual({ locale }: { locale: UiLocale }) {
  const reducedMotion = useReducedMotion();
  const [completedCount, setCompletedCount] = useState(2);
  const [paused, setPaused] = useState(false);
  const data = DAILY_ROUTINES[locale];

  useEffect(() => {
    if (reducedMotion || paused) return;
    const id = window.setInterval(() => {
      setCompletedCount((prev) => (prev >= 3 ? 1 : prev + 1));
    }, 2400);
    return () => window.clearInterval(id);
  }, [reducedMotion, paused]);

  const progressPct = Math.round((completedCount / 3) * 100);

  return (
    <div
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      className="mt-6 rounded-xl border border-neutral-200/80 bg-[#F7F7F8] p-4 dark:border-white/10 dark:bg-[#0E0E10]"
    >
      {/* Top Day Header + Animated Progress */}
      <div className="flex items-center justify-between gap-2 text-[11px]">
        <span className="font-mono font-semibold text-[#212121] tabular-nums dark:text-neutral-200">
          {data.dayLabel}
        </span>
        <span className="font-mono text-neutral-500 tabular-nums dark:text-neutral-400">
          {data.durationLabel} · <strong className="text-[#F1641E]">{progressPct}%</strong>
        </span>
      </div>

      {/* Smooth Progress Bar */}
      <div className="mt-2.5 h-1.5 w-full overflow-hidden rounded-full bg-neutral-200 dark:bg-white/10">
        <div
          className="h-full rounded-full bg-gradient-to-r from-[#F1641E] to-[#FF8A4C] transition-all duration-500 ease-out"
          style={{ width: `${progressPct}%` }}
        />
      </div>

      {/* Interactive Animated Checklist */}
      <div className="mt-3.5 space-y-2">
        {data.tasks.map((task, idx) => {
          const done = idx < completedCount;
          const isCurrent = idx === completedCount - 1;
          return (
            <button
              key={task.title}
              type="button"
              onClick={() => setCompletedCount(idx + 1)}
              className={`flex w-full items-center justify-between gap-3 rounded-lg border px-3 py-2 text-left text-xs transition-all duration-300 ${
                isCurrent
                  ? 'border-[#F1641E]/40 bg-white shadow-xs dark:border-[#F1641E]/40 dark:bg-[#19191E]'
                  : 'border-transparent bg-white/60 hover:bg-white dark:bg-white/[0.03] dark:hover:bg-white/[0.06]'
              }`}
            >
              <span className="flex min-w-0 items-center gap-2.5">
                <span
                  className={`flex h-4 w-4 shrink-0 items-center justify-center rounded-full border transition-all duration-300 ${
                    done
                      ? 'border-[#F1641E] bg-[#F1641E] text-white scale-100'
                      : 'border-neutral-300 bg-transparent dark:border-white/20'
                  }`}
                >
                  {done && (
                    <svg viewBox="0 0 12 12" className="h-2.5 w-2.5" fill="none" aria-hidden="true">
                      <path
                        d="M2.5 6.2L5 8.7L9.5 3.5"
                        stroke="currentColor"
                        strokeWidth="1.8"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        className="animate-check-draw"
                      />
                    </svg>
                  )}
                </span>
                <span
                  className={`truncate font-medium transition-colors duration-200 ${
                    done
                      ? 'text-[#212121] dark:text-white'
                      : 'text-neutral-500 dark:text-neutral-400'
                  }`}
                >
                  {task.title}
                </span>
              </span>
              <span className="shrink-0 font-mono text-[10px] text-neutral-400 tabular-nums">
                {task.mins}
              </span>
            </button>
          );
        })}
      </div>

      {/* 14-Day Cadence Strip */}
      <div className="mt-3.5 grid grid-cols-14 gap-1" aria-hidden="true">
        {Array.from({ length: 14 }).map((_, i) => {
          const filled = i < 10 + completedCount;
          const activeTip = i === 9 + completedCount;
          return (
            <span
              key={i}
              className={`h-1.5 rounded-sm transition-all duration-500 ${
                activeTip
                  ? 'bg-[#F1641E] scale-y-125'
                  : filled
                    ? 'bg-[#F1641E]/65'
                    : 'bg-neutral-200 dark:bg-white/10'
              }`}
            />
          );
        })}
      </div>
    </div>
  );
}

/* ───────────────────────────────────────────────────────────────────────────
 * 02. 28+ Personalization Design Studios — Live Rotating Canvas Preview
 * ─────────────────────────────────────────────────────────────────────────── */
const STUDIO_PRESETS: Record<
  UiLocale,
  Array<{
    category: string;
    line1: string;
    line2: string;
    spec: string;
    accent: string;
    bgLight: string;
    bgDark: string;
  }>
> = {
  en: [
    {
      category: 'Family Name Print',
      line1: 'THE MILLER FAMILY',
      line2: 'Est. October 2024 · Seattle',
      spec: '300 DPI · 18×24 in PDF',
      accent: '#F1641E',
      bgLight: '#FFF6F1',
      bgDark: '#1F1815',
    },
    {
      category: 'Pet Travel Keepsake',
      line1: 'MILO · BOARDING PASS',
      line2: 'Golden Retriever · Seat 01A',
      spec: '300 DPI · PNG & PDF',
      accent: '#2D6A4F',
      bgLight: '#F1F8F4',
      bgDark: '#131D19',
    },
    {
      category: 'Minimalist Calendar',
      line1: 'AUTUMN BOTANICAL',
      line2: 'Custom Monogram Edition',
      spec: '300 DPI · Print Ready',
      accent: '#3A5A8C',
      bgLight: '#F2F6FC',
      bgDark: '#141923',
    },
  ],
  tr: [
    {
      category: 'İsimli Aile Posteri',
      line1: 'YILMAZ AİLESİ',
      line2: 'Kuruluş Ekim 2024 · İstanbul',
      spec: '300 DPI · 50×70 cm PDF',
      accent: '#F1641E',
      bgLight: '#FFF6F1',
      bgDark: '#1F1815',
    },
    {
      category: 'Evcil Hayvan Pasaportu',
      line1: 'MİLO · UÇUŞ KARTI',
      line2: 'Golden Retriever · Koltuk 01A',
      spec: '300 DPI · PNG & PDF',
      accent: '#2D6A4F',
      bgLight: '#F1F8F4',
      bgDark: '#131D19',
    },
    {
      category: 'Minimalist Takvim',
      line1: 'BOTANİK SERİ',
      line2: 'Özel Monogram Baskı',
      spec: '300 DPI · Baskıya Hazır',
      accent: '#3A5A8C',
      bgLight: '#F2F6FC',
      bgDark: '#141923',
    },
  ],
  id: [
    {
      category: 'Poster Nama Keluarga',
      line1: 'KELUARGA PRATAMA',
      line2: 'Est. Oktober 2024 · Jakarta',
      spec: '300 DPI · 18×24 in PDF',
      accent: '#F1641E',
      bgLight: '#FFF6F1',
      bgDark: '#1F1815',
    },
    {
      category: 'Paspor Hewan Peliharaan',
      line1: 'MILO · BOARDING PASS',
      line2: 'Golden Retriever · Kursi 01A',
      spec: '300 DPI · PNG & PDF',
      accent: '#2D6A4F',
      bgLight: '#F1F8F4',
      bgDark: '#131D19',
    },
    {
      category: 'Kalender Minimalis',
      line1: 'BOTANICAL EDITION',
      line2: 'Monogram Kustom Pembeli',
      spec: '300 DPI · Siap Cetak',
      accent: '#3A5A8C',
      bgLight: '#F2F6FC',
      bgDark: '#141923',
    },
  ],
};

export function PersonalizationStudiosVisual({ locale }: { locale: UiLocale }) {
  const reducedMotion = useReducedMotion();
  const [activeIdx, setActiveIdx] = useState(0);
  const [paused, setPaused] = useState(false);
  const presets = STUDIO_PRESETS[locale];
  const current = presets[activeIdx];

  useEffect(() => {
    if (reducedMotion || paused) return;
    const id = window.setInterval(() => {
      setActiveIdx((prev) => (prev + 1) % presets.length);
    }, 3200);
    return () => window.clearInterval(id);
  }, [reducedMotion, paused, presets.length]);

  return (
    <div
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      className="mt-6 rounded-xl border border-neutral-200/80 bg-[#F7F7F8] p-4 dark:border-white/10 dark:bg-[#0E0E10]"
    >
      {/* Top Toolbar: Swatch selector + Spec */}
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <SlidersHorizontal className="h-3.5 w-3.5 text-neutral-400" aria-hidden="true" />
          <div className="flex items-center gap-1.5" role="tablist" aria-label="Studio presets">
            {presets.map((preset, idx) => (
              <button
                key={preset.category}
                type="button"
                role="tab"
                aria-selected={idx === activeIdx}
                aria-label={preset.category}
                onClick={() => setActiveIdx(idx)}
                className={`h-4 w-4 rounded-full transition-transform duration-200 ${
                  idx === activeIdx
                    ? 'scale-115 ring-2 ring-[#212121]/30 ring-offset-1 dark:ring-white/40 dark:ring-offset-[#0E0E10]'
                    : 'opacity-55 hover:opacity-100'
                }`}
                style={{ backgroundColor: preset.accent }}
              />
            ))}
          </div>
        </div>
        <span className="font-mono text-[10px] font-semibold text-neutral-500 tabular-nums dark:text-neutral-400">
          {current.spec}
        </span>
      </div>

      {/* Live Framed Poster Canvas */}
      <div
        key={current.category}
        className="animate-card-enter mt-3.5 rounded-lg border border-neutral-200/90 bg-white p-4 text-center shadow-xs dark:border-white/10 dark:bg-[#17171C]"
      >
        <div
          className="mx-auto flex flex-col items-center justify-center rounded-md border border-dashed px-3 py-4 transition-colors duration-300"
          style={{ borderColor: `${current.accent}55` }}
        >
          <span
            className="font-mono text-[10px] font-semibold tracking-wider"
            style={{ color: current.accent }}
          >
            {current.category}
          </span>
          <p className="mt-1.5 font-display text-sm font-extrabold tracking-tight text-[#212121] dark:text-white">
            {current.line1}
          </p>
          <p className="mt-0.5 text-[11px] text-neutral-500 dark:text-neutral-400">
            {current.line2}
          </p>
        </div>
      </div>

      {/* Subtle Progress Indicator Dots */}
      <div className="mt-3 flex items-center justify-center gap-1.5" aria-hidden="true">
        {presets.map((p, idx) => (
          <span
            key={p.category}
            className={`h-1 rounded-full transition-all duration-300 ${
              idx === activeIdx
                ? 'w-6 bg-[#F1641E]'
                : 'w-2 bg-neutral-300 dark:bg-white/15'
            }`}
          />
        ))}
      </div>
    </div>
  );
}

/* ───────────────────────────────────────────────────────────────────────────
 * 03. Print-on-Demand (POD) — Animated 3-Stage Production Flow (Dark Card)
 * ─────────────────────────────────────────────────────────────────────────── */
const POD_STAGES: Record<UiLocale, Array<{ label: string; sub: string }>> = {
  en: [
    { label: 'Artwork', sub: '300 DPI File' },
    { label: 'Print & Frame', sub: 'Archival Matte' },
    { label: 'Tracked Ship', sub: 'Direct to Buyer' },
  ],
  tr: [
    { label: 'Tasarım', sub: '300 DPI Dosya' },
    { label: 'Baskı & Çerçeve', sub: 'Arşiv Mat Kağıt' },
    { label: 'Takipli Kargo', sub: 'Alıcıya Teslim' },
  ],
  id: [
    { label: 'Desain', sub: 'File 300 DPI' },
    { label: 'Cetak & Bingkai', sub: 'Kertas Arsip' },
    { label: 'Kirim Terlacak', sub: 'Langsung ke Pembeli' },
  ],
};

export function PodFulfillmentVisual({ locale }: { locale: UiLocale }) {
  const reducedMotion = useReducedMotion();
  const [activeStage, setActiveStage] = useState(0);
  const stages = POD_STAGES[locale];

  useEffect(() => {
    if (reducedMotion) return;
    const id = window.setInterval(() => {
      setActiveStage((prev) => (prev + 1) % 3);
    }, 2100);
    return () => window.clearInterval(id);
  }, [reducedMotion]);

  const icons = [Layers, Frame, PackageCheck];

  return (
    <div className="mt-6 rounded-xl border border-white/10 bg-black/25 p-4">
      <div className="relative grid grid-cols-3 gap-2">
        {/* Animated Connecting Beam Behind Nodes */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute left-[16%] right-[16%] top-5 h-[2px] overflow-hidden bg-white/10"
        >
          <div className="animate-flow-slide h-full w-1/3 bg-gradient-to-r from-transparent via-[#F1641E] to-transparent" />
        </div>

        {stages.map((stage, idx) => {
          const Icon = icons[idx];
          const isActive = idx === activeStage;
          return (
            <button
              key={stage.label}
              type="button"
              onClick={() => setActiveStage(idx)}
              className="relative z-10 flex flex-col items-center text-center"
            >
              <span
                className={`flex h-10 w-10 items-center justify-center rounded-xl border transition-all duration-300 ${
                  isActive
                    ? 'scale-105 border-[#F1641E] bg-[#F1641E] text-white shadow-[0_8px_22px_-6px_rgba(241,100,30,0.75)]'
                    : 'border-white/15 bg-[#1C1C22] text-neutral-300 hover:border-white/30'
                }`}
              >
                <Icon className="h-4 w-4" aria-hidden="true" />
              </span>
              <span
                className={`mt-2.5 text-xs font-bold transition-colors duration-200 ${
                  isActive ? 'text-white' : 'text-neutral-300'
                }`}
              >
                {stage.label}
              </span>
              <span className="mt-0.5 text-[10px] text-neutral-400">{stage.sub}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

/* ───────────────────────────────────────────────────────────────────────────
 * 04. Free Training & 1-on-1 Advisory — Animated Curriculum + Call Wave
 * ─────────────────────────────────────────────────────────────────────────── */
const TRAINING_TRACKS: Record<
  UiLocale,
  {
    sessionLabel: string;
    sessionSub: string;
    tracks: Array<{ title: string; pct: number }>;
  }
> = {
  en: {
    sessionLabel: '1-on-1 Onboarding Call',
    sessionSub: 'Complimentary · 20 min',
    tracks: [
      { title: 'Shop Setup & Brand Safety', pct: 100 },
      { title: 'Listing Clarity & Pricing Math', pct: 82 },
      { title: 'Buyer Messaging Templates', pct: 68 },
    ],
  },
  tr: {
    sessionLabel: '1-e-1 Başlangıç Görüşmesi',
    sessionSub: 'Ücretsiz · 20 dk',
    tracks: [
      { title: 'Mağaza Kurulumu & Marka Güvenliği', pct: 100 },
      { title: 'İlan Netliği & Fiyatlandırma Matematiği', pct: 82 },
      { title: 'Müşteri İletişim Şablonları', pct: 68 },
    ],
  },
  id: {
    sessionLabel: 'Sesi Konsultasi 1-on-1',
    sessionSub: 'Gratis · 20 menit',
    tracks: [
      { title: 'Persiapan Toko & Keamanan Merek', pct: 100 },
      { title: 'Kejelasan Listing & Strategi Harga', pct: 82 },
      { title: 'Templat Komunikasi Pembeli', pct: 68 },
    ],
  },
};

export function TrainingAdvisoryVisual({ locale }: { locale: UiLocale }) {
  const data = TRAINING_TRACKS[locale];

  return (
    <div className="mt-6 rounded-xl border border-neutral-200/80 bg-[#F7F7F8] p-4 dark:border-white/10 dark:bg-[#0E0E10]">
      <div className="space-y-2.5">
        {data.tracks.map((track, idx) => (
          <div key={track.title}>
            <div className="flex items-center justify-between text-[11px]">
              <span className="font-medium text-[#212121] dark:text-neutral-200">
                {track.title}
              </span>
              <span className="font-mono text-[10px] text-neutral-500 tabular-nums dark:text-neutral-400">
                {track.pct}%
              </span>
            </div>
            <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-neutral-200 dark:bg-white/10">
              <div
                className="animate-progress-grow h-full rounded-full bg-[#F1641E]"
                style={{
                  width: `${track.pct}%`,
                  animationDelay: `${idx * 140}ms`,
                }}
              />
            </div>
          </div>
        ))}
      </div>

      {/* Subtle 1-on-1 Consultation Audio Wave Row */}
      <div className="mt-4 flex items-center justify-between gap-3 border-t border-neutral-200 pt-3 dark:border-white/10">
        <div className="flex items-center gap-2.5">
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#FFF1EB] text-[#F1641E] dark:bg-[#F1641E]/15">
            <Headphones className="h-4 w-4" aria-hidden="true" />
          </span>
          <div>
            <p className="text-xs font-bold text-[#212121] dark:text-white">{data.sessionLabel}</p>
            <p className="text-[10px] text-neutral-500 dark:text-neutral-400">{data.sessionSub}</p>
          </div>
        </div>
        <div className="flex h-6 items-center gap-1" aria-hidden="true">
          {[14, 22, 16, 24, 12].map((h, i) => (
            <span
              key={i}
              className="animate-wave-bar w-1 rounded-full bg-[#F1641E]"
              style={{
                height: `${h}px`,
                animationDelay: `${i * 150}ms`,
              }}
            />
          ))}
        </div>
      </div>
    </div>
  );
}

/* ───────────────────────────────────────────────────────────────────────────
 * 05. Security Card Animated Micro-Visuals (OAuth / Vault / Draft Control)
 * ─────────────────────────────────────────────────────────────────────────── */
export function SecurityCardVisual({
  variant,
  locale,
}: {
  variant: 'oauth' | 'vault' | 'draft';
  locale: UiLocale;
}) {
  const reducedMotion = useReducedMotion();
  const [step, setStep] = useState(0);

  useEffect(() => {
    if (reducedMotion || variant !== 'draft') return;
    const id = window.setInterval(() => {
      setStep((prev) => (prev === 0 ? 1 : 0));
    }, 2400);
    return () => window.clearInterval(id);
  }, [reducedMotion, variant]);

  if (variant === 'oauth') {
    return (
      <div className="flex items-center gap-3">
        <div className="relative flex h-10 w-10 items-center justify-center rounded-xl bg-white text-[#F1641E] shadow-xs dark:bg-[#1D1D22]">
          <Lock className="h-4 w-4" aria-hidden="true" />
        </div>
        <div className="relative h-[2px] flex-1 overflow-hidden rounded-full bg-neutral-200 dark:bg-white/10">
          <div className="animate-flow-slide h-full w-1/2 bg-gradient-to-r from-transparent via-[#F1641E] to-transparent" />
        </div>
        <span className="font-mono text-[10px] font-semibold text-neutral-500 dark:text-neutral-400">
          OAuth 2.0
        </span>
      </div>
    );
  }

  if (variant === 'vault') {
    return (
      <div className="flex items-center gap-3">
        <div className="relative flex h-10 w-10 items-center justify-center">
          <svg
            viewBox="0 0 44 44"
            className="animate-orbit-slow absolute inset-0 h-full w-full text-[#F1641E]/45"
            fill="none"
            aria-hidden="true"
          >
            <circle
              cx="22"
              cy="22"
              r="19"
              stroke="currentColor"
              strokeWidth="1.5"
              strokeDasharray="5 5"
            />
          </svg>
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-white text-[#F1641E] shadow-xs dark:bg-[#1D1D22]">
            <ShieldCheck className="h-4 w-4" aria-hidden="true" />
          </span>
        </div>
        <div className="flex-1 space-y-1.5" aria-hidden="true">
          <div className="h-1.5 w-3/4 rounded-full bg-neutral-200 dark:bg-white/10" />
          <div className="h-1.5 w-1/2 rounded-full bg-[#F1641E]/35" />
        </div>
      </div>
    );
  }

  const draftLabel = locale === 'tr' ? 'Taslak' : locale === 'id' ? 'Draf' : 'Draft';
  const reviewLabel = locale === 'tr' ? 'Onay' : locale === 'id' ? 'Tinjau' : 'Review';

  return (
    <div className="flex items-center gap-3">
      <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white text-[#F1641E] shadow-xs dark:bg-[#1D1D22]">
        <FileCheck2 className="h-4 w-4" aria-hidden="true" />
      </div>
      <div className="flex flex-1 items-center gap-2 font-mono text-[10px] font-semibold">
        <span
          className={`transition-colors duration-300 ${
            step === 0 ? 'text-[#F1641E]' : 'text-neutral-400'
          }`}
        >
          {draftLabel}
        </span>
        <span className="h-px flex-1 bg-neutral-300 dark:bg-white/15" />
        <span
          className={`transition-colors duration-300 ${
            step === 1 ? 'text-[#F1641E]' : 'text-neutral-400'
          }`}
        >
          {reviewLabel}
        </span>
      </div>
    </div>
  );
}
