import { Link } from '@/i18n/navigation';
import { getLocale, getTranslations } from 'next-intl/server';
import { Layers } from 'lucide-react';
import { getSessionProfile } from '@/lib/auth/guards';
import { getSubdomainUrl } from '@/lib/config/domains';
import { normalizeLocale } from '@/lib/i18n/locale';
import { LanguageSwitcher } from '@/components/LanguageSwitcher';
import { LocaleHeaderShell } from '@/components/LocaleHeaderShell';
import { SignOutButton } from '@/components/SignOutButton';
import { ThemeToggle } from '@/components/ThemeToggle';
import type { WorkspaceNavUrls } from '@/components/WorkspaceHeaderBar';

export async function MarketingHeader() {
  const t = await getTranslations('nav');
  const activeLocale = normalizeLocale(await getLocale());
  const session = await getSessionProfile();
  const prefix = activeLocale === 'en' ? '' : `/${activeLocale}`;

  const workspaceUrls: WorkspaceNavUrls = {
    home: getSubdomainUrl('root', prefix || '/'),
    dashboard: getSubdomainUrl('root', `${prefix}/account`),
    etsy: getSubdomainUrl('root', `${prefix}/etsy`),
    assistant: getSubdomainUrl('root', `${prefix}/assistant`),
    leaderboard: getSubdomainUrl('root', `${prefix}/leaderboard`),
    academy: getSubdomainUrl('academy', '/'),
    tools: getSubdomainUrl('tools', '/'),
    community: getSubdomainUrl('community', '/'),
    templates: getSubdomainUrl('templates', '/'),
    partners: getSubdomainUrl('partners', '/'),
    login: getSubdomainUrl('root', `${prefix}/login`),
  };

  const marketingBar = (
    <header className="sticky top-0 z-40 border-b border-neutral-200/80 bg-white/85 backdrop-blur-xl dark:border-white/10 dark:bg-[#0E0E10]/85">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        <Link
          href="/"
          className="inline-flex items-center gap-2.5 whitespace-nowrap shrink-0 group"
        >
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#F1641E] text-white shadow-[0_2px_10px_rgba(241,100,30,0.35)] transition-transform duration-150 group-hover:scale-105">
            <Layers className="h-4 w-4" strokeWidth={2.25} />
          </span>
          <span className="font-display text-[17px] font-bold tracking-tight text-[#212121] dark:text-white">
            Podsy <span className="text-[#F1641E]">Pro</span>
          </span>
        </Link>

        <div className="flex items-center gap-2 sm:gap-3 shrink-0">
          <Link
            href="/affiliate"
            className="rounded-lg px-3 py-2 text-xs font-semibold text-[#212121] transition hover:bg-[#F5F5F5] dark:text-neutral-200 dark:hover:bg-white/10 whitespace-nowrap shrink-0"
          >
            {t('affiliate')}
          </Link>
          <Link
            href="/blog"
            className="rounded-lg px-3 py-2 text-xs font-semibold text-[#212121] transition hover:bg-[#F5F5F5] dark:text-neutral-200 dark:hover:bg-white/10 whitespace-nowrap shrink-0"
          >
            Blog
          </Link>
          <LanguageSwitcher currentLocale={activeLocale} mode="marketing" />
          <ThemeToggle />
          {session ? (
            <>
              <Link
                href="/account"
                className="rounded-lg bg-[#212121] px-4 py-2 text-xs font-semibold text-white transition hover:bg-neutral-800 dark:bg-white dark:text-[#111113] dark:hover:bg-neutral-200 whitespace-nowrap shrink-0"
              >
                {t('account')}
              </Link>
              <SignOutButton label={t('logout')} />
            </>
          ) : (
            <>
              <Link
                href="/login"
                className="rounded-lg px-3.5 py-2 text-xs font-semibold text-[#212121] transition hover:bg-[#F5F5F5] dark:text-neutral-200 dark:hover:bg-white/10 whitespace-nowrap shrink-0"
              >
                {t('login')}
              </Link>
              <a
                href={getSubdomainUrl('join')}
                className="rounded-lg bg-[#F1641E] px-4 py-2 text-xs font-semibold text-white shadow-[0_2px_10px_rgba(241,100,30,0.28)] transition hover:bg-[#D95314] whitespace-nowrap shrink-0"
              >
                {t('pricing')}
              </a>
            </>
          )}
        </div>
      </div>
    </header>
  );

  return (
    <LocaleHeaderShell
      profile={session?.profile || null}
      locale={activeLocale}
      workspaceUrls={workspaceUrls}
      marketingHeader={marketingBar}
    />
  );
}
