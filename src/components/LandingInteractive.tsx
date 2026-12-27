'use client';

import { useEffect, useId, useRef, useState } from 'react';
import {
  BadgeCheck,
  Calculator,
  ChevronLeft,
  ChevronRight,
  Clock,
  Minus,
  Plus,
  Quote,
  Star,
  TrendingUp,
  Users,
} from 'lucide-react';
import type { FoundingSeatStats } from '@/lib/seats';
import { formatMoneyFromUsd, YEARLY_GOAL_USD } from '@/lib/geo';

export interface FaqItem {
  q: string;
  a: string;
}

export interface TestimonialItem {
  quote: string;
  name: string;
  role: string;
  result: string;
  revenueUsd?: number;
  revenueBadge: string;
  verifiedLabel: string;
  initials: string;
}

export interface CalculatorLabels {
  tag: string;
  title: string;
  subtitle: string;
  ordersLabel: string;
  aovLabel: string;
  marginLabel: string;
  monthlyRevenue: string;
  monthlyProfit: string;
  yearlyProfit: string;
  goalLabel: string;
  goalReached: string;
  disclaimer: string;
}

export interface CountdownLabels {
  days: string;
  hours: string;
  minutes: string;
  seconds: string;
}

const DEADLINE_KEY = 'podsy_founding_deadline_v2';
const WINDOW_MS = (3 * 24 * 60 * 60 + 14 * 60 * 60 + 28 * 60) * 1000;

interface TimeLeft {
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
}

function computeTimeLeft(deadline: number): TimeLeft {
  const diff = Math.max(0, deadline - Date.now());
  const days = Math.floor(diff / (1000 * 60 * 60 * 24));
  const hours = Math.floor((diff / (1000 * 60 * 60)) % 24);
  const minutes = Math.floor((diff / (1000 * 60)) % 60);
  const seconds = Math.floor((diff / 1000) % 60);
  return { days, hours, minutes, seconds };
}

function pad(n: number) {
  return String(n).padStart(2, '0');
}

export function ScrollReveal({
  children,
  className = '',
  delayMs = 0,
}: {
  children: React.ReactNode;
  className?: string;
  delayMs?: number;
}) {
  const ref = useRef<HTMLDivElement | null>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (typeof IntersectionObserver === 'undefined') {
      setVisible(true);
      return;
    }
    const obs = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setVisible(true);
          obs.disconnect();
        }
      },
      { threshold: 0.12 }
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, []);

  return (
    <div
      ref={ref}
      className={`transition-all duration-700 ease-out ${
        visible
          ? 'translate-y-0 opacity-100'
          : 'translate-y-6 opacity-0'
      } ${className}`}
      style={{ transitionDelay: `${delayMs}ms` }}
    >
      {children}
    </div>
  );
}

export function LiveSeatCounter({
  initialStats,
  bannerText,
  leftLabel,
  filledLabel,
  variant = 'hero',
}: {
  initialStats: FoundingSeatStats;
  bannerText: string;
  leftLabel: string;
  filledLabel: string;
  variant?: 'hero' | 'dark' | 'card';
}) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [stats, setStats] = useState<FoundingSeatStats>(initialStats);
  const [inView, setInView] = useState(variant === 'hero');

  useEffect(() => {
    const el = containerRef.current;
    if (!el || variant === 'hero') return;
    if (typeof IntersectionObserver === 'undefined') {
      setInView(true);
      return;
    }
    const obs = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setInView(true);
          obs.disconnect();
        }
      },
      { threshold: 0.25 }
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, [variant]);

  useEffect(() => {
    let cancelled = false;
    fetch('/api/seats', { cache: 'no-store' })
      .then((res) => (res.ok ? res.json() : null))
      .then((data: FoundingSeatStats | null) => {
        if (!cancelled && data && typeof data.total === 'number') {
          setStats(data);
        }
      })
      .catch(() => {
        // retain SSR database stats
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const filledPct =
    stats.total > 0 ? Math.min(100, Math.round((stats.filled / stats.total) * 100)) : 0;
  const displayWidth = inView ? Math.max(stats.filled > 0 ? filledPct : 4, 4) : 0;

  if (variant === 'hero') {
    return (
      <div
        ref={containerRef}
        className="relative mx-auto max-w-xl overflow-hidden rounded-2xl border border-[#F1641E]/35 bg-[#212121] p-4 text-white shadow-[0_20px_50px_-20px_rgba(241,100,30,0.35)] sm:p-5"
      >
        {/* Subtle sweeping ambient sheen */}
        <span
          aria-hidden="true"
          className="animate-gold-sheen pointer-events-none absolute inset-y-0 left-0 w-1/3 bg-gradient-to-r from-transparent via-[#F1641E]/[0.07] to-transparent"
        />

        <div className="relative z-10 flex flex-wrap items-center justify-between gap-2 text-left">
          <div className="flex items-center gap-2.5">
            <span className="animate-step-pulse flex h-7 w-7 items-center justify-center rounded-lg bg-[#F1641E] text-white shadow-[0_0_16px_rgba(241,100,30,0.55)]">
              <Users className="h-4 w-4" />
            </span>
            <p className="font-display text-xs font-bold tracking-tight text-white sm:text-sm">
              {bannerText}
            </p>
          </div>
          <div className="flex items-baseline gap-1 font-mono tabular-nums">
            <span className="text-xl font-extrabold text-[#F1641E] sm:text-2xl">
              {stats.remaining}
            </span>
            <span className="text-xs text-neutral-400">
              / {stats.total} {leftLabel}
            </span>
          </div>
        </div>

        <div className="relative z-10 mt-3 h-2.5 w-full overflow-hidden rounded-full bg-white/10">
          {/* Full-track scanning glow */}
          <span
            aria-hidden="true"
            className="animate-flow-slide pointer-events-none absolute inset-y-0 left-0 w-1/3 bg-gradient-to-r from-transparent via-[#F1641E]/35 to-transparent"
          />
          <div
            className="relative h-full rounded-full bg-gradient-to-r from-[#F1641E] to-[#FF8A4C] transition-all duration-1000 ease-out"
            style={{ width: `${displayWidth}%` }}
          >
            <span
              aria-hidden="true"
              className="animate-step-pulse absolute -right-1 top-1/2 h-3 w-3 -translate-y-1/2 rounded-full bg-[#FFB088] shadow-[0_0_10px_#F1641E]"
            />
          </div>
        </div>

        <div className="relative z-10 mt-2 flex items-center justify-between font-mono text-[10px] uppercase tracking-wider text-neutral-400 tabular-nums">
          <span className="inline-flex items-center gap-1.5">
            <span className="animate-step-pulse h-1.5 w-1.5 rounded-full bg-[#F1641E]" />
            {stats.filled} {filledLabel}
          </span>
          <span>
            {stats.remaining} {leftLabel}
          </span>
        </div>
      </div>
    );
  }

  return (
    <div
      ref={containerRef}
      className={`relative overflow-hidden rounded-2xl border p-4 ${
        variant === 'dark'
          ? 'border-[#F1641E]/35 bg-white/[0.06] text-white'
          : 'border-[#F1641E]/25 bg-[#FFF1EB] text-[#212121]'
      }`}
    >
      <div className="relative z-10 flex items-baseline justify-between gap-2">
        <span
          className={`inline-flex items-center gap-1.5 text-xs font-semibold ${
            variant === 'dark' ? 'text-[#FFB088]' : 'text-[#C94B0F]'
          }`}
        >
          <span className="animate-step-pulse h-1.5 w-1.5 rounded-full bg-[#F1641E]" />
          {bannerText}
        </span>
        <span className="font-mono text-sm font-extrabold tabular-nums">
          <span className="text-[#F1641E]">{stats.remaining}</span>
          <span
            className={variant === 'dark' ? 'text-neutral-400' : 'text-neutral-500'}
          >
            {' '}
            / {stats.total} {leftLabel}
          </span>
        </span>
      </div>
      <div
        className={`relative z-10 mt-2.5 h-2 w-full overflow-hidden rounded-full ${
          variant === 'dark' ? 'bg-white/10' : 'bg-[#F1641E]/15'
        }`}
      >
        <span
          aria-hidden="true"
          className="animate-flow-slide pointer-events-none absolute inset-y-0 left-0 w-1/3 bg-gradient-to-r from-transparent via-[#F1641E]/40 to-transparent"
        />
        <div
          className="relative h-full rounded-full bg-gradient-to-r from-[#F1641E] to-[#FF8A4C] transition-all duration-1000 ease-out"
          style={{ width: `${displayWidth}%` }}
        >
          <span
            aria-hidden="true"
            className="animate-step-pulse absolute -right-1 top-1/2 h-2.5 w-2.5 -translate-y-1/2 rounded-full bg-[#FFB088] shadow-[0_0_8px_#F1641E]"
          />
        </div>
      </div>
    </div>
  );
}

export function CountdownTimer({
  label,
  labels,
  deadlineIso,
}: {
  label: string;
  labels: CountdownLabels;
  deadlineIso?: string | null;
}) {
  const [timeLeft, setTimeLeft] = useState<TimeLeft | null>(null);

  useEffect(() => {
    const parsedDbDeadline = deadlineIso ? Date.parse(deadlineIso) : NaN;
    let deadline = 0;

    if (!Number.isNaN(parsedDbDeadline) && parsedDbDeadline > Date.now()) {
      deadline = parsedDbDeadline;
    } else {
      try {
        const saved = Number(window.localStorage.getItem(DEADLINE_KEY));
        if (saved && saved > Date.now()) {
          deadline = saved;
        } else {
          deadline = Date.now() + WINDOW_MS;
          window.localStorage.setItem(DEADLINE_KEY, String(deadline));
        }
      } catch {
        deadline = Date.now() + WINDOW_MS;
      }
    }

    setTimeLeft(computeTimeLeft(deadline));

    const timer = window.setInterval(() => {
      if (Date.now() >= deadline && Number.isNaN(parsedDbDeadline)) {
        deadline = Date.now() + WINDOW_MS;
        try {
          window.localStorage.setItem(DEADLINE_KEY, String(deadline));
        } catch {
          // ignore
        }
      }
      setTimeLeft(computeTimeLeft(deadline));
    }, 1000);

    return () => window.clearInterval(timer);
  }, [deadlineIso]);

  const units = [
    { value: timeLeft ? pad(timeLeft.days) : '--', text: labels.days },
    { value: timeLeft ? pad(timeLeft.hours) : '--', text: labels.hours },
    { value: timeLeft ? pad(timeLeft.minutes) : '--', text: labels.minutes },
    { value: timeLeft ? pad(timeLeft.seconds) : '--', text: labels.seconds },
  ];

  return (
    <div className="rounded-2xl border border-white/10 bg-white/[0.04] p-4 sm:p-5">
      <div className="flex items-center justify-center gap-2 text-xs font-semibold uppercase tracking-[0.12em] text-[#FF9B6B] sm:justify-start">
        <Clock className="h-3.5 w-3.5 text-[#F1641E]" />
        <span>{label}</span>
      </div>

      <div
        className="mt-3.5 grid grid-cols-4 gap-2 sm:gap-3"
        aria-live="off"
        role="timer"
      >
        {units.map((unit) => (
          <div
            key={unit.text}
            className="flex flex-col items-center justify-center rounded-xl border border-white/10 bg-[#171717] px-2 py-3 shadow-inner"
          >
            <span className="font-mono text-2xl font-bold tracking-tight text-white tabular-nums sm:text-3xl">
              {unit.value}
            </span>
            <span className="mt-1 font-mono text-[10px] font-medium uppercase tracking-wider text-neutral-400">
              {unit.text}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

export function GrowthCurveGraphic({ dark = false }: { dark?: boolean }) {
  const ref = useRef<HTMLDivElement | null>(null);
  const [inView, setInView] = useState(false);
  const gradId = useId();

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (typeof IntersectionObserver === 'undefined') {
      setInView(true);
      return;
    }
    const obs = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setInView(true);
          obs.disconnect();
        }
      },
      { threshold: 0.25 }
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, []);

  return (
    <div ref={ref} className="w-full">
      <svg
        viewBox="0 0 320 96"
        className="h-24 w-full overflow-visible"
        fill="none"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#F1641E" stopOpacity={dark ? '0.36' : '0.26'} />
            <stop offset="100%" stopColor="#F1641E" stopOpacity="0" />
          </linearGradient>
        </defs>
        <path
          d="M 8 84 L 8 74 C 68 72, 102 64, 154 48 C 206 32, 250 20, 312 8 L 312 84 Z"
          fill={`url(#${gradId})`}
          className="transition-opacity duration-1000"
          style={{ opacity: inView ? 1 : 0 }}
        />
        {/* Base Orange Curve (scroll-triggered draw) */}
        <path
          d="M 8 74 C 68 72, 102 64, 154 48 C 206 32, 250 20, 312 8"
          stroke="#F1641E"
          strokeWidth="3.2"
          strokeLinecap="round"
          strokeDasharray="360"
          strokeDashoffset={inView ? 0 : 360}
          className="transition-[stroke-dashoffset] duration-1000 ease-out"
        />
        {/* Continuous bright energy pulse sliding up the growth curve */}
        {inView && (
          <path
            d="M 8 74 C 68 72, 102 64, 154 48 C 206 32, 250 20, 312 8"
            stroke="#FFD4BE"
            strokeWidth="3.4"
            strokeLinecap="round"
            className="animate-curve-travel"
          />
        )}
        <circle
          cx="312"
          cy="8"
          r="5"
          fill="#F1641E"
          className="transition-opacity duration-700"
          style={{ opacity: inView ? 1 : 0 }}
        />
        <circle
          cx="312"
          cy="8"
          r="11"
          fill="#F1641E"
          fillOpacity="0.32"
          className="animate-step-pulse"
          style={{ transformOrigin: '312px 8px' }}
        />
        <line
          x1="8"
          y1="84"
          x2="312"
          y2="84"
          stroke={dark ? 'rgba(255,255,255,0.12)' : 'rgba(33,33,33,0.1)'}
          strokeWidth="1"
        />
      </svg>
    </div>
  );
}

export function MarginGaugeGraphic() {
  const ref = useRef<HTMLDivElement | null>(null);
  const [inView, setInView] = useState(false);
  const [displayPct, setDisplayPct] = useState(80);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (typeof IntersectionObserver === 'undefined') {
      setInView(true);
      return;
    }
    const obs = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setInView(true);
          obs.disconnect();
        }
      },
      { threshold: 0.25 }
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, []);

  useEffect(() => {
    if (!inView) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setDisplayPct(80);
      return;
    }
    let frame = 0;
    const start = performance.now();
    const duration = 950;
    setDisplayPct(12);

    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - t, 3);
      setDisplayPct(Math.round(12 + eased * 68));
      if (t < 1) {
        frame = requestAnimationFrame(tick);
      }
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [inView]);

  const radius = 38;
  const circumference = 2 * Math.PI * radius;
  const targetOffset = circumference * (1 - 0.84);

  return (
    <div ref={ref} className="relative inline-flex h-28 w-28 items-center justify-center">
      {/* Orbiting outer dashed track + indicator dot */}
      <svg
        viewBox="0 0 100 100"
        className="animate-orbit-slow pointer-events-none absolute inset-0 h-full w-full text-[#F1641E]/40"
        fill="none"
        aria-hidden="true"
      >
        <circle
          cx="50"
          cy="50"
          r="46"
          stroke="currentColor"
          strokeWidth="1.2"
          strokeDasharray="4 6"
        />
        <circle cx="50" cy="4" r="3" fill="#F1641E" />
      </svg>
      <svg viewBox="0 0 100 100" className="h-full w-full -rotate-90" aria-hidden="true">
        <circle
          cx="50"
          cy="50"
          r={radius}
          fill="none"
          className="stroke-black/[0.08] dark:stroke-white/10"
          strokeWidth="10"
        />
        <circle
          cx="50"
          cy="50"
          r={radius}
          fill="none"
          stroke="#F1641E"
          strokeWidth="10"
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={inView ? targetOffset : circumference}
          className="transition-[stroke-dashoffset] duration-1000 ease-out"
        />
      </svg>
      <span className="animate-step-pulse absolute font-display text-xl font-extrabold tracking-tight text-[#212121] tabular-nums dark:text-white">
        {displayPct}%+
      </span>
    </div>
  );
}

export function ProfitMarginCalculator({
  labels,
  currency = 'USD',
  rate = 1,
  locale = 'en',
  goalUsd = YEARLY_GOAL_USD,
}: {
  labels: CalculatorLabels;
  currency?: string;
  rate?: number;
  locale?: string;
  goalUsd?: number;
}) {
  const [monthlyOrders, setMonthlyOrders] = useState(45);
  const [avgOrderValueUsd, setAvgOrderValueUsd] = useState(15);
  const [marginPct, setMarginPct] = useState(80);

  const monthlyRevenueUsd = monthlyOrders * avgOrderValueUsd;
  const monthlyProfitUsd = monthlyRevenueUsd * (marginPct / 100);
  const yearlyProfitUsd = monthlyProfitUsd * 12;
  const targetPct = Math.min(100, Math.round((yearlyProfitUsd / goalUsd) * 100));
  const reached = yearlyProfitUsd >= goalUsd;

  const formatMoney = (usd: number) =>
    formatMoneyFromUsd(usd, currency, rate, locale);

  return (
    <div className="overflow-hidden rounded-3xl border border-[#212121] bg-[#212121] p-6 text-white shadow-[0_28px_70px_-28px_rgba(33,33,33,0.45)] sm:p-8 lg:p-10">
      <div className="grid gap-8 lg:grid-cols-12 lg:items-center">
        {/* Controls */}
        <div className="lg:col-span-7">
          <div className="inline-flex items-center gap-2 rounded-full border border-[#F1641E]/40 bg-[#F1641E]/15 px-3 py-1 font-mono text-[11px] font-semibold uppercase tracking-wider text-[#FFB088]">
            <Calculator className="h-3.5 w-3.5 text-[#F1641E]" />
            <span>{labels.tag}</span>
          </div>
          <h3 className="mt-4 font-display text-2xl font-extrabold tracking-tight text-white sm:text-3xl">
            {labels.title}
          </h3>
          <p className="mt-2 max-w-xl text-sm leading-relaxed text-neutral-300">
            {labels.subtitle}
          </p>

          <div className="mt-7 space-y-5">
            <div>
              <div className="mb-2 flex items-center justify-between text-xs font-semibold">
                <label htmlFor="calc-orders" className="text-neutral-200">
                  {labels.ordersLabel}
                </label>
                <span className="font-mono text-sm font-bold text-[#F1641E] tabular-nums">
                  {monthlyOrders} / mo
                </span>
              </div>
              <input
                id="calc-orders"
                type="range"
                min={10}
                max={300}
                step={5}
                value={monthlyOrders}
                onChange={(e) => setMonthlyOrders(Number(e.target.value))}
                className="h-2 w-full cursor-pointer appearance-none rounded-lg bg-white/15 accent-[#F1641E]"
              />
            </div>

            <div>
              <div className="mb-2 flex items-center justify-between text-xs font-semibold">
                <label htmlFor="calc-aov" className="text-neutral-200">
                  {labels.aovLabel}
                </label>
                <span className="font-mono text-sm font-bold text-[#F1641E] tabular-nums">
                  {formatMoney(avgOrderValueUsd)}
                </span>
              </div>
              <input
                id="calc-aov"
                type="range"
                min={5}
                max={50}
                step={1}
                value={avgOrderValueUsd}
                onChange={(e) => setAvgOrderValueUsd(Number(e.target.value))}
                className="h-2 w-full cursor-pointer appearance-none rounded-lg bg-white/15 accent-[#F1641E]"
              />
            </div>

            <div>
              <div className="mb-2 flex items-center justify-between text-xs font-semibold">
                <label htmlFor="calc-margin" className="text-neutral-200">
                  {labels.marginLabel}
                </label>
                <span className="font-mono text-sm font-bold text-[#F1641E] tabular-nums">
                  {marginPct}%
                </span>
              </div>
              <input
                id="calc-margin"
                type="range"
                min={50}
                max={95}
                step={1}
                value={marginPct}
                onChange={(e) => setMarginPct(Number(e.target.value))}
                className="h-2 w-full cursor-pointer appearance-none rounded-lg bg-white/15 accent-[#F1641E]"
              />
            </div>
          </div>
        </div>

        {/* Live Output Panel */}
        <div className="lg:col-span-5">
          <div className="rounded-2xl border border-white/10 bg-[#171717] p-6">
            <div className="grid grid-cols-2 gap-4 border-b border-white/10 pb-5">
              <div>
                <p className="font-mono text-[10px] uppercase tracking-wider text-neutral-400">
                  {labels.monthlyRevenue}
                </p>
                <p className="mt-1 font-mono text-sm font-bold text-white tabular-nums sm:text-base">
                  {formatMoney(monthlyRevenueUsd)}
                </p>
              </div>
              <div>
                <p className="font-mono text-[10px] uppercase tracking-wider text-neutral-400">
                  {labels.monthlyProfit}
                </p>
                <p className="mt-1 font-mono text-sm font-bold text-[#FFB088] tabular-nums sm:text-base">
                  {formatMoney(monthlyProfitUsd)}
                </p>
              </div>
            </div>

            <div className="pt-5">
              <div className="flex items-center gap-2 font-mono text-[11px] uppercase tracking-wider text-neutral-400">
                <TrendingUp className="h-3.5 w-3.5 text-[#F1641E]" />
                <span>{labels.yearlyProfit}</span>
              </div>
              <p className="mt-2 font-display text-3xl font-extrabold tracking-tight text-white tabular-nums sm:text-4xl">
                {formatMoney(yearlyProfitUsd)}
              </p>

              <div className="mt-5">
                <div className="mb-1.5 flex items-center justify-between text-xs">
                  <span className="text-neutral-300">{labels.goalLabel}</span>
                  <span
                    className={`font-mono font-bold tabular-nums ${
                      reached ? 'text-emerald-400' : 'text-[#F1641E]'
                    }`}
                  >
                    {reached ? `${labels.goalReached} (${Math.round((yearlyProfitUsd / goalUsd) * 100)}%)` : `${targetPct}%`}
                  </span>
                </div>
                <div className="h-2.5 overflow-hidden rounded-full bg-white/10">
                  <div
                    className={`h-full rounded-full transition-all duration-300 ${
                      reached
                        ? 'bg-emerald-400'
                        : 'bg-gradient-to-r from-[#F1641E] to-[#FF8A4C]'
                    }`}
                    style={{ width: `${targetPct}%` }}
                  />
                </div>
              </div>

              <p className="mt-5 text-[11px] leading-relaxed text-neutral-400">
                {labels.disclaimer}
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export function TestimonialsCarousel({
  items,
  note,
}: {
  items: TestimonialItem[];
  note?: string;
}) {
  const [active, setActive] = useState(0);
  const [paused, setPaused] = useState(false);

  const total = items.length;

  useEffect(() => {
    if (paused || total <= 1) return;
    const id = window.setInterval(() => {
      setActive((prev) => (prev + 1) % total);
    }, 5500);
    return () => window.clearInterval(id);
  }, [paused, total]);

  function prev() {
    setActive((i) => (i - 1 + total) % total);
  }

  function next() {
    setActive((i) => (i + 1) % total);
  }

  if (total === 0) return null;

  const visibleIndices = [
    active,
    (active + 1) % total,
    (active + 2) % total,
  ];

  return (
    <div
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      className="relative"
    >
      <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
        {visibleIndices.map((itemIdx, position) => {
          const item = items[itemIdx];
          const isPrimary = position === 0;
          const visibilityClass =
            position === 1
              ? 'hidden md:flex'
              : position === 2
                ? 'hidden lg:flex'
                : 'flex';

          return (
            <article
              key={`${item.name}-${position}`}
              className={`${visibilityClass} flex-col justify-between rounded-2xl border p-7 transform-gpu transition-all duration-300 ease-out hover:-translate-y-1.5 hover:scale-[1.02] motion-reduce:hover:transform-none ${
                isPrimary
                  ? 'border-[#F1641E]/35 bg-white shadow-[0_18px_45px_-22px_rgba(241,100,30,0.28)] hover:border-[#F1641E]/65 hover:shadow-[0_26px_60px_-20px_rgba(241,100,30,0.38)] dark:border-[#F1641E]/45 dark:bg-[#17171B] dark:shadow-[0_18px_45px_-22px_rgba(241,100,30,0.24)]'
                  : 'border-black/[0.07] bg-white shadow-[0_2px_10px_rgba(0,0,0,0.03)] hover:border-[#F1641E]/40 hover:shadow-[0_22px_50px_-22px_rgba(33,33,33,0.18)] dark:border-white/10 dark:bg-[#151518] dark:shadow-none dark:hover:border-[#F1641E]/50 dark:hover:shadow-[0_22px_50px_-22px_rgba(0,0,0,0.75)]'
              }`}
            >
              <div>
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-0.5" aria-label="5 out of 5 stars">
                    {Array.from({ length: 5 }).map((_, starIdx) => (
                      <Star
                        key={starIdx}
                        className="h-3.5 w-3.5 fill-[#F1641E] text-[#F1641E]"
                      />
                    ))}
                  </div>
                  <span className="rounded-md bg-[#FFF1EB] px-2.5 py-1 text-[11px] font-semibold text-[#C94B0F] dark:bg-[#F1641E]/15 dark:text-[#FFA273]">
                    {item.result}
                  </span>
                </div>

                <Quote className="mt-5 h-5 w-5 text-neutral-300 dark:text-neutral-600" />
                <p className="mt-2.5 text-sm leading-relaxed text-[#212121] dark:text-neutral-200">
                  {item.quote}
                </p>

                {/* Verified Store Revenue Badge */}
                <div className="mt-5 inline-flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50/90 px-3 py-1.5 dark:border-emerald-500/30 dark:bg-emerald-500/10">
                  <BadgeCheck className="h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
                  <span className="font-mono text-xs font-bold text-emerald-900 tabular-nums dark:text-emerald-200">
                    {item.revenueBadge}
                  </span>
                  <span className="h-3 w-px bg-emerald-200 dark:bg-emerald-500/30" aria-hidden="true" />
                  <span className="text-[11px] font-semibold text-emerald-700 dark:text-emerald-300">
                    {item.verifiedLabel}
                  </span>
                </div>
              </div>

              <div className="mt-6 flex items-center gap-3 border-t border-neutral-100 pt-5 dark:border-white/10">
                <span
                  className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full font-display text-xs font-bold ${
                    isPrimary
                      ? 'bg-[#F1641E] text-white'
                      : 'bg-[#212121] text-white dark:bg-white/15 dark:text-white'
                  }`}
                >
                  {item.initials}
                </span>
                <div>
                  <p className="font-display text-sm font-bold text-[#212121] dark:text-white">
                    {item.name}
                  </p>
                  <p className="text-xs text-neutral-500 dark:text-neutral-400">{item.role}</p>
                </div>
              </div>
            </article>
          );
        })}
      </div>

      <div className="mt-8 flex items-center justify-between gap-4">
        <div className="flex items-center gap-2" role="tablist" aria-label="Testimonial slides">
          {items.map((item, idx) => (
            <button
              key={item.name}
              type="button"
              role="tab"
              aria-selected={idx === active}
              aria-label={`Slide ${idx + 1}: ${item.name}`}
              onClick={() => setActive(idx)}
              className={`h-2 rounded-full transition-all duration-200 ${
                idx === active
                  ? 'w-7 bg-[#F1641E]'
                  : 'w-2 bg-neutral-300 hover:bg-neutral-400 dark:bg-white/20 dark:hover:bg-white/40'
              }`}
            />
          ))}
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={prev}
            aria-label="Previous testimonial"
            className="flex h-10 w-10 items-center justify-center rounded-xl border border-neutral-200 bg-white text-[#212121] shadow-sm transition hover:border-[#212121] hover:bg-[#F5F5F5] dark:border-white/10 dark:bg-[#151518] dark:text-white dark:hover:border-white/30 dark:hover:bg-white/10"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={next}
            aria-label="Next testimonial"
            className="flex h-10 w-10 items-center justify-center rounded-xl border border-neutral-200 bg-white text-[#212121] shadow-sm transition hover:border-[#212121] hover:bg-[#F5F5F5] dark:border-white/10 dark:bg-[#151518] dark:text-white dark:hover:border-white/30 dark:hover:bg-white/10"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      </div>

      {note && (
        <p className="mt-6 text-center text-[11px] leading-relaxed text-neutral-500 dark:text-neutral-400">
          {note}
        </p>
      )}
    </div>
  );
}

export function FaqAccordion({ faqs }: { faqs: FaqItem[] }) {
  const [openIndex, setOpenIndex] = useState<number>(0);

  return (
    <div className="space-y-3">
      {faqs.map((faq, idx) => {
        const isOpen = openIndex === idx;
        return (
          <div
            key={faq.q}
            className={`overflow-hidden rounded-2xl border transition-all duration-150 ${
              isOpen
                ? 'border-[#F1641E]/35 bg-white shadow-[0_8px_28px_-14px_rgba(241,100,30,0.2)] dark:border-[#F1641E]/45 dark:bg-[#17171B] dark:shadow-none'
                : 'border-black/[0.07] bg-white hover:border-neutral-300 dark:border-white/10 dark:bg-[#151518] dark:hover:border-white/25'
            }`}
          >
            <button
              type="button"
              onClick={() => setOpenIndex(isOpen ? -1 : idx)}
              aria-expanded={isOpen}
              className="flex w-full items-center justify-between gap-4 px-6 py-5 text-left"
            >
              <span className="font-display text-[15px] font-semibold text-[#212121] sm:text-base dark:text-white">
                {faq.q}
              </span>
              <span
                className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg transition-colors ${
                  isOpen
                    ? 'bg-[#F1641E] text-white'
                    : 'bg-[#F5F5F5] text-neutral-600 dark:bg-white/10 dark:text-neutral-300'
                }`}
              >
                {isOpen ? (
                  <Minus className="h-4 w-4" />
                ) : (
                  <Plus className="h-4 w-4" />
                )}
              </span>
            </button>
            {isOpen && (
              <div className="px-6 pb-5 pt-0 text-sm leading-relaxed text-neutral-600 dark:text-neutral-300">
                {faq.a}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
