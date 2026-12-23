'use client';

import Link from 'next/link';
import { CalendarCheck2, Layers, Store, Trophy } from 'lucide-react';
import { normalizeLocale, t3 } from '@/lib/i18n/locale';
import { LanguageSwitcher } from '@/components/LanguageSwitcher';
import { SignOutButton } from '@/components/SignOutButton';
import { ThemeToggle } from '@/components/ThemeToggle';
import type { AppLocale, Profile } from '@/lib/types';

export type WorkspaceNavKey =
  | 'dashboard'
  | 'etsy'
  | 'assistant'
  | 'leaderboard'
  | 'academy'
  | 'tools'
  | 'community'
  | 'templates'
  | 'partners'
  | 'admin';

export interface WorkspaceNavUrls {
  home: string;
  dashboard: string;
  etsy: string;
  assistant: string;
  leaderboard: string;
  academy: string;
  tools: string;
  community: string;
  templates: string;
  partners: string;
  login: string;
}

interface WorkspaceHeaderBarProps {
  active?: WorkspaceNavKey;
  profile: Profile | null;
  locale?: AppLocale;
  urls: WorkspaceNavUrls;
  switcherMode?: 'app' | 'marketing';
}

const NAV_LABELS: Record<
  AppLocale,
  Array<{
    key: Exclude<WorkspaceNavKey, 'admin'>;
    label: string;
  }>
> = {
  en: [
    { key: 'dashboard', label: 'Dashboard' },
    { key: 'etsy', label: 'Etsy Suite' },
    { key: 'assistant', label: '365-Day' },
    { key: 'leaderboard', label: 'Leaderboard' },
    { key: 'academy', label: 'Academy' },
    { key: 'tools', label: 'Tools' },
    { key: 'community', label: 'Community' },
    { key: 'templates', label: 'Templates' },
    { key: 'partners', label: 'Partners' },
  ],
  tr: [
    { key: 'dashboard', label: 'Panel' },
    { key: 'etsy', label: 'Etsy Sistemi' },
    { key: 'assistant', label: '365 Gün' },
    { key: 'leaderboard', label: 'Sıralama' },
    { key: 'academy', label: 'Akademi' },
    { key: 'tools', label: 'Araçlar' },
    { key: 'community', label: 'Topluluk' },
    { key: 'templates', label: 'Şablonlar' },
    { key: 'partners', label: 'Ortaklar' },
  ],
  id: [
    { key: 'dashboard', label: 'Dasbor' },
    { key: 'etsy', label: 'Sistem Etsy' },
    { key: 'assistant', label: '365 Hari' },
    { key: 'leaderboard', label: 'Peringkat' },
    { key: 'academy', label: 'Akademi' },
    { key: 'tools', label: 'Alat' },
    { key: 'community', label: 'Komunitas' },
    { key: 'templates', label: 'Template' },
    { key: 'partners', label: 'Mitra' },
  ],
};

export function WorkspaceHeaderBar({
  active,
  profile,
  locale,
  urls,
  switcherMode = 'app',
}: WorkspaceHeaderBarProps) {
  const activeLocale = locale ?? normalizeLocale(profile?.preferred_locale);
  const navItems = NAV_LABELS[activeLocale];
  const adminBadgeLabel = t3(activeLocale, 'ADMIN', 'YÖNETİCİ', 'ADMIN');
  const signOutLabel = t3(activeLocale, 'Sign Out', 'Çıkış Yap', 'Keluar');
  const signInLabel = t3(activeLocale, 'Sign In', 'Giriş Yap', 'Masuk');

  const hrefMap: Record<Exclude<WorkspaceNavKey, 'admin'>, string> = {
    dashboard: urls.dashboard,
    etsy: urls.etsy,
    assistant: urls.assistant,
    leaderboard: urls.leaderboard,
    academy: urls.academy,
    tools: urls.tools,
    community: urls.community,
    templates: urls.templates,
    partners: urls.partners,
  };

  return (
    <header className="sticky top-0 z-40 border-b border-neutral-200/80 bg-white/90 backdrop-blur-xl dark:border-white/10 dark:bg-[#0E0E10]/90">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-3 px-4 sm:px-6">
        <div className="flex min-w-0 items-center gap-3 lg:gap-5">
          <a
            href={urls.home}
            className="inline-flex shrink-0 items-center gap-2 whitespace-nowrap group"
          >
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#F1641E] text-white shadow-[0_2px_10px_rgba(241,100,30,0.3)]">
              <Layers className="h-4 w-4" strokeWidth={2.25} />
            </span>
            <span className="font-display text-[17px] font-bold tracking-tight text-[#212121] dark:text-white">
              Podsy <span className="text-[#F1641E]">Pro</span>
            </span>
          </a>

          <nav
            aria-label="Workspace navigation"
            className="hidden items-center gap-0.5 lg:flex"
          >
            {navItems.map((item) => {
              const isActive = active === item.key;
              return (
                <a
                  key={item.key}
                  href={hrefMap[item.key]}
                  aria-current={isActive ? 'page' : undefined}
                  className={`inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg px-2.5 py-1.5 text-[13px] font-semibold transition ${
                    isActive
                      ? 'bg-[#FFF1EB] text-[#C94B0F] dark:bg-[#F1641E]/15 dark:text-[#FF9B6B]'
                      : 'text-neutral-600 hover:bg-neutral-100 hover:text-[#212121] dark:text-neutral-300 dark:hover:bg-white/10 dark:hover:text-white'
                  }`}
                >
                  {item.key === 'etsy' && (
                    <Store className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  )}
                  {item.key === 'assistant' && (
                    <CalendarCheck2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  )}
                  {item.key === 'leaderboard' && (
                    <Trophy className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  )}
                  <span>{item.label}</span>
                </a>
              );
            })}
          </nav>
        </div>

        <div className="flex shrink-0 items-center gap-2 sm:gap-2.5">
          <LanguageSwitcher currentLocale={activeLocale} mode={switcherMode} />
          <ThemeToggle />
          {profile ? (
            <>
              <a
                href={urls.dashboard}
                className="hidden items-center gap-2 rounded-lg border border-neutral-200 bg-[#F5F5F5] px-2.5 py-1.5 text-xs font-medium text-[#212121] transition hover:border-neutral-300 dark:border-white/10 dark:bg-white/[0.06] dark:text-neutral-200 sm:flex whitespace-nowrap shrink-0"
              >
                <span className="max-w-[130px] truncate">
                  {profile.full_name || profile.email}
                </span>
                <span className="rounded bg-indigo-600 px-1.5 py-0.5 font-mono text-[10px] font-bold uppercase text-white">
                  {active === 'admin' && profile.role === 'admin'
                    ? adminBadgeLabel
                    : profile.role}
                </span>
              </a>
              <SignOutButton label={signOutLabel} />
            </>
          ) : (
            <Link
              href={urls.login}
              className="rounded-lg bg-[#F1641E] px-3.5 py-1.5 text-xs font-semibold text-white transition hover:bg-[#D95314] whitespace-nowrap shrink-0"
            >
              {signInLabel}
            </Link>
          )}
        </div>
      </div>

      {/* Persistent scrollable workspace tab strip for tablet & mobile */}
      <nav
        aria-label="Mobile workspace navigation"
        className="flex items-center gap-1 overflow-x-auto border-t border-neutral-200/70 px-4 py-1.5 dark:border-white/10 lg:hidden"
      >
        {navItems.map((item) => {
          const isActive = active === item.key;
          return (
            <a
              key={item.key}
              href={hrefMap[item.key]}
              aria-current={isActive ? 'page' : undefined}
              className={`inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg px-2.5 py-1 text-xs font-semibold transition ${
                isActive
                  ? 'bg-[#FFF1EB] text-[#C94B0F] dark:bg-[#F1641E]/15 dark:text-[#FF9B6B]'
                  : 'text-neutral-600 hover:bg-neutral-100 hover:text-[#212121] dark:text-neutral-300 dark:hover:bg-white/10 dark:hover:text-white'
              }`}
            >
              {item.key === 'etsy' && (
                <Store className="h-3 w-3 shrink-0" aria-hidden="true" />
              )}
              {item.key === 'assistant' && (
                <CalendarCheck2 className="h-3 w-3 shrink-0" aria-hidden="true" />
              )}
              {item.key === 'leaderboard' && (
                <Trophy className="h-3 w-3 shrink-0" aria-hidden="true" />
              )}
              <span>{item.label}</span>
            </a>
          );
        })}
      </nav>
    </header>
  );
}
