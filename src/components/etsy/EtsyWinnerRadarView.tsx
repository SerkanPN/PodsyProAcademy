'use client';

import { useCallback, useEffect, useState } from 'react';
import {
  ExternalLink,
  Eye,
  Flame,
  Heart,
  Palette,
  Radar,
  RefreshCw,
  Sparkles,
  Store,
  Tag,
  TrendingUp,
} from 'lucide-react';
import type { EtsyCopyLocale } from '@/components/etsy/etsy-copy';
import type { MemberRadarPayload, WinnerListingInsight } from '@/lib/etsy/intel-insights.server';

interface EtsyWinnerRadarViewProps {
  locale: EtsyCopyLocale;
  onInspectListing: (listingId: number) => void;
  onInspectKeyword: (keyword: string) => void;
  onInspectShop: (shopName: string) => void;
  onBridgeToStudio: (opts: {
    mode: 'clone' | 'studio';
    niche: string;
    title: string;
    tags: string[];
    priceUsd: number;
  }) => void;
}

const COPY_BY_LOCALE = {
  tr: {
    title: 'Fırsat & Kazananlar Radarı',
    subtitle:
      'Günlük pazar takibinden yakalanan hızlı yükselen ürünler, genç kazanan nişler, yüksek fırsat skorlu kelimeler ve öne çıkan mağazalar.',
    refresh: 'Radarı Yenile',
    loading: 'Pazar sinyalleri yükleniyor...',
    tabs: {
      winners: 'Yükselen İlanlar',
      opportunities: 'Fırsat Matrisi',
      shops: 'Yükselen Mağazalar',
      tags: 'Keşfedilen Alt-Nişler',
    },
    onlyYoung: 'Yalnızca Genç Kazananlar (<= 90 gün)',
    ageAll: 'Ürün Yaşı: Tümü',
    age30: '≤ 30 gün',
    age90: '≤ 90 gün (Genç)',
    age180: '≤ 6 ay',
    age365: '≤ 1 yıl',
    ageOld: '> 1 yıl',
    sortVelocity: 'Hız Skoru (Varsayılan)',
    sortNewest: 'En Yeni İlanlar',
    sortOldest: 'En Eski İlanlar',
    sortViews: 'En Çok Görüntülenme',
    sortFavs: 'En Çok Favori',
    ageDayUnit: 'g',
    empty: 'Henüz radar sinyali birikmedi. Günlük otomatik analizler çalıştıkça yükselen ürünler ve fırsatlar burada listelenecek.',
    cloneAiBtn: 'PodsyPro AI Klonla',
    studioBtn: 'Stüdyoya Aktar',
    inspectBtn: 'İlanı İncele',
    searchKwBtn: 'Kelimeyi Tara',
    openShopBtn: 'Mağazayı İncele',
    youngBadge: 'Genç Kazanan',
    views: 'Görüntülenme',
    favs: 'Favori',
    velocity: 'Hız Skoru',
    oppScore: 'Fırsat Skoru',
    competition: 'Rekabet',
    avgFavs: 'Ort. Favori',
    avgViews: 'Ort. Görüntüleme',
    avgPrice: 'Ort. Fiyat',
    sales: 'Satış',
    activeListings: 'Aktif İlan',
  },
  en: {
    title: 'Opportunity & Winner Radar',
    subtitle:
      'Fast-rising products, young winners, high-opportunity keywords, and surging competitor shops detected from daily market snapshots.',
    refresh: 'Refresh Radar',
    loading: 'Loading market signals...',
    tabs: {
      winners: 'Rising Listings',
      opportunities: 'Opportunity Matrix',
      shops: 'Surging Shops',
      tags: 'Discovered Sub-Niches',
    },
    onlyYoung: 'Young Winners Only (<= 90 days)',
    ageAll: 'Listing Age: All',
    age30: '≤ 30 days',
    age90: '≤ 90 days (Young)',
    age180: '≤ 6 months',
    age365: '≤ 1 year',
    ageOld: '> 1 year',
    sortVelocity: 'Velocity Score',
    sortNewest: 'Newest Listings',
    sortOldest: 'Oldest Listings',
    sortViews: 'Most Views',
    sortFavs: 'Most Favorites',
    ageDayUnit: 'd',
    empty: 'No radar signals collected yet. As daily tracking accumulates snapshots, rising listings and opportunities will appear here.',
    cloneAiBtn: 'Clone in PodsyPro AI',
    studioBtn: 'Send to Studio',
    inspectBtn: 'Inspect Listing',
    searchKwBtn: 'Analyze Keyword',
    openShopBtn: 'Inspect Shop',
    youngBadge: 'Young Winner',
    views: 'Views',
    favs: 'Favs',
    velocity: 'Velocity',
    oppScore: 'Opportunity Score',
    competition: 'Competition',
    avgFavs: 'Avg Favs',
    avgViews: 'Avg Views',
    avgPrice: 'Avg Price',
    sales: 'Sales',
    activeListings: 'Active',
  },
  id: {
    title: 'Radar Peluang & Pemenang',
    subtitle:
      'Produk yang cepat naik, pemenang baru, kata kunci skor peluang tinggi, dan toko kompetitor yang sedang melonjak.',
    refresh: 'Muat Ulang Radar',
    loading: 'Memuat sinyal pasar...',
    tabs: {
      winners: 'Produk Naik Daun',
      opportunities: 'Matriks Peluang',
      shops: 'Toko Melonjak',
      tags: 'Sub-Niche Ditemukan',
    },
    onlyYoung: 'Hanya Produk Baru (<= 90 hari)',
    ageAll: 'Usia Produk: Semua',
    age30: '≤ 30 hari',
    age90: '≤ 90 hari (Baru)',
    age180: '≤ 6 bulan',
    age365: '≤ 1 tahun',
    ageOld: '> 1 tahun',
    sortVelocity: 'Skor Laju',
    sortNewest: 'Produk Terbaru',
    sortOldest: 'Produk Terlama',
    sortViews: 'Tayangan Tertinggi',
    sortFavs: 'Favorit Tertinggi',
    ageDayUnit: 'h',
    empty: 'Belum ada sinyal radar. Seiring pelacakan harian berjalan, produk pemenang dan peluang akan muncul di sini.',
    cloneAiBtn: 'Kloning PodsyPro AI',
    studioBtn: 'Kirim ke Studio',
    inspectBtn: 'Analisis Produk',
    searchKwBtn: 'Analisis Kata Kunci',
    openShopBtn: 'Analisis Toko',
    youngBadge: 'Pemenang Baru',
    views: 'Tayangan',
    favs: 'Favorit',
    velocity: 'Skor Laju',
    oppScore: 'Skor Peluang',
    competition: 'Kompetisi',
    avgFavs: 'Rata-rata Favorit',
    avgViews: 'Rata-rata Tayangan',
    avgPrice: 'Harga Rata-rata',
    sales: 'Penjualan',
    activeListings: 'Aktif',
  },
} as const;

type RadarTab = 'winners' | 'opportunities' | 'shops' | 'tags';
type RadarAgeFilter = 'all' | '30' | '90' | '180' | '365' | '365+';
type RadarSort = 'velocity' | 'newest' | 'oldest' | 'views' | 'favs';

function safeExternalUrl(raw?: string | null): string | null {
  if (!raw) return null;
  try {
    const parsed = new URL(raw);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:' ? parsed.toString() : null;
  } catch {
    return null;
  }
}

export function EtsyWinnerRadarView({
  locale,
  onInspectListing,
  onInspectKeyword,
  onInspectShop,
  onBridgeToStudio,
}: EtsyWinnerRadarViewProps) {
  const t = COPY_BY_LOCALE[locale];
  const [subTab, setSubTab] = useState<RadarTab>('winners');
  const [ageFilter, setAgeFilter] = useState<RadarAgeFilter>('all');
  const [radarSort, setRadarSort] = useState<RadarSort>('velocity');
  const [loading, setLoading] = useState(true);
  const [data, setData] = useState<MemberRadarPayload | null>(null);

  const loadRadar = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/etsy/radar', { cache: 'no-store' });
      if (res.ok) {
        const json = (await res.json()) as MemberRadarPayload;
        setData(json);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadRadar();
  }, [loadRadar]);

  const baseListings: WinnerListingInsight[] =
    ageFilter === '90' && (data?.youngWinners?.length || 0) > 0
      ? data?.youngWinners || []
      : data?.risingListings || [];

  const listingSource: WinnerListingInsight[] = [...baseListings]
    .filter((item) => {
      if (ageFilter === 'all') return true;
      const age = item.listing_age_days;
      if (typeof age !== 'number') return false;
      if (ageFilter === '365+') return age > 365;
      return age <= Number(ageFilter);
    })
    .sort((a, b) => {
      if (radarSort === 'newest') {
        const ageA = a.listing_age_days ?? Number.MAX_SAFE_INTEGER;
        const ageB = b.listing_age_days ?? Number.MAX_SAFE_INTEGER;
        return ageA - ageB;
      }
      if (radarSort === 'oldest') {
        const ageA = a.listing_age_days ?? -1;
        const ageB = b.listing_age_days ?? -1;
        return ageB - ageA;
      }
      if (radarSort === 'views') return b.views - a.views;
      if (radarSort === 'favs') return b.num_favorers - a.num_favorers;
      return b.velocity_score - a.velocity_score;
    });

  const tierBadgeClass = (tier: string) => {
    if (tier === 'golden') {
      return 'bg-emerald-100 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300';
    }
    if (tier === 'rising') {
      return 'bg-orange-100 text-orange-700 dark:bg-orange-500/20 dark:text-orange-300';
    }
    if (tier === 'balanced') {
      return 'bg-sky-100 text-sky-700 dark:bg-sky-500/20 dark:text-sky-300';
    }
    return 'bg-neutral-200 text-neutral-600 dark:bg-white/10 dark:text-neutral-300';
  };

  return (
    <div className="space-y-6 pb-10">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="flex items-center gap-2 font-display text-2xl font-bold text-[#212121] dark:text-white">
            <Radar className="h-6 w-6 text-[#F1641E]" />
            <span>{t.title}</span>
          </h1>
          <p className="mt-1 max-w-3xl text-xs text-neutral-500 dark:text-neutral-400">
            {t.subtitle}
          </p>
        </div>

        <button
          type="button"
          onClick={() => void loadRadar()}
          disabled={loading}
          className="inline-flex items-center gap-1.5 rounded-full border border-neutral-200 bg-white px-4 py-2 text-xs font-semibold text-neutral-700 transition hover:border-[#F1641E] hover:text-[#F1641E] disabled:opacity-60 dark:border-white/10 dark:bg-[#151518] dark:text-neutral-200"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
          <span>{t.refresh}</span>
        </button>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          {(
            [
              { id: 'winners', label: `${t.tabs.winners} (${data?.risingListings.length || 0})` },
              {
                id: 'opportunities',
                label: `${t.tabs.opportunities} (${data?.opportunityKeywords.length || 0})`,
              },
              { id: 'shops', label: `${t.tabs.shops} (${data?.spikingShops.length || 0})` },
              { id: 'tags', label: `${t.tabs.tags} (${data?.minedTags.length || 0})` },
            ] as const
          ).map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setSubTab(item.id)}
              className={`rounded-full px-4 py-1.5 text-xs font-semibold transition ${
                subTab === item.id
                  ? 'bg-[#F1641E] text-white'
                  : 'border border-neutral-200 bg-white text-neutral-600 hover:border-[#F1641E] hover:text-[#F1641E] dark:border-white/10 dark:bg-[#151518] dark:text-neutral-300'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>

        {subTab === 'winners' && (
          <div className="flex flex-wrap items-center gap-2">
            <select
              value={ageFilter}
              onChange={(e) => setAgeFilter(e.target.value as RadarAgeFilter)}
              className="rounded-lg border border-neutral-200 bg-white px-3 py-1.5 text-xs font-medium text-[#212121] dark:border-white/10 dark:bg-[#151518] dark:text-white"
            >
              <option value="all">{t.ageAll}</option>
              <option value="30">{t.age30}</option>
              <option value="90">{t.age90}</option>
              <option value="180">{t.age180}</option>
              <option value="365">{t.age365}</option>
              <option value="365+">{t.ageOld}</option>
            </select>
            <select
              value={radarSort}
              onChange={(e) => setRadarSort(e.target.value as RadarSort)}
              className="rounded-lg border border-neutral-200 bg-white px-3 py-1.5 text-xs font-medium text-[#212121] dark:border-white/10 dark:bg-[#151518] dark:text-white"
            >
              <option value="velocity">{t.sortVelocity}</option>
              <option value="newest">{t.sortNewest}</option>
              <option value="oldest">{t.sortOldest}</option>
              <option value="views">{t.sortViews}</option>
              <option value="favs">{t.sortFavs}</option>
            </select>
          </div>
        )}
      </div>

      {loading ? (
        <div className="flex items-center justify-center gap-2 rounded-xl border border-neutral-200 bg-white py-16 text-xs text-neutral-500 dark:border-white/10 dark:bg-[#151518]">
          <RefreshCw className="h-4 w-4 animate-spin text-[#F1641E]" />
          <span>{t.loading}</span>
        </div>
      ) : (
        <>
          {/* 1. RISING & YOUNG WINNERS */}
          {subTab === 'winners' && (
            <>
              {listingSource.length === 0 ? (
                <div className="rounded-xl border border-dashed border-neutral-300 bg-white p-12 text-center text-xs text-neutral-500 dark:border-white/10 dark:bg-[#151518]">
                  {t.empty}
                </div>
              ) : (
                <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
                  {listingSource.map((item) => {
                    const href = safeExternalUrl(item.url);
                    return (
                      <article
                        key={item.listing_id}
                        className="flex flex-col justify-between rounded-xl border border-neutral-200 bg-white p-4 transition hover:border-[#F1641E] dark:border-white/10 dark:bg-[#151518]"
                      >
                        <div>
                          <div className="flex gap-3">
                            {item.image_url ? (
                              <img
                                src={item.image_url}
                                alt={item.title}
                                className="h-16 w-16 shrink-0 rounded-lg border border-neutral-200 object-cover dark:border-white/10"
                              />
                            ) : (
                              <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-lg bg-[#F5F5F5] text-neutral-400 dark:bg-white/[0.04]">
                                <Flame className="h-5 w-5" />
                              </div>
                            )}
                            <div className="min-w-0 flex-1">
                              <div className="flex flex-wrap items-center gap-1.5">
                                {item.is_young_winner ? (
                                  <span className="inline-flex items-center gap-1 rounded bg-emerald-100 px-1.5 py-0.5 text-[10px] font-bold text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300">
                                    <Flame className="h-2.5 w-2.5" />
                                    {t.youngBadge}
                                    {item.listing_age_days !== null ? ` (${item.listing_age_days}${t.ageDayUnit})` : ''}
                                  </span>
                                ) : item.listing_age_days !== null ? (
                                  <span className="inline-flex items-center rounded bg-neutral-100 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-neutral-600 dark:bg-white/10 dark:text-neutral-300">
                                    {item.listing_age_days}{t.ageDayUnit}
                                  </span>
                                ) : null}
                                {item.source_keyword && (
                                  <span className="truncate rounded bg-neutral-100 px-1.5 py-0.5 text-[10px] font-medium text-neutral-600 dark:bg-white/10 dark:text-neutral-300">
                                    {item.source_keyword}
                                  </span>
                                )}
                              </div>
                              <h3 className="mt-1 line-clamp-2 text-xs font-bold text-[#212121] dark:text-white">
                                {item.title}
                              </h3>
                              <p className="mt-0.5 text-[11px] text-neutral-500">
                                {item.shop_name || 'Etsy'} ·{' '}
                                <span className="font-mono font-bold text-[#212121] dark:text-white">
                                  ${Number(item.price || 0).toFixed(2)}
                                </span>
                              </p>
                            </div>
                          </div>

                          <div className="mt-3 grid grid-cols-3 gap-2 rounded-lg bg-[#F5F5F5] p-2.5 text-[11px] dark:bg-white/[0.04]">
                            <div>
                              <span className="flex items-center gap-1 text-neutral-500">
                                <Eye className="h-3 w-3" /> {t.views}
                              </span>
                              <span className="font-mono font-bold text-[#212121] dark:text-white">
                                {item.views.toLocaleString()}
                              </span>
                              {item.last_delta_views > 0 && (
                                <span className="ml-1 font-mono text-[10px] font-bold text-emerald-600">
                                  +{item.last_delta_views}
                                </span>
                              )}
                            </div>
                            <div>
                              <span className="flex items-center gap-1 text-neutral-500">
                                <Heart className="h-3 w-3 text-rose-500" /> {t.favs}
                              </span>
                              <span className="font-mono font-bold text-[#212121] dark:text-white">
                                {item.num_favorers.toLocaleString()}
                              </span>
                              {item.last_delta_favs > 0 && (
                                <span className="ml-1 font-mono text-[10px] font-bold text-rose-500">
                                  +{item.last_delta_favs}
                                </span>
                              )}
                            </div>
                            <div>
                              <span className="flex items-center gap-1 text-neutral-500">
                                <TrendingUp className="h-3 w-3 text-[#F1641E]" /> {t.velocity}
                              </span>
                              <span className="font-mono font-bold text-[#F1641E]">
                                {item.velocity_score}
                              </span>
                            </div>
                          </div>
                        </div>

                        <div className="mt-3 flex flex-wrap items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() =>
                              onBridgeToStudio({
                                mode: 'clone',
                                niche: item.source_keyword || item.tags[0] || item.title.slice(0, 60),
                                title: item.title,
                                tags: item.tags,
                                priceUsd: Number(item.price) || 9.9,
                              })
                            }
                            className="inline-flex flex-1 items-center justify-center gap-1 rounded-lg bg-[#F1641E] px-2.5 py-1.5 text-[11px] font-bold text-white transition hover:bg-[#D95314]"
                          >
                            <Sparkles className="h-3 w-3" />
                            <span>{t.cloneAiBtn}</span>
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              onBridgeToStudio({
                                mode: 'studio',
                                niche: item.source_keyword || item.tags[0] || item.title.slice(0, 60),
                                title: item.title,
                                tags: item.tags,
                                priceUsd: Number(item.price) || 9.9,
                              })
                            }
                            className="inline-flex items-center justify-center gap-1 rounded-lg border border-neutral-200 px-2.5 py-1.5 text-[11px] font-semibold text-neutral-700 hover:border-[#F1641E] hover:text-[#F1641E] dark:border-white/10 dark:text-neutral-200"
                          >
                            <Palette className="h-3 w-3" />
                            <span>{t.studioBtn}</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => onInspectListing(item.listing_id)}
                            className="rounded-lg border border-neutral-200 px-2.5 py-1.5 text-[11px] font-semibold text-neutral-700 hover:border-[#F1641E] hover:text-[#F1641E] dark:border-white/10 dark:text-neutral-200"
                          >
                            {t.inspectBtn}
                          </button>
                          {href && (
                            <a
                              href={href}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="rounded-lg border border-neutral-200 p-1.5 text-neutral-500 hover:border-[#F1641E] hover:text-[#F1641E] dark:border-white/10"
                            >
                              <ExternalLink className="h-3.5 w-3.5" />
                            </a>
                          )}
                        </div>
                      </article>
                    );
                  })}
                </div>
              )}
            </>
          )}

          {/* 2. OPPORTUNITY MATRIX */}
          {subTab === 'opportunities' && (
            <div className="overflow-x-auto rounded-xl border border-neutral-200 bg-white p-4 dark:border-white/10 dark:bg-[#151518]">
              {!data || data.opportunityKeywords.length === 0 ? (
                <p className="py-10 text-center text-xs text-neutral-500">{t.empty}</p>
              ) : (
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-neutral-200 text-neutral-500 dark:border-white/10">
                    <tr>
                      <th className="py-2.5 pr-4 font-medium">Keyword</th>
                      <th className="py-2.5 pr-4 font-medium">{t.oppScore}</th>
                      <th className="py-2.5 pr-4 font-medium">{t.competition}</th>
                      <th className="py-2.5 pr-4 font-medium">{t.avgPrice}</th>
                      <th className="py-2.5 pr-4 font-medium">{t.avgViews}</th>
                      <th className="py-2.5 pr-4 font-medium">{t.avgFavs}</th>
                      <th className="py-2.5 text-right font-medium" />
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-neutral-100 dark:divide-white/5">
                    {data.opportunityKeywords.map((kw) => (
                      <tr key={kw.normalized_keyword} className="hover:bg-neutral-50 dark:hover:bg-white/[0.02]">
                        <td className="py-3 pr-4 font-semibold text-[#212121] dark:text-white">
                          {kw.keyword}
                          {kw.category && (
                            <span className="ml-2 text-[10px] font-normal text-neutral-500">
                              {kw.category}
                            </span>
                          )}
                        </td>
                        <td className="py-3 pr-4 whitespace-nowrap">
                          <span
                            className={`inline-flex items-center gap-1.5 rounded-md px-2 py-0.5 font-mono text-[11px] font-bold ${tierBadgeClass(
                              kw.opportunity.tier
                            )}`}
                          >
                            {kw.opportunity.score}/100 · {kw.opportunity.label}
                          </span>
                        </td>
                        <td className="py-3 pr-4 font-mono">
                          {kw.etsy_total_count.toLocaleString()}
                        </td>
                        <td className="py-3 pr-4 font-mono">${kw.avg_price.toFixed(2)}</td>
                        <td className="py-3 pr-4 font-mono">{kw.avg_views.toLocaleString()}</td>
                        <td className="py-3 pr-4 font-mono">{kw.avg_favorers.toLocaleString()}</td>
                        <td className="py-3 text-right whitespace-nowrap">
                          <div className="inline-flex gap-1.5">
                            <button
                              type="button"
                              onClick={() => onInspectKeyword(kw.keyword)}
                              className="rounded-lg border border-neutral-200 px-2.5 py-1 text-[11px] font-semibold text-neutral-700 hover:border-[#F1641E] hover:text-[#F1641E] dark:border-white/10 dark:text-neutral-200"
                            >
                              {t.searchKwBtn}
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                onBridgeToStudio({
                                  mode: 'studio',
                                  niche: kw.keyword,
                                  title: kw.keyword,
                                  tags: [kw.keyword],
                                  priceUsd: kw.avg_price || 9.9,
                                })
                              }
                              className="rounded-lg bg-[#F1641E] px-2.5 py-1 text-[11px] font-bold text-white hover:bg-[#D95314]"
                            >
                              {t.studioBtn}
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

          {/* 3. SURGING SHOPS */}
          {subTab === 'shops' && (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
              {(!data || data.spikingShops.length === 0) ? (
                <div className="col-span-full rounded-xl border border-dashed border-neutral-300 bg-white p-12 text-center text-xs text-neutral-500 dark:border-white/10 dark:bg-[#151518]">
                  {t.empty}
                </div>
              ) : (
                data.spikingShops.map((sh) => (
                  <div
                    key={sh.shop_id}
                    className="flex flex-col justify-between rounded-xl border border-neutral-200 bg-white p-4 dark:border-white/10 dark:bg-[#151518]"
                  >
                    <div className="flex items-center gap-3">
                      {sh.icon_url ? (
                        <img
                          src={sh.icon_url}
                          alt={sh.shop_name}
                          className="h-11 w-11 shrink-0 rounded-lg border border-neutral-200 object-cover dark:border-white/10"
                        />
                      ) : (
                        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-[#F5F5F5] text-neutral-400 dark:bg-white/[0.04]">
                          <Store className="h-5 w-5" />
                        </div>
                      )}
                      <div className="min-w-0">
                        <h3 className="truncate text-sm font-bold text-[#212121] dark:text-white">
                          {sh.shop_name}
                        </h3>
                        <p className="truncate text-[11px] text-neutral-500">
                          {sh.source_keyword || 'Etsy'} · ⭐ {sh.review_average.toFixed(1)} ({sh.review_count})
                        </p>
                      </div>
                    </div>
                    <div className="mt-3 grid grid-cols-2 gap-2 rounded-lg bg-[#F5F5F5] p-2.5 text-xs dark:bg-white/[0.04]">
                      <div>
                        <span className="block text-[10px] text-neutral-500">{t.sales}</span>
                        <span className="font-mono font-bold text-emerald-600">
                          {sh.transaction_sold_count.toLocaleString()}
                        </span>
                        {sh.last_delta_sales > 0 && (
                          <span className="ml-1 font-mono text-[10px] font-bold text-emerald-600">
                            +{sh.last_delta_sales}
                          </span>
                        )}
                      </div>
                      <div>
                        <span className="block text-[10px] text-neutral-500">{t.activeListings}</span>
                        <span className="font-mono font-bold text-[#212121] dark:text-white">
                          {sh.listing_active_count.toLocaleString()}
                        </span>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => onInspectShop(sh.shop_name)}
                      className="mt-3 w-full rounded-lg border border-neutral-200 py-1.5 text-xs font-semibold text-neutral-700 hover:border-[#F1641E] hover:text-[#F1641E] dark:border-white/10 dark:text-neutral-200"
                    >
                      {t.openShopBtn}
                    </button>
                  </div>
                ))
              )}
            </div>
          )}

          {/* 4. DISCOVERED SUB-NICHES (MINED TAGS) */}
          {subTab === 'tags' && (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {(!data || data.minedTags.length === 0) ? (
                <div className="col-span-full rounded-xl border border-dashed border-neutral-300 bg-white p-12 text-center text-xs text-neutral-500 dark:border-white/10 dark:bg-[#151518]">
                  {t.empty}
                </div>
              ) : (
                data.minedTags.map((tag) => (
                  <div
                    key={tag.normalized_tag}
                    className="flex flex-col justify-between rounded-xl border border-neutral-200 bg-white p-3.5 dark:border-white/10 dark:bg-[#151518]"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <span className="inline-flex items-center gap-1 text-xs font-bold text-[#212121] dark:text-white">
                          <Tag className="h-3.5 w-3.5 text-[#F1641E]" />
                          <span className="truncate">{tag.tag}</span>
                        </span>
                        <span className="rounded bg-orange-100 px-1.5 py-0.5 font-mono text-[10px] font-bold text-[#F1641E] dark:bg-[#F1641E]/20">
                          {tag.discovery_score}
                        </span>
                      </div>
                      <div className="mt-2 flex flex-wrap gap-x-3 gap-y-1 font-mono text-[11px] text-neutral-500">
                        <span>{tag.occurrences}x</span>
                        <span>${tag.avg_price.toFixed(2)}</span>
                        <span>{tag.avg_favorers} fav</span>
                      </div>
                    </div>
                    <div className="mt-3 flex gap-1.5">
                      <button
                        type="button"
                        onClick={() => onInspectKeyword(tag.tag)}
                        className="flex-1 rounded-lg border border-neutral-200 py-1 text-[11px] font-semibold text-neutral-700 hover:border-[#F1641E] hover:text-[#F1641E] dark:border-white/10 dark:text-neutral-200"
                      >
                        {t.searchKwBtn}
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          onBridgeToStudio({
                            mode: 'studio',
                            niche: tag.tag,
                            title: tag.sample_title || tag.tag,
                            tags: [tag.tag],
                            priceUsd: tag.avg_price || 9.9,
                          })
                        }
                        className="rounded-lg bg-[#F1641E] px-2.5 py-1 text-[11px] font-bold text-white hover:bg-[#D95314]"
                      >
                        {t.studioBtn}
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          )}
        </>
      )}
    </div>
  );
}
