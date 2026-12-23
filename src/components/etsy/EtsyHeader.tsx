'use client';

import { useState } from 'react';
import { ArrowLeft, Heart, Layers, Menu, Search } from 'lucide-react';
import { LanguageSwitcher } from '@/components/LanguageSwitcher';
import { ThemeToggle } from '@/components/ThemeToggle';
import { ETSY_COPY, type EtsyCopyLocale } from '@/components/etsy/etsy-copy';
import type { EtsyViewKey } from '@/components/etsy/EtsyShellTypes';

interface EtsyHeaderProps {
  locale: EtsyCopyLocale;
  isConnected: boolean;
  etsyApiConfigured: boolean;
  favoritesCount: number;
  academyUrl: string;
  onOpenMobileMenu: () => void;
  onSubmitSearch: (query: string) => void;
  onNavigateView: (view: EtsyViewKey) => void;
}

export function EtsyHeader({
  locale,
  isConnected,
  etsyApiConfigured,
  favoritesCount,
  academyUrl,
  onOpenMobileMenu,
  onSubmitSearch,
  onNavigateView,
}: EtsyHeaderProps) {
  const c = ETSY_COPY[locale];
  const [query, setQuery] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const q = query.trim();
    if (!q) return;
    onSubmitSearch(q);
  };

  return (
    <header className="flex h-16 md:h-20 shrink-0 items-center justify-center border-b border-neutral-200 bg-white px-4 md:px-8 dark:border-white/10 dark:bg-[#111114]">
      <div className="flex w-full max-w-7xl items-center justify-between gap-3 md:gap-6">
        {/* Left: Mobile drawer trigger + Brand */}
        <div className="flex shrink-0 items-center gap-2.5">
          <button
            type="button"
            onClick={onOpenMobileMenu}
            aria-label="Open menu"
            className="rounded-lg border border-neutral-200 p-2 text-neutral-700 hover:bg-neutral-100 md:hidden dark:border-white/10 dark:text-neutral-200 dark:hover:bg-white/10"
          >
            <Menu className="h-4 w-4" />
          </button>

          <button
            type="button"
            onClick={() => onNavigateView('dashboard')}
            className="group inline-flex shrink-0 items-center gap-2.5 whitespace-nowrap"
          >
            <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#F1641E] text-white shadow-[0_2px_10px_rgba(241,100,30,0.3)] transition-transform group-hover:scale-105">
              <Layers className="h-4 w-4" strokeWidth={2.25} />
            </span>
            <span className="text-left leading-tight">
              <span className="block font-display text-[17px] font-bold tracking-tight text-[#212121] dark:text-white">
                Podsy <span className="text-[#F1641E]">Pro</span>
              </span>
              <span className="block text-[10px] font-semibold tracking-wider text-neutral-500 uppercase dark:text-neutral-400">
                {c.brandSub}
              </span>
            </span>
          </button>
        </div>

        {/* Center: Global Search Pill Bar (app.podsy.pro signature) */}
        <div className="hidden max-w-2xl flex-1 items-center md:flex">
          <form onSubmit={handleSubmit} className="relative flex-1">
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={c.header.searchPlaceholder}
              className="h-10 w-full rounded-full border border-neutral-200 bg-[#F5F5F5] pr-12 pl-4 text-sm text-[#212121] transition focus:border-[#F1641E] focus:bg-white focus:outline-none dark:border-white/10 dark:bg-white/[0.06] dark:text-white dark:focus:bg-[#1A1A1E]"
            />
            <button
              type="submit"
              aria-label="Search Etsy"
              className="absolute top-1 right-1 bottom-1 flex w-8 items-center justify-center rounded-full bg-[#F1641E] text-white transition hover:bg-[#D95314]"
            >
              <Search className="h-4 w-4" />
            </button>
          </form>
        </div>

        {/* Right: Controls, Shop Connect Status, Favorites */}
        <div className="flex shrink-0 items-center gap-2 sm:gap-3">
          <LanguageSwitcher currentLocale={locale} mode="marketing" />
          <ThemeToggle />

          {isConnected ? (
            <button
              type="button"
              onClick={() => onNavigateView('my-shop')}
              className="hidden rounded-full px-3 py-1.5 text-xs font-semibold text-emerald-600 transition hover:bg-emerald-50 sm:inline-flex dark:text-emerald-400 dark:hover:bg-emerald-500/10"
            >
              {c.header.connected}
            </button>
          ) : (
            <a
              href={`/api/etsy/auth?locale=${locale}`}
              className={`hidden rounded-full px-3.5 py-1.5 text-xs font-semibold transition sm:inline-flex ${
                etsyApiConfigured
                  ? 'bg-[#212121] text-white hover:bg-neutral-800 dark:bg-white dark:text-[#111113]'
                  : 'pointer-events-none bg-neutral-200 text-neutral-500 dark:bg-white/10 dark:text-neutral-500'
              }`}
            >
              {c.header.connectShop}
            </a>
          )}

          <button
            type="button"
            onClick={() => onNavigateView('my-favs')}
            title={c.sidebar.items.myFavs}
            className="relative inline-flex items-center gap-1 rounded-full p-2 text-neutral-600 transition hover:bg-neutral-100 hover:text-[#F1641E] dark:text-neutral-300 dark:hover:bg-white/10"
          >
            <Heart className="h-5 w-5" />
            {favoritesCount > 0 && (
              <span className="font-mono text-[11px] font-bold text-[#F1641E] tabular-nums">
                {favoritesCount}
              </span>
            )}
          </button>

          <a
            href={academyUrl}
            className="hidden items-center gap-1 rounded-full border border-neutral-200 px-3 py-1.5 text-xs font-semibold text-neutral-600 transition hover:bg-neutral-100 hover:text-[#212121] lg:inline-flex dark:border-white/10 dark:text-neutral-300 dark:hover:bg-white/10 dark:hover:text-white"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>{c.header.backAcademy}</span>
          </a>
        </div>
      </div>
    </header>
  );
}
