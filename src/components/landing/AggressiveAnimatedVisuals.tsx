'use client';

import { useEffect, useRef, useState } from 'react';
import {
  ArrowRight,
  Award,
  BarChart3,
  CalendarCheck2,
  CheckCircle2,
  Grid2x2,
  Image as ImageIcon,
  Layers,
  Sparkles,
  Target,
  Wand2,
  Zap,
} from 'lucide-react';
import { GrowthCurveGraphic } from '@/components/LandingInteractive';

function useInViewOnce(threshold = 0.2) {
  const ref = useRef<HTMLDivElement | null>(null);
  const [inView, setInView] = useState(false);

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
      { threshold }
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, [threshold]);

  return { ref, inView };
}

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

export interface HeroMockupCopy {
  workspaceTitle: string;
  edition: string;
  nav1: string;
  nav2: string;
  nav3: string;
  nav4: string;
  goalLabel: string;
  goalValue: string;
  goalSub: string;
  todayLabel: string;
  dayCount: string;
  progressPct: string;
  task1: string;
  task2: string;
  task3: string;
  marginLabel: string;
  marginValue: string;
  marginSub: string;
  stat1Label: string;
  stat1Val: string;
  stat2Label: string;
  stat2Val: string;
  stat3Label: string;
  stat3Val: string;
  badgeReady: string;
}

export function AnimatedHeroStudioMockup({ copy }: { copy: HeroMockupCopy }) {
  const reduced = useReducedMotion();
  const [phase, setPhase] = useState(1);

  useEffect(() => {
    if (reduced) return;
    const id = window.setInterval(() => {
      setPhase((prev) => (prev + 1) % 4);
    }, 2400);
    return () => window.clearInterval(id);
  }, [reduced]);

  const progressSteps = [64, 78, 88, 100];
  const completedCount = reduced ? 2 : phase === 0 ? 1 : phase === 1 ? 2 : 3;
  const activeNav = reduced ? 0 : phase;
  const currentPct = reduced ? 78 : progressSteps[phase];

  const navItems = [
    { label: copy.nav1, icon: CalendarCheck2 },
    { label: copy.nav2, icon: Grid2x2 },
    { label: copy.nav3, icon: BarChart3 },
    { label: copy.nav4, icon: Wand2 },
  ];

  const tasks = [copy.task1, copy.task2, copy.task3];

  const miniStats = [
    { label: copy.stat1Label, val: copy.stat1Val },
    { label: copy.stat2Label, val: copy.stat2Val },
    { label: copy.stat3Label, val: copy.stat3Val },
  ];

  return (
    <div className="rounded-[26px] border border-neutral-800/80 bg-[#212121] p-2 shadow-[0_40px_100px_-28px_rgba(33,33,33,0.42)] sm:p-2.5 dark:border-white/15 dark:bg-[#19191D] dark:shadow-[0_40px_100px_-28px_rgba(0,0,0,0.85)]">
      <div className="overflow-hidden rounded-[18px] border border-white/10 bg-[#F5F5F5] dark:bg-[#111114]">
        {/* Top Window Chrome */}
        <div className="flex items-center justify-between border-b border-neutral-200 bg-white px-4 py-3 sm:px-5 dark:border-white/10 dark:bg-[#17171B]">
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-1.5" aria-hidden="true">
              <span className="h-2.5 w-2.5 rounded-full bg-neutral-200 dark:bg-white/20" />
              <span className="h-2.5 w-2.5 rounded-full bg-neutral-200 dark:bg-white/20" />
              <span className="animate-step-pulse h-2.5 w-2.5 rounded-full bg-[#F1641E]" />
            </div>
            <div className="h-4 w-px bg-neutral-200 dark:bg-white/10" />
            <div className="flex items-center gap-2">
              <span className="flex h-6 w-6 items-center justify-center rounded-md bg-[#F1641E] text-white">
                <Layers className="h-3.5 w-3.5" />
              </span>
              <span className="font-display text-xs font-bold text-[#212121] dark:text-white">
                {copy.workspaceTitle}
              </span>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <span className="hidden items-center gap-1.5 rounded-md bg-[#FFF1EB] px-2.5 py-1 text-[10px] font-semibold text-[#C94B0F] sm:inline-flex dark:bg-[#F1641E]/15 dark:text-[#FFA273]">
              <span className="animate-step-pulse h-1.5 w-1.5 rounded-full bg-[#F1641E]" />
              {copy.badgeReady}
            </span>
            <span className="rounded-md bg-[#212121] px-2.5 py-1 font-mono text-[10px] font-medium text-white dark:bg-white/10">
              {copy.edition}
            </span>
          </div>
        </div>

        <div className="grid gap-4 p-4 sm:p-5 lg:grid-cols-12">
          {/* Left Sidebar */}
          <div className="hidden lg:col-span-3 lg:flex lg:flex-col lg:justify-between lg:rounded-xl lg:border lg:border-neutral-200/80 lg:bg-white lg:p-3.5 dark:lg:border-white/10 dark:lg:bg-[#17171B]">
            <div className="space-y-1">
              {navItems.map((item, idx) => {
                const NavIcon = item.icon;
                const isActive = idx === activeNav;
                return (
                  <div
                    key={item.label}
                    className={`flex items-center justify-between gap-2 rounded-lg px-3 py-2 text-xs font-semibold transition-all duration-300 ${
                      isActive
                        ? 'translate-x-0.5 bg-[#FFF1EB] text-[#C94B0F] ring-1 ring-[#F1641E]/30 dark:bg-[#F1641E]/15 dark:text-[#FFA273]'
                        : 'text-neutral-500 dark:text-neutral-400'
                    }`}
                  >
                    <span className="flex items-center gap-2.5">
                      <NavIcon
                        className={`h-3.5 w-3.5 transition-transform duration-300 ${
                          isActive ? 'scale-110 text-[#F1641E]' : ''
                        }`}
                      />
                      <span>{item.label}</span>
                    </span>
                    {isActive && (
                      <span className="animate-step-pulse h-1.5 w-1.5 rounded-full bg-[#F1641E]" />
                    )}
                  </div>
                );
              })}
            </div>

            <div className="relative mt-6 overflow-hidden rounded-xl bg-[#212121] p-3.5 text-white dark:bg-[#0E0E10]">
              <span
                aria-hidden="true"
                className="animate-gold-sheen pointer-events-none absolute inset-y-0 left-0 w-1/3 bg-gradient-to-r from-transparent via-white/[0.08] to-transparent"
              />
              <p className="text-[10px] uppercase tracking-wider text-neutral-400">
                {copy.marginLabel}
              </p>
              <p className="mt-1 font-display text-2xl font-extrabold text-[#F1641E] tabular-nums">
                {copy.marginValue}
              </p>
              <p className="mt-0.5 text-[11px] text-neutral-300">
                {copy.marginSub}
              </p>
            </div>
          </div>

          {/* Center & Right Columns */}
          <div className="grid gap-4 lg:col-span-9 sm:grid-cols-12">
            {/* 365-Day Guided App Checklist */}
            <div className="rounded-xl border border-neutral-200/80 bg-white p-5 shadow-sm sm:col-span-7 dark:border-white/10 dark:bg-[#17171B] dark:shadow-none">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-neutral-400">
                    {copy.todayLabel}
                  </p>
                  <p className="mt-1 font-display text-lg font-extrabold text-[#212121] tabular-nums dark:text-white">
                    {copy.dayCount}
                  </p>
                </div>
                <span className="rounded-lg bg-[#FFF1EB] px-2.5 py-1 font-mono text-xs font-bold text-[#F1641E] tabular-nums transition-all duration-500 dark:bg-[#F1641E]/15">
                  {currentPct}%
                </span>
              </div>

              {/* Animated Progress Track */}
              <div className="mt-4 h-2 w-full overflow-hidden rounded-full bg-neutral-100 dark:bg-white/10">
                <div
                  style={{ width: `${currentPct}%` }}
                  className="relative h-full overflow-hidden rounded-full bg-gradient-to-r from-[#F1641E] to-[#FF8A4C] transition-all duration-700 ease-out"
                >
                  <span
                    aria-hidden="true"
                    className="animate-flow-slide absolute inset-y-0 left-0 w-1/2 bg-gradient-to-r from-transparent via-white/55 to-transparent"
                  />
                </div>
              </div>

              <ul className="mt-5 space-y-2.5">
                {tasks.map((task, idx) => {
                  const isDone = idx < completedCount;
                  const isJustCompleted = !reduced && idx === completedCount - 1;
                  return (
                    <li
                      key={task}
                      className={`relative flex items-center gap-3 overflow-hidden rounded-xl border px-3.5 py-2.5 text-xs font-medium transition-all duration-500 ${
                        isJustCompleted
                          ? 'border-[#F1641E]/45 bg-[#FFF7F3] text-[#212121] shadow-xs dark:border-[#F1641E]/50 dark:bg-[#F1641E]/[0.1] dark:text-white'
                          : isDone
                          ? 'border-neutral-100 bg-[#F5F5F5] text-[#212121] dark:border-white/10 dark:bg-[#0E0E10] dark:text-white'
                          : 'border-neutral-100 bg-[#F5F5F5]/70 text-neutral-500 dark:border-white/5 dark:bg-[#0E0E10]/70 dark:text-neutral-400'
                      }`}
                    >
                      {isJustCompleted && (
                        <span
                          aria-hidden="true"
                          className="animate-flow-slide pointer-events-none absolute inset-y-0 left-0 w-1/3 bg-gradient-to-r from-transparent via-[#F1641E]/15 to-transparent"
                        />
                      )}
                      {isDone ? (
                        <svg
                          viewBox="0 0 18 18"
                          className="relative z-10 h-4 w-4 shrink-0 text-[#F1641E]"
                          fill="none"
                          aria-hidden="true"
                        >
                          <circle
                            cx="9"
                            cy="9"
                            r="7.2"
                            stroke="currentColor"
                            strokeWidth="1.5"
                            strokeOpacity="0.4"
                          />
                          <path
                            key={`${idx}-${completedCount}`}
                            d="M5.8 9.2L8.1 11.4L12.4 6.8"
                            stroke="currentColor"
                            strokeWidth="1.8"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            className="animate-check-draw"
                          />
                        </svg>
                      ) : (
                        <CheckCircle2 className="relative z-10 h-4 w-4 shrink-0 text-neutral-400 dark:text-neutral-600" />
                      )}
                      <span className="relative z-10">{task}</span>
                    </li>
                  );
                })}
              </ul>
            </div>

            {/* Right Goal Card + 3 Mini Stats */}
            <div className="flex flex-col justify-between gap-4 sm:col-span-5">
              <div className="rounded-xl bg-[#212121] p-5 text-white shadow-sm dark:border dark:border-white/10 dark:bg-[#17171B]">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-neutral-400">
                    {copy.goalLabel}
                  </p>
                  <Target className="animate-step-pulse h-4 w-4 text-[#F1641E]" />
                </div>
                <p className="mt-1 font-display text-3xl font-extrabold tracking-tight text-white tabular-nums">
                  {copy.goalValue}
                </p>
                <p className="mt-0.5 text-[11px] text-neutral-400">
                  {copy.goalSub}
                </p>
                <div className="mt-2">
                  <GrowthCurveGraphic dark />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2">
                {miniStats.map((s, idx) => {
                  const isHighlighted = !reduced && phase % 3 === idx;
                  return (
                    <div
                      key={s.label}
                      className={`rounded-xl border px-2.5 py-3 text-center transition-all duration-300 ${
                        isHighlighted
                          ? 'border-[#F1641E]/50 bg-[#FFF7F3] dark:border-[#F1641E]/50 dark:bg-[#F1641E]/10'
                          : 'border-neutral-200/80 bg-white dark:border-white/10 dark:bg-[#17171B]'
                      }`}
                    >
                      <p className="text-[10px] font-medium text-neutral-500 dark:text-neutral-400">
                        {s.label}
                      </p>
                      <p className="mt-0.5 font-display text-[11px] font-bold text-[#212121] dark:text-white">
                        {s.val}
                      </p>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

/** Card 03: 365-Day Guided App — sequential filling streak grid */
export function AnimatedStreakGrid() {
  const { ref, inView } = useInViewOnce(0.2);
  const reduced = useReducedMotion();
  const [litCount, setLitCount] = useState(21);

  useEffect(() => {
    if (!inView || reduced) return;
    setLitCount(6);
    const id = window.setInterval(() => {
      setLitCount((prev) => (prev >= 26 ? 6 : prev + 1));
    }, 240);
    return () => window.clearInterval(id);
  }, [inView, reduced]);

  const currentCount = reduced ? 21 : litCount;

  return (
    <div
      ref={ref}
      className="mt-6 rounded-xl border border-neutral-100 bg-[#F5F5F5] p-4 dark:border-white/10 dark:bg-[#0E0E10]"
    >
      <div className="mb-2.5 flex items-center justify-between font-mono text-[10px] font-semibold uppercase tracking-wider text-neutral-500 dark:text-neutral-400 tabular-nums">
        <span>Day {currentCount}</span>
        <span className="flex items-center gap-1.5 text-[#F1641E]">
          <span className="animate-step-pulse h-1.5 w-1.5 rounded-full bg-[#F1641E]" />
          365-Day Streak
        </span>
      </div>
      <div className="grid grid-cols-14 gap-1.5" aria-hidden="true">
        {Array.from({ length: 28 }).map((_, i) => {
          const isLit = i < currentCount;
          const isHead = !reduced && i === currentCount - 1;
          return (
            <span
              key={i}
              className={`aspect-square rounded-sm transition-all duration-300 ${
                isHead
                  ? 'scale-125 bg-[#FF8A4C] shadow-[0_0_10px_rgba(241,100,30,0.85)] ring-2 ring-[#F1641E]/50'
                  : isLit
                  ? 'scale-100 bg-[#F1641E]'
                  : 'scale-95 bg-neutral-200 dark:bg-white/10'
              }`}
            />
          );
        })}
      </div>
    </div>
  );
}

/** Card 04: 10 Product Generator Apps — animated spotlight sweep */
export function AnimatedTenAppsGrid() {
  const { ref, inView } = useInViewOnce(0.2);
  const reduced = useReducedMotion();
  const [activeIdx, setActiveIdx] = useState(0);

  useEffect(() => {
    if (!inView || reduced) return;
    const id = window.setInterval(() => {
      setActiveIdx((prev) => (prev + 1) % 10);
    }, 680);
    return () => window.clearInterval(id);
  }, [inView, reduced]);

  return (
    <div
      ref={ref}
      className="mt-6 grid grid-cols-5 gap-2.5 sm:gap-3"
      aria-hidden="true"
    >
      {Array.from({ length: 10 }, (_, idx) => {
        const num = String(idx + 1).padStart(2, '0');
        const isActive = reduced ? idx === 0 || idx === 9 : idx === activeIdx;
        const isTrail = !reduced && idx === (activeIdx + 9) % 10;

        return (
          <div
            key={num}
            className={`relative flex flex-col items-center justify-center overflow-hidden rounded-xl border py-3.5 transition-all duration-300 ${
              isActive
                ? '-translate-y-1 border-[#F1641E] bg-[#FFF1EB] text-[#C94B0F] shadow-[0_8px_22px_-8px_rgba(241,100,30,0.55)] dark:border-[#F1641E] dark:bg-[#F1641E]/20 dark:text-[#FFA273]'
                : isTrail
                ? 'border-[#F1641E]/35 bg-[#FFF1EB]/50 text-[#C94B0F] dark:border-[#F1641E]/35 dark:bg-[#F1641E]/10 dark:text-[#FFA273]'
                : 'border-neutral-200/80 bg-[#F5F5F5] text-[#212121] dark:border-white/10 dark:bg-[#0E0E10] dark:text-neutral-200'
            }`}
          >
            <Zap
              className={`h-4 w-4 text-[#F1641E] transition-transform duration-300 ${
                isActive ? 'scale-125 fill-[#F1641E]' : 'opacity-80'
              }`}
            />
            <span className="mt-1 font-mono text-[10px] font-bold">
              APP {num}
            </span>
          </div>
        );
      })}
    </div>
  );
}

/** Card 06: Start With 0 Skill — animated journey track to Store Live */
export function AnimatedSkillToStore() {
  const { ref, inView } = useInViewOnce(0.2);
  const reduced = useReducedMotion();
  const [stage, setStage] = useState(0);

  useEffect(() => {
    if (!inView || reduced) return;
    const id = window.setInterval(() => {
      setStage((prev) => (prev + 1) % 3);
    }, 1150);
    return () => window.clearInterval(id);
  }, [inView, reduced]);

  const fillPct = reduced ? 100 : stage === 0 ? 18 : stage === 1 ? 68 : 100;
  const liveLit = reduced || stage === 2;

  return (
    <div
      ref={ref}
      className="mt-6 flex items-center justify-between gap-2.5 rounded-xl border border-neutral-100 bg-[#F5F5F5] px-4 py-5 font-display text-xs font-bold dark:border-white/10 dark:bg-[#0E0E10]"
    >
      <span
        className={`rounded-lg px-3 py-1.5 shadow-sm transition-all duration-300 ${
          !reduced && stage === 0
            ? 'scale-105 bg-white text-[#F1641E] ring-1 ring-[#F1641E]/50 dark:bg-white/15 dark:text-[#FF9B6B]'
            : 'bg-white text-neutral-500 dark:bg-white/10 dark:text-neutral-200'
        }`}
      >
        0 Skill
      </span>

      <div className="relative flex flex-1 items-center" aria-hidden="true">
        <div className="relative h-1.5 w-full overflow-hidden rounded-full bg-neutral-200 dark:bg-white/15">
          <div
            style={{ width: `${fillPct}%` }}
            className="relative h-full rounded-full bg-gradient-to-r from-[#F1641E] to-[#FF8A4C] transition-all duration-700 ease-out"
          >
            <span className="animate-flow-slide absolute inset-y-0 left-0 w-1/2 bg-gradient-to-r from-transparent via-white/70 to-transparent" />
          </div>
        </div>
        <ArrowRight
          className={`ml-1 h-4 w-4 shrink-0 text-[#F1641E] transition-transform duration-300 ${
            liveLit ? 'translate-x-0.5 scale-110' : ''
          }`}
        />
      </div>

      <span
        className={`rounded-lg px-3 py-1.5 text-white transition-all duration-300 ${
          liveLit
            ? 'scale-105 bg-[#F1641E] shadow-[0_0_20px_rgba(241,100,30,0.65)]'
            : 'bg-[#212121] dark:bg-white/15 dark:text-neutral-300'
        }`}
      >
        Store Live
      </span>
    </div>
  );
}

/** Card 07: One-Click Store Setup — sequential animated checklist */
export function AnimatedStoreSetupSteps() {
  const { ref, inView } = useInViewOnce(0.2);
  const reduced = useReducedMotion();
  const [step, setStep] = useState(2);

  const items = ['Store Identity', 'Policies & Bio', 'Launch Ready'];

  useEffect(() => {
    if (!inView || reduced) return;
    setStep(0);
    const id = window.setInterval(() => {
      setStep((prev) => (prev + 1) % 4);
    }, 1100);
    return () => window.clearInterval(id);
  }, [inView, reduced]);

  return (
    <div ref={ref} className="mt-6 space-y-2">
      {items.map((item, idx) => {
        const done = reduced || idx < step;
        const active = !reduced && idx === step;
        return (
          <div
            key={item}
            className={`relative flex items-center justify-between overflow-hidden rounded-lg border px-3 py-2 text-xs font-medium transition-all duration-300 ${
              active
                ? 'border-[#F1641E]/70 bg-[#F1641E]/15 text-white shadow-[0_0_16px_-6px_rgba(241,100,30,0.7)]'
                : done
                ? 'border-white/15 bg-white/[0.08] text-white'
                : 'border-white/10 bg-white/[0.04] text-neutral-400'
            }`}
          >
            {active && (
              <span
                aria-hidden="true"
                className="animate-flow-slide pointer-events-none absolute inset-y-0 left-0 w-1/2 bg-gradient-to-r from-transparent via-white/15 to-transparent"
              />
            )}
            <span className="relative z-10">{item}</span>
            <svg
              viewBox="0 0 16 16"
              className={`relative z-10 h-4 w-4 transition-colors duration-300 ${
                done || active ? 'text-[#F1641E]' : 'text-white/25'
              }`}
              fill="none"
              aria-hidden="true"
            >
              <circle
                cx="8"
                cy="8"
                r="6.5"
                stroke="currentColor"
                strokeOpacity={done || active ? '0.6' : '0.3'}
                strokeWidth="1.2"
              />
              {(done || active) && (
                <path
                  key={`${idx}-${step}`}
                  d="M5 8.2L7.1 10.3L11.2 5.8"
                  stroke="currentColor"
                  strokeWidth="1.7"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className="animate-check-draw"
                />
              )}
            </svg>
          </div>
        );
      })}
    </div>
  );
}

/** Card 08: 100 Data-Backed Winning Niches — scroll-triggered wave + live peak scanner */
const DEMAND_BARS = [32, 46, 40, 56, 62, 70, 66, 82, 78, 92, 87, 100];

export function AnimatedNicheBars() {
  const { ref, inView } = useInViewOnce(0.2);
  const reduced = useReducedMotion();
  const [scanIdx, setScanIdx] = useState(11);

  useEffect(() => {
    if (!inView || reduced) return;
    setScanIdx(0);
    const id = window.setInterval(() => {
      setScanIdx((prev) => (prev + 1) % DEMAND_BARS.length);
    }, 340);
    return () => window.clearInterval(id);
  }, [inView, reduced]);

  return (
    <div
      ref={ref}
      className="mt-6 rounded-xl border border-neutral-100 bg-[#F5F5F5] p-4 dark:border-white/10 dark:bg-[#0E0E10]"
    >
      <div className="flex h-20 items-end gap-2" aria-hidden="true">
        {DEMAND_BARS.map((height, i) => {
          const isWinner = i >= 9;
          const isScanned = !reduced && i === scanIdx;
          const scale = !inView && !reduced ? 0.12 : isScanned ? 1.08 : 1;

          return (
            <span
              key={i}
              style={{
                height: `${height}%`,
                transform: `scaleY(${scale})`,
                transformOrigin: 'bottom',
                transitionDelay: inView ? `${i * 35}ms` : '0ms',
              }}
              className={`flex-1 rounded-t-md transition-all duration-300 ${
                isWinner
                  ? isScanned
                    ? 'bg-[#FF8A4C] shadow-[0_0_16px_rgba(241,100,30,0.75)]'
                    : 'bg-[#F1641E]'
                  : isScanned
                  ? 'bg-[#F1641E]/70'
                  : 'bg-[#212121]/80 dark:bg-white/25'
              }`}
            />
          );
        })}
      </div>
    </div>
  );
}

/** Card 09: Certificate mini preview inside pillar card */
export function AnimatedCertificateMiniCard() {
  return (
    <div className="relative mt-6 overflow-hidden rounded-xl border border-dashed border-[#F1641E]/55 bg-[#FFF1EB]/80 p-4 text-center transition group-hover:bg-[#FFF1EB] dark:bg-[#F1641E]/15">
      <span
        aria-hidden="true"
        className="animate-gold-sheen pointer-events-none absolute inset-y-0 left-0 w-1/3 bg-gradient-to-r from-transparent via-amber-200/30 to-transparent"
      />
      <Award className="animate-float-subtle relative z-10 mx-auto h-7 w-7 text-[#F1641E]" />
      <p className="relative z-10 mt-1.5 inline-flex items-center justify-center gap-1 font-mono text-[10px] font-bold uppercase tracking-wider text-[#C94B0F] dark:text-[#FFA273]">
        <span>Certificate of Participation</span>
        <span className="animate-bounce-subtle inline-block">↓</span>
      </p>
    </div>
  );
}

/** Card 10: Mockups + Listing Wizard — animated image -> magic wand transform */
export function AnimatedMockupWizardFlow() {
  const { ref, inView } = useInViewOnce(0.2);
  const reduced = useReducedMotion();
  const [phase, setPhase] = useState(0);

  useEffect(() => {
    if (!inView || reduced) return;
    const id = window.setInterval(() => {
      setPhase((prev) => (prev + 1) % 3);
    }, 1050);
    return () => window.clearInterval(id);
  }, [inView, reduced]);

  const leftActive = !reduced && phase === 0;
  const beamActive = !reduced && phase === 1;
  const rightActive = reduced || phase === 2;

  return (
    <div
      ref={ref}
      className="mt-6 flex items-center justify-center gap-3 rounded-xl border border-neutral-100 bg-[#F5F5F5] p-4 dark:border-white/10 dark:bg-[#0E0E10]"
    >
      <span
        className={`flex h-11 w-11 items-center justify-center rounded-lg shadow-sm transition-all duration-300 ${
          leftActive
            ? 'scale-110 bg-white ring-2 ring-[#F1641E]/60 dark:bg-white/15'
            : 'bg-white text-[#212121] dark:bg-white/10 dark:text-white'
        }`}
      >
        <ImageIcon className="h-4 w-4 text-[#F1641E]" />
      </span>

      <div
        className="relative h-1 w-12 overflow-hidden rounded-full bg-neutral-200 dark:bg-white/15"
        aria-hidden="true"
      >
        <div
          style={{ width: phase === 0 ? '25%' : '100%' }}
          className={`h-full rounded-full bg-gradient-to-r from-[#F1641E] to-[#FF8A4C] transition-all duration-500 ${
            beamActive ? 'opacity-100' : 'opacity-65'
          }`}
        />
        <span className="animate-flow-slide absolute inset-y-0 left-0 w-1/2 bg-gradient-to-r from-transparent via-white/80 to-transparent" />
      </div>

      <span
        className={`relative flex h-11 w-11 items-center justify-center rounded-lg transition-all duration-300 ${
          rightActive
            ? 'scale-110 bg-[#F1641E] text-white shadow-[0_0_22px_rgba(241,100,30,0.7)]'
            : 'bg-[#212121] text-white dark:bg-white/15'
        }`}
      >
        <Wand2 className="h-4 w-4 text-white" />
        {rightActive && !reduced && (
          <Sparkles className="animate-step-pulse absolute -right-1.5 -top-1.5 h-3.5 w-3.5 text-amber-300" />
        )}
      </span>
    </div>
  );
}
