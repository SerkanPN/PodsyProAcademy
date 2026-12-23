import type { AppLocale } from '@/lib/types';

export const LOCALE_COOKIE_NAME = 'podsy_locale';
export const SUPPORTED_LOCALES: readonly AppLocale[] = ['en', 'tr', 'id'] as const;

export const LOCALE_OPTIONS: ReadonlyArray<{
  code: AppLocale;
  shortLabel: string;
  label: string;
  intlTag: string;
}> = [
  { code: 'en', shortLabel: 'EN', label: 'English', intlTag: 'en-US' },
  { code: 'tr', shortLabel: 'TR', label: 'Türkçe', intlTag: 'tr-TR' },
  { code: 'id', shortLabel: 'ID', label: 'Bahasa Indonesia', intlTag: 'id-ID' },
];

export function isAppLocale(value: unknown): value is AppLocale {
  return value === 'en' || value === 'tr' || value === 'id';
}

export function normalizeLocale(value?: string | null): AppLocale {
  if (!value) return 'en';
  const clean = value.trim().toLowerCase();
  if (clean === 'tr' || clean.startsWith('tr-')) return 'tr';
  if (clean === 'id' || clean.startsWith('id-') || clean === 'in') return 'id';
  return 'en';
}

export function t3(locale: AppLocale, en: string, tr: string, id: string): string {
  if (locale === 'tr') return tr;
  if (locale === 'id') return id;
  return en;
}

export function getLocaleMeta(locale: AppLocale) {
  return LOCALE_OPTIONS.find((item) => item.code === locale) || LOCALE_OPTIONS[0];
}
