'use client';

import { useCallback, useEffect, useState } from 'react';
import {
  AlertTriangle,
  Check,
  ExternalLink,
  Flag,
  Image as ImageIcon,
  Palette,
  RefreshCw,
  Search,
  Trash2,
  User,
  X,
} from 'lucide-react';
import type { UserDesignItem, UserDesignStatus } from '@/lib/etsy/designs';

interface DesignsStats {
  total: number;
  flagged: number;
  published: number;
  users: number;
}

const STATUS_META: Record<UserDesignStatus, { label: string; badge: string }> = {
  draft: {
    label: 'Taslak',
    badge: 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300',
  },
  published: {
    label: 'Yayınlandı',
    badge: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300',
  },
  flagged: {
    label: 'İncelemede',
    badge: 'bg-amber-100 text-amber-800 dark:bg-amber-500/20 dark:text-amber-300',
  },
  archived: {
    label: 'Arşiv',
    badge: 'bg-slate-200 text-slate-600 dark:bg-slate-700/50 dark:text-slate-300',
  },
};

function safeUrl(raw?: string | null): string | null {
  if (!raw) return null;
  try {
    const parsed = new URL(raw);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:' ? parsed.toString() : null;
  } catch {
    return null;
  }
}

function fmtDate(iso?: string | null): string {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleString('tr-TR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function AdminDesignsTab() {
  const [designs, setDesigns] = useState<UserDesignItem[]>([]);
  const [stats, setStats] = useState<DesignsStats>({ total: 0, flagged: 0, published: 0, users: 0 });
  const [ready, setReady] = useState(true);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [statusFilter, setStatusFilter] = useState('all');
  const [searchQ, setSearchQ] = useState('');

  const [selected, setSelected] = useState<UserDesignItem | null>(null);
  const [modStatus, setModStatus] = useState<UserDesignStatus>('draft');
  const [modNote, setModNote] = useState('');
  const [savingMod, setSavingMod] = useState(false);
  const [modSuccess, setModSuccess] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const loadDesigns = useCallback(async (q: string, st: string) => {
    setLoading(true);
    setErrorMsg(null);
    try {
      const params = new URLSearchParams();
      if (q.trim()) params.set('q', q.trim());
      if (st && st !== 'all') params.set('status', st);
      const res = await fetch(`/api/admin/designs?${params.toString()}`, { cache: 'no-store' });
      const json = (await res.json()) as {
        ready?: boolean;
        designs?: UserDesignItem[];
        stats?: DesignsStats;
        error?: string;
      };
      if (!res.ok) {
        setErrorMsg(json.error || 'Tasarımlar yüklenemedi.');
        return;
      }
      setReady(json.ready !== false);
      setDesigns(json.designs || []);
      if (json.stats) setStats(json.stats);
    } catch {
      setErrorMsg('Sunucuya bağlanırken bir hata oluştu.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadDesigns(searchQ, statusFilter);
  }, [statusFilter, loadDesigns]);

  function openDetail(item: UserDesignItem) {
    setSelected(item);
    setModStatus(item.status);
    setModNote(item.admin_note || '');
    setModSuccess(null);
    setConfirmDeleteId(null);
  }

  async function handleSaveModeration(e: React.FormEvent) {
    e.preventDefault();
    if (!selected) return;
    setSavingMod(true);
    setModSuccess(null);
    setErrorMsg(null);
    try {
      const res = await fetch('/api/admin/designs', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: selected.id,
          status: modStatus,
          admin_note: modNote.trim() || null,
        }),
      });
      const json = (await res.json()) as { ok?: boolean; design?: UserDesignItem; error?: string };
      if (!res.ok || !json.design) {
        setErrorMsg(json.error || 'Moderasyon güncellenemedi.');
        return;
      }
      const updated: UserDesignItem = { ...json.design, profile: selected.profile };
      setDesigns((prev) => prev.map((d) => (d.id === updated.id ? updated : d)));
      setSelected(updated);
      setModSuccess('Durum ve moderasyon notu kaydedildi.');
    } catch {
      setErrorMsg('Moderasyon isteği başarısız.');
    } finally {
      setSavingMod(false);
    }
  }

  async function handleDelete(id: string) {
    try {
      const res = await fetch(`/api/admin/designs?id=${encodeURIComponent(id)}`, {
        method: 'DELETE',
      });
      if (res.ok) {
        setDesigns((prev) => prev.filter((d) => d.id !== id));
        setSelected(null);
        setConfirmDeleteId(null);
      }
    } catch {
      setErrorMsg('Tasarım silinemedi.');
    }
  }

  return (
    <div className="mt-4 space-y-5">
      {!ready && (
        <div className="flex items-start gap-3 rounded-2xl border border-amber-300 bg-amber-50 p-4 text-xs text-amber-900 dark:border-amber-500/40 dark:bg-amber-500/10 dark:text-amber-200">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" />
          <div>
            <p className="font-bold">Kullanıcı tasarım arşivi tablosu henüz oluşturulmamış.</p>
            <p className="mt-1">
              Tüm üyelerin ürettiği tasarımları, mock-up görsellerini ve açıklamaları saklayıp incelemek için Supabase SQL Editor&apos;da{' '}
              <code className="rounded bg-amber-100 px-1.5 py-0.5 font-mono font-semibold dark:bg-amber-900/40">
                supabase/migrations/0020_user_designs_archive.sql
              </code>{' '}
              dosyasını çalıştırın.
            </p>
          </div>
        </div>
      )}

      {/* Mini KPI strip */}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-slate-950">
          <span className="text-[11px] font-medium text-slate-500">Kayıtlı Tasarım</span>
          <p className="mt-1 font-mono text-2xl font-extrabold text-slate-900 dark:text-white">
            {stats.total}
          </p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-slate-950">
          <span className="text-[11px] font-medium text-slate-500">Üreten Üye Sayısı</span>
          <p className="mt-1 font-mono text-2xl font-extrabold text-indigo-600 dark:text-indigo-400">
            {stats.users}
          </p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-slate-950">
          <span className="text-[11px] font-medium text-slate-500">Etsy&apos;ye Gönderilen</span>
          <p className="mt-1 font-mono text-2xl font-extrabold text-emerald-600 dark:text-emerald-400">
            {stats.published}
          </p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-slate-950">
          <span className="text-[11px] font-medium text-slate-500">İncelemede (Flagged)</span>
          <p className="mt-1 font-mono text-2xl font-extrabold text-amber-600 dark:text-amber-400">
            {stats.flagged}
          </p>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-1.5">
          {(['all', 'flagged', 'published', 'draft', 'archived'] as const).map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setStatusFilter(st)}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                statusFilter === st
                  ? 'bg-[#F1641E] text-white'
                  : 'border border-slate-200 bg-slate-50 text-slate-700 hover:border-[#F1641E] dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200'
              }`}
            >
              {st === 'all' ? 'Tümü' : STATUS_META[st].label}
            </button>
          ))}
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            void loadDesigns(searchQ, statusFilter);
          }}
          className="flex items-center gap-2"
        >
          <div className="relative">
            <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={searchQ}
              onChange={(e) => setSearchQ(e.target.value)}
              placeholder="Başlık, açıklama, prompt..."
              className="w-56 rounded-lg border border-slate-300 bg-white py-1.5 pr-3 pl-8 text-xs text-slate-900 placeholder:text-slate-400 focus:border-[#F1641E] focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-white"
            />
          </div>
          <button
            type="submit"
            disabled={loading}
            className="rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-slate-700 dark:bg-[#F1641E] dark:hover:bg-[#d85415]"
          >
            Ara
          </button>
          <button
            type="button"
            onClick={() => void loadDesigns(searchQ, statusFilter)}
            disabled={loading}
            className="rounded-lg border border-slate-300 p-1.5 text-slate-600 hover:border-[#F1641E] hover:text-[#F1641E] dark:border-slate-700 dark:text-slate-300"
            title="Yenile"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
          </button>
        </form>
      </div>

      {errorMsg && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-xs text-rose-700 dark:border-rose-500/40 dark:bg-rose-500/10 dark:text-rose-200">
          {errorMsg}
        </div>
      )}

      {loading ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <div
              key={i}
              className="h-56 animate-pulse rounded-xl border border-slate-200 bg-slate-100 dark:border-slate-800 dark:bg-slate-800/40"
            />
          ))}
        </div>
      ) : designs.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-300 p-10 text-center text-xs text-slate-500 dark:border-slate-700">
          Kriterlere uygun kullanıcı tasarımı bulunamadı.
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {designs.map((item) => {
            const thumb = item.mockup_image_url || item.design_image_url;
            const meta = STATUS_META[item.status] || STATUS_META.draft;
            const etsyHref = safeUrl(item.etsy_listing_url);
            return (
              <div
                key={item.id}
                className="flex flex-col overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm transition hover:border-[#F1641E] dark:border-slate-800 dark:bg-slate-950"
              >
                <div className="relative aspect-[4/3] w-full overflow-hidden bg-slate-100 dark:bg-slate-900">
                  {thumb ? (
                    <img src={thumb} alt={item.title} className="h-full w-full object-cover" />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center text-slate-400">
                      <ImageIcon className="h-8 w-8" />
                    </div>
                  )}
                  <span
                    className={`absolute top-2 left-2 rounded-md px-2 py-0.5 text-[10px] font-bold shadow ${meta.badge}`}
                  >
                    {meta.label}
                  </span>
                  <span className="absolute right-2 bottom-2 rounded bg-black/70 px-1.5 py-0.5 font-mono text-[10px] text-white">
                    Rev {item.revision_count}
                  </span>
                </div>

                <div className="flex flex-1 flex-col gap-2 p-3.5 text-xs">
                  <div className="min-w-0">
                    <h3 className="truncate font-bold text-slate-900 dark:text-white">
                      {item.title || 'Adsız Tasarım'}
                    </h3>
                    <div className="mt-1 flex items-center gap-1.5 text-[11px] text-slate-500">
                      <User className="h-3 w-3 shrink-0" />
                      <span className="truncate">
                        {item.profile?.full_name || 'Üye'} ·{' '}
                        {item.profile?.email || item.user_id.slice(0, 8)}
                      </span>
                    </div>
                    <div className="mt-1 flex flex-wrap items-center gap-2 font-mono text-[10px] text-slate-500">
                      {item.tool_slug && (
                        <span className="inline-flex items-center gap-1 text-[#F1641E]">
                          <Palette className="h-3 w-3" />
                          {item.tool_slug}
                        </span>
                      )}
                      <span>{fmtDate(item.updated_at)}</span>
                    </div>
                  </div>

                  {item.description && (
                    <p className="line-clamp-2 text-[11px] text-slate-500">{item.description}</p>
                  )}

                  <div className="mt-auto flex items-center justify-between gap-2 pt-2">
                    <button
                      type="button"
                      onClick={() => openDetail(item)}
                      className="flex-1 rounded-lg bg-slate-100 px-3 py-1.5 text-[11px] font-bold text-slate-800 transition hover:bg-[#F1641E] hover:text-white dark:bg-slate-800 dark:text-slate-200"
                    >
                      İncele &amp; Yönet
                    </button>
                    {etsyHref && (
                      <a
                        href={etsyHref}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="rounded-lg border border-slate-200 p-1.5 text-emerald-600 hover:border-emerald-500 dark:border-slate-700"
                        title="Etsy'de aç"
                      >
                        <ExternalLink className="h-3.5 w-3.5" />
                      </a>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Detail & Moderation Modal */}
      {selected && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 p-4 backdrop-blur-sm"
          onClick={() => setSelected(null)}
        >
          <div
            className="flex max-h-[90vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl dark:border-slate-800 dark:bg-slate-900"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4 border-b border-slate-200 px-6 py-4 dark:border-slate-800">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span
                    className={`rounded-md px-2 py-0.5 text-[11px] font-semibold ${
                      (STATUS_META[selected.status] || STATUS_META.draft).badge
                    }`}
                  >
                    {(STATUS_META[selected.status] || STATUS_META.draft).label}
                  </span>
                  <span className="font-mono text-[11px] text-slate-500">
                    Rev {selected.revision_count} · {fmtDate(selected.updated_at)}
                  </span>
                  <span className="font-mono text-[11px] text-slate-400">
                    Kaynak: {selected.source}
                  </span>
                </div>
                <h2 className="mt-1 truncate text-lg font-extrabold text-slate-900 dark:text-white">
                  {selected.title || 'Adsız Tasarım'}
                </h2>
                <p className="text-xs text-slate-500">
                  {selected.profile?.full_name || 'Üye'} ·{' '}
                  {selected.profile?.email || selected.user_id}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelected(null)}
                className="rounded-lg border border-slate-200 p-1.5 text-slate-500 hover:text-slate-900 dark:border-slate-700 dark:hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="flex-1 space-y-5 overflow-y-auto px-6 py-5 text-xs">
              {/* Previews */}
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 dark:border-slate-800 dark:bg-slate-950">
                  <p className="mb-2 text-[10px] font-bold uppercase tracking-wide text-slate-500">
                    Ham Tasarım Görseli
                  </p>
                  {selected.design_image_url ? (
                    <img
                      src={selected.design_image_url}
                      alt={selected.title}
                      className="max-h-72 w-full rounded-lg object-contain"
                    />
                  ) : (
                    <div className="flex h-48 items-center justify-center rounded-lg border border-dashed border-slate-300 text-slate-400 dark:border-slate-700">
                      Görsel kaydedilmemiş
                    </div>
                  )}
                </div>
                <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 dark:border-slate-800 dark:bg-slate-950">
                  <p className="mb-2 text-[10px] font-bold uppercase tracking-wide text-slate-500">
                    Mock-up Görseli
                  </p>
                  {selected.mockup_image_url ? (
                    <img
                      src={selected.mockup_image_url}
                      alt={selected.title}
                      className="max-h-72 w-full rounded-lg object-contain"
                    />
                  ) : (
                    <div className="flex h-48 items-center justify-center rounded-lg border border-dashed border-slate-300 text-slate-400 dark:border-slate-700">
                      Mock-up kaydedilmemiş
                    </div>
                  )}
                </div>
              </div>

              {/* Metadata */}
              <div className="grid gap-3 sm:grid-cols-4">
                <div className="rounded-xl border border-slate-200 p-3 dark:border-slate-800">
                  <p className="text-[10px] text-slate-500">Niş</p>
                  <p className="mt-0.5 font-semibold text-slate-900 dark:text-white">
                    {selected.niche || '—'}
                  </p>
                </div>
                <div className="rounded-xl border border-slate-200 p-3 dark:border-slate-800">
                  <p className="text-[10px] text-slate-500">Araç</p>
                  <p className="mt-0.5 font-mono font-semibold text-[#F1641E]">
                    {selected.tool_slug || '—'}
                  </p>
                </div>
                <div className="rounded-xl border border-slate-200 p-3 dark:border-slate-800">
                  <p className="text-[10px] text-slate-500">Fiyat / Stok</p>
                  <p className="mt-0.5 font-mono font-semibold text-slate-900 dark:text-white">
                    ${Number(selected.price_usd || 0).toFixed(2)} · {selected.quantity} adet
                  </p>
                </div>
                <div className="rounded-xl border border-slate-200 p-3 dark:border-slate-800">
                  <p className="text-[10px] text-slate-500">Etsy İlan</p>
                  {safeUrl(selected.etsy_listing_url) ? (
                    <a
                      href={safeUrl(selected.etsy_listing_url)!}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="mt-0.5 inline-flex items-center gap-1 font-semibold text-emerald-600 hover:underline"
                    >
                      #{selected.etsy_listing_id || 'Aç'} <ExternalLink className="h-3 w-3" />
                    </a>
                  ) : (
                    <p className="mt-0.5 text-slate-500">Henüz yayınlanmadı</p>
                  )}
                </div>
              </div>

              {/* Tags */}
              {Array.isArray(selected.tags) && selected.tags.length > 0 && (
                <div>
                  <p className="mb-1.5 text-[10px] font-bold uppercase tracking-wide text-slate-500">
                    Etiketler ({selected.tags.length})
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {selected.tags.map((tag) => (
                      <span
                        key={tag}
                        className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-700 dark:bg-slate-800 dark:text-slate-200"
                      >
                        {tag}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {/* Description */}
              <div>
                <p className="mb-1.5 text-[10px] font-bold uppercase tracking-wide text-slate-500">
                  Açıklama Metni
                </p>
                <div className="whitespace-pre-wrap rounded-xl border border-slate-200 bg-slate-50 p-3.5 leading-relaxed text-slate-800 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-200">
                  {selected.description || '—'}
                </div>
              </div>

              {/* AI Prompt if recorded */}
              {selected.ai_prompt && (
                <div>
                  <p className="mb-1.5 text-[10px] font-bold uppercase tracking-wide text-slate-500">
                    PodsyPro AI Prompt
                  </p>
                  <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 font-mono text-[11px] text-slate-700 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-300">
                    {selected.ai_prompt}
                  </div>
                </div>
              )}

              {/* Moderation Controls */}
              <form
                onSubmit={handleSaveModeration}
                className="space-y-3 rounded-xl border border-amber-300/60 bg-amber-50/50 p-4 dark:border-amber-500/30 dark:bg-amber-500/5"
              >
                <div className="flex items-center gap-2 font-bold text-slate-900 dark:text-white">
                  <Flag className="h-4 w-4 text-amber-600" />
                  <span>Güvenlik &amp; Moderasyon İşlemi</span>
                </div>
                <div className="grid gap-3 sm:grid-cols-3">
                  <div>
                    <label className="text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                      Durum
                    </label>
                    <select
                      value={modStatus}
                      onChange={(e) => setModStatus(e.target.value as UserDesignStatus)}
                      className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs font-semibold dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                    >
                      <option value="draft">Taslak</option>
                      <option value="published">Yayınlandı</option>
                      <option value="flagged">İncelemeye Al (Flag)</option>
                      <option value="archived">Arşivle</option>
                    </select>
                  </div>
                  <div className="sm:col-span-2">
                    <label className="text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                      Yönetici / Güvenlik Notu
                    </label>
                    <input
                      type="text"
                      value={modNote}
                      onChange={(e) => setModNote(e.target.value)}
                      placeholder="Örn: Telif kontrolü gerekli, kullanıcıya uyarı verildi..."
                      className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                    />
                  </div>
                </div>

                {modSuccess && (
                  <div className="flex items-center gap-1.5 text-xs font-semibold text-emerald-700 dark:text-emerald-300">
                    <Check className="h-3.5 w-3.5" />
                    <span>{modSuccess}</span>
                  </div>
                )}

                <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                  {confirmDeleteId === selected.id ? (
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => void handleDelete(selected.id)}
                        className="rounded-lg bg-rose-600 px-3 py-1.5 text-xs font-bold text-white"
                      >
                        Kalıcı Olarak Sil
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(null)}
                        className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-600 dark:border-slate-700 dark:text-slate-300"
                      >
                        Vazgeç
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteId(selected.id)}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-rose-300 px-3 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-50 dark:border-rose-500/40 dark:text-rose-300 dark:hover:bg-rose-500/15"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      Tasarımı Sil
                    </button>
                  )}

                  <button
                    type="submit"
                    disabled={savingMod}
                    className="rounded-lg bg-[#F1641E] px-4 py-1.5 text-xs font-bold text-white transition hover:bg-[#d85415] disabled:opacity-60"
                  >
                    {savingMod ? 'Kaydediliyor...' : 'Moderasyon Kaydet'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
