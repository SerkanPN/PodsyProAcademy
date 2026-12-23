'use client';

import { useMemo, useState } from 'react';
import {
  ArrowDownUp,
  ArrowUpRight,
  Crown,
  Flame,
  Package,
  Search,
  ShieldCheck,
  ShoppingBag,
  Store,
  Trophy,
} from 'lucide-react';
import type { LeaderboardEntry, StorePlatform, StoreStatus } from '@/lib/types';
import { formatMoneyFromUsd, getIntlLocale, type GeoPricing } from '@/lib/geo';
import type { LeaderboardSortKey, LeaderboardSummary } from '@/lib/leaderboard/server';

interface LeaderboardClientProps {
  initialEntries: LeaderboardEntry[];
  initialSummary: LeaderboardSummary;
  locale: string;
  geoPricing: GeoPricing;
  accountHref: string;
}

const COPY = {
  en: {
    eyebrow: 'MEMBER STORE LEADERBOARD',
    title: 'Real Store Performance, Privacy Protected',
    subtitle:
      'Live metrics shared by verified students from their connected stores. Member identities and store names are automatically masked (e.g. Se*** · My***).',
    privacyBadge: 'Names & stores server-masked (Se***)',
    updateCta: 'Update My Store Metrics',
    migrationBanner:
      'Database setup pending: Run migration 0015_store_metrics_and_leaderboard.sql in Supabase so store sales and revenue metrics can be stored and ranked.',
    kpiStores: 'Participating Stores',
    kpiSales: 'Combined Total Sales',
    kpiRevenue: 'Combined Total Revenue',
    kpiListings: 'Active Listings',
    podiumTitle: 'Top Performing Stores',
    youBadge: 'You',
    searchPlaceholder: 'Search masked member, store, or niche...',
    sortLabel: 'Sort by',
    sorts: {
      revenue: 'Total Revenue',
      sales: 'Total Sales',
      listings: 'Active Listings',
      days: '365-Day Progress',
    },
    platformAll: 'All Platforms',
    platforms: {
      etsy: 'Etsy',
      shopify: 'Shopify',
      amazon: 'Amazon',
      shopee: 'Shopee',
      tiktok_shop: 'TikTok Shop',
      other: 'Other',
    },
    statuses: {
      active: 'Active',
      pending_setup: 'Setting up',
      paused: 'Paused',
      disconnected: 'Disconnected',
    },
    cols: {
      rank: '#',
      member: 'Member',
      store: 'Store & Niche',
      platform: 'Platform',
      listings: 'Listings',
      progress: '365-Day',
      sales: 'Total Sales',
      revenue: 'Total Revenue',
    },
    daysUnit: 'days',
    noNiche: 'General POD',
    emptyTitle: 'No stores listed yet',
    emptyBody:
      'Connect your store in your dashboard and enable leaderboard visibility to appear anonymously at the top of the rankings.',
    emptyFilterTitle: 'No matching stores found',
    emptyFilterBody: 'Try another platform filter or clear your search query.',
    emptyCta: 'Connect Store in Dashboard',
    clearFilter: 'Reset Filters',
    refreshError: 'Could not refresh leaderboard data.',
  },
  tr: {
    eyebrow: 'ÜYE MAĞAZA SIRALAMASI',
    title: 'Gerçek Mağaza Performansı, Gizlilik Korumalı',
    subtitle:
      'Onaylı üyelerin bağladıkları mağazalardan paylaştığı canlı satış ve ciro verileri. Üye isimleri ve mağaza adları sunucu tarafında otomatik olarak maskelenir (ör. Se*** · My***).',
    privacyBadge: 'İsimler & mağazalar maskeli (Se***)',
    updateCta: 'Mağaza Verilerimi Güncelle',
    migrationBanner:
      'Veritabanı kurulumu bekleniyor: Satış ve ciro metriklerinin kaydedilip sıralanabilmesi için Supabase üzerinde 0015_store_metrics_and_leaderboard.sql dosyasını çalıştırın.',
    kpiStores: 'Katılan Mağaza',
    kpiSales: 'Toplam Satış Adedi',
    kpiRevenue: 'Toplam Birleşik Ciro',
    kpiListings: 'Aktif Ürün Sayısı',
    podiumTitle: 'Zirvedeki Mağazalar',
    youBadge: 'Sen',
    searchPlaceholder: 'Maskeli üye, mağaza veya niş ara...',
    sortLabel: 'Sıralama',
    sorts: {
      revenue: 'Toplam Ciro',
      sales: 'Toplam Satış',
      listings: 'Aktif Ürün',
      days: '365 Gün İlerleme',
    },
    platformAll: 'Tüm Platformlar',
    platforms: {
      etsy: 'Etsy',
      shopify: 'Shopify',
      amazon: 'Amazon',
      shopee: 'Shopee',
      tiktok_shop: 'TikTok Shop',
      other: 'Diğer',
    },
    statuses: {
      active: 'Aktif',
      pending_setup: 'Kurulumda',
      paused: 'Duraklatıldı',
      disconnected: 'Bağlantı Kesildi',
    },
    cols: {
      rank: '#',
      member: 'Üye',
      store: 'Mağaza ve Niş',
      platform: 'Platform',
      listings: 'Ürün',
      progress: '365 Gün',
      sales: 'Toplam Satış',
      revenue: 'Toplam Ciro',
    },
    daysUnit: 'gün',
    noNiche: 'Genel POD',
    emptyTitle: 'Henüz sıralamada mağaza yok',
    emptyBody:
      'Kontrol panelinden mağazanızı bağlayın ve anonim sıralama görünürlüğünü açarak ilk sırada yerinizi alın.',
    emptyFilterTitle: 'Eşleşen mağaza bulunamadı',
    emptyFilterBody: 'Farklı bir platform seçin veya arama kutusunu temizleyin.',
    emptyCta: 'Panelden Mağaza Bağla',
    clearFilter: 'Filtreleri Sıfırla',
    refreshError: 'Sıralama verileri güncellenemedi.',
  },
  id: {
    eyebrow: 'PERINGKAT TOKO ANGGOTA',
    title: 'Performa Toko Nyata, Privasi Terjaga',
    subtitle:
      'Metrik langsung dari toko yang dihubungkan siswa aktif. Nama anggota dan nama toko disamarkan otomatis di server (mis. Se*** · My***).',
    privacyBadge: 'Nama & toko disamarkan (Se***)',
    updateCta: 'Perbarui Metrik Toko Saya',
    migrationBanner:
      'Migrasi database tertunda: Jalankan 0015_store_metrics_and_leaderboard.sql di Supabase agar data penjualan dan omzet toko dapat disimpan dan diperingkatkan.',
    kpiStores: 'Toko Berpartisipasi',
    kpiSales: 'Total Penjualan Gabungan',
    kpiRevenue: 'Total Omzet Gabungan',
    kpiListings: 'Listing Aktif',
    podiumTitle: 'Toko Performa Terbaik',
    youBadge: 'Anda',
    searchPlaceholder: 'Cari anggota, toko, atau niche...',
    sortLabel: 'Urutkan',
    sorts: {
      revenue: 'Total Omzet',
      sales: 'Total Penjualan',
      listings: 'Listing Aktif',
      days: 'Progres 365 Hari',
    },
    platformAll: 'Semua Platform',
    platforms: {
      etsy: 'Etsy',
      shopify: 'Shopify',
      amazon: 'Amazon',
      shopee: 'Shopee',
      tiktok_shop: 'TikTok Shop',
      other: 'Lainnya',
    },
    statuses: {
      active: 'Aktif',
      pending_setup: 'Persiapan',
      paused: 'Dijeda',
      disconnected: 'Terputus',
    },
    cols: {
      rank: '#',
      member: 'Anggota',
      store: 'Toko & Niche',
      platform: 'Platform',
      listings: 'Listing',
      progress: '365 Hari',
      sales: 'Total Penjualan',
      revenue: 'Total Omzet',
    },
    daysUnit: 'hari',
    noNiche: 'POD Umum',
    emptyTitle: 'Belum ada toko di peringkat',
    emptyBody:
      'Hubungkan toko Anda di dasbor dan aktifkan visibilitas papan peringkat untuk tampil secara anonim.',
    emptyFilterTitle: 'Tidak ada toko yang cocok',
    emptyFilterBody: 'Coba filter platform lain atau hapus kata kunci pencarian.',
    emptyCta: 'Hubungkan Toko di Dasbor',
    clearFilter: 'Reset Filter',
    refreshError: 'Gagal memuat ulang data peringkat.',
  },
} as const;

const PLATFORM_OPTIONS: Array<StorePlatform | 'all'> = [
  'all',
  'etsy',
  'shopify',
  'amazon',
  'shopee',
  'tiktok_shop',
];

export function LeaderboardClient({
  initialEntries,
  initialSummary,
  locale,
  geoPricing,
  accountHref,
}: LeaderboardClientProps) {
  const c = COPY[locale === 'tr' ? 'tr' : locale === 'id' ? 'id' : 'en'];
  const intlLocale = getIntlLocale(locale);

  const [entries, setEntries] = useState<LeaderboardEntry[]>(initialEntries);
  const [summary, setSummary] = useState<LeaderboardSummary>(initialSummary);
  const [sort, setSort] = useState<LeaderboardSortKey>('revenue');
  const [platform, setPlatform] = useState<StorePlatform | 'all'>('all');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const fetchSorted = async (nextSort: LeaderboardSortKey, nextPlatform: StorePlatform | 'all') => {
    setSort(nextSort);
    setPlatform(nextPlatform);
    setLoading(true);
    setErrorMsg(null);
    try {
      const params = new URLSearchParams({
        sort: nextSort,
        platform: nextPlatform,
      });
      const res = await fetch(`/api/leaderboard?${params.toString()}`, {
        method: 'GET',
        cache: 'no-store',
      });
      if (!res.ok) {
        throw new Error('Failed to fetch');
      }
      const data = (await res.json()) as {
        entries: LeaderboardEntry[];
        summary: LeaderboardSummary;
      };
      setEntries(data.entries);
      setSummary(data.summary);
    } catch {
      setErrorMsg(c.refreshError);
    } finally {
      setLoading(false);
    }
  };

  const visibleEntries = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return entries;
    return entries.filter((entry) => {
      return (
        entry.maskedMemberName.toLowerCase().includes(q) ||
        entry.maskedStoreName.toLowerCase().includes(q) ||
        (entry.niche || '').toLowerCase().includes(q) ||
        entry.platform.toLowerCase().includes(q)
      );
    });
  }, [entries, search]);

  const topThree = useMemo(() => {
    if (search.trim() !== '') return [];
    return entries.slice(0, 3);
  }, [entries, search]);

  const formatInt = (val: number) =>
    new Intl.NumberFormat(intlLocale, { maximumFractionDigits: 0 }).format(val);

  const formatMoney = (usd: number) =>
    formatMoneyFromUsd(usd, geoPricing.currency, geoPricing.rate, locale);

  const getPlatformLabel = (p: StorePlatform) => c.platforms[p] || c.platforms.other;
  const getStatusLabel = (s: StoreStatus) => c.statuses[s] || s;

  return (
    <div className="min-h-[calc(100vh-4rem)] bg-[#F5F5F5] px-4 py-8 sm:px-6 lg:px-8 dark:bg-[#0E0E10]">
      <div className="mx-auto max-w-6xl space-y-6">
        {/* Header Band */}
        <div className="flex flex-col justify-between gap-4 border-b border-neutral-200 pb-6 md:flex-row md:items-end dark:border-white/10">
          <div className="max-w-2xl">
            <div className="flex flex-wrap items-center gap-2 text-xs font-semibold tracking-wider text-[#F1641E] uppercase">
              <Trophy className="h-3.5 w-3.5" />
              <span>{c.eyebrow}</span>
              <span className="text-neutral-300 dark:text-neutral-700">·</span>
              <span className="inline-flex items-center gap-1 font-medium tracking-normal text-neutral-600 normal-case dark:text-neutral-400">
                <ShieldCheck className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
                {c.privacyBadge}
              </span>
            </div>
            <h1 className="mt-2 font-display text-2xl font-extrabold tracking-tight text-[#212121] sm:text-3xl dark:text-white">
              {c.title}
            </h1>
            <p className="mt-2 text-sm leading-relaxed text-neutral-600 dark:text-neutral-400">
              {c.subtitle}
            </p>
          </div>

          <a
            href={accountHref}
            className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-[#F1641E] px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-[#D95314]"
          >
            <Store className="h-3.5 w-3.5" />
            {c.updateCta}
            <ArrowUpRight className="h-3.5 w-3.5" />
          </a>
        </div>

        {/* Migration Notice if DB columns not added yet */}
        {!summary.metricsReady && (
          <div className="rounded-xl border border-amber-300/70 bg-amber-50 px-4 py-3 text-xs font-medium text-amber-900 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-200">
            {c.migrationBanner}
          </div>
        )}

        {/* 4-Column KPI Strip */}
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          <div className="rounded-2xl border border-neutral-200 bg-white p-4 dark:border-white/10 dark:bg-[#151518]">
            <div className="flex items-center justify-between text-xs font-medium text-neutral-500 dark:text-neutral-400">
              <span>{c.kpiStores}</span>
              <Store className="h-4 w-4 text-neutral-400" />
            </div>
            <p className="mt-2 font-mono text-2xl font-bold tracking-tight text-[#212121] tabular-nums dark:text-white">
              {formatInt(summary.totalStores)}
            </p>
          </div>

          <div className="rounded-2xl border border-neutral-200 bg-white p-4 dark:border-white/10 dark:bg-[#151518]">
            <div className="flex items-center justify-between text-xs font-medium text-neutral-500 dark:text-neutral-400">
              <span>{c.kpiSales}</span>
              <ShoppingBag className="h-4 w-4 text-neutral-400" />
            </div>
            <p className="mt-2 font-mono text-2xl font-bold tracking-tight text-[#212121] tabular-nums dark:text-white">
              {formatInt(summary.totalCombinedSales)}
            </p>
          </div>

          <div className="rounded-2xl border border-neutral-200 bg-white p-4 dark:border-white/10 dark:bg-[#151518]">
            <div className="flex items-center justify-between text-xs font-medium text-neutral-500 dark:text-neutral-400">
              <span>{c.kpiRevenue}</span>
              <Crown className="h-4 w-4 text-[#F1641E]" />
            </div>
            <p className="mt-2 font-mono text-2xl font-bold tracking-tight text-[#212121] tabular-nums dark:text-white">
              {formatMoney(summary.totalCombinedRevenueUsd)}
            </p>
          </div>

          <div className="rounded-2xl border border-neutral-200 bg-white p-4 dark:border-white/10 dark:bg-[#151518]">
            <div className="flex items-center justify-between text-xs font-medium text-neutral-500 dark:text-neutral-400">
              <span>{c.kpiListings}</span>
              <Package className="h-4 w-4 text-neutral-400" />
            </div>
            <p className="mt-2 font-mono text-2xl font-bold tracking-tight text-[#212121] tabular-nums dark:text-white">
              {formatInt(summary.totalActiveListings)}
            </p>
          </div>
        </div>

        {/* Top 3 Podium Strip */}
        {topThree.length > 0 && (
          <section className="space-y-3">
            <h2 className="text-xs font-semibold tracking-wider text-neutral-500 uppercase dark:text-neutral-400">
              {c.podiumTitle}
            </h2>
            <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
              {topThree.map((entry) => {
                const isFirst = entry.rank === 1;
                return (
                  <div
                    key={`${entry.rank}-${entry.maskedStoreName}-${entry.platform}`}
                    className={`rounded-2xl border p-5 transition ${
                      entry.isCurrentUser
                        ? 'border-[#F1641E]/50 bg-[#FFF8F4] dark:border-[#F1641E]/40 dark:bg-[#F1641E]/10'
                        : isFirst
                          ? 'border-neutral-300 bg-white dark:border-white/20 dark:bg-[#18181C]'
                          : 'border-neutral-200 bg-white dark:border-white/10 dark:bg-[#151518]'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <span
                          className={`inline-flex h-7 w-7 items-center justify-center rounded-lg font-mono text-xs font-bold tabular-nums ${
                            entry.rank === 1
                              ? 'bg-[#F1641E] text-white'
                              : entry.rank === 2
                                ? 'bg-neutral-200 text-[#212121] dark:bg-white/15 dark:text-white'
                                : 'bg-amber-100 text-amber-900 dark:bg-amber-500/20 dark:text-amber-200'
                          }`}
                        >
                          #{entry.rank}
                        </span>
                        <span className="text-xs font-semibold text-neutral-600 dark:text-neutral-300">
                          {getPlatformLabel(entry.platform)}
                        </span>
                        {entry.isCurrentUser && (
                          <span className="rounded-md bg-[#F1641E]/15 px-2 py-0.5 text-[11px] font-semibold text-[#F1641E]">
                            {c.youBadge}
                          </span>
                        )}
                      </div>
                      <span className="font-mono text-xs text-neutral-500 tabular-nums dark:text-neutral-400">
                        {entry.assistantDaysCompleted}/365 {c.daysUnit}
                      </span>
                    </div>

                    <div className="mt-4">
                      <p className="font-display text-base font-bold text-[#212121] dark:text-white">
                        {entry.maskedStoreName}
                      </p>
                      <p className="mt-0.5 text-xs text-neutral-500 dark:text-neutral-400">
                        {entry.maskedMemberName} · {entry.niche || c.noNiche}
                      </p>
                    </div>

                    <div className="mt-4 grid grid-cols-3 gap-2 border-t border-neutral-100 pt-3 dark:border-white/10">
                      <div>
                        <p className="text-[11px] text-neutral-500 dark:text-neutral-400">
                          {c.cols.revenue}
                        </p>
                        <p className="mt-0.5 font-mono text-sm font-bold text-[#212121] tabular-nums dark:text-white">
                          {formatMoney(entry.totalRevenueUsd)}
                        </p>
                      </div>
                      <div>
                        <p className="text-[11px] text-neutral-500 dark:text-neutral-400">
                          {c.cols.sales}
                        </p>
                        <p className="mt-0.5 font-mono text-sm font-semibold text-[#212121] tabular-nums dark:text-white">
                          {formatInt(entry.totalSales)}
                        </p>
                      </div>
                      <div>
                        <p className="text-[11px] text-neutral-500 dark:text-neutral-400">
                          {c.cols.listings}
                        </p>
                        <p className="mt-0.5 font-mono text-sm font-semibold text-[#212121] tabular-nums dark:text-white">
                          {formatInt(entry.activeListings)}
                        </p>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        )}

        {/* Filter & Sort Toolbar + Table */}
        <div className="overflow-hidden rounded-2xl border border-neutral-200 bg-white dark:border-white/10 dark:bg-[#151518]">
          <div className="flex flex-col gap-3 border-b border-neutral-200 p-4 lg:flex-row lg:items-center lg:justify-between dark:border-white/10">
            {/* Platform Filter */}
            <div className="flex flex-wrap items-center gap-1.5">
              {PLATFORM_OPTIONS.map((p) => {
                const active = platform === p;
                return (
                  <button
                    key={p}
                    type="button"
                    disabled={loading}
                    onClick={() => fetchSorted(sort, p)}
                    className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                      active
                        ? 'bg-[#212121] text-white dark:bg-white dark:text-[#212121]'
                        : 'text-neutral-600 hover:bg-neutral-100 dark:text-neutral-300 dark:hover:bg-white/10'
                    }`}
                  >
                    {p === 'all' ? c.platformAll : c.platforms[p]}
                  </button>
                );
              })}
            </div>

            {/* Search & Sort Controls */}
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
              <div className="relative">
                <Search className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-neutral-400" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder={c.searchPlaceholder}
                  className="w-full rounded-xl border border-neutral-200 bg-neutral-50 py-1.5 pr-3 pl-8 text-xs text-[#212121] outline-none transition focus:border-[#F1641E] focus:bg-white sm:w-56 dark:border-white/10 dark:bg-[#0E0E10] dark:text-white"
                />
              </div>

              <div className="flex items-center gap-1.5">
                <ArrowDownUp className="h-3.5 w-3.5 shrink-0 text-neutral-400" />
                <label className="sr-only" htmlFor="leaderboard-sort">
                  {c.sortLabel}
                </label>
                <select
                  id="leaderboard-sort"
                  value={sort}
                  disabled={loading}
                  onChange={(e) => fetchSorted(e.target.value as LeaderboardSortKey, platform)}
                  className="rounded-xl border border-neutral-200 bg-neutral-50 px-3 py-1.5 text-xs font-semibold text-[#212121] outline-none transition focus:border-[#F1641E] dark:border-white/10 dark:bg-[#0E0E10] dark:text-white"
                >
                  <option value="revenue">{c.sorts.revenue}</option>
                  <option value="sales">{c.sorts.sales}</option>
                  <option value="listings">{c.sorts.listings}</option>
                  <option value="days">{c.sorts.days}</option>
                </select>
              </div>
            </div>
          </div>

          {errorMsg && (
            <div className="border-b border-red-200 bg-red-50 px-4 py-2.5 text-xs font-medium text-red-700 dark:border-red-500/20 dark:bg-red-500/10 dark:text-red-300">
              {errorMsg}
            </div>
          )}

          {visibleEntries.length === 0 ? (
            <div className="px-6 py-14 text-center">
              <Trophy className="mx-auto h-10 w-10 text-neutral-300 dark:text-neutral-600" />
              <h3 className="mt-4 font-display text-lg font-bold text-[#212121] dark:text-white">
                {entries.length === 0 ? c.emptyTitle : c.emptyFilterTitle}
              </h3>
              <p className="mx-auto mt-1.5 max-w-md text-xs leading-relaxed text-neutral-500 dark:text-neutral-400">
                {entries.length === 0 ? c.emptyBody : c.emptyFilterBody}
              </p>
              <div className="mt-5 flex justify-center gap-3">
                {entries.length === 0 ? (
                  <a
                    href={accountHref}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-[#F1641E] px-4 py-2 text-xs font-semibold text-white transition hover:bg-[#D95314]"
                  >
                    {c.emptyCta}
                  </a>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      setSearch('');
                      if (platform !== 'all') fetchSorted(sort, 'all');
                    }}
                    className="rounded-xl border border-neutral-200 px-4 py-2 text-xs font-semibold text-[#212121] transition hover:bg-neutral-100 dark:border-white/10 dark:text-white dark:hover:bg-white/10"
                  >
                    {c.clearFilter}
                  </button>
                )}
              </div>
            </div>
          ) : (
            <div className={`overflow-x-auto transition-opacity ${loading ? 'opacity-60' : 'opacity-100'}`}>
              <table className="w-full min-w-[760px] text-left text-xs">
                <thead>
                  <tr className="border-b border-neutral-200 bg-neutral-50/70 text-[11px] font-semibold tracking-wide text-neutral-500 uppercase dark:border-white/10 dark:bg-white/[0.02] dark:text-neutral-400">
                    <th className="w-14 px-4 py-3">{c.cols.rank}</th>
                    <th className="px-4 py-3">{c.cols.member}</th>
                    <th className="px-4 py-3">{c.cols.store}</th>
                    <th className="px-4 py-3">{c.cols.platform}</th>
                    <th className="px-4 py-3 text-right">{c.cols.listings}</th>
                    <th className="px-4 py-3 text-right">{c.cols.progress}</th>
                    <th className="px-4 py-3 text-right">{c.cols.sales}</th>
                    <th className="px-4 py-3 text-right">{c.cols.revenue}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-neutral-100 dark:divide-white/5">
                  {visibleEntries.map((entry) => (
                    <tr
                      key={`${entry.rank}-${entry.maskedStoreName}-${entry.maskedMemberName}-${entry.platform}`}
                      className={`transition ${
                        entry.isCurrentUser
                          ? 'bg-[#FFF8F4] dark:bg-[#F1641E]/10'
                          : 'hover:bg-neutral-50/80 dark:hover:bg-white/[0.02]'
                      }`}
                    >
                      <td className="px-4 py-3.5 font-mono font-bold text-neutral-700 tabular-nums dark:text-neutral-200">
                        {entry.rank <= 3 ? (
                          <span
                            className={`inline-flex h-6 w-6 items-center justify-center rounded-md text-[11px] ${
                              entry.rank === 1
                                ? 'bg-[#F1641E] text-white'
                                : entry.rank === 2
                                  ? 'bg-neutral-200 text-[#212121] dark:bg-white/15 dark:text-white'
                                  : 'bg-amber-100 text-amber-900 dark:bg-amber-500/20 dark:text-amber-200'
                            }`}
                          >
                            {entry.rank}
                          </span>
                        ) : (
                          <span>#{entry.rank}</span>
                        )}
                      </td>
                      <td className="px-4 py-3.5">
                        <div className="flex items-center gap-2">
                          <span className="font-semibold text-[#212121] dark:text-white">
                            {entry.maskedMemberName}
                          </span>
                          {entry.isCurrentUser && (
                            <span className="rounded bg-[#F1641E]/15 px-1.5 py-0.5 text-[10px] font-semibold text-[#F1641E]">
                              {c.youBadge}
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="px-4 py-3.5">
                        <div className="font-semibold text-[#212121] dark:text-white">
                          {entry.maskedStoreName}
                        </div>
                        <div className="mt-0.5 text-[11px] text-neutral-500 dark:text-neutral-400">
                          {entry.niche || c.noNiche} · {getStatusLabel(entry.storeStatus)}
                        </div>
                      </td>
                      <td className="px-4 py-3.5 font-medium text-neutral-700 dark:text-neutral-300">
                        {getPlatformLabel(entry.platform)}
                      </td>
                      <td className="px-4 py-3.5 text-right font-mono font-medium text-neutral-700 tabular-nums dark:text-neutral-300">
                        {formatInt(entry.activeListings)}
                      </td>
                      <td className="px-4 py-3.5 text-right font-mono font-medium text-neutral-700 tabular-nums dark:text-neutral-300">
                        <span className="inline-flex items-center justify-end gap-1">
                          <Flame className="h-3 w-3 text-[#F1641E]" />
                          {entry.assistantDaysCompleted}/365
                        </span>
                      </td>
                      <td className="px-4 py-3.5 text-right font-mono font-semibold text-[#212121] tabular-nums dark:text-white">
                        {formatInt(entry.totalSales)}
                      </td>
                      <td className="px-4 py-3.5 text-right font-mono font-bold text-[#212121] tabular-nums dark:text-white">
                        {formatMoney(entry.totalRevenueUsd)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
