import Link from 'next/link';
import { getSubdomainUrl } from '@/lib/config/domains';
import { normalizeLocale, t3 } from '@/lib/i18n/locale';
import { LanguageSwitcher } from '@/components/LanguageSwitcher';
import { SignOutButton } from '@/components/SignOutButton';
import { ThemeToggle } from '@/components/ThemeToggle';
import type { AppLocale, Profile } from '@/lib/types';

interface AppHeaderProps {
  active?: 'academy' | 'tools' | 'community' | 'templates' | 'partners' | 'admin';
  profile: Profile | null;
  locale?: AppLocale;
}

const NAV_ITEMS_BY_LOCALE: Record<
  AppLocale,
  Array<{
    key: 'academy' | 'tools' | 'community' | 'templates' | 'partners';
    label: string;
    sub: 'academy' | 'tools' | 'community' | 'templates' | 'partners';
  }>
> = {
  en: [
    { key: 'academy', label: 'Academy', sub: 'academy' },
    { key: 'tools', label: 'Tools', sub: 'tools' },
    { key: 'community', label: 'Community', sub: 'community' },
    { key: 'templates', label: 'Templates', sub: 'templates' },
    { key: 'partners', label: 'Partners', sub: 'partners' },
  ],
  tr: [
    { key: 'academy', label: 'Akademi', sub: 'academy' },
    { key: 'tools', label: 'Araçlar', sub: 'tools' },
    { key: 'community', label: 'Topluluk', sub: 'community' },
    { key: 'templates', label: 'Şablonlar', sub: 'templates' },
    { key: 'partners', label: 'Ortaklar', sub: 'partners' },
  ],
  id: [
    { key: 'academy', label: 'Akademi', sub: 'academy' },
    { key: 'tools', label: 'Alat', sub: 'tools' },
    { key: 'community', label: 'Komunitas', sub: 'community' },
    { key: 'templates', label: 'Template', sub: 'templates' },
    { key: 'partners', label: 'Mitra', sub: 'partners' },
  ],
};

export function AppHeader({ active, profile, locale }: AppHeaderProps) {
  const activeLocale = locale ?? normalizeLocale(profile?.preferred_locale);
  const navItems = NAV_ITEMS_BY_LOCALE[activeLocale];
  const adminBadgeLabel = t3(activeLocale, 'ADMIN', 'YÖNETİCİ', 'ADMIN');
  const signOutLabel = t3(activeLocale, 'Sign Out', 'Çıkış Yap', 'Keluar');
  const signInLabel = t3(activeLocale, 'Sign In', 'Giriş Yap', 'Masuk');

  return (
    <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/90 backdrop-blur dark:border-white/10 dark:bg-[#0E0E10]/90">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6">
        <div className="flex items-center gap-6">
          <a
            href={getSubdomainUrl('root', '/')}
            className="flex items-center gap-2.5 font-bold tracking-tight text-slate-900 dark:text-white"
          >
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#F1641E] text-sm font-extrabold text-white">
              P
            </span>
            <span>Podsy Pro</span>
          </a>

          <nav className="hidden items-center gap-1 md:flex">
            {navItems.map((item) => (
              <a
                key={item.key}
                href={getSubdomainUrl(item.sub, '/')}
                className={`rounded-lg px-3 py-1.5 text-sm font-medium transition ${
                  active === item.key
                    ? 'bg-[#FFF1EB] text-[#C94B0F] dark:bg-[#F1641E]/15 dark:text-[#FF9B6B]'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-neutral-300 dark:hover:bg-white/10 dark:hover:text-white'
                }`}
              >
                {item.label}
              </a>
            ))}
          </nav>
        </div>

        <div className="flex items-center gap-2.5 sm:gap-3">
          <LanguageSwitcher currentLocale={activeLocale} mode="app" />
          <ThemeToggle />
          {profile ? (
            <>
              <a
                href={getSubdomainUrl('root', '/account')}
                className="hidden items-center gap-2 rounded-lg bg-slate-100 px-3 py-1.5 text-xs font-medium text-slate-700 dark:bg-slate-800 dark:text-slate-200 sm:flex"
              >
                <span>{profile.full_name || profile.email}</span>
                <span className="rounded bg-indigo-600 px-1.5 py-0.5 text-[10px] font-bold uppercase text-white">
                  {active === 'admin' && profile.role === 'admin' ? adminBadgeLabel : profile.role}
                </span>
              </a>
              <SignOutButton label={signOutLabel} />
            </>
          ) : (
            <Link
              href={getSubdomainUrl('root', '/login')}
              className="rounded-lg bg-indigo-600 px-3.5 py-1.5 text-xs font-semibold text-white transition hover:bg-indigo-700"
            >
              {signInLabel}
            </Link>
          )}
        </div>
      </div>
    </header>
  );
}
