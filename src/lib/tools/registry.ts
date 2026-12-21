import type { ToolItem, UserRole } from '@/lib/types';

export const BUILTIN_TOOL_SLUGS = new Set<string>([
  'movie-ticket',
  'concert-ticket',
  'flight-ticket',
  'travel-tag',
  'special-ticket',
]);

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
      en: 'Movie Ticket Creator',
      tr: 'Sinema Bileti Oluşturucu',
      id: 'Pembuat Tiket Bioskop',
    },
    description_i18n: {
      en: 'Create vintage cinema stubs, premiere passes, and archival theater tickets across 20 curated templates.',
      tr: '20 özel arşivlik şablonla retro sinema biletleri, gala geçiş kartları ve tiyatro biletleri tasarlayın.',
      id: 'Buat tiket bioskop klasik dan kartu premier dari 20 template arsip kurasi.',
    },
    url: '/tools/movie-ticket',
    github_repo: 'https://github.com/SerkanPN/Movie-Ticket',
    required_role: DEFAULT_PAID_TOOL_ROLES,
    embed_mode: 'iframe',
    icon: 'film',
    is_active: true,
    sort_order: 1,
  },
  {
    id: 'builtin-concert-ticket',
    slug: 'concert-ticket',
    name_i18n: {
      en: 'Concert & Festival Pass Creator',
      tr: 'Konser & Festival Bileti Oluşturucu',
      id: 'Pembuat Tiket Konser & Festival',
    },
    description_i18n: {
      en: 'Design die-cut arena stubs, vinyl show passes, jazz club tickets, and backstage laminates across 20 templates.',
      tr: '20 özel şablonla arena konser biletleri, festival giriş kartları ve sahne arkası geçiş kartları oluşturun.',
      id: 'Desain tiket konser, kartu festival, dan pass backstage dari 20 template kurasi.',
    },
    url: '/tools/concert-ticket',
    github_repo: 'https://github.com/SerkanPN/Movie-Ticket',
    required_role: DEFAULT_PAID_TOOL_ROLES,
    embed_mode: 'iframe',
    icon: 'music',
    is_active: true,
    sort_order: 2,
  },
  {
    id: 'builtin-flight-ticket',
    slug: 'flight-ticket',
    name_i18n: {
      en: 'Flight & Boarding Pass Creator',
      tr: 'Uçak Bileti & Biniş Kartı Oluşturucu',
      id: 'Pembuat Boarding Pass Penerbangan',
    },
    description_i18n: {
      en: 'Craft classic airline boarding passes, retro airmail stubs, and first-class flight tickets across 20 templates.',
      tr: '20 özel şablonla klasik havayolu biniş kartları, retro uçuş biletleri ve birinci sınıf geçiş kartları tasarlayın.',
      id: 'Buat boarding pass maskapai klasik dan tiket penerbangan retro dari 20 template kurasi.',
    },
    url: '/tools/flight-ticket',
    github_repo: 'https://github.com/SerkanPN/Movie-Ticket',
    required_role: DEFAULT_PAID_TOOL_ROLES,
    embed_mode: 'iframe',
    icon: 'plane',
    is_active: true,
    sort_order: 3,
  },
  {
    id: 'builtin-travel-tag',
    slug: 'travel-tag',
    name_i18n: {
      en: 'Travel Luggage Tag Creator',
      tr: 'Seyahat Valiz Etiketi Oluşturucu',
      id: 'Pembuat Tag Bagasi Perjalanan',
    },
    description_i18n: {
      en: 'Build destination airport luggage tags with die-cut eyelets and archival routing stamps across 20 templates.',
      tr: '20 özel şablonla havalimanı kodlu, kuşgözü delikli ve damgalı seyahat valiz etiketleri oluşturun.',
      id: 'Buat tag bagasi bandara internasional dengan detail stempel rute klasik dari 20 template.',
    },
    url: '/tools/travel-tag',
    github_repo: 'https://github.com/SerkanPN/Movie-Ticket',
    required_role: DEFAULT_PAID_TOOL_ROLES,
    embed_mode: 'iframe',
    icon: 'tag',
    is_active: true,
    sort_order: 4,
  },
  {
    id: 'builtin-special-ticket',
    slug: 'special-ticket',
    name_i18n: {
      en: 'Special Events & Celebration Ticket Creator',
      tr: 'Özel Gün & Kutlama Bileti Oluşturucu',
      id: 'Pembuat Tiket Acara Spesial',
    },
    description_i18n: {
      en: 'Create keepsake tickets for baby showers, bridal teas, weddings, birthdays, and graduations across 20 templates.',
      tr: '20 özel şablonla baby shower, nişan, düğün, doğum günü ve mezuniyet hatıra biletleri tasarlayın.',
      id: 'Buat tiket kenangan untuk baby shower, bridal shower, pernikahan, ulang tahun, dan wisuda.',
    },
    url: '/tools/special-ticket',
    github_repo: 'https://github.com/SerkanPN/Movie-Ticket',
    required_role: DEFAULT_PAID_TOOL_ROLES,
    embed_mode: 'iframe',
    icon: 'sparkles',
    is_active: true,
    sort_order: 5,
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
