import type { ToolItem, UserRole } from '@/lib/types';

export const BUILTIN_TOOL_SLUGS = new Set<string>(['movie-ticket']);

export const DEFAULT_PAID_TOOL_ROLES: UserRole[] = [
  'level_1',
  'level_2',
  'level_3',
  'tools_only',
  'admin',
];

export const BUILTIN_TOOLS: ToolItem[] = [
  {
    id: 'builtin-movie-ticket',
    slug: 'movie-ticket',
    name_i18n: {
      en: 'PodsyPro Ticket & Poster Creator',
      tr: 'PodsyPro Bilet & Poster Oluşturucu',
      id: 'PodsyPro Ticket & Poster Creator',
    },
    description_i18n: {
      en: '100+ archival cinema, concert, flight, and celebration ticket templates with single & multi-poster 300 DPI print-ready PNG export.',
      tr: 'Sinema, konser, uçuş kartı ve özel gün temalı 100+ arşivlik bilet şablonu; tekli ve çoklu poster Sheet PNG dışa aktarımı.',
      id: '100+ template tiket film, konser, penerbangan, dan perayaan dengan ekspor PNG siap cetak kualitas poster.',
    },
    url: '/tools/movie-ticket',
    github_repo: 'https://github.com/SerkanPN/Movie-Ticket',
    required_role: DEFAULT_PAID_TOOL_ROLES,
    embed_mode: 'iframe',
    icon: 'ticket',
    is_active: true,
    sort_order: 1,
  },
];

export function hasNativeTool(slug: string): boolean {
  return BUILTIN_TOOL_SLUGS.has(slug.trim().toLowerCase());
}

export function isSafeInternalToolPath(rawUrl: string): boolean {
  const trimmed = rawUrl.trim();
  if (!trimmed.startsWith('/') || trimmed.startsWith('//')) return false;
  if (/[\x00-\x1f\x7f\\]/.test(trimmed) || trimmed.includes('..')) return false;
  return true;
}
