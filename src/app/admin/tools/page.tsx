import { createAdminClient } from '@/lib/supabase/admin';
import { requireRole } from '@/lib/auth/guards';
import { createToolAction, deleteToolAction } from '@/app/admin/actions';
import { pickI18n, type ToolItem } from '@/lib/types';

export const dynamic = 'force-dynamic';

export default async function AdminToolsPage() {
  await requireRole(['admin']);
  const admin = createAdminClient();
  const { data: tools } = await admin
    .from('tools_registry')
    .select('*')
    .order('sort_order', { ascending: true });

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-extrabold text-slate-900 dark:text-white">
          Araçlar Yönetimi (GitHub Uygulamaları)
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          Eklediğiniz araçlar <code className="font-mono">tools.podsy.pro</code> adresinde öğrencilere otomatik olarak listelenir.
        </p>
      </div>

      <form
        action={createToolAction}
        className="grid gap-3 rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900 sm:grid-cols-2"
      >
        <input
          name="slug"
          required
          placeholder="Kısa ad / slug (örn. workflow-365)"
          className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-950"
        />
        <input
          name="name_en"
          required
          placeholder="Araç Adı (örn. 365 İş Akışı Uygulaması)"
          className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-950"
        />
        <input
          name="url"
          required
          placeholder="Canlı Bağlantı URL (https://...)"
          className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-950"
        />
        <input
          name="github_repo"
          placeholder="GitHub Repo URL (isteğe bağlı)"
          className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-950"
        />
        <input
          name="desc_en"
          placeholder="Kısa açıklama"
          className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-950 sm:col-span-2"
        />
        <div className="sm:col-span-2">
          <button
            type="submit"
            className="rounded-lg bg-[#F1641E] px-5 py-2 text-xs font-semibold text-white hover:bg-[#D95314]"
          >
            Araç Ekle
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
                {pickI18n(tool.name_i18n, 'tr', tool.slug)}{' '}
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
                className="rounded-lg border border-rose-300 px-3 py-1 text-xs font-semibold text-rose-600 hover:bg-rose-50 dark:border-rose-500/40 dark:hover:bg-rose-500/10"
              >
                Kaldır
              </button>
            </form>
          </div>
        ))}
        {(!tools || tools.length === 0) && (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center text-sm text-slate-500 dark:border-slate-700 dark:bg-slate-900">
            Henüz kayıtlı araç bulunmuyor.
          </div>
        )}
      </div>
    </div>
  );
}
