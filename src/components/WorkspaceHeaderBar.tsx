'use client';

import Link from 'next/link';
import { BrandLogo } from '@/components/BrandLogo';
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

/**
 * Minimal top utility bar with ZERO horizontal workspace navigation links.
 * All workspace module links live strictly in the left sidebar (WorkspaceShell / EtsySidebar / AdminShellClient).
 */
export function WorkspaceHeaderBar({
  active,
  profile,
  locale,
  urls,
  switcherMode = 'app',
}: WorkspaceHeaderBarProps) {
  const activeLocale = locale ?? normalizeLocale(profile?.preferred_locale);
  const adminBadgeLabel = t3(activeLocale, 'ADMIN', 'YÖNETİCİ', 'ADMIN');
  const signOutLabel = t3(activeLocale, 'Sign Out', 'Çıkış Yap', 'Keluar');
  const signInLabel = t3(activeLocale, 'Sign In', 'Giriş Yap', 'Masuk');

  return (
    <header className="sticky top-0 z-40 border-b border-neutral-200/80 bg-white/90 backdrop-blur-xl dark:border-white/10 dark:bg-[#0E0E10]/90">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-3 px-4 sm:px-6">
        <a
          href={urls.home}
          aria-label="Podsy Pro"
          className="inline-flex shrink-0 items-center whitespace-nowrap transition-opacity hover:opacity-90"
        >
          <BrandLogo mode="auto" size="md" />
        </a>

        <div className="flex shrink-0 items-center gap-2 sm:gap-2.5">
          <LanguageSwitcher currentLocale={activeLocale} mode={switcherMode} />
          <ThemeToggle />
          {profile ? (
            <>
              <a
                href={urls.dashboard}
                className="hidden shrink-0 items-center gap-2 whitespace-nowrap rounded-lg border border-neutral-200 bg-[#F5F5F5] px-2.5 py-1.5 text-xs font-medium text-[#212121] transition hover:border-neutral-300 dark:border-white/10 dark:bg-white/[0.06] dark:text-neutral-200 sm:flex"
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
              className="shrink-0 whitespace-nowrap rounded-lg bg-[#F1641E] px-3.5 py-1.5 text-xs font-semibold text-white transition hover:bg-[#D95314]"
            >
              {signInLabel}
            </Link>
          )}
        </div>
      </div>
    </header>
  );
}
