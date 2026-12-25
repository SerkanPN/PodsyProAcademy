import Link from 'next/link';
import { ArrowLeft, ExternalLink, Lock, Wrench } from 'lucide-react';
import { AppHeader } from '@/components/AppHeader';
import { NativeToolRunner } from '@/components/tools/NativeToolRunner';
import { ToolHeaderSwitcher } from '@/components/tools/ToolHeaderSwitcher';
import { hasRoleAccess, requireAuth } from '@/lib/auth/guards';
import { getSubdomainUrl } from '@/lib/config/domains';
import { isSafeExternalUrl } from '@/lib/security/validation';
import { resolveAppLocale } from '@/lib/i18n/server-locale';
import { hasNativeTool, isSafeInternalToolPath } from '@/lib/tools/registry';
import { loadToolsRegistry } from '@/lib/tools/registry.server';
import { pickI18n, type AppLocale, type UserRole } from '@/lib/types';

export const dynamic = 'force-dynamic';

const WORKSPACE_COPY: Record<
  AppLocale,
  {
    notFoundTitle: string;
    notFoundDesc: string;
    backToHub: string;
    lockedDesc: string;
    toolsHub: string;
    upgrade: string;
    allTools: string;
    draftHidden: string;
    openNewTab: string;
    invalidUrl: string;
  }
> = {
  en: {
    notFoundTitle: 'Tool Not Found',
    notFoundDesc: 'The requested tool is not available or has been deactivated.',
    backToHub: 'Back to Tools Hub',
    lockedDesc: 'Your current membership plan does not include access to this tool.',
    toolsHub: 'Tools Hub',
    upgrade: 'Upgrade to Unlock',
    allTools: 'All Tools',
    draftHidden: 'Draft / Hidden',
    openNewTab: 'Open in New Tab',
    invalidUrl: 'An invalid tool link is configured. Please contact an administrator.',
  },
  tr: {
    notFoundTitle: 'Araç Bulunamadı',
    notFoundDesc: 'İstediğiniz araç henüz tanımlanmamış veya yayından kaldırılmış.',
    backToHub: 'Araçlar Merkezine Dön',
    lockedDesc: 'Bu araca erişmek için uygun bir öğrenci üyeliğine sahip olmanız gerekir.',
    toolsHub: 'Araçlar',
    upgrade: 'Üyeliği Yükselt',
    allTools: 'Tüm Araçlar',
    draftHidden: 'Taslak / Gizli',
    openNewTab: 'Yeni Sekmede Aç',
    invalidUrl: 'Geçersiz araç bağlantısı yapılandırılmış. Lütfen yönetici ile iletişime geçin.',
  },
  id: {
    notFoundTitle: 'Alat Tidak Ditemukan',
    notFoundDesc: 'Alat yang diminta belum tersedia atau telah dinonaktifkan.',
    backToHub: 'Kembali ke Pusat Alat',
    lockedDesc: 'Paket keanggotaan Anda saat ini tidak mencakup akses ke alat ini.',
    toolsHub: 'Pusat Alat',
    upgrade: 'Upgrade untuk Membuka',
    allTools: 'Semua Alat',
    draftHidden: 'Draf / Tersembunyi',
    openNewTab: 'Buka di Tab Baru',
    invalidUrl: 'Tautan alat tidak valid. Silakan hubungi administrator.',
  },
};

export default async function ToolWorkspacePage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const cleanSlug = decodeURIComponent(slug || '').trim().toLowerCase();

  const { profile } = await requireAuth(getSubdomainUrl('tools', `/${cleanSlug}`));
  const locale = await resolveAppLocale(profile.preferred_locale);
  const copy = WORKSPACE_COPY[locale];
  const allTools = await loadToolsRegistry({ includeInactive: profile.role === 'admin' });
  const tool = allTools.find((t) => t.slug.toLowerCase() === cleanSlug) || null;
  const switcherTools = allTools
    .filter((t) => hasNativeTool(t.slug) && hasRoleAccess(profile.role, t.required_role as UserRole[]))
    .map((t) => ({
      slug: t.slug,
      title: pickI18n(t.name_i18n, locale, t.slug),
      category: t.category,
    }));
  const hubHref = getSubdomainUrl('tools', '/');

  if (!tool) {
    return (
      <div className="min-h-screen bg-slate-50 dark:bg-[#0D0D0F]">
        <AppHeader active="tools" profile={profile} locale={locale} />
        <main className="mx-auto max-w-xl px-4 py-20 text-center">
          <div className="rounded-2xl border border-slate-200 bg-white p-8 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
            <Wrench className="mx-auto h-10 w-10 text-slate-400" />
            <h1 className="mt-4 text-xl font-extrabold text-slate-900 dark:text-white">
              {copy.notFoundTitle}
            </h1>
            <p className="mt-2 text-xs text-slate-500 dark:text-zinc-400">
              {copy.notFoundDesc}
            </p>
            <Link
              href={hubHref}
              className="mt-6 inline-flex items-center gap-2 rounded-lg bg-[#F1641E] px-4 py-2 text-xs font-semibold text-white hover:bg-[#D95314]"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              {copy.backToHub}
            </Link>
          </div>
        </main>
      </div>
    );
  }

  const allowed = hasRoleAccess(profile.role, tool.required_role as UserRole[]);
  if (!allowed) {
    return (
      <div className="min-h-screen bg-slate-50 dark:bg-[#0D0D0F]">
        <AppHeader active="tools" profile={profile} locale={locale} />
        <main className="mx-auto max-w-xl px-4 py-20 text-center">
          <div className="rounded-2xl border border-slate-200 bg-white p-8 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
            <Lock className="mx-auto h-10 w-10 text-amber-500" />
            <h1 className="mt-4 text-xl font-extrabold text-slate-900 dark:text-white">
              {pickI18n(tool.name_i18n, locale, tool.slug)}
            </h1>
            <p className="mt-2 text-xs text-slate-500 dark:text-zinc-400">
              {copy.lockedDesc}
            </p>
            <div className="mt-6 flex items-center justify-center gap-3">
              <Link
                href={hubHref}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-zinc-700 dark:text-zinc-200"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                {copy.toolsHub}
              </Link>
              <a
                href={getSubdomainUrl('root', '/pricing')}
                className="inline-flex items-center rounded-lg bg-[#F1641E] px-4 py-2 text-xs font-semibold text-white hover:bg-[#D95314]"
              >
                {copy.upgrade}
              </a>
            </div>
          </div>
        </main>
      </div>
    );
  }

  const isNative = hasNativeTool(tool.slug);
  const canEmbedUrl =
    !isNative &&
    (isSafeInternalToolPath(tool.url) || isSafeExternalUrl(tool.url, true));

  return (
    <div className="min-h-screen flex flex-col bg-[#0D0D0F] text-zinc-100">
      <div className="print:hidden">
        <AppHeader active="tools" profile={profile} locale={locale} />
        <div className="border-b border-zinc-800/80 bg-[#121215] px-4 py-2 sm:px-6">
          <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-3 text-xs">
            <div className="flex items-center gap-3">
              <Link
                href={hubHref}
                className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-700/80 bg-zinc-900 px-2.5 py-1 font-medium text-zinc-200 transition hover:border-[#F1641E] hover:text-white"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                {copy.allTools}
              </Link>
              <span className="font-semibold text-zinc-200">
                {pickI18n(tool.name_i18n, locale, tool.slug)}
              </span>
              {!tool.is_active && (
                <span className="rounded bg-amber-500/20 px-2 py-0.5 text-[10px] font-bold uppercase text-amber-300">
                  {copy.draftHidden}
                </span>
              )}
            </div>

            {isNative ? (
              <ToolHeaderSwitcher
                activeSlug={tool.slug}
                locale={locale}
                tools={switcherTools}
              />
            ) : (
              canEmbedUrl && (
                <a
                  href={tool.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 text-zinc-400 hover:text-white"
                >
                  {copy.openNewTab}
                  <ExternalLink className="h-3.5 w-3.5" />
                </a>
              )
            )}
          </div>
        </div>
      </div>

      {isNative ? (
        <div className="flex-1" data-tool-studio-root="1">
          <NativeToolRunner slug={tool.slug} locale={locale} />
        </div>
      ) : canEmbedUrl ? (
        <div className="flex-1 bg-white dark:bg-[#0D0D0F]">
          <iframe
            src={tool.url}
            title={pickI18n(tool.name_i18n, locale, tool.slug)}
            className="h-[calc(100vh-112px)] w-full border-0"
            sandbox="allow-scripts allow-same-origin allow-downloads allow-forms allow-popups"
            referrerPolicy="strict-origin-when-cross-origin"
          />
        </div>
      ) : (
        <div className="mx-auto max-w-xl px-4 py-16 text-center text-xs text-zinc-400">
          {copy.invalidUrl}
        </div>
      )}
    </div>
  );
}
