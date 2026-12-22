import Link from 'next/link';
import { getSubdomainUrl } from '@/lib/config/domains';
import { SignOutButton } from '@/components/SignOutButton';
import { ThemeToggle } from '@/components/ThemeToggle';
import type { Profile } from '@/lib/types';

interface AppHeaderProps {
  active?: 'academy' | 'tools' | 'community' | 'templates' | 'partners' | 'admin';
  profile: Profile | null;
}

const navItemsEn = [
  { key: 'academy', label: 'Academy', sub: 'academy' as const },
  { key: 'tools', label: 'Tools', sub: 'tools' as const },
  { key: 'community', label: 'Community', sub: 'community' as const },
  { key: 'templates', label: 'Templates', sub: 'templates' as const },
  { key: 'partners', label: 'Partners', sub: 'partners' as const },
];

const navItemsTr = [
  { key: 'academy', label: 'Akademi', sub: 'academy' as const },
  { key: 'tools', label: 'Araçlar', sub: 'tools' as const },
  { key: 'community', label: 'Topluluk', sub: 'community' as const },
  { key: 'templates', label: 'Şablonlar', sub: 'templates' as const },
  { key: 'partners', label: 'Ortaklar', sub: 'partners' as const },
];

export function AppHeader({ active, profile }: AppHeaderProps) {
  const isTr = profile?.preferred_locale === 'tr';
  const navItems = isTr ? navItemsTr : navItemsEn;
  const isAdmin = active === 'admin' && isTr;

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

        <div className="flex items-center gap-3">
          <ThemeToggle />
          {profile ? (
            <>
              <a
                href={getSubdomainUrl('root', '/account')}
                className="hidden items-center gap-2 rounded-lg bg-slate-100 px-3 py-1.5 text-xs font-medium text-slate-700 dark:bg-slate-800 dark:text-slate-200 sm:flex"
              >
                <span>{profile.full_name || profile.email}</span>
                <span className="rounded bg-indigo-600 px-1.5 py-0.5 text-[10px] font-bold uppercase text-white">
                  {isAdmin && profile.role === 'admin' ? 'YÖNETİCİ' : profile.role}
                </span>
              </a>
              <SignOutButton label={isTr ? 'Çıkış Yap' : 'Sign Out'} />
            </>
          ) : (
            <Link
              href={getSubdomainUrl('root', '/login')}
              className="rounded-lg bg-indigo-600 px-3.5 py-1.5 text-xs font-semibold text-white transition hover:bg-indigo-700"
            >
              {isTr ? 'Giriş Yap' : 'Sign In'}
            </Link>
          )}
        </div>
      </div>
    </header>
  );
}
