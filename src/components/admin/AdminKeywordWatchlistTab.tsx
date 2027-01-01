'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  CheckCircle2,
  ExternalLink,
  FileSpreadsheet,
  Filter,
  Pause,
  Play,
  Plus,
  RefreshCw,
  Search,
  Sparkles,
  Square,
  Store,
  Trash2,
  TrendingUp,
  Upload,
} from 'lucide-react';
import { computeKeywordOpportunityScore } from '@/lib/etsy/opportunity';

interface WatchlistRow {
  id: string;
  keyword: string;
  normalized_keyword: string;
  category: string | null;
  source_batch: string | null;
  status: 'active' | 'paused';
  priority: number;
  min_views: number;
  min_favorers: number;
  min_shop_sales: number;
  max_results: number;
  last_analyzed_date: string | null;
  last_analyzed_at: string | null;
  last_total_count: number;
  last_fetched_count: number;
  last_qualified_count: number;
  last_avg_price: number;
  run_count: number;
  last_error: string | null;
}

interface KeywordSnapshotRow {
  id: string;
  keyword: string;
  snapshot_date: string;
  etsy_total_count: number;
  fetched_count: number;
  qualified_count: number;
  skipped_low_signal: number;
  avg_price: number;
  median_price: number;
  avg_views: number;
  avg_favorers: number;
  digital_ratio: number;
  delta_total_count: number;
  delta_avg_views: number;
  delta_avg_favorers: number;
}

interface TrackedListingRow {
  listing_id: number;
  shop_id: number | null;
  shop_name: string | null;
  source_keyword: string | null;
  title: string;
  price: number;
  currency_code: string;
  views: number;
  num_favorers: number;
  last_delta_views: number;
  last_delta_favs: number;
  last_checked_date: string | null;
}

interface TrackedShopRow {
  shop_id: number;
  shop_name: string;
  source_keyword: string | null;
  transaction_sold_count: number;
  listing_active_count: number;
  review_count: number;
  review_average: number;
  last_delta_sales: number;
  last_delta_reviews: number;
  last_synced_date: string | null;
}

interface AutomationRunRow {
  id: string;
  trigger_type: string;
  keywords_processed: number;
  shops_expanded: number;
  listings_refreshed: number;
  new_qualified_listings: number;
  skipped_low_signal: number;
  errors_count: number;
  duration_ms: number;
  created_at: string;
}

interface WatchlistStats {
  totalKeywords: number;
  activeKeywords: number;
  pendingKeywordsToday: number;
  trackedListingsCount: number;
  trackedShopsCount: number;
}

type SubView = 'keywords' | 'snapshots' | 'listings' | 'shops' | 'runs';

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

function fmtDelta(val: number): string {
  if (!val) return '0';
  return val > 0 ? `+${val.toLocaleString('tr-TR')}` : val.toLocaleString('tr-TR');
}

export function AdminKeywordWatchlistTab() {
  const [tablesReady, setTablesReady] = useState(true);
  const [loading, setLoading] = useState(true);
  const [subView, setSubView] = useState<SubView>('keywords');
  const [searchQ, setSearchQ] = useState('');

  const [keywords, setKeywords] = useState<WatchlistRow[]>([]);
  const [snapshots, setSnapshots] = useState<KeywordSnapshotRow[]>([]);
  const [trackedListings, setTrackedListings] = useState<TrackedListingRow[]>([]);
  const [trackedShops, setTrackedShops] = useState<TrackedShopRow[]>([]);
  const [runs, setRuns] = useState<AutomationRunRow[]>([]);
  const [stats, setStats] = useState<WatchlistStats>({
    totalKeywords: 0,
    activeKeywords: 0,
    pendingKeywordsToday: 0,
    trackedListingsCount: 0,
    trackedShopsCount: 0,
  });

  // Upload / manual entry state
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [manualText, setManualText] = useState('');
  const [categoryInput, setCategoryInput] = useState('');
  const [minViews, setMinViews] = useState(20);
  const [minFavorers, setMinFavorers] = useState(2);
  const [minShopSales, setMinShopSales] = useState(5);
  const [importing, setImporting] = useState(false);

  // Batch runner state
  const [runningBatch, setRunningBatch] = useState(false);
  const [autoChaining, setAutoChaining] = useState(false);
  const stopChainRef = useRef(false);
  const [statusBanner, setStatusBanner] = useState<{
    type: 'ok' | 'error';
    text: string;
  } | null>(null);

  const loadData = useCallback(async (q = '') => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (q.trim()) params.set('q', q.trim());
      const res = await fetch(`/api/admin/keyword-watchlist?${params.toString()}`, {
        cache: 'no-store',
      });
      const json = (await res.json()) as {
        tablesReady?: boolean;
        keywords?: WatchlistRow[];
        snapshots?: KeywordSnapshotRow[];
        trackedListings?: TrackedListingRow[];
        trackedShops?: TrackedShopRow[];
        runs?: AutomationRunRow[];
        stats?: WatchlistStats;
        error?: string;
      };
      if (!res.ok) {
        setStatusBanner({ type: 'error', text: json.error || 'Veriler yüklenemedi.' });
        return;
      }
      setTablesReady(json.tablesReady !== false);
      setKeywords(json.keywords || []);
      setSnapshots(json.snapshots || []);
      setTrackedListings(json.trackedListings || []);
      setTrackedShops(json.trackedShops || []);
      setRuns(json.runs || []);
      if (json.stats) setStats(json.stats);
    } catch {
      setStatusBanner({ type: 'error', text: 'Sunucu ile bağlantı kurulamadı.' });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadData('');
  }, [loadData]);

  const handleImportFileOrText = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedFile && !manualText.trim()) {
      setStatusBanner({
        type: 'error',
        text: 'Lütfen bir Excel/CSV dosyası seçin veya kelimeleri yazın.',
      });
      return;
    }

    setImporting(true);
    setStatusBanner(null);
    try {
      let res: Response;
      if (selectedFile) {
        const fd = new FormData();
        fd.append('file', selectedFile);
        fd.append('category', categoryInput.trim());
        fd.append('min_views', String(minViews));
        fd.append('min_favorers', String(minFavorers));
        fd.append('min_shop_sales', String(minShopSales));
        res = await fetch('/api/admin/keyword-watchlist', {
          method: 'POST',
          body: fd,
        });
      } else {
        res = await fetch('/api/admin/keyword-watchlist', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            keywords: manualText,
            category: categoryInput.trim() || null,
            min_views: minViews,
            min_favorers: minFavorers,
            min_shop_sales: minShopSales,
            source_batch: 'manual',
          }),
        });
      }

      const json = (await res.json()) as {
        ok?: boolean;
        imported?: number;
        totalParsed?: number;
        error?: string;
      };
      if (!res.ok || !json.ok) {
        setStatusBanner({ type: 'error', text: json.error || 'İçe aktarım başarısız.' });
        return;
      }

      setStatusBanner({
        type: 'ok',
        text: `${json.imported || 0} anahtar kelime kuyruğa eklendi/güncellendi.`,
      });
      setSelectedFile(null);
      setManualText('');
      await loadData(searchQ);
    } catch {
      setStatusBanner({ type: 'error', text: 'Yükleme sırasında hata oluştu.' });
    } finally {
      setImporting(false);
    }
  };

  const runAutomationBatches = async (chainUntilDone: boolean) => {
    setRunningBatch(true);
    setAutoChaining(chainUntilDone);
    stopChainRef.current = false;
    setStatusBanner(null);

    let totalKw = 0;
    let totalShops = 0;
    let totalListings = 0;
    let totalSkipped = 0;

    try {
      let step = 0;
      while (step < (chainUntilDone ? 25 : 1)) {
        if (stopChainRef.current) break;
        step += 1;

        const res = await fetch('/api/admin/keyword-watchlist', {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            action: 'run_now',
            max_keywords: 8,
            max_shops: 8,
          }),
        });

        const data = (await res.json()) as {
          ok?: boolean;
          keywordsProcessed?: number;
          shopsExpanded?: number;
          listingsRefreshed?: number;
          skippedLowSignal?: number;
          pendingKeywordsToday?: number;
          pendingShopsToday?: number;
          pendingListingsToday?: number;
          error?: string;
          details?: { errors?: string[] };
        };

        if (!res.ok || !data.ok) {
          setStatusBanner({
            type: 'error',
            text: data.error || data.details?.errors?.[0] || 'Otomatik analiz çalıştırılamadı.',
          });
          break;
        }

        totalKw += data.keywordsProcessed || 0;
        totalShops += data.shopsExpanded || 0;
        totalListings += data.listingsRefreshed || 0;
        totalSkipped += data.skippedLowSignal || 0;

        const remaining =
          (data.pendingKeywordsToday || 0) +
          (data.pendingShopsToday || 0) +
          (data.pendingListingsToday || 0);

        setStatusBanner({
          type: 'ok',
          text: `İşlenen: ${totalKw} kelime, ${totalShops} mağaza, ${totalListings} ilan güncellendi (${totalSkipped} boş ilan elendi). Bugün kalan: ${data.pendingKeywordsToday || 0} kelime, ${data.pendingShopsToday || 0} mağaza.`,
        });

        if (!chainUntilDone || remaining === 0) break;
        if (
          (data.keywordsProcessed || 0) === 0 &&
          (data.shopsExpanded || 0) === 0 &&
          (data.listingsRefreshed || 0) === 0
        ) {
          break;
        }
      }
      await loadData(searchQ);
    } catch {
      setStatusBanner({ type: 'error', text: 'Parti işlenirken bağlantı hatası oluştu.' });
    } finally {
      setRunningBatch(false);
      setAutoChaining(false);
      stopChainRef.current = false;
    }
  };

  const toggleKeywordStatus = async (row: WatchlistRow) => {
    const nextStatus = row.status === 'active' ? 'paused' : 'active';
    const res = await fetch('/api/admin/keyword-watchlist', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id: row.id, status: nextStatus }),
    });
    if (res.ok) {
      setKeywords((prev) =>
        prev.map((k) => (k.id === row.id ? { ...k, status: nextStatus } : k))
      );
    }
  };

  const deleteKeyword = async (id: string) => {
    const res = await fetch(`/api/admin/keyword-watchlist?id=${encodeURIComponent(id)}`, {
      method: 'DELETE',
    });
    if (res.ok) {
      setKeywords((prev) => prev.filter((k) => k.id !== id));
    }
  };

  return (
    <div className="mt-5 space-y-5">
      {!tablesReady && (
        <div className="flex items-start gap-3 rounded-2xl border border-amber-300 bg-amber-50 p-4 text-xs text-amber-900 dark:border-amber-500/40 dark:bg-amber-500/10 dark:text-amber-200">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" />
          <div>
            <p className="font-bold">Otomasyon tabloları henüz kurulmamış.</p>
            <p className="mt-1">
              Supabase SQL Editor&apos;de{' '}
              <code className="rounded bg-amber-100 px-1.5 py-0.5 font-mono font-semibold dark:bg-amber-900/40">
                supabase/migrations/0021_keyword_watchlist_and_daily_intel.sql
              </code>{' '}
              ve cPanel&apos;de{' '}
              <code className="rounded bg-amber-100 px-1.5 py-0.5 font-mono font-semibold dark:bg-amber-900/40">
                cpanel/postgres_watchlist_upgrade.sql
              </code>{' '}
              dosyalarını çalıştırın.
            </p>
          </div>
        </div>
      )}

      {/* Status Banner */}
      {statusBanner && (
        <div
          className={`flex items-center gap-2 rounded-xl border px-4 py-2.5 text-xs font-medium ${
            statusBanner.type === 'ok'
              ? 'border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-500/40 dark:bg-emerald-500/10 dark:text-emerald-200'
              : 'border-rose-200 bg-rose-50 text-rose-800 dark:border-rose-500/40 dark:bg-rose-500/10 dark:text-rose-200'
          }`}
        >
          {statusBanner.type === 'ok' ? (
            <CheckCircle2 className="h-4 w-4 shrink-0" />
          ) : (
            <AlertTriangle className="h-4 w-4 shrink-0" />
          )}
          <span>{statusBanner.text}</span>
        </div>
      )}

      {/* Top Queue KPIs & Manual Runner */}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
        <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5 dark:border-slate-800 dark:bg-slate-950">
          <p className="text-[11px] font-medium text-slate-500">Aktif Kelimeler</p>
          <p className="mt-1 font-mono text-2xl font-extrabold text-slate-900 dark:text-white">
            {stats.activeKeywords}
            <span className="ml-1 text-xs font-normal text-slate-400">/ {stats.totalKeywords}</span>
          </p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5 dark:border-slate-800 dark:bg-slate-950">
          <p className="text-[11px] font-medium text-slate-500">Bugün Bekleyen Kelime</p>
          <p className="mt-1 font-mono text-2xl font-extrabold text-[#F1641E]">
            {stats.pendingKeywordsToday}
          </p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5 dark:border-slate-800 dark:bg-slate-950">
          <p className="text-[11px] font-medium text-slate-500">Takipteki Nitelikli İlan</p>
          <p className="mt-1 font-mono text-2xl font-extrabold text-emerald-600 dark:text-emerald-400">
            {stats.trackedListingsCount.toLocaleString('tr-TR')}
          </p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5 dark:border-slate-800 dark:bg-slate-950">
          <p className="text-[11px] font-medium text-slate-500">Takipteki Mağaza</p>
          <p className="mt-1 font-mono text-2xl font-extrabold text-sky-600 dark:text-sky-400">
            {stats.trackedShopsCount.toLocaleString('tr-TR')}
          </p>
        </div>
        <div className="flex flex-col justify-between gap-2 rounded-xl border border-slate-200 bg-slate-50 p-3.5 dark:border-slate-800 dark:bg-slate-950">
          <button
            type="button"
            disabled={runningBatch}
            onClick={() => void runAutomationBatches(false)}
            className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-[#F1641E] px-3 py-1.5 text-xs font-bold text-white transition hover:bg-[#d85415] disabled:opacity-60"
          >
            <Play className={`h-3.5 w-3.5 ${runningBatch && !autoChaining ? 'animate-pulse' : ''}`} />
            {runningBatch && !autoChaining ? 'İşleniyor...' : 'Şimdi Çalıştır (1 Parti)'}
          </button>
          {autoChaining ? (
            <button
              type="button"
              onClick={() => {
                stopChainRef.current = true;
              }}
              className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg border border-rose-300 bg-rose-50 px-3 py-1.5 text-xs font-bold text-rose-700 hover:bg-rose-100 dark:border-rose-500/40 dark:bg-rose-500/10 dark:text-rose-200 dark:hover:bg-rose-500/20"
            >
              <Square className="h-3 w-3" />
              Zinciri Durdur
            </button>
          ) : (
            <button
              type="button"
              disabled={runningBatch}
              onClick={() => void runAutomationBatches(true)}
              className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:border-[#F1641E] hover:text-[#F1641E] disabled:opacity-60 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
            >
              <Sparkles className="h-3.5 w-3.5" />
              Kuyruğu Tamamla
            </button>
          )}
        </div>
      </div>

      {/* Upload Excel / Manual Keywords + Quality Filters */}
      <form
        onSubmit={handleImportFileOrText}
        className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4 dark:border-slate-800 dark:bg-slate-950/60"
      >
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <FileSpreadsheet className="h-4 w-4 text-[#F1641E]" />
            <h3 className="text-xs font-bold text-slate-900 dark:text-white">
              Excel (.xlsx / .csv) veya Toplu Kelime Yükle
            </h3>
          </div>
          <span className="text-[11px] text-slate-500">
            Her gün otomatik 100 ilan çeker, mağazaları tarar, yalnızca eşiği geçenleri ertesi gün tekrar sorgular.
          </span>
        </div>

        <div className="grid gap-4 lg:grid-cols-12">
          {/* File Drop */}
          <div className="lg:col-span-4">
            <label className="flex h-28 cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-slate-300 bg-white px-4 text-center transition hover:border-[#F1641E] dark:border-slate-700 dark:bg-slate-900">
              <Upload className="mb-1.5 h-5 w-5 text-[#F1641E]" />
              <span className="text-xs font-semibold text-slate-700 dark:text-slate-200">
                {selectedFile ? selectedFile.name : 'Excel (.xlsx) veya .csv dosyası seç'}
              </span>
              <span className="mt-0.5 text-[10px] text-slate-400">
                Maks 5 MB · İlk sütun veya &quot;keyword&quot; sütunu okunur
              </span>
              <input
                type="file"
                accept=".xlsx,.csv,.tsv,.txt"
                onChange={(e) => setSelectedFile(e.target.files?.[0] || null)}
                className="hidden"
              />
            </label>
          </div>

          {/* Or Paste Text */}
          <div className="lg:col-span-4">
            <textarea
              value={manualText}
              onChange={(e) => setManualText(e.target.value)}
              placeholder={'Veya satır satır kelime yapıştırın:\nposter wall art\nbauhaus print\njapanese retro poster'}
              className="h-28 w-full rounded-xl border border-slate-300 bg-white p-3 text-xs text-slate-900 placeholder:text-slate-400 focus:border-[#F1641E] focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-white"
            />
          </div>

          {/* Quality Thresholds */}
          <div className="grid grid-cols-2 gap-2.5 lg:col-span-4">
            <div>
              <label className="mb-1 block text-[10px] font-semibold text-slate-500">
                Kategori (Opsiyonel)
              </label>
              <input
                type="text"
                value={categoryInput}
                onChange={(e) => setCategoryInput(e.target.value)}
                placeholder="Örn: Wall Art"
                className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
              />
            </div>
            <div>
              <label className="mb-1 block text-[10px] font-semibold text-slate-500">
                Min İlan Görüntüleme
              </label>
              <input
                type="number"
                min={0}
                value={minViews}
                onChange={(e) => setMinViews(Number(e.target.value) || 0)}
                className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 font-mono text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
              />
            </div>
            <div>
              <label className="mb-1 block text-[10px] font-semibold text-slate-500">
                Min İlan Favorisi
              </label>
              <input
                type="number"
                min={0}
                value={minFavorers}
                onChange={(e) => setMinFavorers(Number(e.target.value) || 0)}
                className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 font-mono text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
              />
            </div>
            <div>
              <label className="mb-1 block text-[10px] font-semibold text-slate-500">
                Min Mağaza Satışı
              </label>
              <input
                type="number"
                min={0}
                value={minShopSales}
                onChange={(e) => setMinShopSales(Number(e.target.value) || 0)}
                className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 font-mono text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
              />
            </div>
          </div>
        </div>

        <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 text-[11px] text-slate-500">
            <Filter className="h-3.5 w-3.5 text-emerald-500" />
            <span>
              Kural: İlan tekrar takibine girmek için en az <strong>{minViews} görüntülenme</strong> veya{' '}
              <strong>{minFavorers} favori</strong> almalı; boş ilanlar elenir.
            </span>
          </div>
          <button
            type="submit"
            disabled={importing}
            className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-4 py-2 text-xs font-bold text-white transition hover:bg-slate-700 disabled:opacity-60 dark:bg-[#F1641E] dark:hover:bg-[#d85415]"
          >
            <Plus className="h-3.5 w-3.5" />
            {importing ? 'İçe Aktarılıyor...' : 'Kuyruğa Ekle'}
          </button>
        </div>
      </form>

      {/* Sub-navigation + Search */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-1.5">
          {[
            { id: 'keywords', label: `Kelime Listesi (${keywords.length})` },
            { id: 'snapshots', label: `Günlük Kelime Özeti (${snapshots.length})` },
            { id: 'listings', label: `Takipteki İlanlar (${trackedListings.length})` },
            { id: 'shops', label: `Takipteki Mağazalar (${trackedShops.length})` },
            { id: 'runs', label: `Otomasyon Geçmişi (${runs.length})` },
          ].map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setSubView(item.id as SubView)}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                subView === item.id
                  ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-900'
                  : 'border border-slate-200 bg-white text-slate-600 hover:border-[#F1641E] dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2">
          <div className="relative">
            <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={searchQ}
              onChange={(e) => setSearchQ(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') void loadData(searchQ);
              }}
              placeholder="Kelime veya kategori ara..."
              className="w-48 rounded-lg border border-slate-300 bg-white py-1.5 pl-8 pr-3 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
            />
          </div>
          <button
            type="button"
            onClick={() => void loadData(searchQ)}
            disabled={loading}
            className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:border-[#F1641E] dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
            Yenile
          </button>
        </div>
      </div>

      {/* Sub-view 1: Keywords */}
      {subView === 'keywords' && (
        <div className="overflow-x-auto">
          {keywords.length === 0 ? (
            <div className="rounded-xl border border-dashed border-slate-300 p-8 text-center text-xs text-slate-500 dark:border-slate-700">
              Henüz otomatik takip edilecek anahtar kelime eklenmemiş. Yukarıdan Excel yükleyebilir veya kelime yapıştırabilirsiniz.
            </div>
          ) : (
            <table className="w-full text-left text-xs">
              <thead className="border-b border-slate-200 text-slate-500 dark:border-slate-800">
                <tr>
                  <th className="py-2 pr-4 font-medium">Kelime</th>
                  <th className="py-2 pr-4 font-medium">Kaynak / Kategori</th>
                  <th className="py-2 pr-4 font-medium">Kalite Eşiği</th>
                  <th className="py-2 pr-4 font-medium">Etsy Toplam</th>
                  <th className="py-2 pr-4 font-medium">Nitelikli / Çekilen</th>
                  <th className="py-2 pr-4 font-medium">Ort. Fiyat</th>
                  <th className="py-2 pr-4 font-medium">Son Analiz</th>
                  <th className="py-2 pr-4 font-medium">Durum</th>
                  <th className="py-2 text-right font-medium">İşlem</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {keywords.map((kw) => (
                  <tr key={kw.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                    <td className="py-2.5 pr-4 font-semibold text-slate-900 dark:text-white">
                      {kw.keyword}
                      {kw.last_error && (
                        <p className="mt-0.5 text-[10px] text-rose-500">{kw.last_error}</p>
                      )}
                    </td>
                    <td className="py-2.5 pr-4 text-[11px] text-slate-500">
                      {kw.category || '—'} · {kw.source_batch || 'manual'}
                    </td>
                    <td className="py-2.5 pr-4 font-mono text-[11px] text-slate-600 dark:text-slate-300">
                      {kw.min_views}v / {kw.min_favorers}f / {kw.min_shop_sales}s
                    </td>
                    <td className="py-2.5 pr-4 font-mono">
                      {kw.last_total_count.toLocaleString('tr-TR')}
                    </td>
                    <td className="py-2.5 pr-4 font-mono text-emerald-600 dark:text-emerald-400">
                      {kw.last_qualified_count} / {kw.last_fetched_count}
                    </td>
                    <td className="py-2.5 pr-4 font-mono">
                      ${Number(kw.last_avg_price || 0).toFixed(2)}
                    </td>
                    <td className="py-2.5 pr-4 font-mono text-[11px] text-slate-500">
                      {kw.last_analyzed_date || 'Bekliyor'} ({kw.run_count}x)
                    </td>
                    <td className="py-2.5 pr-4">
                      <span
                        className={`rounded-md px-2 py-0.5 text-[10px] font-bold ${
                          kw.status === 'active'
                            ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300'
                            : 'bg-slate-200 text-slate-600 dark:bg-slate-700 dark:text-slate-300'
                        }`}
                      >
                        {kw.status === 'active' ? 'Aktif' : 'Duraklatıldı'}
                      </span>
                    </td>
                    <td className="py-2.5 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => void toggleKeywordStatus(kw)}
                          title={kw.status === 'active' ? 'Duraklat' : 'Aktifleştir'}
                          className="rounded-lg border border-slate-200 p-1 text-slate-600 hover:border-[#F1641E] hover:text-[#F1641E] dark:border-slate-700 dark:text-slate-300"
                        >
                          {kw.status === 'active' ? (
                            <Pause className="h-3.5 w-3.5" />
                          ) : (
                            <Play className="h-3.5 w-3.5" />
                          )}
                        </button>
                        <button
                          type="button"
                          onClick={() => void deleteKeyword(kw.id)}
                          title="Sil"
                          className="rounded-lg border border-slate-200 p-1 text-rose-500 hover:border-rose-400 hover:bg-rose-50 dark:border-slate-700 dark:hover:bg-rose-500/15"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      )}

      {/* Sub-view 2: Daily Keyword Snapshots */}
      {subView === 'snapshots' && (
        <div className="overflow-x-auto">
          {snapshots.length === 0 ? (
            <div className="rounded-xl border border-dashed border-slate-300 p-8 text-center text-xs text-slate-500 dark:border-slate-700">
              Henüz günlük kelime özeti oluşmamış.
            </div>
          ) : (
            <table className="w-full text-left text-xs">
              <thead className="border-b border-slate-200 text-slate-500 dark:border-slate-800">
                <tr>
                  <th className="py-2 pr-4 font-medium">Tarih</th>
                  <th className="py-2 pr-4 font-medium">Kelime</th>
                  <th className="py-2 pr-4 font-medium">Fırsat Skoru</th>
                  <th className="py-2 pr-4 font-medium">Toplam Rekabet</th>
                  <th className="py-2 pr-4 font-medium">Nitelikli / Elenen</th>
                  <th className="py-2 pr-4 font-medium">Ort / Medyan Fiyat</th>
                  <th className="py-2 pr-4 font-medium">Ort. Görüntüleme</th>
                  <th className="py-2 pr-4 font-medium">Ort. Favori</th>
                  <th className="py-2 pr-4 font-medium">Dijital %</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {snapshots.map((s) => {
                  const opp = computeKeywordOpportunityScore({
                    etsyTotalCount: s.etsy_total_count,
                    avgViews: s.avg_views,
                    avgFavorers: s.avg_favorers,
                    deltaAvgViews: s.delta_avg_views,
                    deltaAvgFavorers: s.delta_avg_favorers,
                    deltaTotalCount: s.delta_total_count,
                    fetchedCount: s.fetched_count,
                    qualifiedCount: s.qualified_count,
                  });
                  const badgeCls =
                    opp.tier === 'golden'
                      ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300'
                      : opp.tier === 'rising'
                        ? 'bg-orange-100 text-orange-700 dark:bg-orange-500/20 dark:text-orange-300'
                        : opp.tier === 'balanced'
                          ? 'bg-sky-100 text-sky-700 dark:bg-sky-500/20 dark:text-sky-300'
                          : 'bg-slate-200 text-slate-600 dark:bg-slate-700 dark:text-slate-300';
                  return (
                  <tr key={s.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                    <td className="py-2.5 pr-4 font-mono text-[11px] text-slate-500">
                      {s.snapshot_date}
                    </td>
                    <td className="py-2.5 pr-4 font-semibold text-slate-900 dark:text-white">
                      {s.keyword}
                    </td>
                    <td className="py-2.5 pr-4 whitespace-nowrap">
                      <span className={`rounded-md px-2 py-0.5 font-mono text-[10px] font-bold ${badgeCls}`}>
                        {opp.score}/100 · {opp.label}
                      </span>
                    </td>
                    <td className="py-2.5 pr-4 font-mono">
                      {s.etsy_total_count.toLocaleString('tr-TR')}{' '}
                      <span className="text-[10px] text-slate-400">
                        ({fmtDelta(s.delta_total_count)})
                      </span>
                    </td>
                    <td className="py-2.5 pr-4 font-mono">
                      <span className="text-emerald-600 dark:text-emerald-400">{s.qualified_count}</span>
                      {' / '}
                      <span className="text-slate-400">{s.skipped_low_signal} elendi</span>
                    </td>
                    <td className="py-2.5 pr-4 font-mono">
                      ${Number(s.avg_price).toFixed(2)} / ${Number(s.median_price).toFixed(2)}
                    </td>
                    <td className="py-2.5 pr-4 font-mono">
                      {s.avg_views.toLocaleString('tr-TR')}{' '}
                      <span
                        className={`text-[10px] ${
                          s.delta_avg_views > 0 ? 'text-emerald-600' : 'text-slate-400'
                        }`}
                      >
                        ({fmtDelta(s.delta_avg_views)})
                      </span>
                    </td>
                    <td className="py-2.5 pr-4 font-mono">
                      {s.avg_favorers.toLocaleString('tr-TR')}{' '}
                      <span
                        className={`text-[10px] ${
                          s.delta_avg_favorers > 0 ? 'text-emerald-600' : 'text-slate-400'
                        }`}
                      >
                        ({fmtDelta(s.delta_avg_favorers)})
                      </span>
                    </td>
                    <td className="py-2.5 pr-4 font-mono">%{Number(s.digital_ratio).toFixed(0)}</td>
                  </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>
      )}

      {/* Sub-view 3: Tracked Qualifying Listings */}
      {subView === 'listings' && (
        <div className="overflow-x-auto">
          {trackedListings.length === 0 ? (
            <div className="rounded-xl border border-dashed border-slate-300 p-8 text-center text-xs text-slate-500 dark:border-slate-700">
              Henüz kalite eşiğini geçip günlük takibe alınan ilan yok.
            </div>
          ) : (
            <table className="w-full text-left text-xs">
              <thead className="border-b border-slate-200 text-slate-500 dark:border-slate-800">
                <tr>
                  <th className="py-2 pr-4 font-medium">Ürün</th>
                  <th className="py-2 pr-4 font-medium">Kaynak Kelime</th>
                  <th className="py-2 pr-4 font-medium">Fiyat</th>
                  <th className="py-2 pr-4 font-medium">Görüntüleme (Günlük Δ)</th>
                  <th className="py-2 pr-4 font-medium">Favori (Günlük Δ)</th>
                  <th className="py-2 pr-4 font-medium">Son Kontrol</th>
                  <th className="py-2 text-right font-medium">Etsy</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {trackedListings.map((l) => (
                  <tr key={l.listing_id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                    <td className="max-w-[280px] truncate py-2.5 pr-4">
                      <p className="truncate font-semibold text-slate-900 dark:text-white">
                        {l.title}
                      </p>
                      <p className="text-[10px] text-slate-500">
                        {l.shop_name || `#${l.shop_id || l.listing_id}`}
                      </p>
                    </td>
                    <td className="py-2.5 pr-4 text-[11px] text-slate-500">
                      {l.source_keyword || '—'}
                    </td>
                    <td className="py-2.5 pr-4 font-mono font-bold">
                      ${Number(l.price).toFixed(2)}
                    </td>
                    <td className="py-2.5 pr-4 font-mono">
                      {l.views.toLocaleString('tr-TR')}{' '}
                      <span
                        className={`text-[10px] font-bold ${
                          l.last_delta_views > 0 ? 'text-emerald-600' : 'text-slate-400'
                        }`}
                      >
                        ({fmtDelta(l.last_delta_views)})
                      </span>
                    </td>
                    <td className="py-2.5 pr-4 font-mono">
                      {l.num_favorers.toLocaleString('tr-TR')}{' '}
                      <span
                        className={`text-[10px] font-bold ${
                          l.last_delta_favs > 0 ? 'text-rose-500' : 'text-slate-400'
                        }`}
                      >
                        ({fmtDelta(l.last_delta_favs)})
                      </span>
                    </td>
                    <td className="py-2.5 pr-4 font-mono text-[11px] text-slate-500">
                      {l.last_checked_date || '—'}
                    </td>
                    <td className="py-2.5 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1.5">
                        <a
                          href={`/tr/etsy?view=ai-clone&clone_listing_id=${l.listing_id}`}
                          className="inline-flex items-center gap-1 rounded-lg bg-[#F1641E]/10 px-2 py-1 text-[11px] font-bold text-[#F1641E] hover:bg-[#F1641E] hover:text-white"
                        >
                          <Sparkles className="h-3 w-3" /> AI
                        </a>
                        <a
                          href={`https://www.etsy.com/listing/${l.listing_id}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2 py-1 text-[11px] font-semibold text-slate-700 hover:border-[#F1641E] hover:text-[#F1641E] dark:border-slate-700 dark:text-slate-200"
                        >
                          Aç <ExternalLink className="h-3 w-3" />
                        </a>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      )}

      {/* Sub-view 4: Tracked Qualifying Shops */}
      {subView === 'shops' && (
        <div className="overflow-x-auto">
          {trackedShops.length === 0 ? (
            <div className="rounded-xl border border-dashed border-slate-300 p-8 text-center text-xs text-slate-500 dark:border-slate-700">
              Henüz takibe alınan mağaza yok.
            </div>
          ) : (
            <table className="w-full text-left text-xs">
              <thead className="border-b border-slate-200 text-slate-500 dark:border-slate-800">
                <tr>
                  <th className="py-2 pr-4 font-medium">Mağaza</th>
                  <th className="py-2 pr-4 font-medium">Kaynak Kelime</th>
                  <th className="py-2 pr-4 font-medium">Satış (Günlük Δ)</th>
                  <th className="py-2 pr-4 font-medium">Aktif İlan</th>
                  <th className="py-2 pr-4 font-medium">Yorum / Puan</th>
                  <th className="py-2 pr-4 font-medium">Son Senkron</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {trackedShops.map((sh) => (
                  <tr key={sh.shop_id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                    <td className="py-2.5 pr-4 font-semibold text-slate-900 dark:text-white">
                      <span className="inline-flex items-center gap-1.5">
                        <Store className="h-3.5 w-3.5 text-sky-500" />
                        {sh.shop_name}
                      </span>
                    </td>
                    <td className="py-2.5 pr-4 text-[11px] text-slate-500">
                      {sh.source_keyword || '—'}
                    </td>
                    <td className="py-2.5 pr-4 font-mono font-bold text-emerald-600 dark:text-emerald-400">
                      {sh.transaction_sold_count.toLocaleString('tr-TR')}{' '}
                      <span className="text-[10px] text-slate-400">
                        ({fmtDelta(sh.last_delta_sales)})
                      </span>
                    </td>
                    <td className="py-2.5 pr-4 font-mono">
                      {sh.listing_active_count.toLocaleString('tr-TR')}
                    </td>
                    <td className="py-2.5 pr-4 font-mono">
                      {sh.review_average > 0 ? Number(sh.review_average).toFixed(1) : '—'} (
                      {sh.review_count})
                    </td>
                    <td className="py-2.5 pr-4 font-mono text-[11px] text-slate-500">
                      {sh.last_synced_date || 'Kuyrukta'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      )}

      {/* Sub-view 5: Automation Runs Audit */}
      {subView === 'runs' && (
        <div className="overflow-x-auto">
          {runs.length === 0 ? (
            <div className="rounded-xl border border-dashed border-slate-300 p-8 text-center text-xs text-slate-500 dark:border-slate-700">
              Henüz çalışma kaydı yok.
            </div>
          ) : (
            <table className="w-full text-left text-xs">
              <thead className="border-b border-slate-200 text-slate-500 dark:border-slate-800">
                <tr>
                  <th className="py-2 pr-4 font-medium">Tarih</th>
                  <th className="py-2 pr-4 font-medium">Tetik</th>
                  <th className="py-2 pr-4 font-medium">Kelime</th>
                  <th className="py-2 pr-4 font-medium">Mağaza</th>
                  <th className="py-2 pr-4 font-medium">İlan Güncelleme</th>
                  <th className="py-2 pr-4 font-medium">Yeni / Elenen</th>
                  <th className="py-2 pr-4 font-medium">Süre</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {runs.map((r) => (
                  <tr key={r.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                    <td className="py-2.5 pr-4 font-mono text-[11px] text-slate-500">
                      {fmtDate(r.created_at)}
                    </td>
                    <td className="py-2.5 pr-4">
                      <span className="inline-flex items-center gap-1 rounded bg-slate-100 px-2 py-0.5 font-mono text-[10px] font-semibold text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                        <Activity className="h-3 w-3" />
                        {r.trigger_type}
                      </span>
                    </td>
                    <td className="py-2.5 pr-4 font-mono">{r.keywords_processed}</td>
                    <td className="py-2.5 pr-4 font-mono">{r.shops_expanded}</td>
                    <td className="py-2.5 pr-4 font-mono">{r.listings_refreshed}</td>
                    <td className="py-2.5 pr-4 font-mono">
                      <span className="text-emerald-600">{r.new_qualified_listings}</span> /{' '}
                      <span className="text-slate-400">{r.skipped_low_signal}</span>
                    </td>
                    <td className="py-2.5 pr-4 font-mono text-slate-500">
                      {(r.duration_ms / 1000).toFixed(1)}s
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      )}
    </div>
  );
}
