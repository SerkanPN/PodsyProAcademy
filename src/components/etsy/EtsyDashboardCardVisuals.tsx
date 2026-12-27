'use client';

import { useEffect, useState } from 'react';
import type { EtsyCopyLocale } from '@/components/etsy/etsy-copy';
import type { EtsyViewKey } from '@/components/etsy/EtsyShellTypes';

function useReducedMotion() {
  const [reduced, setReduced] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    setReduced(mq.matches);
    const handler = (e: MediaQueryListEvent) => setReduced(e.matches);
    mq.addEventListener('change', handler);
    return () => mq.removeEventListener('change', handler);
  }, []);

  return reduced;
}

function TrendCardVisual({ locale }: { locale: EtsyCopyLocale }) {
  const reduced = useReducedMotion();
  const [activeIdx, setActiveIdx] = useState(0);

  const items =
    locale === 'tr'
      ? [
          { tag: 'Minimalist Poster', growth: '+184%' },
          { tag: 'Kişisel Pet Portre', growth: '+142%' },
          { tag: 'Boho Duvar Sanatı', growth: '+118%' },
        ]
      : locale === 'id'
      ? [
          { tag: 'Poster Minimalis', growth: '+184%' },
          { tag: 'Potret Hewan Kustom', growth: '+142%' },
          { tag: 'Seni Dinding Boho', growth: '+118%' },
        ]
      : [
          { tag: 'Minimalist Poster', growth: '+184%' },
          { tag: 'Custom Pet Art', growth: '+142%' },
          { tag: 'Boho Wall Print', growth: '+118%' },
        ];

  useEffect(() => {
    if (reduced) return;
    const id = window.setInterval(() => {
      setActiveIdx((prev) => (prev + 1) % items.length);
    }, 2400);
    return () => window.clearInterval(id);
  }, [reduced, items.length]);

  const current = items[activeIdx];
  const barHeights = [34, 48, 42, 66, 78, 92];

  return (
    <div className="relative h-[108px] w-full overflow-hidden rounded-lg border border-neutral-200/80 bg-[#FAFAFA] p-3 dark:border-white/[0.08] dark:bg-[#0F0F12]">
      <div className="mb-1.5 flex items-center justify-between gap-2">
        <span
          key={current.tag}
          className="animate-card-enter truncate text-[11px] font-semibold text-[#212121] dark:text-neutral-200"
        >
          {current.tag}
        </span>
        <span
          key={current.growth}
          className="animate-card-enter shrink-0 rounded bg-emerald-500/12 px-1.5 py-0.5 font-mono text-[10px] font-bold text-emerald-700 tabular-nums dark:text-emerald-400"
        >
          {current.growth}
        </span>
      </div>

      <div className="relative mt-1 h-[62px] w-full">
        <div className="absolute inset-0 flex items-end gap-1.5 px-1">
          {barHeights.map((h, i) => (
            <div
              key={i}
              style={{
                height: `${h}%`,
                animationDelay: `${i * 180}ms`,
              }}
              className="animate-bar-pulse flex-1 rounded-t bg-[#F1641E]/18 transition-colors group-hover:bg-[#F1641E]/32 dark:bg-[#F1641E]/22"
            />
          ))}
        </div>

        <svg
          viewBox="0 0 180 56"
          className="relative z-10 h-full w-full overflow-visible"
          aria-hidden="true"
        >
          <path
            d="M 4 46 C 32 42, 46 28, 72 30 C 98 32, 118 14, 144 16 C 158 17, 166 9, 174 6"
            fill="none"
            stroke="#F1641E"
            strokeWidth="2.4"
            strokeLinecap="round"
            className="animate-spark-draw"
          />
          <circle
            cx="174"
            cy="6"
            r="3.5"
            fill="#F1641E"
            className="animate-step-pulse"
          />
        </svg>
      </div>
    </div>
  );
}

function KeywordCardVisual({ locale }: { locale: EtsyCopyLocale }) {
  const reduced = useReducedMotion();
  const [activeIdx, setActiveIdx] = useState(0);

  const rows =
    locale === 'tr'
      ? [
          { term: 'özel evcil portre', vol: '18.4K', pct: 86, comp: 'Düşük' },
          { term: 'minimalist tablo', vol: '24.1K', pct: 94, comp: 'Orta' },
          { term: 'kişiye özel kupa', vol: '12.9K', pct: 72, comp: 'Düşük' },
        ]
      : locale === 'id'
      ? [
          { term: 'potret hewan kustom', vol: '18.4K', pct: 86, comp: 'Rendah' },
          { term: 'poster minimalis', vol: '24.1K', pct: 94, comp: 'Sedang' },
          { term: 'mug kustom hadiah', vol: '12.9K', pct: 72, comp: 'Rendah' },
        ]
      : [
          { term: 'custom pet portrait', vol: '18.4K', pct: 86, comp: 'Low' },
          { term: 'minimalist wall art', vol: '24.1K', pct: 94, comp: 'Med' },
          { term: 'personalized gift mug', vol: '12.9K', pct: 72, comp: 'Low' },
        ];

  useEffect(() => {
    if (reduced) return;
    const id = window.setInterval(() => {
      setActiveIdx((prev) => (prev + 1) % rows.length);
    }, 2100);
    return () => window.clearInterval(id);
  }, [reduced, rows.length]);

  return (
    <div className="relative flex h-[108px] w-full flex-col justify-between overflow-hidden rounded-lg border border-neutral-200/80 bg-[#FAFAFA] p-2.5 dark:border-white/[0.08] dark:bg-[#0F0F12]">
      {rows.map((row, idx) => {
        const isActive = idx === activeIdx;
        return (
          <div
            key={row.term}
            className={`relative overflow-hidden rounded-md px-2 py-1 transition-all duration-300 ${
              isActive
                ? 'bg-white shadow-xs ring-1 ring-[#F1641E]/40 dark:bg-white/[0.06]'
                : 'opacity-70'
            }`}
          >
            <div className="relative z-10 flex items-center justify-between gap-2 text-[10px]">
              <span className="truncate font-semibold text-[#212121] dark:text-neutral-200">
                {row.term}
              </span>
              <span className="flex shrink-0 items-center gap-1.5 font-mono tabular-nums">
                <span className="text-neutral-500 dark:text-neutral-400">{row.vol}</span>
                <span
                  className={`rounded px-1 py-0.5 text-[9px] font-bold ${
                    isActive
                      ? 'bg-[#F1641E]/15 text-[#F1641E]'
                      : 'bg-neutral-200/70 text-neutral-600 dark:bg-white/10 dark:text-neutral-400'
                  }`}
                >
                  {row.comp}
                </span>
              </span>
            </div>
            <div className="mt-1 h-1 w-full overflow-hidden rounded-full bg-neutral-200/70 dark:bg-white/10">
              <div
                style={{ width: isActive ? `${row.pct}%` : `${Math.round(row.pct * 0.55)}%` }}
                className={`h-full rounded-full transition-all duration-700 ease-out ${
                  isActive ? 'bg-[#F1641E]' : 'bg-neutral-400/50 dark:bg-white/20'
                }`}
              />
            </div>
          </div>
        );
      })}
    </div>
  );
}

function ListingCardVisual({ locale }: { locale: EtsyCopyLocale }) {
  const reduced = useReducedMotion();
  const [step, setStep] = useState(0);

  const checks =
    locale === 'tr'
      ? ['13/13 Etiket', 'Başlık SEO', 'Fiyat & Marj']
      : locale === 'id'
      ? ['13/13 Tag', 'Judul SEO', 'Harga & Margin']
      : ['13/13 Tags', 'Title SEO', 'Price & Margin'];

  useEffect(() => {
    if (reduced) return;
    const id = window.setInterval(() => {
      setStep((prev) => (prev + 1) % 3);
    }, 1800);
    return () => window.clearInterval(id);
  }, [reduced]);

  return (
    <div className="relative flex h-[108px] w-full items-center gap-3 overflow-hidden rounded-lg border border-neutral-200/80 bg-[#FAFAFA] p-3 dark:border-white/[0.08] dark:bg-[#0F0F12]">
      {/* Moving horizontal scan line */}
      <span
        aria-hidden="true"
        className="animate-scan-y pointer-events-none absolute inset-x-0 top-0 h-5 bg-gradient-to-b from-[#F1641E]/18 via-[#F1641E]/6 to-transparent"
      />

      {/* Score Ring */}
      <div className="relative z-10 flex h-16 w-16 shrink-0 items-center justify-center">
        <svg viewBox="0 0 64 64" className="h-16 w-16 -rotate-90" aria-hidden="true">
          <circle
            cx="32"
            cy="32"
            r="25"
            fill="none"
            stroke="currentColor"
            strokeWidth="5"
            className="text-neutral-200 dark:text-white/10"
          />
          <circle
            cx="32"
            cy="32"
            r="25"
            fill="none"
            stroke="#F1641E"
            strokeWidth="5"
            strokeLinecap="round"
            strokeDasharray="157"
            strokeDashoffset={reduced ? 12 : step === 0 ? 44 : step === 1 ? 24 : 10}
            className="transition-all duration-700 ease-out"
          />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className="font-mono text-sm font-extrabold text-[#212121] tabular-nums dark:text-white">
            {step === 0 ? '82' : step === 1 ? '89' : '94'}
          </span>
          <span className="text-[8px] font-bold uppercase tracking-wider text-neutral-400">
            SEO
          </span>
        </div>
      </div>

      {/* Animated Check Signals */}
      <div className="relative z-10 flex min-w-0 flex-1 flex-col gap-1.5">
        {checks.map((label, idx) => {
          const done = reduced || idx <= step;
          return (
            <div key={label} className="flex items-center gap-2 text-[11px]">
              <span
                className={`flex h-4 w-4 shrink-0 items-center justify-center rounded transition-colors duration-300 ${
                  done
                    ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400'
                    : 'bg-neutral-200/80 text-neutral-400 dark:bg-white/10'
                }`}
              >
                {done ? (
                  <svg viewBox="0 0 16 16" className="h-3 w-3" aria-hidden="true">
                    <path
                      key={`${idx}-${step}`}
                      d="M3.5 8.5 L6.5 11.5 L12.5 5"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2.2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      className="animate-check-draw"
                    />
                  </svg>
                ) : (
                  <span className="h-1.5 w-1.5 rounded-full bg-current" />
                )}
              </span>
              <span
                className={`truncate font-medium transition-colors duration-300 ${
                  done
                    ? 'text-[#212121] dark:text-neutral-200'
                    : 'text-neutral-400 dark:text-neutral-500'
                }`}
              >
                {label}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function ShopRadarVisual({ locale }: { locale: EtsyCopyLocale }) {
  const reduced = useReducedMotion();
  const [pulseIdx, setPulseIdx] = useState(0);

  const shops =
    locale === 'tr'
      ? [
          { name: 'NordicPrintCo', sales: '4.8K satış', width: 88 },
          { name: 'AtelierLoom', sales: '3.2K satış', width: 68 },
        ]
      : locale === 'id'
      ? [
          { name: 'NordicPrintCo', sales: '4.8K terjual', width: 88 },
          { name: 'AtelierLoom', sales: '3.2K terjual', width: 68 },
        ]
      : [
          { name: 'NordicPrintCo', sales: '4.8K sales', width: 88 },
          { name: 'AtelierLoom', sales: '3.2K sales', width: 68 },
        ];

  useEffect(() => {
    if (reduced) return;
    const id = window.setInterval(() => {
      setPulseIdx((prev) => (prev + 1) % 2);
    }, 2200);
    return () => window.clearInterval(id);
  }, [reduced]);

  return (
    <div className="relative flex h-[108px] w-full items-center gap-3 overflow-hidden rounded-lg border border-neutral-200/80 bg-[#FAFAFA] p-3 dark:border-white/[0.08] dark:bg-[#0F0F12]">
      {/* Orbiting radar reticle */}
      <div className="relative flex h-16 w-16 shrink-0 items-center justify-center">
        <svg viewBox="0 0 64 64" className="h-16 w-16" aria-hidden="true">
          <circle
            cx="32"
            cy="32"
            r="26"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.25"
            strokeDasharray="4 4"
            className="animate-orbit-slow text-[#F1641E]/55"
          />
          <circle
            cx="32"
            cy="32"
            r="16"
            fill="none"
            stroke="currentColor"
            strokeWidth="1"
            className="text-neutral-300 dark:text-white/15"
          />
          <circle cx="32" cy="32" r="4" fill="#F1641E" className="animate-step-pulse" />
          <circle cx="48" cy="20" r="2.8" fill="#10B981" className="animate-step-pulse" />
        </svg>
      </div>

      {/* Benchmark bars */}
      <div className="flex min-w-0 flex-1 flex-col gap-2.5">
        {shops.map((shop, idx) => {
          const active = idx === pulseIdx;
          return (
            <div key={shop.name} className="space-y-1">
              <div className="flex items-center justify-between gap-2 text-[10px]">
                <span className="truncate font-semibold text-[#212121] dark:text-neutral-200">
                  {shop.name}
                </span>
                <span className="shrink-0 font-mono text-[9px] font-bold text-[#F1641E] tabular-nums">
                  {shop.sales}
                </span>
              </div>
              <div className="h-1.5 w-full overflow-hidden rounded-full bg-neutral-200/80 dark:bg-white/10">
                <div
                  style={{ width: active ? `${shop.width}%` : `${shop.width - 18}%` }}
                  className={`h-full rounded-full transition-all duration-700 ease-out ${
                    active ? 'bg-[#F1641E]' : 'bg-neutral-400/60 dark:bg-white/25'
                  }`}
                />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function MyShopSyncVisual({ locale }: { locale: EtsyCopyLocale }) {
  const syncLabel =
    locale === 'tr'
      ? 'Otomatik Senkron'
      : locale === 'id'
      ? 'Sinkronisasi Otomatis'
      : 'Live Store Sync';

  const bars = [44, 62, 52, 76, 68, 88, 96];

  return (
    <div className="relative flex h-[108px] w-full flex-col justify-between overflow-hidden rounded-lg border border-neutral-200/80 bg-[#FAFAFA] p-3 dark:border-white/[0.08] dark:bg-[#0F0F12]">
      {/* Sync Handshake Beam */}
      <div className="flex items-center gap-2">
        <span className="rounded bg-[#F1641E]/15 px-1.5 py-0.5 font-mono text-[9px] font-bold text-[#F1641E]">
          ETSY
        </span>
        <div className="relative h-1 flex-1 overflow-hidden rounded-full bg-neutral-200 dark:bg-white/10">
          <span className="animate-flow-slide absolute inset-y-0 left-0 w-1/3 rounded-full bg-gradient-to-r from-transparent via-[#F1641E] to-transparent" />
        </div>
        <span className="rounded bg-emerald-500/15 px-1.5 py-0.5 font-mono text-[9px] font-bold text-emerald-700 dark:text-emerald-400">
          PODSY
        </span>
      </div>

      {/* Live Metric Bars */}
      <div className="flex h-10 items-end gap-1.5 px-0.5">
        {bars.map((h, i) => (
          <div
            key={i}
            style={{
              height: `${h}%`,
              animationDelay: `${i * 150}ms`,
            }}
            className="animate-wave-bar flex-1 rounded-t bg-gradient-to-t from-[#F1641E]/75 to-[#FF8A4C]/90"
          />
        ))}
      </div>

      <div className="flex items-center justify-between text-[10px] text-neutral-500 dark:text-neutral-400">
        <span className="flex items-center gap-1.5 font-medium">
          <span className="animate-step-pulse h-1.5 w-1.5 rounded-full bg-emerald-500" />
          {syncLabel}
        </span>
        <span className="font-mono text-[10px] font-bold text-[#212121] tabular-nums dark:text-neutral-200">
          24/7
        </span>
      </div>
    </div>
  );
}

function CreationStudioVisual({ locale }: { locale: EtsyCopyLocale }) {
  const reduced = useReducedMotion();
  const [themeIdx, setThemeIdx] = useState(0);

  const palettes = [
    { bg: '#FDE8DC', accent: '#F1641E', frame: '#212121', label: 'Poster' },
    { bg: '#E3EFE8', accent: '#1F6F54', frame: '#1C2B25', label: 'Canvas' },
    { bg: '#EAE8F6', accent: '#5B4FD9', frame: '#24213B', label: 'Mock-up' },
  ];

  useEffect(() => {
    if (reduced) return;
    const id = window.setInterval(() => {
      setThemeIdx((prev) => (prev + 1) % palettes.length);
    }, 2300);
    return () => window.clearInterval(id);
  }, [reduced, palettes.length]);

  const active = palettes[themeIdx];
  const caption =
    locale === 'tr'
      ? 'Tasarım → Mockup'
      : locale === 'id'
      ? 'Desain → Mockup'
      : 'Artwork → Mockup';

  return (
    <div className="relative flex h-[108px] w-full items-center gap-3 overflow-hidden rounded-lg border border-neutral-200/80 bg-[#FAFAFA] p-3 dark:border-white/[0.08] dark:bg-[#0F0F12]">
      {/* Animated Framed Art Preview */}
      <div
        style={{ backgroundColor: active.bg, borderColor: active.frame }}
        className="relative flex h-16 w-14 shrink-0 flex-col items-center justify-center overflow-hidden rounded border-2 shadow-xs transition-colors duration-500"
      >
        <div
          style={{ backgroundColor: active.accent }}
          className="h-6 w-6 rounded-full transition-all duration-500"
        />
        <div
          style={{ backgroundColor: active.frame }}
          className="mt-1.5 h-1 w-7 rounded-full opacity-55 transition-all duration-500"
        />
        <span
          aria-hidden="true"
          className="animate-flow-slide pointer-events-none absolute inset-y-0 left-0 w-1/2 bg-gradient-to-r from-transparent via-white/60 to-transparent"
        />
      </div>

      {/* Swatches + Flow */}
      <div className="flex min-w-0 flex-1 flex-col justify-between gap-2">
        <div className="flex items-center justify-between gap-1">
          <span className="truncate text-[10px] font-semibold text-[#212121] dark:text-neutral-200">
            {caption}
          </span>
          <span className="rounded bg-[#F1641E]/12 px-1.5 py-0.5 font-mono text-[9px] font-bold text-[#F1641E]">
            {active.label}
          </span>
        </div>

        <div className="flex items-center gap-1.5">
          {palettes.map((p, idx) => (
            <span
              key={p.label}
              style={{ backgroundColor: p.accent }}
              className={`h-3.5 w-3.5 rounded-full transition-transform duration-300 ${
                idx === themeIdx ? 'scale-125 ring-2 ring-[#F1641E]/40 ring-offset-1 dark:ring-offset-[#0F0F12]' : 'opacity-50'
              }`}
            />
          ))}
        </div>

        <div className="relative h-1.5 w-full overflow-hidden rounded-full bg-neutral-200/80 dark:bg-white/10">
          <span className="animate-flow-slide absolute inset-y-0 left-0 w-2/5 rounded-full bg-gradient-to-r from-transparent via-[#F1641E] to-transparent" />
        </div>
      </div>
    </div>
  );
}

export function EtsyDashboardCardVisual({
  view,
  locale,
}: {
  view: EtsyViewKey;
  locale: EtsyCopyLocale;
}) {
  switch (view) {
    case 'trend-analysis':
      return <TrendCardVisual locale={locale} />;
    case 'keyword-analysis':
      return <KeywordCardVisual locale={locale} />;
    case 'listing-analysis':
      return <ListingCardVisual locale={locale} />;
    case 'shop-analysis':
      return <ShopRadarVisual locale={locale} />;
    case 'my-shop':
      return <MyShopSyncVisual locale={locale} />;
    case 'tools-studio':
    default:
      return <CreationStudioVisual locale={locale} />;
  }
}
