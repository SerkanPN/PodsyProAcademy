import Link from 'next/link';
import { getSubdomainUrl } from '@/lib/config/domains';
import { SignOutButton } from '@/components/SignOutButton';
import type { Profile } from '@/lib/types';

interface AppHeaderProps {
  active?: 'academy' | 'tools' | 'community' | 'templates' | 'partners' | 'admin';
  profile: Profile | null;
}

const navItems = [
  { key: 'academy', label: 'Academy', sub: 'academy' as const },
  { key: 'tools', label: 'Tools', sub: 'tools' as const },
  { key: 'community', label: 'Community', sub: 'community' as const },
  { key: 'templates', label: 'Templates', sub: 'templates' as const },
  { key: 'partners', label: 'Partners', sub: 'partners' as const },
];

export function AppHeader({ active, profile }: AppHeaderProps) {
  return (
    <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/90 backdrop-blur dark:border-slate-800 dark:bg-slate-900/90">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6">
        <div className="flex items-center gap-6">
          <a
            href={getSubdomainUrl('root', '/')}
            className="flex items-center gap-2.5 font-bold tracking-tight text-slate-900 dark:text-white"
          >
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-600 text-sm font-extrabold text-white">
              P
            </span>
            <span>PodsyPro</span>
          </a>

          <nav className="hidden items-center gap-1 md:flex">
            {navItems.map((item) => (
              <a
                key={item.key}
                href={getSubdomainUrl(item.sub, '/')}
                className={`rounded-lg px-3 py-1.5 text-sm font-medium transition ${
                  active === item.key
                    ? 'bg-indigo-50 text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white'
                }`}
              >
                {item.label}
              </a>
            ))}
            {profile?.role === 'admin' && (
              <a
                href={getSubdomainUrl('admin', '/')}
                className={`rounded-lg px-3 py-1.5 text-sm font-semibold transition ${
                  active === 'admin'
                    ? 'bg-rose-50 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300'
                    : 'text-rose-600 hover:bg-rose-50 dark:text-rose-400 dark:hover:bg-rose-950/40'
                }`}
              >
                Admin
              </a>
            )}
          </nav>
        </div>

        <div className="flex items-center gap-3">
          {profile ? (
            <>
              <a
                href={getSubdomainUrl('root', '/account')}
                className="hidden items-center gap-2 rounded-lg bg-slate-100 px-3 py-1.5 text-xs font-medium text-slate-700 dark:bg-slate-800 dark:text-slate-200 sm:flex"
              >
                <span>{profile.full_name || profile.email}</span>
                <span className="rounded bg-indigo-600 px-1.5 py-0.5 text-[10px] font-bold uppercase text-white">
                  {profile.role}
                </span>
              </a>
              <SignOutButton />
            </>
          ) : (
            <Link
              href={getSubdomainUrl('root', '/login')}
              className="rounded-lg bg-indigo-600 px-3.5 py-1.5 text-xs font-semibold text-white transition hover:bg-indigo-700"
            >
              Sign In
            </Link>
          )}
        </div>
      </div>
    </header>
  );
}
