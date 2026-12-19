import { requireAuth, hasRoleAccess } from '@/lib/auth/guards';
import { createClient } from '@/lib/supabase/server';
import { AppHeader } from '@/components/AppHeader';
import { getSubdomainUrl } from '@/lib/config/domains';
import { pickI18n, type ToolItem, type UserRole } from '@/lib/types';
import { ExternalLink, Lock, Wrench } from 'lucide-react';

export const dynamic = 'force-dynamic';

export default async function ToolsHubPage() {
  const { profile } = await requireAuth(getSubdomainUrl('tools', '/'));
  const locale = profile.preferred_locale || 'en';
  const supabase = await createClient();

  const { data: tools } = await supabase
    .from('tools_registry')
    .select('*')
    .eq('is_active', true)
    .order('sort_order', { ascending: true });

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950">
      <AppHeader active="tools" profile={profile} />
      <main className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
        <div className="mb-8">
          <h1 className="text-3xl font-extrabold text-slate-900 dark:text-white">
            PodsyPro Tools Hub
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Unified SSO launcher for your connected GitHub automation & creation tools.
          </p>
        </div>

        {!tools || tools.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center text-sm text-slate-500 dark:border-slate-700 dark:bg-slate-900">
            No tools registered yet. Connect your GitHub tools from{' '}
            <a
              href={getSubdomainUrl('admin', '/tools')}
              className="font-semibold text-indigo-600 hover:underline"
            >
              admin.podsy.pro/tools
            </a>
            .
          </div>
        ) : (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {(tools as ToolItem[]).map((tool) => {
              const allowed = hasRoleAccess(profile.role, tool.required_role as UserRole[]);
              return (
                <div
                  key={tool.id}
                  className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900"
                >
                  <div>
                    <div className="mb-4 flex items-center justify-between">
                      <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600 dark:bg-indigo-950/60 dark:text-indigo-400">
                        <Wrench className="h-5 w-5" />
                      </span>
                      {!allowed && (
                        <span className="inline-flex items-center gap-1 rounded bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-800 dark:bg-amber-950/60 dark:text-amber-300">
                          <Lock className="h-3 w-3" />
                          Locked
                        </span>
                      )}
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
                      <a
                        href={tool.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-indigo-600 py-2 text-xs font-semibold text-white transition hover:bg-indigo-700"
                      >
                        Open Tool
                        <ExternalLink className="h-3.5 w-3.5" />
                      </a>
                    ) : (
                      <a
                        href={getSubdomainUrl('root', '/pricing')}
                        className="inline-flex w-full items-center justify-center rounded-lg border border-slate-300 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200"
                      >
                        Upgrade to Unlock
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
