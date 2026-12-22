import Link from 'next/link';
import {
  Activity,
  AudioLines,
  Baby,
  BookOpen,
  Calendar,
  CalendarDays,
  Camera,
  CassetteTape,
  Clapperboard,
  Compass,
  Disc,
  Disc3,
  ExternalLink,
  FileText,
  Film,
  Heart,
  Home,
  Landmark,
  Lock,
  MapPin,
  Moon,
  Music,
  Newspaper,
  Palette,
  PawPrint,
  Plane,
  Play,
  Receipt,
  Sparkles,
  Tag,
  Ticket,
  Type,
  Wrench,
} from 'lucide-react';
import { AppHeader } from '@/components/AppHeader';
import { hasRoleAccess, requireAuth } from '@/lib/auth/guards';
import { getSubdomainUrl } from '@/lib/config/domains';
import { hasNativeTool } from '@/lib/tools/registry';
import { loadToolsRegistry } from '@/lib/tools/registry.server';
import { pickI18n, type ToolItem, type UserRole } from '@/lib/types';

export const dynamic = 'force-dynamic';

const HUB_COPY: Record<
  string,
  {
    title: string;
    subtitle: string;
    empty: string;
    openInternal: string;
    openExternal: string;
    upgrade: string;
    locked: string;
    nativeBadge: string;
    embeddedBadge: string;
  }
> = {
  en: {
    title: 'PodsyPro Tools Hub',
    subtitle:
      'Unified launcher for Podsy Pro creation studios and connected GitHub automation tools.',
    empty: 'No tools are available for your account yet. Please check back soon.',
    openInternal: 'Launch Studio',
    openExternal: 'Open Tool',
    upgrade: 'Upgrade to Unlock',
    locked: 'Locked',
    nativeBadge: 'Built-in Studio',
    embeddedBadge: 'App Workspace',
  },
  tr: {
    title: 'PodsyPro Araçlar Merkezi',
    subtitle:
      'Podsy Pro dahili ürün oluşturucu stüdyoları ve bağlı GitHub otomasyon araçlarınız.',
    empty: 'Hesabınız için henüz aktif araç bulunmuyor.',
    openInternal: 'Aracı Başlat',
    openExternal: 'Aracı Aç',
    upgrade: 'Erişim İçin Yükselt',
    locked: 'Kilitli',
    nativeBadge: 'Dahili Stüdyo',
    embeddedBadge: 'Uygulama Alanı',
  },
  id: {
    title: 'PodsyPro Tools Hub',
    subtitle:
      'Pusat peluncur studio pembuat produk Podsy Pro dan alat otomatisasi GitHub terhubung.',
    empty: 'Belum ada alat yang tersedia untuk akun Anda.',
    openInternal: 'Buka Studio',
    openExternal: 'Buka Alat',
    upgrade: 'Upgrade untuk Membuka',
    locked: 'Terkunci',
    nativeBadge: 'Studio Bawaan',
    embeddedBadge: 'Workspace',
  },
};

function renderToolIcon(tool: ToolItem) {
  const key = (tool.icon || tool.slug || '').toLowerCase();
  if (key === 'film' || tool.slug === 'movie-ticket') {
    return <Film className="h-5 w-5" />;
  }
  if (key === 'music' || tool.slug === 'concert-ticket') {
    return <Music className="h-5 w-5" />;
  }
  if (key === 'plane' || tool.slug === 'flight-ticket') {
    return <Plane className="h-5 w-5" />;
  }
  if (key === 'tag' || tool.slug === 'travel-tag') {
    return <Tag className="h-5 w-5" />;
  }
  if (key === 'sparkles' || tool.slug === 'special-ticket') {
    return <Sparkles className="h-5 w-5" />;
  }
  if (key === 'disc3' || tool.slug === 'album-poster') {
    return <Disc3 className="h-5 w-5" />;
  }
  if (key === 'audio-lines' || tool.slug === 'spotify-poster') {
    return <AudioLines className="h-5 w-5" />;
  }
  if (key === 'disc' || tool.slug === 'vinyl-poster') {
    return <Disc className="h-5 w-5" />;
  }
  if (key === 'waveform' || tool.slug === 'soundwave-poster') {
    return <Activity className="h-5 w-5" />;
  }
  if (key === 'landmark' || tool.slug === 'met-poster') {
    return <Landmark className="h-5 w-5" />;
  }
  if (key === 'receipt' || tool.slug === 'receipt-poster') {
    return <Receipt className="h-5 w-5" />;
  }
  if (key === 'type' || tool.slug === 'typography-poster') {
    return <Type className="h-5 w-5" />;
  }
  if (key === 'map-pin' || tool.slug === 'coordinates-poster') {
    return <MapPin className="h-5 w-5" />;
  }
  if (key === 'moon' || tool.slug === 'starmap-poster') {
    return <Moon className="h-5 w-5" />;
  }
  if (key === 'cassette-tape' || tool.slug === 'cassette-poster') {
    return <CassetteTape className="h-5 w-5" />;
  }
  if (key === 'file-text' || tool.slug === 'typewriter-poster') {
    return <FileText className="h-5 w-5" />;
  }
  if (key === 'camera' || tool.slug === 'polaroid-poster') {
    return <Camera className="h-5 w-5" />;
  }
  if (key === 'compass' || tool.slug === 'patent-poster') {
    return <Compass className="h-5 w-5" />;
  }
  if (key === 'palette' || tool.slug === 'pantone-poster') {
    return <Palette className="h-5 w-5" />;
  }
  if (key === 'newspaper' || tool.slug === 'newspaper-poster') {
    return <Newspaper className="h-5 w-5" />;
  }
  if (key === 'heart' || tool.slug === 'heart-poster') {
    return <Heart className="h-5 w-5" />;
  }
  if (key === 'home' || tool.slug === 'airbnb-poster') {
    return <Home className="h-5 w-5" />;
  }
  if (key === 'baby' || tool.slug === 'toddler-poster') {
    return <Baby className="h-5 w-5" />;
  }
  if (key === 'calendar' || tool.slug === 'minimalist-calendar' || tool.slug === 'calendar-creator') {
    return <Calendar className="h-5 w-5" />;
  }
  if (key === 'clapperboard' || tool.slug === 'top-100-movies') {
    return <Clapperboard className="h-5 w-5" />;
  }
  if (key === 'book-open' || tool.slug === 'ebook-creator') {
    return <BookOpen className="h-5 w-5" />;
  }
  if (key === 'paw-print' || tool.slug === 'pet-passport') {
    return <PawPrint className="h-5 w-5" />;
  }
  if (key === 'calendar-days' || tool.slug === 'aesthetic-calendar') {
    return <CalendarDays className="h-5 w-5" />;
  }
  if (key === 'ticket') {
    return <Ticket className="h-5 w-5" />;
  }
  if (hasNativeTool(tool.slug)) {
    return <Sparkles className="h-5 w-5" />;
  }
  return <Wrench className="h-5 w-5" />;
}

export default async function ToolsHubPage() {
  const { profile } = await requireAuth(getSubdomainUrl('tools', '/'));
  const locale = profile.preferred_locale || 'en';
  const copy = HUB_COPY[locale] || HUB_COPY.en;

  const tools = await loadToolsRegistry({
    includeInactive: profile.role === 'admin',
  });

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950">
      <AppHeader active="tools" profile={profile} />
      <main className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
        <div className="mb-8">
          <h1 className="text-3xl font-extrabold text-slate-900 dark:text-white">
            {copy.title}
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            {copy.subtitle}
          </p>
        </div>

        {tools.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center text-sm text-slate-500 dark:border-slate-700 dark:bg-slate-900">
            {copy.empty}
          </div>
        ) : (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {tools.map((tool) => {
              const allowed = hasRoleAccess(
                profile.role,
                tool.required_role as UserRole[]
              );
              const isNative = hasNativeTool(tool.slug);
              const openInWorkspace =
                isNative || tool.embed_mode === 'iframe' || tool.url.startsWith('/');
              const internalHref = getSubdomainUrl('tools', `/${tool.slug}`);

              return (
                <div
                  key={tool.id}
                  className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-6 shadow-sm transition hover:border-[#F1641E]/40 dark:border-slate-800 dark:bg-slate-900"
                >
                  <div>
                    <div className="mb-4 flex items-center justify-between gap-2">
                      <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#FFF1EB] text-[#F1641E] dark:bg-[#F1641E]/15 dark:text-[#FF9B6B]">
                        {renderToolIcon(tool)}
                      </span>
                      <div className="flex items-center gap-1.5">
                        {isNative ? (
                          <span className="rounded bg-emerald-100 px-2 py-0.5 text-[10px] font-bold uppercase text-emerald-800 dark:bg-emerald-500/15 dark:text-emerald-300">
                            {copy.nativeBadge}
                          </span>
                        ) : tool.embed_mode === 'iframe' ? (
                          <span className="rounded bg-indigo-100 px-2 py-0.5 text-[10px] font-bold uppercase text-indigo-800 dark:bg-indigo-500/15 dark:text-indigo-300">
                            {copy.embeddedBadge}
                          </span>
                        ) : null}
                        {!tool.is_active && (
                          <span className="rounded bg-slate-200 px-2 py-0.5 text-[10px] font-bold uppercase text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                            {locale === 'tr' ? 'Pasif' : locale === 'id' ? 'Nonaktif' : 'Inactive'}
                          </span>
                        )}
                        {!allowed && (
                          <span className="inline-flex items-center gap-1 rounded bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-800 dark:bg-amber-950/60 dark:text-amber-300">
                            <Lock className="h-3 w-3" />
                            {copy.locked}
                          </span>
                        )}
                      </div>
                    </div>

                    <h2 className="font-bold text-slate-900 dark:text-white">
                      {pickI18n(tool.name_i18n, locale, tool.slug)}
                    </h2>
                    <p className="mt-1.5 text-xs leading-relaxed text-slate-500 dark:text-slate-400">
                      {pickI18n(tool.description_i18n, locale)}
                    </p>
                  </div>

                  <div className="mt-6">
                    {allowed ? (
                      openInWorkspace ? (
                        <Link
                          href={internalHref}
                          className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-[#F1641E] py-2.5 text-xs font-semibold text-white transition hover:bg-[#D95314]"
                        >
                          <Play className="h-3.5 w-3.5" />
                          {copy.openInternal}
                        </Link>
                      ) : (
                        <a
                          href={tool.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-indigo-600 py-2.5 text-xs font-semibold text-white transition hover:bg-indigo-700"
                        >
                          {copy.openExternal}
                          <ExternalLink className="h-3.5 w-3.5" />
                        </a>
                      )
                    ) : (
                      <a
                        href={getSubdomainUrl('root', '/pricing')}
                        className="inline-flex w-full items-center justify-center rounded-lg border border-slate-300 py-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200"
                      >
                        {copy.upgrade}
                      </a>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </main>
    </div>
  );
}
