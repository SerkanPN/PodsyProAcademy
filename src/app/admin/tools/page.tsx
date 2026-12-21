import { ExternalLink, Github, Sparkles } from 'lucide-react';
import {
  createToolAction,
  deleteToolAction,
  toggleToolActiveAction,
} from '@/app/admin/actions';
import { requireRole } from '@/lib/auth/guards';
import { getSubdomainUrl } from '@/lib/config/domains';
import { hasNativeTool } from '@/lib/tools/registry';
import { loadToolsRegistry } from '@/lib/tools/registry.server';
import { pickI18n } from '@/lib/types';

export const dynamic = 'force-dynamic';

export default async function AdminToolsPage() {
  await requireRole(['admin']);
  const tools = await loadToolsRegistry({ includeInactive: true });

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900 dark:text-white">
            Araçlar Yönetimi (GitHub Uygulamaları &amp; Dahili Stüdyolar)
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Eklediğiniz harici veya dahili araçlar <code className="font-mono">tools.podsy.pro</code> adresinde öğrencilere otomatik listelenir.
          </p>
        </div>

        <a
          href={getSubdomainUrl('tools', '/')}
          className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-4 py-2 text-xs font-bold text-slate-700 hover:border-[#F1641E] hover:text-[#F1641E] dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
        >
          Araçlar Merkezini Gör
          <ExternalLink className="h-3.5 w-3.5" />
        </a>
      </div>

      {/* GitHub Reponuzu Bağlama Rehberi */}
      <div className="rounded-2xl border border-indigo-200 bg-indigo-50/70 p-4 text-xs text-indigo-950 dark:border-indigo-500/30 dark:bg-indigo-500/10 dark:text-indigo-200">
        <p className="font-bold">Bağımsız GitHub Araç Repolarını Ekleme Yöntemleri:</p>
        <ul className="mt-1.5 list-disc space-y-1 pl-4">
          <li>
            <strong>1. Canlı Yayınlanan Repo (En Hızlı):</strong> GitHub reponuzu Vercel / Cloudflare Pages / GitHub Pages üzerinde yayınlayıp URL&apos;sini aşağıdan <code className="font-mono">Uygulama İçi (iframe)</code> veya <code className="font-mono">Harici Yeni Sekme</code> olarak ekleyin — anında Tools Hub&apos;da açılır.
          </li>
          <li>
            <strong>2. Tek Dosya Standalone HTML Araçlar (örn. Takvim Oluşturucu):</strong> Dosyayı <code className="font-mono">public/tools/...</code> içine koyup URL olarak <code className="font-mono">/tools/...</code> verildiğinde doğrudan uygulama içinde çalışır.
          </li>
          <li>
            <strong>3. Dahili Next.js Stüdyo Modülü (örn. Movie-Ticket):</strong> Kaynak kodları doğrudan PodsyPro içine gömülüp <code className="font-mono">/tools/movie-ticket</code> rotasında sıfır ek sunucu maliyetiyle çalıştırılır.
          </li>
        </ul>
      </div>

      <form
        action={createToolAction}
        className="grid gap-3 rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900 sm:grid-cols-2"
      >
        <input
          name="slug"
          required
          placeholder="Kısa ad / slug (örn. calendar-creator)"
          className="rounded-lg border border-slate-300 bg-white px-3 py-2 font-mono text-xs dark:border-slate-700 dark:bg-slate-950"
        />
        <input
          name="name_tr"
          required
          placeholder="Araç Adı Türkçe (örn. Takvim Oluşturucu)"
          className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-950"
        />
        <input
          name="name_en"
          placeholder="Araç Adı İngilizce (boşsa TR kullanılır)"
          className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-950"
        />
        <input
          name="url"
          required
          placeholder="Canlı HTTPS URL veya dahili yol (/tools/...)"
          className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-950"
        />
        <input
          name="github_repo"
          placeholder="GitHub Repo URL (https://github.com/SerkanPN/...)"
          className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-950"
        />
        <select
          name="embed_mode"
          defaultValue="iframe"
          className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-950"
        >
          <option value="iframe">Açılış Şekli: Uygulama İçi (Gömülü Workspace)</option>
          <option value="external_sso">Açılış Şekli: Harici Bağlantı (Yeni Sekme)</option>
        </select>
        <input
          name="desc_tr"
          placeholder="Kısa açıklama (Türkçe)"
          className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-950"
        />
        <input
          name="desc_en"
          placeholder="Kısa açıklama (İngilizce — isteğe bağlı)"
          className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-950"
        />
        <div className="sm:col-span-2">
          <button
            type="submit"
            className="rounded-lg bg-[#F1641E] px-5 py-2 text-xs font-semibold text-white hover:bg-[#D95314]"
          >
            Aracı Kaydet / Güncelle
          </button>
        </div>
      </form>

      <div className="space-y-3">
        {tools.map((tool) => {
          const isBuiltinOnly = tool.id.startsWith('builtin-');
          const isNative = hasNativeTool(tool.slug);
          return (
            <div
              key={tool.id}
              className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900"
            >
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <p className="font-bold text-slate-900 dark:text-white">
                    {pickI18n(tool.name_i18n, 'tr', tool.slug)}{' '}
                    <code className="text-[11px] font-normal text-slate-400">
                      ({tool.slug})
                    </code>
                  </p>
                  {isNative && (
                    <span className="inline-flex items-center gap-1 rounded bg-emerald-100 px-2 py-0.5 text-[10px] font-bold text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-300">
                      <Sparkles className="h-3 w-3" />
                      Dahili Stüdyo
                    </span>
                  )}
                  <span
                    className={`rounded px-2 py-0.5 text-[10px] font-bold uppercase ${
                      tool.is_active
                        ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-300'
                        : 'bg-amber-100 text-amber-800 dark:bg-amber-500/20 dark:text-amber-300'
                    }`}
                  >
                    {tool.is_active ? 'Aktif' : 'Pasif'}
                  </span>
                </div>
                <div className="flex flex-wrap items-center gap-3 text-xs">
                  <a
                    href={getSubdomainUrl('tools', `/${tool.slug}`)}
                    className="font-medium text-[#F1641E] hover:underline"
                  >
                    /tools/{tool.slug}
                  </a>
                  {tool.github_repo && (
                    <a
                      href={tool.github_repo}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white"
                    >
                      <Github className="h-3 w-3" />
                      GitHub Repo
                    </a>
                  )}
                </div>
              </div>

              <div className="flex items-center gap-2">
                <a
                  href={getSubdomainUrl('tools', `/${tool.slug}`)}
                  className="rounded-lg border border-slate-300 px-3 py-1 text-xs font-semibold text-slate-700 hover:border-[#F1641E] hover:text-[#F1641E] dark:border-slate-700 dark:text-slate-200"
                >
                  Aç
                </a>
                {!isBuiltinOnly && (
                  <>
                    <form action={toggleToolActiveAction}>
                      <input type="hidden" name="id" value={tool.id} />
                      <input
                        type="hidden"
                        name="next_active"
                        value={tool.is_active ? 'false' : 'true'}
                      />
                      <button
                        type="submit"
                        className="rounded-lg border border-slate-300 px-3 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200"
                      >
                        {tool.is_active ? 'Gizle' : 'Aktifleştir'}
                      </button>
                    </form>
                    <form action={deleteToolAction}>
                      <input type="hidden" name="id" value={tool.id} />
                      <button
                        type="submit"
                        className="rounded-lg border border-rose-300 px-3 py-1 text-xs font-semibold text-rose-600 hover:bg-rose-50 dark:border-rose-500/40 dark:hover:bg-rose-500/10"
                      >
                        Kaldır
                      </button>
                    </form>
                  </>
                )}
              </div>
            </div>
          );
        })}
        {tools.length === 0 && (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center text-sm text-slate-500 dark:border-slate-700 dark:bg-slate-900">
            Henüz kayıtlı araç bulunmuyor.
          </div>
        )}
      </div>
    </div>
  );
}
