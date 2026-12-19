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
      className="inline-flex items-center border border-stone-300 bg-stone-100/80 p-0.5 text-[11px] font-semibold"
      role="group"
      aria-label="Language"
    >
      {LOCALES.map((item) => (
        <button
          key={item.code}
          type="button"
          onClick={() => switchTo(item.code)}
          className={`whitespace-nowrap px-2 py-1 transition-colors duration-150 ${
            locale === item.code
              ? 'bg-stone-950 text-stone-50'
              : 'text-stone-600 hover:text-stone-950'
          }`}
        >
          {item.label}
        </button>
      ))}
    </div>
  );
}
