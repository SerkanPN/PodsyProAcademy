import { Link } from '@/i18n/navigation';
import { getTranslations } from 'next-intl/server';
import { getSessionProfile } from '@/lib/auth/guards';
import { LanguageSwitcher } from '@/components/LanguageSwitcher';
import { SignOutButton } from '@/components/SignOutButton';

export async function MarketingHeader() {
  const t = await getTranslations('nav');
  const session = await getSessionProfile();

  return (
    <header className="sticky top-0 z-30 border-b border-stone-200/90 bg-[#F7F6F2]/95 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-6 px-4 sm:px-6">
        <Link
          href="/"
          className="font-display text-lg font-bold tracking-tight text-stone-950 whitespace-nowrap shrink-0"
        >
          Podsy Pro
        </Link>

        <div className="flex items-center gap-3 sm:gap-5 shrink-0">
          <LanguageSwitcher />
          {session ? (
            <>
              <Link
                href="/account"
                className="bg-stone-950 px-4 py-2 text-xs font-semibold text-stone-50 transition-colors duration-150 hover:bg-stone-800 whitespace-nowrap shrink-0"
              >
                {t('account')}
              </Link>
              <SignOutButton label={t('logout')} />
            </>
          ) : (
            <>
              <Link
                href="/login"
                className="text-xs font-semibold text-stone-700 underline-offset-4 transition-colors duration-150 hover:text-stone-950 hover:underline whitespace-nowrap shrink-0"
              >
                {t('login')}
              </Link>
              <Link
                href="/pricing"
                className="bg-stone-950 px-4 py-2 text-xs font-semibold text-stone-50 transition-colors duration-150 hover:bg-amber-700 whitespace-nowrap shrink-0"
              >
                {t('pricing')}
              </Link>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
