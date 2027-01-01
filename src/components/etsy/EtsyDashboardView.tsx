'use client';

import { useEffect, useState } from 'react';
import {
  ArrowUpRight,
  CalendarCheck2,
  CheckCircle2,
  Image as ImageIcon,
  Key,
  List,
  Palette,
  Rocket,
  ShoppingBag,
  Sparkles,
  Store,
  TrendingUp,
} from 'lucide-react';
import { ETSY_COPY, type EtsyCopyLocale } from '@/components/etsy/etsy-copy';
import { EtsyDashboardCardVisual } from '@/components/etsy/EtsyDashboardCardVisuals';
import type { EtsyViewKey, PipelineDraft } from '@/components/etsy/EtsyShellTypes';
import { UNIFIED_COPY } from '@/components/etsy/unified-copy';

interface EtsyDashboardViewProps {
  locale: EtsyCopyLocale;
  pipelineDraft: PipelineDraft;
  assistantDay?: number;
  assistantCompletedDays?: number;
  onSelectView: (view: EtsyViewKey) => void;
}

export function EtsyDashboardView({
  locale,
  pipelineDraft,
  assistantDay,
  assistantCompletedDays,
  onSelectView,
}: EtsyDashboardViewProps) {
  const c = ETSY_COPY[locale].dashboard;
  const p = UNIFIED_COPY[locale].pipeline;

  const [activePipelineIdx, setActivePipelineIdx] = useState(0);

  const cards: Array<{
    view: EtsyViewKey;
    title: string;
    subtitle: string;
    icon: React.ReactNode;
  }> = [
    {
      view: 'trend-analysis',
      title: c.cards.trend.title,
      subtitle: c.cards.trend.subtitle,
      icon: (
        <TrendingUp className="h-5 w-5 text-[#F1641E] transition-transform duration-200 group-hover:scale-110" />
      ),
    },
    {
      view: 'keyword-analysis',
      title: c.cards.keyword.title,
      subtitle: c.cards.keyword.subtitle,
      icon: (
        <Key className="h-5 w-5 text-[#F1641E] transition-transform duration-200 group-hover:scale-110" />
      ),
    },
    {
      view: 'listing-analysis',
      title: c.cards.listing.title,
      subtitle: c.cards.listing.subtitle,
      icon: (
        <List className="h-5 w-5 text-[#F1641E] transition-transform duration-200 group-hover:scale-110" />
      ),
    },
    {
      view: 'shop-analysis',
      title: c.cards.shop.title,
      subtitle: c.cards.shop.subtitle,
      icon: (
        <Store className="h-5 w-5 text-[#F1641E] transition-transform duration-200 group-hover:scale-110" />
      ),
    },
    {
      view: 'my-shop',
      title: c.cards.myShop.title,
      subtitle: c.cards.myShop.subtitle,
      icon: (
        <ShoppingBag className="h-5 w-5 text-[#F1641E] transition-transform duration-200 group-hover:scale-110" />
      ),
    },
    {
      view: 'tools-studio',
      title: c.cards.creation.title,
      subtitle: c.cards.creation.subtitle,
      icon: (
        <Palette className="h-5 w-5 text-[#F1641E] transition-transform duration-200 group-hover:scale-110" />
      ),
    },
  ];

  const stepTargets: Array<{
    view: EtsyViewKey;
    done: boolean;
    icon: React.ReactNode;
  }> = [
    {
      view: 'keyword-analysis',
      done: Boolean(pipelineDraft.niche),
      icon: <Key className="h-4 w-4" />,
    },
    {
      view: 'tools-studio',
      done: Boolean(pipelineDraft.designImageDataUrl || pipelineDraft.selectedToolSlug),
      icon: <Palette className="h-4 w-4" />,
    },
    {
      view: 'ai-mockup',
      done: Boolean(pipelineDraft.mockupImageDataUrl),
      icon: <ImageIcon className="h-4 w-4" />,
    },
    {
      view: 'ai-listing',
      done: Boolean(pipelineDraft.title && pipelineDraft.tags.length > 0),
      icon: <Sparkles className="h-4 w-4" />,
    },
    {
      view: 'ai-listing',
      done: Boolean(pipelineDraft.publishedListingId),
      icon: <Rocket className="h-4 w-4" />,
    },
  ];

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    if (mq.matches) return;
    const id = window.setInterval(() => {
      setActivePipelineIdx((prev) => (prev + 1) % 5);
    }, 2400);
    return () => window.clearInterval(id);
  }, []);

  return (
    <div className="flex w-full flex-col space-y-7 pb-10">
      {/* Connected 5-Step Product Creation & Auto-Publish Pipeline Strip */}
      <section className="relative overflow-hidden rounded-xl border border-neutral-200 bg-white p-5 dark:border-white/10 dark:bg-[#151518]">
        {/* Animated top flow connector */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-[2px] overflow-hidden bg-neutral-100 dark:bg-white/[0.05]"
        >
          <span className="animate-flow-slide absolute inset-y-0 left-0 w-1/3 bg-gradient-to-r from-transparent via-[#F1641E] to-transparent" />
        </div>

        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-base font-bold text-[#212121] dark:text-white">
              {p.heading}
            </h2>
            <p className="mt-0.5 text-xs text-neutral-500 dark:text-neutral-400">
              {p.subheading}
            </p>
          </div>

          <div className="flex items-center gap-2 text-xs">
            <span className="text-neutral-500 dark:text-neutral-400">{p.activeNicheLabel}:</span>
            <span className="rounded-lg border border-neutral-200 bg-[#F5F5F5] px-2.5 py-1 font-semibold text-[#212121] dark:border-white/10 dark:bg-white/[0.05] dark:text-white">
              {pipelineDraft.niche || p.noNicheYet}
            </span>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-5">
          {p.steps.map((step, idx) => {
            const target = stepTargets[idx];
            const isSpotlight = !target.done && idx === activePipelineIdx;
            return (
              <button
                key={step.key}
                type="button"
                onClick={() => onSelectView(target.view)}
                style={{ animationDelay: `${idx * 65}ms` }}
                className={`animate-card-enter group relative flex flex-col justify-between gap-3 overflow-hidden rounded-xl border p-3.5 text-left transition-all duration-300 hover:-translate-y-0.5 ${
                  target.done
                    ? 'border-emerald-300/80 bg-emerald-50/50 hover:bg-emerald-50 dark:border-emerald-500/30 dark:bg-emerald-500/10 dark:hover:border-emerald-400/60 dark:hover:bg-emerald-500/15'
                    : isSpotlight
                    ? 'border-[#F1641E]/70 bg-[#FFF7F3] shadow-xs hover:bg-[#FFF1EB] dark:border-[#F1641E]/60 dark:bg-[#F1641E]/[0.08] dark:hover:border-[#F1641E] dark:hover:bg-[#F1641E]/[0.14]'
                    : 'border-neutral-200 bg-[#F5F5F5]/60 hover:border-[#F1641E] hover:bg-white dark:border-white/10 dark:bg-white/[0.03] dark:hover:border-[#F1641E] dark:hover:bg-[#1E1E24]'
                }`}
              >
                <div className="flex items-start gap-3">
                  <span
                    className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg transition-transform duration-300 group-hover:scale-110 ${
                      target.done
                        ? 'bg-emerald-600 text-white'
                        : isSpotlight
                        ? 'animate-step-pulse bg-[#F1641E] text-white shadow-xs'
                        : 'bg-white text-[#F1641E] shadow-xs dark:bg-[#1E1E22]'
                    }`}
                  >
                    {target.done ? <CheckCircle2 className="h-4 w-4" /> : target.icon}
                  </span>
                  <div className="min-w-0">
                    <div className="font-mono text-[10px] font-bold text-[#F1641E] tabular-nums">
                      {step.num}
                    </div>
                    <div className="truncate text-xs font-bold text-[#212121] dark:text-white">
                      {step.title}
                    </div>
                    <div className="truncate text-[11px] text-neutral-500 dark:text-neutral-400">
                      {step.desc}
                    </div>
                  </div>
                </div>

                {/* Live micro-activity progress bar */}
                <div className="relative h-1 w-full overflow-hidden rounded-full bg-neutral-200/80 dark:bg-white/10">
                  {target.done ? (
                    <span className="block h-full w-full rounded-full bg-emerald-500" />
                  ) : isSpotlight ? (
                    <span className="animate-flow-slide absolute inset-y-0 left-0 w-1/2 rounded-full bg-gradient-to-r from-transparent via-[#F1641E] to-transparent" />
                  ) : (
                    <span className="block h-full w-0 rounded-full bg-[#F1641E] transition-all duration-300 group-hover:w-full" />
                  )}
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Explore Tools 6-Card Grid with Animated Live Info Previews */}
      <div className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-display text-2xl font-bold text-[#212121] dark:text-white">
            {c.exploreTools}
          </h2>

          {assistantDay !== undefined && (
            <button
              type="button"
              onClick={() => onSelectView('academy-assistant')}
              className="inline-flex items-center gap-2 rounded-full border border-neutral-200 bg-white px-4 py-2 text-xs font-semibold text-[#212121] transition hover:border-[#F1641E] hover:text-[#F1641E] dark:border-white/10 dark:bg-[#151518] dark:text-white"
            >
              <CalendarCheck2 className="h-4 w-4 text-[#F1641E]" />
              <span>
                {p.quickLaunchLabel}:{' '}
                <strong className="font-mono tabular-nums">
                  {assistantDay}/365
                </strong>
                {assistantCompletedDays !== undefined && (
                  <span className="ml-1.5 text-neutral-500 dark:text-neutral-400 tabular-nums">
                    ({assistantCompletedDays})
                  </span>
                )}
              </span>
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {cards.map((card, idx) => (
            <button
              key={card.view}
              type="button"
              onClick={() => onSelectView(card.view)}
              style={{ animationDelay: `${idx * 70}ms` }}
              className="animate-card-enter group relative flex flex-col justify-between overflow-hidden rounded-xl border border-neutral-200 bg-white p-4 text-left transition-all duration-200 hover:-translate-y-1 hover:border-[#F1641E] hover:shadow-lg dark:border-white/10 dark:bg-[#151518] dark:hover:border-[#F1641E] dark:hover:bg-[#1B1B20]"
            >
              {/* Animated Live Info Visual inside each card */}
              <div className="mb-3.5 w-full">
                <EtsyDashboardCardVisual view={card.view} locale={locale} />
              </div>

              {/* Card Header & Subtitle */}
              <div className="flex items-start justify-between gap-3">
                <div className="flex min-w-0 items-center gap-3">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-neutral-200/80 bg-[#FFF5F0] dark:border-white/10 dark:bg-[#F1641E]/12">
                    {card.icon}
                  </span>
                  <div className="min-w-0">
                    <h3 className="truncate font-display text-sm font-bold text-[#212121] transition-colors group-hover:text-[#F1641E] dark:text-white">
                      {card.title}
                    </h3>
                    <p className="mt-0.5 truncate text-xs text-neutral-500 transition-colors group-hover:text-neutral-700 dark:text-neutral-400 dark:group-hover:text-neutral-200">
                      {card.subtitle}
                    </p>
                  </div>
                </div>

                <span className="mt-1 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-neutral-400 transition-all duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:bg-[#F1641E]/10 group-hover:text-[#F1641E]">
                  <ArrowUpRight className="h-4 w-4" />
                </span>
              </div>

              <span
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-0 bottom-0 h-0.5 origin-left scale-x-0 bg-gradient-to-r from-[#F1641E] to-[#FF8A4C] transition-transform duration-300 ease-out group-hover:scale-x-100"
              />
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
