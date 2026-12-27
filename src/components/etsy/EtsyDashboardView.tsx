'use client';

import {
  Activity,
  CalendarCheck2,
  CheckCircle2,
  Cpu,
  Image as ImageIcon,
  Key,
  Layers,
  List,
  Palette,
  Rocket,
  ShoppingBag,
  Sparkles,
  Store,
  TrendingUp,
} from 'lucide-react';
import { ETSY_COPY, type EtsyCopyLocale } from '@/components/etsy/etsy-copy';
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
        <TrendingUp className="mb-4 h-11 w-11 text-neutral-500 transition-colors group-hover:text-[#F1641E] dark:text-neutral-300" />
      ),
    },
    {
      view: 'keyword-analysis',
      title: c.cards.keyword.title,
      subtitle: c.cards.keyword.subtitle,
      icon: (
        <Key className="mb-4 h-11 w-11 text-neutral-500 transition-colors group-hover:text-[#F1641E] dark:text-neutral-300" />
      ),
    },
    {
      view: 'listing-analysis',
      title: c.cards.listing.title,
      subtitle: c.cards.listing.subtitle,
      icon: (
        <List className="mb-4 h-11 w-11 text-neutral-500 transition-colors group-hover:text-[#F1641E] dark:text-neutral-300" />
      ),
    },
    {
      view: 'shop-analysis',
      title: c.cards.shop.title,
      subtitle: c.cards.shop.subtitle,
      icon: (
        <Store className="mb-4 h-11 w-11 text-neutral-500 transition-colors group-hover:text-[#F1641E] dark:text-neutral-300" />
      ),
    },
    {
      view: 'my-shop',
      title: c.cards.myShop.title,
      subtitle: c.cards.myShop.subtitle,
      icon: (
        <ShoppingBag className="mb-4 h-11 w-11 text-neutral-500 transition-colors group-hover:text-[#F1641E] dark:text-neutral-300" />
      ),
    },
    {
      view: 'tools-studio',
      title: c.cards.creation.title,
      subtitle: c.cards.creation.subtitle,
      icon: (
        <Palette className="mb-4 h-11 w-11 text-neutral-500 transition-colors group-hover:text-[#F1641E] dark:text-neutral-300" />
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

  return (
    <div className="flex w-full flex-col space-y-8 pb-10">
      {/* Signature app.podsy.pro Split Hero Banner */}
      <div className="group flex min-h-[300px] flex-col overflow-hidden rounded-xl bg-[#F1641E] md:flex-row">
        <div className="relative z-10 flex flex-1 flex-col items-center justify-center bg-[#F1641E] p-8 text-center md:p-12">
          <div className="mb-5 inline-flex items-center gap-3">
            <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#212121] text-white shadow-md">
              <Layers className="h-6 w-6" strokeWidth={2.25} />
            </span>
            <span className="font-display text-3xl font-extrabold tracking-tight text-white">
              Podsy Pro
            </span>
          </div>
          <p className="mx-auto mb-7 max-w-md text-lg font-medium text-white/95 md:text-xl">
            {c.heroSubtitle}
          </p>
          <button
            type="button"
            onClick={() => onSelectView('keyword-analysis')}
            className="rounded-full bg-[#212121] px-7 py-3 text-sm font-bold text-white shadow-md transition hover:-translate-y-0.5 hover:bg-neutral-800"
          >
            {c.exploreSystem}
          </button>
        </div>

        <div className="flex flex-1 flex-col sm:flex-row">
          <button
            type="button"
            onClick={() => onSelectView('listing-analysis')}
            className="relative flex flex-1 flex-col justify-end overflow-hidden bg-[#212121] p-7 text-left transition-colors hover:bg-[#2A2A2D] dark:bg-[#151518] dark:hover:bg-[#1C1C20]"
          >
            <Cpu className="pointer-events-none absolute -top-8 -right-8 h-44 w-44 text-white/[0.06]" />
            <h3 className="relative z-10 mb-2 font-display text-2xl font-bold text-white">
              {c.smartAnalysisTitle}
            </h3>
            <p className="relative z-10 text-sm text-neutral-300">
              {c.smartAnalysisDesc}
            </p>
          </button>

          <button
            type="button"
            onClick={() => onSelectView('trend-analysis')}
            className="relative flex flex-1 flex-col justify-end overflow-hidden bg-[#2D2D30] p-7 text-left transition-colors hover:bg-[#36363A] dark:bg-[#1B1B20] dark:hover:bg-[#222228]"
          >
            <Activity className="pointer-events-none absolute -top-8 -right-8 h-44 w-44 text-white/[0.06]" />
            <h3 className="relative z-10 mb-2 font-display text-2xl font-bold text-white">
              {c.continuousTrackingTitle}
            </h3>
            <p className="relative z-10 text-sm text-neutral-300">
              {c.continuousTrackingDesc}
            </p>
          </button>
        </div>
      </div>

      {/* Connected 5-Step Product Creation & Auto-Publish Pipeline Strip */}
      <section className="rounded-xl border border-neutral-200 bg-white p-5 dark:border-white/10 dark:bg-[#151518]">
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
            return (
              <button
                key={step.key}
                type="button"
                onClick={() => onSelectView(target.view)}
                style={{ animationDelay: `${idx * 60}ms` }}
                className={`animate-card-enter group flex items-start gap-3 rounded-xl border p-3.5 text-left transition-all duration-200 hover:-translate-y-0.5 ${
                  target.done
                    ? 'border-emerald-300/80 bg-emerald-50/50 dark:border-emerald-500/30 dark:bg-emerald-500/10'
                    : 'border-neutral-200 bg-[#F5F5F5]/60 hover:border-[#F1641E] hover:bg-white dark:border-white/10 dark:bg-white/[0.03] dark:hover:border-[#F1641E]'
                }`}
              >
                <span
                  className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg transition-transform duration-200 group-hover:scale-110 ${
                    target.done
                      ? 'bg-emerald-600 text-white'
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
              </button>
            );
          })}
        </div>
      </section>

      {/* Explore Tools 6-Card Grid (Exact app.podsy.pro Home Grid) */}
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

        <div className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-6">
          {cards.map((card, idx) => (
            <button
              key={card.view}
              type="button"
              onClick={() => onSelectView(card.view)}
              style={{ animationDelay: `${idx * 65}ms` }}
              className="animate-card-enter group relative flex aspect-[3/4] flex-col overflow-hidden rounded-xl border border-neutral-200 bg-white text-center transition-all duration-200 hover:-translate-y-1 hover:border-[#F1641E] hover:shadow-lg dark:border-white/10 dark:bg-[#151518] dark:hover:border-[#F1641E]"
            >
              <div className="flex flex-1 flex-col items-center justify-center p-5">
                <div className="transition-transform duration-200 group-hover:-translate-y-1 group-hover:scale-110">
                  {card.icon}
                </div>
                <h3 className="mb-1 font-display text-sm font-bold text-[#212121] transition-colors group-hover:text-[#F1641E] dark:text-white">
                  {card.title}
                </h3>
                <p className="text-xs text-neutral-500 transition-opacity duration-200 group-hover:text-neutral-700 dark:text-neutral-400 dark:group-hover:text-neutral-200">
                  {card.subtitle}
                </p>
              </div>
              <span
                aria-hidden="true"
                className="h-0.5 w-full origin-left scale-x-0 bg-gradient-to-r from-[#F1641E] to-[#FF8A4C] transition-transform duration-300 ease-out group-hover:scale-x-100"
              />
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
