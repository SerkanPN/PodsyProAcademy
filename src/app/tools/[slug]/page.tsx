import Link from 'next/link';
import { ArrowLeft, ExternalLink, Lock, Wrench } from 'lucide-react';
import { AppHeader } from '@/components/AppHeader';
import { NativeToolRunner } from '@/components/tools/NativeToolRunner';
import { hasRoleAccess, requireAuth } from '@/lib/auth/guards';
import { getSubdomainUrl } from '@/lib/config/domains';
import { isSafeExternalUrl } from '@/lib/security/validation';
import { hasNativeTool, isSafeInternalToolPath } from '@/lib/tools/registry';
import { findToolBySlug } from '@/lib/tools/registry.server';
import { pickI18n, type UserRole } from '@/lib/types';

export const dynamic = 'force-dynamic';

export default async function ToolWorkspacePage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const cleanSlug = decodeURIComponent(slug || '').trim().toLowerCase();

  const { profile } = await requireAuth(getSubdomainUrl('tools', `/${cleanSlug}`));
  const locale = profile.preferred_locale || 'en';
  const tool = await findToolBySlug(cleanSlug, profile.role === 'admin');
  const hubHref = getSubdomainUrl('tools', '/');

  if (!tool) {
    return (
      <div className="min-h-screen bg-slate-50 dark:bg-[#0D0D0F]">
        <AppHeader active="tools" profile={profile} />
        <main className="mx-auto max-w-xl px-4 py-20 text-center">
          <div className="rounded-2xl border border-slate-200 bg-white p-8 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
            <Wrench className="mx-auto h-10 w-10 text-slate-400" />
            <h1 className="mt-4 text-xl font-extrabold text-slate-900 dark:text-white">
              {locale === 'tr' ? 'Araç Bulunamadı' : 'Tool Not Found'}
            </h1>
            <p className="mt-2 text-xs text-slate-500 dark:text-zinc-400">
              {locale === 'tr'
                ? 'İstediğiniz araç henüz tanımlanmamış veya yayından kaldırılmış.'
                : 'The requested tool is not available or has been deactivated.'}
            </p>
            <Link
              href={hubHref}
              className="mt-6 inline-flex items-center gap-2 rounded-lg bg-[#F1641E] px-4 py-2 text-xs font-semibold text-white hover:bg-[#D95314]"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              {locale === 'tr' ? 'Araçlar Merkezine Dön' : 'Back to Tools Hub'}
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
        <AppHeader active="tools" profile={profile} />
        <main className="mx-auto max-w-xl px-4 py-20 text-center">
          <div className="rounded-2xl border border-slate-200 bg-white p-8 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
            <Lock className="mx-auto h-10 w-10 text-amber-500" />
            <h1 className="mt-4 text-xl font-extrabold text-slate-900 dark:text-white">
              {pickI18n(tool.name_i18n, locale, tool.slug)}
            </h1>
            <p className="mt-2 text-xs text-slate-500 dark:text-zinc-400">
              {locale === 'tr'
                ? 'Bu araca erişmek için uygun bir öğrenci üyeliğine sahip olmanız gerekir.'
                : 'Your current membership plan does not include access to this tool.'}
            </p>
            <div className="mt-6 flex items-center justify-center gap-3">
              <Link
                href={hubHref}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-zinc-700 dark:text-zinc-200"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                {locale === 'tr' ? 'Araçlar' : 'Tools Hub'}
              </Link>
              <a
                href={getSubdomainUrl('root', '/pricing')}
                className="inline-flex items-center rounded-lg bg-[#F1641E] px-4 py-2 text-xs font-semibold text-white hover:bg-[#D95314]"
              >
                {locale === 'tr' ? 'Üyeliği Yükselt' : 'Upgrade to Unlock'}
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
        <AppHeader active="tools" profile={profile} />
        <div className="border-b border-zinc-800/80 bg-[#121215] px-4 py-2 sm:px-6">
          <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-3 text-xs">
            <div className="flex items-center gap-3">
              <Link
                href={hubHref}
                className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-700/80 bg-zinc-900 px-2.5 py-1 font-medium text-zinc-200 transition hover:border-[#F1641E] hover:text-white"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                {locale === 'tr' ? 'Tüm Araçlar' : 'All Tools'}
              </Link>
              <span className="font-semibold text-zinc-200">
                {pickI18n(tool.name_i18n, locale, tool.slug)}
              </span>
              {!tool.is_active && (
                <span className="rounded bg-amber-500/20 px-2 py-0.5 text-[10px] font-bold uppercase text-amber-300">
                  {locale === 'tr' ? 'Taslak / Gizli' : locale === 'id' ? 'Draf / Tersembunyi' : 'Draft / Hidden'}
                </span>
              )}
            </div>

            {!isNative && canEmbedUrl && (
              <a
                href={tool.url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 text-zinc-400 hover:text-white"
              >
                {locale === 'tr' ? 'Yeni Sekmede Aç' : 'Open in New Tab'}
                <ExternalLink className="h-3.5 w-3.5" />
              </a>
            )}
          </div>
        </div>
      </div>

      {isNative ? (
        <div className="flex-1">
          <NativeToolRunner slug={tool.slug} />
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
          {locale === 'tr'
            ? 'Geçersiz araç bağlantısı yapılandırılmış. Lütfen yönetici ile iletişime geçin.'
            : locale === 'id'
              ? 'Tautan alat tidak valid. Silakan hubungi administrator.'
              : 'An invalid tool link is configured. Please contact an administrator.'}
        </div>
      )}
    </div>
  );
}
