'use client';

import { useEffect, useRef, useState } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { Check, ChevronDown, Globe } from 'lucide-react';
import type { AppLocale } from '@/lib/types';
import { LOCALE_COOKIE_NAME, LOCALE_OPTIONS } from '@/lib/i18n/locale';

interface LanguageSwitcherProps {
  currentLocale: AppLocale;
  mode?: 'app' | 'marketing';
  onLocaleChange?: (nextLocale: AppLocale) => void;
}

export function LanguageSwitcher({
  currentLocale,
  mode = 'app',
  onLocaleChange,
}: LanguageSwitcherProps) {
  const [open, setOpen] = useState(false);
  const [activeLocale, setActiveLocale] = useState<AppLocale>(currentLocale);
  const [saving, setSaving] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const router = useRouter();
  const pathname = usePathname() || '/';

  useEffect(() => {
    setActiveLocale(currentLocale);
  }, [currentLocale]);

  useEffect(() => {
    if (!open) return;
    function handleOutsideClick(event: MouseEvent) {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setOpen(false);
      }
    }
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') setOpen(false);
    }
    document.addEventListener('mousedown', handleOutsideClick);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleOutsideClick);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [open]);

  async function selectLocale(nextLocale: AppLocale) {
    setOpen(false);
    if (nextLocale === activeLocale || saving) return;

    setActiveLocale(nextLocale);
    setSaving(true);

    try {
      // Immediate client cookie for zero-latency SSR pickup
      document.cookie = `${LOCALE_COOKIE_NAME}=${nextLocale}; path=/; max-age=31536000; samesite=lax`;
      await fetch('/api/account/locale', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ locale: nextLocale }),
      });
    } catch {
      // Fallback already persisted client cookie
    } finally {
      setSaving(false);
    }

    const currentPathname =
      typeof window !== 'undefined' && window.location.pathname
        ? window.location.pathname
        : pathname;
    const search = typeof window !== 'undefined' ? window.location.search : '';
    const hash = typeof window !== 'undefined' ? window.location.hash : '';

    if (onLocaleChange) {
      if (typeof window !== 'undefined') {
        const stripped = currentPathname.replace(/^\/(tr|id)(?=\/|$)/, '') || '/';
        const nextPath =
          nextLocale === 'en'
            ? stripped
            : `/${nextLocale}${stripped === '/' ? '' : stripped}`;
        try {
          window.history.replaceState(null, '', `${nextPath}${search}${hash}`);
        } catch {
          // Ignore History API restriction if any
        }
      }
      onLocaleChange(nextLocale);
      return;
    }

    if (mode === 'marketing') {
      const stripped = currentPathname.replace(/^\/(tr|id)(?=\/|$)/, '') || '/';
      const nextPath =
        nextLocale === 'en'
          ? stripped
          : `/${nextLocale}${stripped === '/' ? '' : stripped}`;
      window.location.assign(`${nextPath}${search}${hash}`);
      return;
    }

    router.refresh();
  }

  const currentOption =
    LOCALE_OPTIONS.find((item) => item.code === activeLocale) || LOCALE_OPTIONS[0];

  return (
    <div ref={containerRef} className="relative shrink-0">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        disabled={saving}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={`Language: ${currentOption.label}`}
        title={currentOption.label}
        className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-neutral-200 bg-[#F5F5F5] px-2.5 text-xs font-semibold text-neutral-700 transition hover:border-neutral-300 hover:text-[#212121] disabled:opacity-60 dark:border-white/10 dark:bg-white/[0.06] dark:text-neutral-200 dark:hover:border-white/20 dark:hover:text-white"
      >
        <Globe className="h-3.5 w-3.5 text-neutral-500 dark:text-neutral-400" aria-hidden="true" />
        <span>{currentOption.shortLabel}</span>
        <ChevronDown
          className={`h-3 w-3 text-neutral-400 transition-transform ${open ? 'rotate-180' : ''}`}
          aria-hidden="true"
        />
      </button>

      {open && (
        <ul
          role="listbox"
          aria-label="Select language"
          className="absolute right-0 z-50 mt-1.5 w-44 overflow-hidden rounded-xl border border-neutral-200 bg-white p-1 shadow-lg dark:border-white/10 dark:bg-[#17171A]"
        >
          {LOCALE_OPTIONS.map((option) => {
            const isSelected = option.code === activeLocale;
            return (
              <li key={option.code}>
                <button
                  type="button"
                  role="option"
                  aria-selected={isSelected}
                  onClick={() => selectLocale(option.code)}
                  className={`flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-left text-xs font-medium transition ${
                    isSelected
                      ? 'bg-[#FFF1EB] text-[#C94B0F] dark:bg-[#F1641E]/15 dark:text-[#FF9B6B]'
                      : 'text-neutral-700 hover:bg-neutral-100 dark:text-neutral-200 dark:hover:bg-white/10'
                  }`}
                >
                  <span className="flex items-center gap-2">
                    <span className="w-5 font-mono text-[10px] font-bold uppercase opacity-75">
                      {option.shortLabel}
                    </span>
                    <span>{option.label}</span>
                  </span>
                  {isSelected && <Check className="h-3.5 w-3.5" aria-hidden="true" />}
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
