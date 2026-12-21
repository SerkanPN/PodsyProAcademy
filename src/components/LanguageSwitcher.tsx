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
    <div
      className="inline-flex items-center rounded-lg border border-neutral-200 bg-[#F5F5F5] p-0.5 text-[11px] font-semibold dark:border-white/10 dark:bg-white/[0.06]"
      role="group"
      aria-label="Language"
    >
      {LOCALES.map((item) => (
        <button
          key={item.code}
          type="button"
          onClick={() => switchTo(item.code)}
          className={`whitespace-nowrap rounded-md px-2.5 py-1 transition-all duration-150 ${
            locale === item.code
              ? 'bg-white text-[#212121] shadow-sm dark:bg-[#F1641E] dark:text-white'
              : 'text-neutral-500 hover:text-[#212121] dark:text-neutral-400 dark:hover:text-white'
          }`}
        >
          {item.label}
        </button>
      ))}
    </div>
  );
}
