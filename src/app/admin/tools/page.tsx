import { createClient } from '@/lib/supabase/server';
import { createToolAction, deleteToolAction } from '@/app/admin/actions';
import { pickI18n, type ToolItem } from '@/lib/types';

export const dynamic = 'force-dynamic';

export default async function AdminToolsPage() {
  const supabase = await createClient();
  const { data: tools } = await supabase
    .from('tools_registry')
    .select('*')
    .order('sort_order', { ascending: true });

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-extrabold text-slate-900 dark:text-white">
          Tools Registry (GitHub Apps)
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          Add your existing GitHub tools so they appear dynamically on <code className="font-mono">tools.podsy.pro</code>.
        </p>
      </div>

      <form
        action={createToolAction}
        className="grid gap-3 rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900 sm:grid-cols-2"
      >
        <input
          name="slug"
          required
          placeholder="slug (e.g. workflow-365)"
          className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-950"
        />
        <input
          name="name_en"
          required
          placeholder="Tool Name (e.g. 365 Workflow App)"
          className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-950"
        />
        <input
          name="url"
          required
          placeholder="Live URL (https://...)"
          className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-950"
        />
        <input
          name="github_repo"
          placeholder="GitHub Repo URL (optional)"
          className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-950"
        />
        <input
          name="desc_en"
          placeholder="Short description"
          className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-950 sm:col-span-2"
        />
        <div className="sm:col-span-2">
          <button
            type="submit"
            className="rounded-lg bg-indigo-600 px-5 py-2 text-xs font-semibold text-white hover:bg-indigo-700"
          >
            Add Tool
          </button>
        </div>
      </form>

      <div className="space-y-3">
        {((tools || []) as ToolItem[]).map((tool) => (
          <div
            key={tool.id}
            className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900"
          >
            <div>
              <p className="font-bold text-slate-900 dark:text-white">
                {pickI18n(tool.name_i18n, 'en', tool.slug)}{' '}
                <code className="text-[11px] font-normal text-slate-400">({tool.slug})</code>
              </p>
              <a
                href={tool.url}
                target="_blank"
                rel="noopener noreferrer"
                className="text-xs text-indigo-600 hover:underline"
              >
                {tool.url}
              </a>
            </div>
            <form action={deleteToolAction}>
              <input type="hidden" name="id" value={tool.id} />
              <button
                type="submit"
                className="rounded-lg border border-rose-300 px-3 py-1 text-xs font-semibold text-rose-600 hover:bg-rose-50"
              >
                Remove
              </button>
            </form>
          </div>
        ))}
      </div>
    </div>
  );
}
