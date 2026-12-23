'use client';

import { useMemo, useState } from 'react';
import { Check, Search, ShieldCheck, Trophy } from 'lucide-react';
import { updateStoreLeaderboardMetricsAction } from '@/app/admin/actions';
import type { StorePlatform, StoreStatus } from '@/lib/types';

export interface AdminStoreRow {
  id: string;
  user_id: string;
  owner_name: string;
  owner_email: string;
  platform: StorePlatform;
  store_name: string;
  store_url: string | null;
  niche: string | null;
  status: StoreStatus;
  total_sales: number;
  total_revenue_usd: number;
  active_listings: number;
  show_on_leaderboard: boolean;
}

interface AdminLeaderboardClientProps {
  initialStores: AdminStoreRow[];
  metricsReady: boolean;
}

interface DraftState {
  totalSales: string;
  totalRevenueUsd: string;
  activeListings: string;
  showOnLeaderboard: boolean;
}

export function AdminLeaderboardClient({
  initialStores,
  metricsReady,
}: AdminLeaderboardClientProps) {
  const [stores, setStores] = useState<AdminStoreRow[]>(initialStores);
  const [search, setSearch] = useState('');
  const [drafts, setDrafts] = useState<Record<string, DraftState>>(() => {
    const map: Record<string, DraftState> = {};
    for (const s of initialStores) {
      map[s.id] = {
        totalSales: String(s.total_sales ?? 0),
        totalRevenueUsd: String(s.total_revenue_usd ?? 0),
        activeListings: String(s.active_listings ?? 0),
        showOnLeaderboard: s.show_on_leaderboard,
      };
    }
    return map;
  });
  const [savingId, setSavingId] = useState<string | null>(null);
  const [savedId, setSavedId] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Compute live preview of Top 10 eligible stores
  const top10Ids = useMemo(() => {
    const eligible = stores
      .filter(
        (s) =>
          s.show_on_leaderboard &&
          s.status !== 'disconnected' &&
          (s.total_sales > 0 || s.total_revenue_usd > 0)
      )
      .sort((a, b) => {
        if (b.total_revenue_usd !== a.total_revenue_usd) {
          return b.total_revenue_usd - a.total_revenue_usd;
        }
        return b.total_sales - a.total_sales;
      })
      .slice(0, 10);

    const rankMap = new Map<string, number>();
    eligible.forEach((s, idx) => rankMap.set(s.id, idx + 1));
    return rankMap;
  }, [stores]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = q
      ? stores.filter(
          (s) =>
            s.owner_name.toLowerCase().includes(q) ||
            s.owner_email.toLowerCase().includes(q) ||
            s.store_name.toLowerCase().includes(q) ||
            (s.niche || '').toLowerCase().includes(q) ||
            s.platform.toLowerCase().includes(q)
        )
      : stores;

    return [...list].sort((a, b) => {
      if (b.total_revenue_usd !== a.total_revenue_usd) {
        return b.total_revenue_usd - a.total_revenue_usd;
      }
      return b.total_sales - a.total_sales;
    });
  }, [stores, search]);

  async function handleSave(storeId: string) {
    const draft = drafts[storeId];
    if (!draft) return;

    setSavingId(storeId);
    setSavedId(null);
    setErrorMsg(null);

    const totalSales = Math.max(0, Math.floor(Number(draft.totalSales) || 0));
    const totalRevenueUsd = Math.max(0, Number(draft.totalRevenueUsd) || 0);
    const activeListings = Math.max(0, Math.floor(Number(draft.activeListings) || 0));

    const res = await updateStoreLeaderboardMetricsAction({
      storeId,
      totalSales,
      totalRevenueUsd,
      activeListings,
      showOnLeaderboard: draft.showOnLeaderboard,
    });

    setSavingId(null);
    if (!res.ok) {
      setErrorMsg(res.error || 'Kaydedilemedi.');
      return;
    }

    setStores((prev) =>
      prev.map((s) =>
        s.id === storeId
          ? {
              ...s,
              total_sales: totalSales,
              total_revenue_usd: Math.round(totalRevenueUsd * 100) / 100,
              active_listings: activeListings,
              show_on_leaderboard: draft.showOnLeaderboard,
            }
          : s
      )
    );
    setSavedId(storeId);
    window.setTimeout(() => {
      setSavedId((prev) => (prev === storeId ? null : prev));
    }, 2200);
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold tracking-wider text-[#F1641E] uppercase">
            <Trophy className="h-3.5 w-3.5" />
            <span>Top 10 Başarılı Satıcı Yönetimi</span>
          </div>
          <h1 className="mt-1 text-2xl font-extrabold text-slate-900 dark:text-white">
            Mağaza Satış ve Top 10 Sıralama Kontrolü
          </h1>
          <p className="mt-1 max-w-2xl text-xs leading-relaxed text-slate-500 dark:text-slate-400">
            Üyeler bu sıralamaya hiçbir şekilde müdahale edemez. Yalnızca yönetici tarafından satış
            ve ciro verisi girilen, aktif ve yayına açık en yüksek 10 mağaza üye panelindeki Top 10
            listesinde gösterilir.
          </p>
        </div>

        <div className="relative">
          <Search className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Öğrenci, e-posta veya mağaza ara..."
            className="w-64 rounded-xl border border-slate-200 bg-white py-2 pr-3 pl-8 text-xs text-slate-900 outline-none focus:border-[#F1641E] dark:border-slate-700 dark:bg-slate-900 dark:text-white"
          />
        </div>
      </div>

      {!metricsReady && (
        <div className="rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-xs font-medium text-amber-900 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-200">
          Veritabanı geçişi bekleniyor: Supabase SQL Editor üzerinde{' '}
          <code className="font-mono font-bold">0015_store_metrics_and_leaderboard.sql</code>{' '}
          dosyasını çalıştırın.
        </div>
      )}

      {errorMsg && (
        <div className="rounded-xl border border-rose-300 bg-rose-50 px-4 py-3 text-xs font-medium text-rose-800 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-200">
          {errorMsg}
        </div>
      )}

      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-3.5 text-xs dark:border-slate-800">
          <span className="font-semibold text-slate-700 dark:text-slate-200">
            Bağlı Mağazalar ({filtered.length}) · Top 10 Listesinde Yayında ({top10Ids.size}/10)
          </span>
          <span className="inline-flex items-center gap-1.5 text-[11px] text-emerald-700 dark:text-emerald-400">
            <ShieldCheck className="h-3.5 w-3.5" />
            Üyeler sadece kendi adlarını tam + yeşil görür, diğerleri maskeli (Se***) görünür
          </span>
        </div>

        {filtered.length === 0 ? (
          <div className="p-10 text-center text-xs text-slate-500">
            Henüz kayıtlı mağaza bulunmuyor.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[920px] text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-[11px] font-semibold text-slate-500 uppercase dark:border-slate-800 dark:bg-slate-950/40">
                  <th className="px-4 py-3">Top 10</th>
                  <th className="px-4 py-3">Öğrenci</th>
                  <th className="px-4 py-3">Mağaza & Platform</th>
                  <th className="px-4 py-3">Satış Adedi</th>
                  <th className="px-4 py-3">Toplam Ciro (USD)</th>
                  <th className="px-4 py-3">Aktif Ürün</th>
                  <th className="px-4 py-3">Listede Göster</th>
                  <th className="px-4 py-3 text-right">İşlem</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {filtered.map((s) => {
                  const rank = top10Ids.get(s.id);
                  const draft = drafts[s.id] || {
                    totalSales: '0',
                    totalRevenueUsd: '0',
                    activeListings: '0',
                    showOnLeaderboard: true,
                  };
                  const isSaving = savingId === s.id;
                  const isSaved = savedId === s.id;

                  return (
                    <tr
                      key={s.id}
                      className={
                        rank
                          ? 'bg-emerald-50/40 dark:bg-emerald-500/5'
                          : 'hover:bg-slate-50/60 dark:hover:bg-slate-800/30'
                      }
                    >
                      <td className="px-4 py-3 font-mono font-bold tabular-nums">
                        {rank ? (
                          <span className="inline-flex h-6 w-8 items-center justify-center rounded bg-emerald-600 text-[11px] text-white">
                            #{rank}
                          </span>
                        ) : (
                          <span className="text-slate-400">—</span>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        <p className="font-semibold text-slate-900 dark:text-white">
                          {s.owner_name}
                        </p>
                        <p className="text-[11px] text-slate-500">{s.owner_email}</p>
                      </td>
                      <td className="px-4 py-3">
                        <p className="font-semibold text-slate-900 dark:text-white">
                          {s.store_name}
                        </p>
                        <p className="text-[11px] text-slate-500">
                          {s.platform.toUpperCase()}
                          {s.niche ? ` · ${s.niche}` : ''} · {s.status}
                        </p>
                      </td>
                      <td className="px-4 py-3">
                        <input
                          type="number"
                          min={0}
                          step={1}
                          value={draft.totalSales}
                          onChange={(e) =>
                            setDrafts((prev) => ({
                              ...prev,
                              [s.id]: { ...draft, totalSales: e.target.value },
                            }))
                          }
                          className="w-24 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 font-mono text-xs tabular-nums text-slate-900 outline-none focus:border-[#F1641E] dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                        />
                      </td>
                      <td className="px-4 py-3">
                        <input
                          type="number"
                          min={0}
                          step="0.01"
                          value={draft.totalRevenueUsd}
                          onChange={(e) =>
                            setDrafts((prev) => ({
                              ...prev,
                              [s.id]: { ...draft, totalRevenueUsd: e.target.value },
                            }))
                          }
                          className="w-28 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 font-mono text-xs tabular-nums text-slate-900 outline-none focus:border-[#F1641E] dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                        />
                      </td>
                      <td className="px-4 py-3">
                        <input
                          type="number"
                          min={0}
                          step={1}
                          value={draft.activeListings}
                          onChange={(e) =>
                            setDrafts((prev) => ({
                              ...prev,
                              [s.id]: { ...draft, activeListings: e.target.value },
                            }))
                          }
                          className="w-20 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 font-mono text-xs tabular-nums text-slate-900 outline-none focus:border-[#F1641E] dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                        />
                      </td>
                      <td className="px-4 py-3">
                        <label className="inline-flex cursor-pointer items-center gap-2">
                          <input
                            type="checkbox"
                            checked={draft.showOnLeaderboard}
                            onChange={(e) =>
                              setDrafts((prev) => ({
                                ...prev,
                                [s.id]: { ...draft, showOnLeaderboard: e.target.checked },
                              }))
                            }
                            className="h-4 w-4 rounded border-slate-300 text-[#F1641E] focus:ring-[#F1641E]"
                          />
                          <span className="text-[11px] font-medium text-slate-700 dark:text-slate-300">
                            {draft.showOnLeaderboard ? 'Açık' : 'Gizli'}
                          </span>
                        </label>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <button
                          type="button"
                          disabled={isSaving}
                          onClick={() => handleSave(s.id)}
                          className="inline-flex items-center gap-1 rounded-lg bg-[#F1641E] px-3 py-1.5 text-[11px] font-semibold text-white transition hover:bg-[#D95314] disabled:opacity-50"
                        >
                          {isSaved ? (
                            <>
                              <Check className="h-3 w-3" />
                              Kaydedildi
                            </>
                          ) : isSaving ? (
                            '...'
                          ) : (
                            'Kaydet'
                          )}
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
