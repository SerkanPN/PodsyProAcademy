import type { AppLocale, ToolCategory } from '@/lib/types';

export const TOOL_CATEGORY_ORDER: ToolCategory[] = [
  'music',
  'movies',
  'travel',
  'gifts',
  'art',
  'planners',
  'other',
];

export const TOOL_ALL_LABELS: Record<AppLocale, string> = {
  en: 'All Tools',
  tr: 'Tüm Araçlar',
  id: 'Semua Alat',
};

export const TOOL_CATEGORY_LABELS: Record<ToolCategory, Record<AppLocale, string>> = {
  music: { en: 'Music & Audio', tr: 'Müzik & Ses', id: 'Musik & Audio' },
  movies: { en: 'Movies & Cinema', tr: 'Film & Sinema', id: 'Film & Bioskop' },
  travel: { en: 'Travel & Maps', tr: 'Seyahat & Harita', id: 'Perjalanan & Peta' },
  gifts: { en: 'Love & Family', tr: 'Aşk & Aile', id: 'Cinta & Keluarga' },
  art: { en: 'Editorial & Art', tr: 'Sanat & Editoryal', id: 'Seni & Editorial' },
  planners: { en: 'Calendars & Books', tr: 'Takvim & E-Kitap', id: 'Kalender & Buku' },
  other: { en: 'More Tools', tr: 'Diğer Araçlar', id: 'Alat Lainnya' },
};

const SLUG_CATEGORY_MAP: Record<string, ToolCategory> = {};

export function getToolCategory(
  slug: string,
  explicitCategory?: string | null
): ToolCategory {
  const cleanExplicit = (explicitCategory || '').trim().toLowerCase() as ToolCategory;
  if (cleanExplicit && cleanExplicit in TOOL_CATEGORY_LABELS) {
    return cleanExplicit;
  }
  const cleanSlug = (slug || '').trim().toLowerCase();
  return SLUG_CATEGORY_MAP[cleanSlug] || 'other';
}
