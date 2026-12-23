import { createClient } from '@/lib/supabase/server';
import { getSessionProfile, hasRoleAccess } from '@/lib/auth/guards';
import { AppHeader } from '@/components/AppHeader';
import { getSubdomainUrl } from '@/lib/config/domains';
import { t3 } from '@/lib/i18n/locale';
import { resolveAppLocale } from '@/lib/i18n/server-locale';
import { pickI18n, type TemplateItem, type UserRole } from '@/lib/types';
import { FileDown, Lock } from 'lucide-react';

export const dynamic = 'force-dynamic';

export default async function TemplatesPage() {
  const session = await getSessionProfile();
  const profile = session?.profile || null;
  const locale = await resolveAppLocale(profile?.preferred_locale);
  const supabase = await createClient();

  const { data: templates } = await supabase
    .from('templates_catalog')
    .select('*')
    .eq('is_published', true)
    .order('sort_order', { ascending: true });

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950">
      <AppHeader active="templates" profile={profile} locale={locale} />
      <main className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
        <div className="mb-8">
          <h1 className="text-3xl font-extrabold text-slate-900 dark:text-white">
            {t3(locale, 'Templates Library', 'Şablon Kütüphanesi', 'Perpustakaan Template')}
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            {t3(
              locale,
              'Download PDF delivery cards, size guides, and bonus template packs.',
              'PDF teslim kartları, boyut rehberleri ve bonus şablon paketlerini indirin.',
              'Unduh kartu pengiriman PDF, panduan ukuran, dan paket template bonus.'
            )}
          </p>
        </div>

        {!templates || templates.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center text-sm text-slate-500 dark:border-slate-700 dark:bg-slate-900">
            No templates published yet. Upload files into <code className="font-mono">templates-files</code> storage bucket and register them in Supabase.
          </div>
        ) : (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {(templates as TemplateItem[]).map((tpl) => {
              const allowed = profile
                ? hasRoleAccess(profile.role, tpl.required_role as UserRole[])
                : false;
              return (
                <div
                  key={tpl.id}
                  className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900"
                >
                  <div>
                    <span className="rounded bg-slate-100 px-2 py-0.5 text-[10px] font-bold uppercase text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                      {tpl.category}
                    </span>
                    <h2 className="mt-3 font-bold text-slate-900 dark:text-white">
                      {pickI18n(tpl.title_i18n, locale, tpl.slug)}
                    </h2>
                    <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                      {pickI18n(tpl.description_i18n, locale)}
                    </p>
                  </div>

                  <div className="mt-5">
                    {allowed ? (
                      <a
                        href={`/api/storage/signed-url?bucket=templates-files&path=${encodeURIComponent(
                          tpl.storage_file_path
                        )}`}
                        className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-indigo-600 py-2 text-xs font-semibold text-white hover:bg-indigo-700"
                      >
                        <FileDown className="h-4 w-4" />
                        Download
                      </a>
                    ) : (
                      <a
                        href={getSubdomainUrl('root', '/pricing')}
                        className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg border border-slate-300 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200"
                      >
                        <Lock className="h-3.5 w-3.5" />
                        Unlock Access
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
