import { Link } from '@/i18n/navigation';
import { getTranslations } from 'next-intl/server';
import { getSubdomainUrl } from '@/lib/config/domains';
import { getSessionProfile } from '@/lib/auth/guards';
import { LanguageSwitcher } from '@/components/LanguageSwitcher';
import { SignOutButton } from '@/components/SignOutButton';

export async function MarketingHeader() {
  const t = await getTranslations('nav');
  const session = await getSessionProfile();

  return (
    <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/90 backdrop-blur dark:border-slate-800 dark:bg-slate-900/90">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
        <Link
          href="/"
          className="flex items-center gap-2.5 font-bold tracking-tight text-slate-900 dark:text-white"
        >
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-600 text-sm font-extrabold text-white">
            P
          </span>
          <span className="hidden sm:inline">Podsy Pro</span>
        </Link>

        <nav className="hidden items-center gap-5 text-sm font-medium text-slate-600 dark:text-slate-300 md:flex">
          <Link href="/pricing" className="hover:text-indigo-600 dark:hover:text-indigo-400">
            {t('pricing')}
          </Link>
          <a href={getSubdomainUrl('academy')} className="hover:text-indigo-600 dark:hover:text-indigo-400">
            {t('academy')}
          </a>
          <a href={getSubdomainUrl('tools')} className="hover:text-indigo-600 dark:hover:text-indigo-400">
            {t('tools')}
          </a>
          <a href={getSubdomainUrl('community')} className="hover:text-indigo-600 dark:hover:text-indigo-400">
            {t('community')}
          </a>
          <a href={getSubdomainUrl('templates')} className="hover:text-indigo-600 dark:hover:text-indigo-400">
            {t('templates')}
          </a>
          {session?.profile.role === 'admin' && (
            <a
              href={getSubdomainUrl('admin')}
              className="font-semibold text-rose-600 hover:text-rose-700 dark:text-rose-400"
            >
              {t('admin')}
            </a>
          )}
        </nav>

        <div className="flex items-center gap-2.5">
          <LanguageSwitcher />
          {session ? (
            <>
              <Link
                href="/account"
                className="rounded-lg bg-slate-100 px-3 py-1.5 text-xs font-semibold text-slate-800 transition hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-100 dark:hover:bg-slate-700"
              >
                {t('account')}
              </Link>
              <SignOutButton label={t('logout')} />
            </>
          ) : (
            <>
              <Link
                href="/login"
                className="rounded-lg px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800"
              >
                {t('login')}
              </Link>
              <Link
                href="/register"
                className="rounded-lg bg-indigo-600 px-3.5 py-1.5 text-xs font-semibold text-white transition hover:bg-indigo-700"
              >
                {t('register')}
              </Link>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
