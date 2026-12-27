'use client';

import { useCallback, useEffect, useState } from 'react';
import {
  AlertTriangle,
  Database,
  ExternalLink,
  Eye,
  FileSpreadsheet,
  Heart,
  Package,
  Palette,
  Radar,
  RefreshCw,
  Search,
  ShoppingBag,
  Sparkles,
  Store,
  TrendingUp,
  User,
  X,
} from 'lucide-react';
import { AdminOrdersTab } from '@/components/admin/AdminOrdersTab';
import { AdminDesignsTab } from '@/components/admin/AdminDesignsTab';
import { AdminKeywordWatchlistTab } from '@/components/admin/AdminKeywordWatchlistTab';
import { AdminIntelRadarTab } from '@/components/admin/AdminIntelRadarTab';
import { AnimatedCounter } from '@/components/AnimatedCounter';
import type { AdminPoolOverviewStats } from '@/lib/etsy/pool.server';
import type {
  EtsyAnalysisType,
  EtsySearchListing,
  EtsySearchShop,
} from '@/components/etsy/EtsyShellTypes';

export interface AdminAnalysisRow {
  id: string;
  user_id: string;
  analysis_type: EtsyAnalysisType;
  query: string;
  normalized_query: string;
  filters_json: Record<string, unknown>;
  total_count: number;
  results_count: number;
  summary_json: Record<string, unknown>;
  source: string;
  created_at: string;
  profile: { full_name: string | null; email: string | null } | null;
}

export interface AdminAnalysisDetail extends AdminAnalysisRow {
  shop_json: EtsySearchShop | null;
  results_json: EtsySearchListing[];
  raw_payload: Record<string, unknown>;
}

export interface AdminPoolListingRow {
  listing_id: number;
  shop_id: number | null;
  shop_name: string | null;
  title: string;
  price: number;
  currency_code: string;
  views: number;
  num_favorers: number;
  quantity: number;
  listing_type: string;
  is_digital: boolean;
  tags: string[];
  image_url: string | null;
  url: string | null;
  seen_count: number;
  last_seen_at: string;
}

export interface AdminPoolShopRow {
  shop_id: number;
  shop_name: string;
  title: string | null;
  url: string | null;
  icon_url: string | null;
  currency_code: string;
  transaction_sold_count: number;
  listing_active_count: number;
  review_count: number;
  review_average: number;
  seen_count: number;
  last_seen_at: string;
}

type PoolTab = 'analyses' | 'listings' | 'shops' | 'orders' | 'designs' | 'watchlist' | 'radar';

const TYPE_LABELS: Record<string, { label: string; badge: string }> = {
  keyword: {
    label: 'Kelime / Etiket',
    badge: 'bg-orange-100 text-orange-700 dark:bg-orange-500/20 dark:text-orange-300',
  },
  trend: {
    label: 'Trend',
    badge: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300',
  },
  competitor: {
    label: 'Rakip',
    badge: 'bg-sky-100 text-sky-700 dark:bg-sky-500/20 dark:text-sky-300',
  },
  market: {
    label: 'Pazar',
    badge: 'bg-indigo-100 text-indigo-700 dark:bg-indigo-500/20 dark:text-indigo-300',
  },
  listing: {
    label: 'İlan Detay',
    badge: 'bg-violet-100 text-violet-700 dark:bg-violet-500/20 dark:text-violet-300',
  },
  shop: {
    label: 'Mağaza',
    badge: 'bg-cyan-100 text-cyan-700 dark:bg-cyan-500/20 dark:text-cyan-300',
  },
  ai: {
    label: 'PodsyPro AI',
    badge: 'bg-fuchsia-100 text-fuchsia-700 dark:bg-fuchsia-500/20 dark:text-fuchsia-300',
  },
};

function safeExternalUrl(raw?: string | null): string | null {
  if (!raw) return null;
  try {
    const parsed = new URL(raw);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString();
    }
    return null;
  } catch {
    return null;
  }
}

function formatDate(iso?: string | null): string {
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

function formatPrice(price: number, currency = 'USD'): string {
  if (!Number.isFinite(price)) return '—';
  try {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: currency || 'USD',
      maximumFractionDigits: 2,
    }).format(price);
  } catch {
    return `${price.toFixed(2)} ${currency || ''}`.trim();
  }
}

interface AdminAnalysesClientProps {
  initialStats: AdminPoolOverviewStats;
  initialAnalyses: AdminAnalysisRow[];
  initialListings: AdminPoolListingRow[];
  initialShops: AdminPoolShopRow[];
}

export function AdminAnalysesClient({
  initialStats,
  initialAnalyses,
  initialListings,
  initialShops,
}: AdminAnalysesClientProps) {
  const [poolReady, setPoolReady] = useState(initialStats.poolReady);
  const [tab, setTab] = useState<PoolTab>('analyses');
  const [searchInput, setSearchInput] = useState('');
  const [typeFilter, setTypeFilter] = useState('all');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [analyses, setAnalyses] = useState<AdminAnalysisRow[]>(initialAnalyses);
  const [listings, setListings] = useState<AdminPoolListingRow[]>(initialListings);
  const [shops, setShops] = useState<AdminPoolShopRow[]>(initialShops);

  const [selectedRow, setSelectedRow] = useState<AdminAnalysisRow | null>(null);
  const [detailData, setDetailData] = useState<AdminAnalysisDetail | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailError, setDetailError] = useState<string | null>(null);

  const fetchTabData = useCallback(
    async (targetTab: PoolTab, q: string, typeVal: string) => {
      if (targetTab !== 'analyses' && targetTab !== 'listings' && targetTab !== 'shops') {
        return;
      }
      setLoading(true);
      setErrorMsg(null);
      try {
        const params = new URLSearchParams();
        params.set('tab', targetTab);
        if (q.trim()) params.set('q', q.trim());
        if (typeVal && typeVal !== 'all') params.set('type', typeVal);

        const res = await fetch(`/api/admin/analyses?${params.toString()}`, {
          cache: 'no-store',
        });
        const data = (await res.json()) as {
          poolReady?: boolean;
          analyses?: AdminAnalysisRow[];
          listings?: AdminPoolListingRow[];
          shops?: AdminPoolShopRow[];
          error?: string;
        };

        if (!res.ok) {
          setErrorMsg(data.error || 'Analiz ve ilan verileri yüklenemedi.');
          return;
        }

        if (typeof data.poolReady === 'boolean') {
          setPoolReady(data.poolReady);
        }

        if (targetTab === 'analyses') {
          setAnalyses(data.analyses || []);
        } else if (targetTab === 'listings') {
          setListings(data.listings || []);
        } else {
          setShops(data.shops || []);
        }
      } catch {
        setErrorMsg('Sunucuya bağlanırken bir hata oluştu.');
      } finally {
        setLoading(false);
      }
    },
    []
  );

  const handleTabChange = (nextTab: PoolTab) => {
    setTab(nextTab);
    setTypeFilter('all');
    void fetchTabData(nextTab, searchInput, 'all');
  };

  const handleFilterSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void fetchTabData(tab, searchInput, typeFilter);
  };

  const handleTypeSelect = (nextType: string) => {
    setTypeFilter(nextType);
    void fetchTabData(tab, searchInput, nextType);
  };

  const handleTopQueryClick = (query: string) => {
    setTab('analyses');
    setTypeFilter('all');
    setSearchInput(query);
    void fetchTabData('analyses', query, 'all');
  };

  const openAnalysisDetail = async (row: AdminAnalysisRow) => {
    setSelectedRow(row);
    setDetailData(null);
    setDetailError(null);
    setDetailLoading(true);
    try {
      const res = await fetch(`/api/admin/analyses?id=${encodeURIComponent(row.id)}`, {
        cache: 'no-store',
      });
      const json = (await res.json()) as {
        ok?: boolean;
        analysis?: AdminAnalysisDetail;
        error?: string;
      };
      if (!res.ok || !json.analysis) {
        setDetailError(json.error || 'Analiz detayı getirilemedi.');
        return;
      }
      setDetailData({ ...json.analysis, profile: row.profile });
    } catch {
      setDetailError('Detay verisi alınırken hata oluştu.');
    } finally {
      setDetailLoading(false);
    }
  };

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setSelectedRow(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const closeModal = () => {
    setSelectedRow(null);
    setDetailData(null);
    setDetailError(null);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900 dark:text-white">
            Merkezi Pazar İstihbaratı
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Tüm kullanıcıların yaptığı aramalar, toplanan Etsy ilanları ve mağaza profilleri burada merkezi olarak arşivlenir.
          </p>
        </div>
        {(tab === 'analyses' || tab === 'listings' || tab === 'shops') && (
          <button
            type="button"
            onClick={() => void fetchTabData(tab, searchInput, typeFilter)}
            disabled={loading}
            className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-700 transition hover:border-[#F1641E] hover:text-[#F1641E] disabled:opacity-60 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
            Yenile
          </button>
        )}
      </div>

      {!poolReady && (
        <div className="flex items-start gap-3 rounded-2xl border border-amber-300 bg-amber-50 p-4 text-xs text-amber-900 dark:border-amber-500/40 dark:bg-amber-500/10 dark:text-amber-200">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" />
          <div>
            <p className="font-bold">Analiz arşivi tabloları henüz oluşturulmamış.</p>
            <p className="mt-1">
              Merkezi kayıt ve geçmiş özelliklerinin çalışması için Supabase SQL Editor üzerinden{' '}
              <code className="rounded bg-amber-100 px-1.5 py-0.5 font-mono font-semibold dark:bg-amber-900/40">
                supabase/migrations/0017_etsy_analysis_pool.sql
              </code>{' '}
              dosyasını çalıştırın.
            </p>
          </div>
        </div>
      )}

      {/* KPI Strip */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-xs font-medium">Toplam Analiz</span>
            <Database className="h-4 w-4 text-[#F1641E]" />
          </div>
          <p className="mt-2 font-mono text-3xl font-extrabold tabular-nums text-slate-900 dark:text-white">
            <AnimatedCounter value={initialStats.totalAnalyses} locale="tr-TR" />
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-xs font-medium">Aktif Analiz Yapan Üye</span>
            <User className="h-4 w-4 text-indigo-500" />
          </div>
          <p className="mt-2 font-mono text-3xl font-extrabold tabular-nums text-indigo-600 dark:text-indigo-400">
            <AnimatedCounter value={initialStats.uniqueUsers} locale="tr-TR" />
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-xs font-medium">Toplanan Tekil İlan</span>
            <Package className="h-4 w-4 text-emerald-500" />
          </div>
          <p className="mt-2 font-mono text-3xl font-extrabold tabular-nums text-emerald-600 dark:text-emerald-400">
            <AnimatedCounter value={initialStats.totalListingsCollected} locale="tr-TR" />
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-xs font-medium">Toplanan Tekil Mağaza</span>
            <Store className="h-4 w-4 text-sky-500" />
          </div>
          <p className="mt-2 font-mono text-3xl font-extrabold tabular-nums text-sky-600 dark:text-sky-400">
            <AnimatedCounter value={initialStats.totalShopsCollected} locale="tr-TR" />
          </p>
        </div>
      </div>

      {/* Top Queries */}
      {initialStats.topQueries.length > 0 && (
        <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <div className="mb-2.5 flex items-center gap-2 text-xs font-bold text-slate-700 dark:text-slate-200">
            <TrendingUp className="h-3.5 w-3.5 text-[#F1641E]" />
            En Çok Analiz Edilen Aramalar
          </div>
          <div className="flex flex-wrap gap-2">
            {initialStats.topQueries.map((item) => (
              <button
                key={`${item.query}-${item.lastAt}`}
                type="button"
                onClick={() => handleTopQueryClick(item.query)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-medium text-slate-700 transition hover:border-[#F1641E] hover:text-[#F1641E] dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
              >
                <span className="max-w-[200px] truncate">{item.query}</span>
                <span className="rounded bg-slate-200 px-1.5 py-0.5 font-mono text-[10px] font-bold text-slate-700 dark:bg-slate-700 dark:text-slate-200">
                  {item.count}
                </span>
              </button>
            ))}
          </div>
        </section>
      )}

      {/* Tabs & Search Controls */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-4 dark:border-slate-800">
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => handleTabChange('analyses')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold transition ${
                tab === 'analyses'
                  ? 'bg-[#F1641E] text-white'
                  : 'border border-slate-200 bg-slate-50 text-slate-700 hover:border-[#F1641E] dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200'
              }`}
            >
              <Database className="h-3.5 w-3.5" />
              Tüm Analizler ({analyses.length})
            </button>
            <button
              type="button"
              onClick={() => handleTabChange('listings')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold transition ${
                tab === 'listings'
                  ? 'bg-[#F1641E] text-white'
                  : 'border border-slate-200 bg-slate-50 text-slate-700 hover:border-[#F1641E] dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200'
              }`}
            >
              <Package className="h-3.5 w-3.5" />
              Kayıtlı İlanlar ({listings.length})
            </button>
            <button
              type="button"
              onClick={() => handleTabChange('shops')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold transition ${
                tab === 'shops'
                  ? 'bg-[#F1641E] text-white'
                  : 'border border-slate-200 bg-slate-50 text-slate-700 hover:border-[#F1641E] dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200'
              }`}
            >
              <Store className="h-3.5 w-3.5" />
              Kayıtlı Mağazalar ({shops.length})
            </button>
            <button
              type="button"
              onClick={() => setTab('orders')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold transition ${
                tab === 'orders'
                  ? 'bg-[#F1641E] text-white'
                  : 'border border-slate-200 bg-slate-50 text-slate-700 hover:border-[#F1641E] dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200'
              }`}
            >
              <ShoppingBag className="h-3.5 w-3.5" />
              Siparişler &amp; Müşteriler
            </button>
            <button
              type="button"
              onClick={() => setTab('designs')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold transition ${
                tab === 'designs'
                  ? 'bg-[#F1641E] text-white'
                  : 'border border-slate-200 bg-slate-50 text-slate-700 hover:border-[#F1641E] dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200'
              }`}
            >
              <Palette className="h-3.5 w-3.5" />
              Tasarımlar
            </button>
            <button
              type="button"
              onClick={() => setTab('watchlist')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold transition ${
                tab === 'watchlist'
                  ? 'bg-[#F1641E] text-white'
                  : 'border border-slate-200 bg-slate-50 text-slate-700 hover:border-[#F1641E] dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200'
              }`}
            >
              <FileSpreadsheet className="h-3.5 w-3.5" />
              Oto-Analiz &amp; Excel
            </button>
            <button
              type="button"
              onClick={() => setTab('radar')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold transition ${
                tab === 'radar'
                  ? 'bg-[#F1641E] text-white'
                  : 'border border-slate-200 bg-slate-50 text-slate-700 hover:border-[#F1641E] dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200'
              }`}
            >
              <Radar className="h-3.5 w-3.5" />
              İstihbarat &amp; Radar
            </button>
          </div>

          {tab !== 'orders' && tab !== 'designs' && tab !== 'watchlist' && tab !== 'radar' && (
          <form onSubmit={handleFilterSubmit} className="flex flex-wrap items-center gap-2">
            {tab === 'analyses' && (
              <select
                value={typeFilter}
                onChange={(e) => handleTypeSelect(e.target.value)}
                className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-200"
              >
                <option value="all">Tüm Türler</option>
                <option value="keyword">Kelime / Etiket</option>
                <option value="trend">Trend</option>
                <option value="competitor">Rakip</option>
                <option value="market">Pazar</option>
                <option value="listing">İlan Detay</option>
                <option value="shop">Mağaza</option>
                <option value="ai">PodsyPro AI</option>
              </select>
            )}
            {tab === 'listings' && (
              <select
                value={typeFilter}
                onChange={(e) => handleTypeSelect(e.target.value)}
                className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-200"
              >
                <option value="all">Tüm Ürünler</option>
                <option value="digital">Dijital İndirme</option>
                <option value="physical">Fiziksel Ürün</option>
              </select>
            )}
            <div className="relative">
              <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder={
                  tab === 'analyses'
                    ? 'Sorgu ara...'
                    : tab === 'listings'
                      ? 'Ürün başlığında ara...'
                      : 'Mağaza adı ara...'
                }
                className="w-48 rounded-lg border border-slate-300 bg-white py-1.5 pl-8 pr-3 text-xs text-slate-900 placeholder:text-slate-400 focus:border-[#F1641E] focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-white"
              />
            </div>
            <button
              type="submit"
              disabled={loading}
              className="rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-slate-700 dark:bg-[#F1641E] dark:hover:bg-[#d85415]"
            >
              Ara
            </button>
          </form>
          )}
        </div>

        {errorMsg && (
          <div className="mt-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-xs text-rose-700 dark:border-rose-500/40 dark:bg-rose-500/10 dark:text-rose-200">
            {errorMsg}
          </div>
        )}

        {/* TAB 1: ANALYSES */}
        {tab === 'analyses' && (
          <div className="mt-4 overflow-x-auto">
            {analyses.length === 0 ? (
              <div className="rounded-xl border border-dashed border-slate-300 p-10 text-center text-xs text-slate-500 dark:border-slate-700">
                Filtreye uygun analiz kaydı bulunamadı.
              </div>
            ) : (
              <table className="w-full text-left text-xs">
                <thead className="border-b border-slate-200 text-slate-500 dark:border-slate-800">
                  <tr>
                    <th className="py-2.5 pr-4 font-medium">Tür</th>
                    <th className="py-2.5 pr-4 font-medium">Sorgu</th>
                    <th className="py-2.5 pr-4 font-medium">Kullanıcı</th>
                    <th className="py-2.5 pr-4 font-medium">Kayıt / Toplam</th>
                    <th className="py-2.5 pr-4 font-medium">Ort. Fiyat</th>
                    <th className="py-2.5 pr-4 font-medium">Kaynak</th>
                    <th className="py-2.5 pr-4 font-medium">Tarih</th>
                    <th className="py-2.5 text-right font-medium">Detay</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {analyses.map((row) => {
                    const meta = TYPE_LABELS[row.analysis_type] || {
                      label: row.analysis_type,
                      badge: 'bg-slate-100 text-slate-700',
                    };
                    const avgPrice =
                      typeof row.summary_json?.avgPrice === 'number'
                        ? row.summary_json.avgPrice
                        : null;
                    return (
                      <tr
                        key={row.id}
                        className="transition hover:bg-slate-50 dark:hover:bg-slate-800/40"
                      >
                        <td className="py-3 pr-4 whitespace-nowrap">
                          <span className={`rounded-md px-2 py-0.5 text-[11px] font-semibold ${meta.badge}`}>
                            {meta.label}
                          </span>
                        </td>
                        <td className="max-w-[260px] truncate py-3 pr-4 font-semibold text-slate-900 dark:text-white">
                          {row.query}
                        </td>
                        <td className="py-3 pr-4">
                          <p className="font-medium text-slate-800 dark:text-slate-200">
                            {row.profile?.full_name || 'Üye'}
                          </p>
                          <p className="text-[11px] text-slate-500">
                            {row.profile?.email || row.user_id.slice(0, 8)}
                          </p>
                        </td>
                        <td className="py-3 pr-4 font-mono tabular-nums text-slate-700 dark:text-slate-300">
                          {row.results_count} / {row.total_count}
                        </td>
                        <td className="py-3 pr-4 font-mono tabular-nums text-slate-700 dark:text-slate-300">
                          {avgPrice !== null ? formatPrice(avgPrice) : '—'}
                        </td>
                        <td className="py-3 pr-4 font-mono text-[11px] text-slate-500">
                          {row.source}
                        </td>
                        <td className="py-3 pr-4 whitespace-nowrap font-mono text-[11px] text-slate-500">
                          {formatDate(row.created_at)}
                        </td>
                        <td className="py-3 text-right whitespace-nowrap">
                          <button
                            type="button"
                            onClick={() => void openAnalysisDetail(row)}
                            className="rounded-lg bg-slate-100 px-3 py-1 text-[11px] font-semibold text-slate-800 transition hover:bg-[#F1641E] hover:text-white dark:bg-slate-800 dark:text-slate-200"
                          >
                            İncele
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            )}
          </div>
        )}

        {/* TAB 2: LISTINGS POOL */}
        {tab === 'listings' && (
          <div className="mt-4 overflow-x-auto">
            {listings.length === 0 ? (
              <div className="rounded-xl border border-dashed border-slate-300 p-10 text-center text-xs text-slate-500 dark:border-slate-700">
                Havuzda kayıtlı ilan bulunamadı.
              </div>
            ) : (
              <table className="w-full text-left text-xs">
                <thead className="border-b border-slate-200 text-slate-500 dark:border-slate-800">
                  <tr>
                    <th className="py-2.5 pr-4 font-medium">Ürün</th>
                    <th className="py-2.5 pr-4 font-medium">Mağaza</th>
                    <th className="py-2.5 pr-4 font-medium">Tip</th>
                    <th className="py-2.5 pr-4 font-medium">Fiyat</th>
                    <th className="py-2.5 pr-4 font-medium">Görüntülenme</th>
                    <th className="py-2.5 pr-4 font-medium">Favori</th>
                    <th className="py-2.5 pr-4 font-medium">Etiket</th>
                    <th className="py-2.5 pr-4 font-medium">Görülme</th>
                    <th className="py-2.5 text-right font-medium">Etsy</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {listings.map((item) => {
                    const href = safeExternalUrl(item.url);
                    return (
                      <tr
                        key={item.listing_id}
                        className="transition hover:bg-slate-50 dark:hover:bg-slate-800/40"
                      >
                        <td className="py-3 pr-4">
                          <div className="flex items-center gap-3">
                            {item.image_url ? (
                              <img
                                src={item.image_url}
                                alt={item.title}
                                className="h-10 w-10 shrink-0 rounded-lg border border-slate-200 object-cover dark:border-slate-700"
                              />
                            ) : (
                              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-slate-400 dark:bg-slate-800">
                                <Package className="h-4 w-4" />
                              </div>
                            )}
                            <p className="max-w-[280px] truncate font-semibold text-slate-900 dark:text-white">
                              {item.title}
                            </p>
                          </div>
                        </td>
                        <td className="py-3 pr-4 text-slate-700 dark:text-slate-300">
                          {item.shop_name || '—'}
                        </td>
                        <td className="py-3 pr-4 whitespace-nowrap">
                          <span
                            className={`rounded-md px-2 py-0.5 text-[11px] font-semibold ${
                              item.is_digital
                                ? 'bg-violet-100 text-violet-700 dark:bg-violet-500/20 dark:text-violet-300'
                                : 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300'
                            }`}
                          >
                            {item.is_digital ? 'Dijital' : 'Fiziksel'}
                          </span>
                        </td>
                        <td className="py-3 pr-4 font-mono font-bold tabular-nums text-slate-900 dark:text-white">
                          {formatPrice(item.price, item.currency_code)}
                        </td>
                        <td className="py-3 pr-4 font-mono tabular-nums text-slate-700 dark:text-slate-300">
                          <span className="inline-flex items-center gap-1">
                            <Eye className="h-3 w-3 text-slate-400" />
                            {item.views.toLocaleString('tr-TR')}
                          </span>
                        </td>
                        <td className="py-3 pr-4 font-mono tabular-nums text-slate-700 dark:text-slate-300">
                          <span className="inline-flex items-center gap-1">
                            <Heart className="h-3 w-3 text-rose-400" />
                            {item.num_favorers.toLocaleString('tr-TR')}
                          </span>
                        </td>
                        <td className="py-3 pr-4 font-mono text-slate-600 dark:text-slate-400">
                          {(item.tags || []).length}
                        </td>
                        <td className="py-3 pr-4 font-mono text-slate-600 dark:text-slate-400">
                          {item.seen_count}x
                        </td>
                        <td className="py-3 text-right whitespace-nowrap">
                          <div className="inline-flex items-center gap-1.5">
                            <a
                              href={`/tr/etsy?view=ai-clone&clone_listing_id=${item.listing_id}`}
                              className="inline-flex items-center gap-1 rounded-lg bg-[#F1641E]/10 px-2 py-1 text-[11px] font-bold text-[#F1641E] hover:bg-[#F1641E] hover:text-white"
                            >
                              <Sparkles className="h-3 w-3" /> AI
                            </a>
                            {href ? (
                              <a
                                href={href}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1 text-[11px] font-semibold text-slate-700 hover:border-[#F1641E] hover:text-[#F1641E] dark:border-slate-700 dark:text-slate-200"
                              >
                                Aç <ExternalLink className="h-3 w-3" />
                              </a>
                            ) : (
                              '—'
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            )}
          </div>
        )}

        {/* TAB 3: SHOPS POOL */}
        {tab === 'shops' && (
          <div className="mt-4 overflow-x-auto">
            {shops.length === 0 ? (
              <div className="rounded-xl border border-dashed border-slate-300 p-10 text-center text-xs text-slate-500 dark:border-slate-700">
                Havuzda kayıtlı mağaza bulunamadı.
              </div>
            ) : (
              <table className="w-full text-left text-xs">
                <thead className="border-b border-slate-200 text-slate-500 dark:border-slate-800">
                  <tr>
                    <th className="py-2.5 pr-4 font-medium">Mağaza</th>
                    <th className="py-2.5 pr-4 font-medium">Toplam Satış</th>
                    <th className="py-2.5 pr-4 font-medium">Aktif İlan</th>
                    <th className="py-2.5 pr-4 font-medium">Puan / Yorum</th>
                    <th className="py-2.5 pr-4 font-medium">Görülme</th>
                    <th className="py-2.5 pr-4 font-medium">Son Güncelleme</th>
                    <th className="py-2.5 text-right font-medium">Etsy</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {shops.map((shop) => {
                    const href = safeExternalUrl(shop.url);
                    return (
                      <tr
                        key={shop.shop_id}
                        className="transition hover:bg-slate-50 dark:hover:bg-slate-800/40"
                      >
                        <td className="py-3 pr-4">
                          <div className="flex items-center gap-3">
                            {shop.icon_url ? (
                              <img
                                src={shop.icon_url}
                                alt={shop.shop_name}
                                className="h-9 w-9 shrink-0 rounded-lg border border-slate-200 object-cover dark:border-slate-700"
                              />
                            ) : (
                              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-slate-400 dark:bg-slate-800">
                                <Store className="h-4 w-4" />
                              </div>
                            )}
                            <div>
                              <p className="font-semibold text-slate-900 dark:text-white">
                                {shop.shop_name}
                              </p>
                              {shop.title && (
                                <p className="max-w-[240px] truncate text-[11px] text-slate-500">
                                  {shop.title}
                                </p>
                              )}
                            </div>
                          </div>
                        </td>
                        <td className="py-3 pr-4 font-mono font-bold tabular-nums text-emerald-600 dark:text-emerald-400">
                          {shop.transaction_sold_count.toLocaleString('tr-TR')}
                        </td>
                        <td className="py-3 pr-4 font-mono tabular-nums text-slate-700 dark:text-slate-300">
                          {shop.listing_active_count.toLocaleString('tr-TR')}
                        </td>
                        <td className="py-3 pr-4 font-mono tabular-nums text-slate-700 dark:text-slate-300">
                          {shop.review_average > 0
                            ? `${shop.review_average.toFixed(1)} (${shop.review_count})`
                            : `${shop.review_count} yorum`}
                        </td>
                        <td className="py-3 pr-4 font-mono text-slate-600 dark:text-slate-400">
                          {shop.seen_count}x
                        </td>
                        <td className="py-3 pr-4 whitespace-nowrap font-mono text-[11px] text-slate-500">
                          {formatDate(shop.last_seen_at)}
                        </td>
                        <td className="py-3 text-right whitespace-nowrap">
                          {href ? (
                            <a
                              href={href}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1 text-[11px] font-semibold text-slate-700 hover:border-[#F1641E] hover:text-[#F1641E] dark:border-slate-700 dark:text-slate-200"
                            >
                              Aç <ExternalLink className="h-3 w-3" />
                            </a>
                          ) : (
                            '—'
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            )}
          </div>
        )}

        {/* TAB 4: FULL ORDERS, CUSTOMERS, VARIATIONS, REVIEWS, LEDGER & PAYMENTS */}
        {tab === 'orders' && <AdminOrdersTab />}

        {/* TAB 5: ALL USER-GENERATED DESIGNS & MODERATION */}
        {tab === 'designs' && <AdminDesignsTab />}

        {/* TAB 6: EXCEL KEYWORD WATCHLIST & DAILY AUTOMATED TRACKING */}
        {tab === 'watchlist' && <AdminKeywordWatchlistTab />}

        {/* TAB 7: WINNER RADAR, OPPORTUNITY MATRIX, AUTO-TAG MINING & PROFIT WAREHOUSE */}
        {tab === 'radar' && <AdminIntelRadarTab />}
      </section>

      {/* Detail Modal */}
      {selectedRow && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 p-4 backdrop-blur-sm"
          onClick={closeModal}
        >
          <div
            className="flex max-h-[88vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl dark:border-slate-800 dark:bg-slate-900"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4 border-b border-slate-200 px-6 py-4 dark:border-slate-800">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span
                    className={`rounded-md px-2 py-0.5 text-[11px] font-semibold ${
                      (TYPE_LABELS[selectedRow.analysis_type] || {}).badge ||
                      'bg-slate-100 text-slate-700'
                    }`}
                  >
                    {(TYPE_LABELS[selectedRow.analysis_type] || {}).label ||
                      selectedRow.analysis_type}
                  </span>
                  <span className="font-mono text-[11px] text-slate-500">
                    {formatDate(selectedRow.created_at)}
                  </span>
                </div>
                <h2 className="mt-1 truncate text-lg font-extrabold text-slate-900 dark:text-white">
                  {selectedRow.query}
                </h2>
                <p className="text-xs text-slate-500">
                  {selectedRow.profile?.full_name || 'Üye'} ·{' '}
                  {selectedRow.profile?.email || selectedRow.user_id}
                </p>
              </div>
              <button
                type="button"
                onClick={closeModal}
                className="rounded-lg border border-slate-200 p-1.5 text-slate-500 transition hover:border-slate-400 hover:text-slate-900 dark:border-slate-700 dark:hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="flex-1 space-y-5 overflow-y-auto px-6 py-5 text-xs">
              {detailLoading && (
                <div className="flex items-center justify-center gap-2 py-12 text-slate-500">
                  <RefreshCw className="h-4 w-4 animate-spin" />
                  Kayıtlı analiz verileri yükleniyor...
                </div>
              )}

              {detailError && (
                <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-rose-700 dark:border-rose-500/40 dark:bg-rose-500/10 dark:text-rose-200">
                  {detailError}
                </div>
              )}

              {detailData && (
                <>
                  {/* Summary Metrics */}
                  {detailData.summary_json && Object.keys(detailData.summary_json).length > 0 && (
                    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                      {Object.entries(detailData.summary_json).map(([key, value]) => {
                        if (typeof value === 'object' && value !== null) return null;
                        return (
                          <div
                            key={key}
                            className="rounded-xl border border-slate-200 bg-slate-50 p-3 dark:border-slate-800 dark:bg-slate-950"
                          >
                            <p className="text-[11px] font-medium text-slate-500">{key}</p>
                            <p className="mt-1 font-mono text-sm font-bold text-slate-900 dark:text-white">
                              {String(value)}
                            </p>
                          </div>
                        );
                      })}
                    </div>
                  )}

                  {/* Saved Shop Snapshot */}
                  {detailData.shop_json && (
                    <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-slate-950">
                      <p className="mb-2 text-[11px] font-bold uppercase tracking-wide text-slate-500">
                        Mağaza Özeti
                      </p>
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <div>
                          <p className="text-sm font-bold text-slate-900 dark:text-white">
                            {detailData.shop_json.shop_name}
                          </p>
                          {detailData.shop_json.title && (
                            <p className="text-xs text-slate-500">{detailData.shop_json.title}</p>
                          )}
                        </div>
                        <div className="flex flex-wrap gap-4 font-mono text-xs text-slate-700 dark:text-slate-300">
                          <span>
                            Satış:{' '}
                            <strong>
                              {(detailData.shop_json.transaction_sold_count || 0).toLocaleString(
                                'tr-TR'
                              )}
                            </strong>
                          </span>
                          <span>
                            Aktif İlan:{' '}
                            <strong>
                              {(detailData.shop_json.listing_active_count || 0).toLocaleString(
                                'tr-TR'
                              )}
                            </strong>
                          </span>
                          <span>
                            Puan:{' '}
                            <strong>
                              {detailData.shop_json.review_average
                                ? detailData.shop_json.review_average.toFixed(1)
                                : '—'}
                            </strong>
                          </span>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Saved Listings Table */}
                  {Array.isArray(detailData.results_json) && detailData.results_json.length > 0 && (
                    <div>
                      <p className="mb-2 text-[11px] font-bold uppercase tracking-wide text-slate-500">
                        Kaydedilen İlanlar ({detailData.results_json.length})
                      </p>
                      <div className="max-h-96 overflow-auto rounded-xl border border-slate-200 dark:border-slate-800">
                        <table className="w-full text-left text-xs">
                          <thead className="sticky top-0 border-b border-slate-200 bg-slate-50 text-slate-500 dark:border-slate-800 dark:bg-slate-950">
                            <tr>
                              <th className="px-3 py-2 font-medium">Ürün</th>
                              <th className="px-3 py-2 font-medium">Fiyat</th>
                              <th className="px-3 py-2 font-medium">Görüntü</th>
                              <th className="px-3 py-2 font-medium">Favori</th>
                              <th className="px-3 py-2 font-medium">Etiketler</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                            {detailData.results_json.map((listing) => {
                              const href = safeExternalUrl(listing.url);
                              return (
                                <tr key={listing.listing_id}>
                                  <td className="px-3 py-2">
                                    <div className="flex items-center gap-2">
                                      {listing.image_url && (
                                        <img
                                          src={listing.image_url}
                                          alt={listing.title}
                                          className="h-9 w-9 shrink-0 rounded object-cover"
                                        />
                                      )}
                                      <div className="min-w-0">
                                        {href ? (
                                          <a
                                            href={href}
                                            target="_blank"
                                            rel="noopener noreferrer"
                                            className="block max-w-[260px] truncate font-semibold text-slate-900 hover:text-[#F1641E] dark:text-white"
                                          >
                                            {listing.title}
                                          </a>
                                        ) : (
                                          <p className="max-w-[260px] truncate font-semibold text-slate-900 dark:text-white">
                                            {listing.title}
                                          </p>
                                        )}
                                        <p className="text-[11px] text-slate-500">
                                          {listing.shop_name || '—'}
                                        </p>
                                      </div>
                                    </div>
                                  </td>
                                  <td className="px-3 py-2 font-mono font-bold whitespace-nowrap">
                                    {formatPrice(listing.price, listing.currency_code)}
                                  </td>
                                  <td className="px-3 py-2 font-mono whitespace-nowrap">
                                    {(listing.views || 0).toLocaleString('tr-TR')}
                                  </td>
                                  <td className="px-3 py-2 font-mono whitespace-nowrap">
                                    {(listing.num_favorers || 0).toLocaleString('tr-TR')}
                                  </td>
                                  <td className="px-3 py-2">
                                    <div className="flex max-w-[240px] flex-wrap gap-1">
                                      {(listing.tags || []).slice(0, 6).map((tag) => (
                                        <span
                                          key={tag}
                                          className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] text-slate-600 dark:bg-slate-800 dark:text-slate-300"
                                        >
                                          {tag}
                                        </span>
                                      ))}
                                      {(listing.tags || []).length > 6 && (
                                        <span className="text-[10px] text-slate-400">
                                          +{(listing.tags || []).length - 6}
                                        </span>
                                      )}
                                    </div>
                                  </td>
                                </tr>
                              );
                            })}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  )}

                  {/* Raw Payload (AI outputs / Filters) */}
                  {detailData.raw_payload && Object.keys(detailData.raw_payload).length > 0 && (
                    <div>
                      <p className="mb-2 text-[11px] font-bold uppercase tracking-wide text-slate-500">
                        Ham Çıktı / AI Yanıtı
                      </p>
                      <pre className="max-h-72 overflow-auto rounded-xl border border-slate-200 bg-slate-950 p-4 font-mono text-[11px] text-slate-200 dark:border-slate-800">
                        {JSON.stringify(detailData.raw_payload, null, 2)}
                      </pre>
                    </div>
                  )}
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
