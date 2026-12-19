'use client';

import { usePathname, useRouter } from '@/i18n/navigation';
import { useLocale } from 'next-intl';

const LOCALES = [
  { code: 'en', label: 'EN' },
  { code: 'tr', label: 'TR' },
  { code: 'id', label: 'ID' },
] as const;

export function LanguageSwitcher() {
  const locale = useLocale();
  const pathname = usePathname();
  const router = useRouter();

  function switchTo(nextLocale: 'en' | 'tr' | 'id') {
    router.replace(pathname, { locale: nextLocale });
  }

  return (
    <div className="inline-flex rounded-lg border border-slate-200 bg-slate-100 p-0.5 text-xs font-semibold dark:border-slate-700 dark:bg-slate-800">
      {LOCALES.map((item) => (
        <button
          key={item.code}
          onClick={() => switchTo(item.code)}
          className={`rounded-md px-2 py-1 transition ${
            locale === item.code
              ? 'bg-white text-indigo-600 shadow-sm dark:bg-slate-700 dark:text-white'
              : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
          }`}
        >
          {item.label}
        </button>
      ))}
    </div>
  );
}
