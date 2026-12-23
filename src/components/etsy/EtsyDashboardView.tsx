'use client';

import {
  Activity,
  Cpu,
  Key,
  Layers,
  List,
  PlusCircle,
  ShoppingBag,
  Store,
  TrendingUp,
} from 'lucide-react';
import { ETSY_COPY, type EtsyCopyLocale } from '@/components/etsy/etsy-copy';
import type { EtsyViewKey } from '@/components/etsy/EtsyShellTypes';

interface EtsyDashboardViewProps {
  locale: EtsyCopyLocale;
  onSelectView: (view: EtsyViewKey) => void;
}

export function EtsyDashboardView({ locale, onSelectView }: EtsyDashboardViewProps) {
  const c = ETSY_COPY[locale].dashboard;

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
      view: 'ai-mockup',
      title: c.cards.creation.title,
      subtitle: c.cards.creation.subtitle,
      icon: (
        <PlusCircle className="mb-4 h-11 w-11 text-neutral-500 transition-colors group-hover:text-[#F1641E] dark:text-neutral-300" />
      ),
    },
  ];

  return (
    <div className="flex w-full flex-col space-y-10 pb-10">
      {/* Signature app.podsy.pro Split Hero Banner */}
      <div className="group flex min-h-[320px] flex-col overflow-hidden rounded-xl bg-[#F1641E] md:flex-row">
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

      {/* Explore Tools 6-Card Grid (Exact app.podsy.pro Home Grid) */}
      <div className="space-y-5">
        <h2 className="font-display text-2xl font-bold text-[#212121] dark:text-white">
          {c.exploreTools}
        </h2>

        <div className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-6">
          {cards.map((card) => (
            <button
              key={card.view}
              type="button"
              onClick={() => onSelectView(card.view)}
              className="group relative flex aspect-[3/4] flex-col overflow-hidden rounded-xl border border-neutral-200 bg-white text-center transition-all hover:-translate-y-1 hover:border-[#F1641E] hover:shadow-lg dark:border-white/10 dark:bg-[#151518] dark:hover:border-[#F1641E]"
            >
              <div className="flex flex-1 flex-col items-center justify-center p-5">
                {card.icon}
                <h3 className="mb-1 font-display text-sm font-bold text-[#212121] transition-colors group-hover:text-[#F1641E] dark:text-white">
                  {card.title}
                </h3>
                <p className="text-xs text-neutral-500 dark:text-neutral-400">
                  {card.subtitle}
                </p>
              </div>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
