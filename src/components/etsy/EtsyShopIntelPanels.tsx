'use client';

import type { EtsyCopyLocale } from '@/components/etsy/etsy-copy';
import type {
  EtsySearchListing,
  EtsySearchShop,
  EtsyShopDailySnapshotItem,
} from '@/components/etsy/EtsyShellTypes';
import {
  FileText,
  FolderOpen,
  MessageSquare,
  Star,
  TrendingUp,
} from 'lucide-react';

function safeExternalUrl(raw?: string | null): string {
  if (!raw) return '#';
  try {
    const parsed = new URL(raw);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') return parsed.toString();
  } catch {
    return '#';
  }
  return '#';
}

const SHOP_INTEL_LABELS = {
  en: {
    announcement: 'Shop Announcement & Policies',
    sections: 'Shop Sections',
    featured: 'Featured Listings',
    reviews: 'Shop Reviews',
    withPhoto: 'with photo',
    vacation: 'Shop is currently on vacation',
    customRequests: 'Accepts custom requests',
    shippingPolicy: 'Shipping Policy',
    refundPolicy: 'Returns & Refunds',
    paymentPolicy: 'Payment Policy',
    trendsTitle: 'Daily Tracking History',
    trendsEmpty: 'Automatic daily tracking starts after your first sync. Check back tomorrow for day-over-day changes.',
    date: 'Date',
    sales: 'Sales',
    active: 'Active',
    drafts: 'Draft',
    favs: 'Favs',
    reviewsCol: 'Reviews',
    revenue: 'Revenue (Window)',
    fees: 'Fees',
  },
  tr: {
    announcement: 'Mağaza Duyurusu ve Politikaları',
    sections: 'Mağaza Bölümleri (Kategoriler)',
    featured: 'Öne Çıkan Ürünler',
    reviews: 'Mağaza Yorumları',
    withPhoto: 'fotoğraflı',
    vacation: 'Mağaza şu an tatil modunda',
    customRequests: 'Özel sipariş kabul ediyor',
    shippingPolicy: 'Kargo Politikası',
    refundPolicy: 'İade ve Değişim',
    paymentPolicy: 'Ödeme Politikası',
    trendsTitle: 'Günlük Takip Geçmişi',
    trendsEmpty: 'Otomatik günlük veri biriktirme ilk senkronizasyondan sonra başlar. Günlük değişimleri görmek için yarın tekrar kontrol edin.',
    date: 'Tarih',
    sales: 'Satış',
    active: 'Aktif',
    drafts: 'Taslak',
    favs: 'Favori',
    reviewsCol: 'Yorum',
    revenue: 'Ciro (Dönem)',
    fees: 'Kesinti',
  },
  id: {
    announcement: 'Pengumuman & Kebijakan Toko',
    sections: 'Bagian Toko (Kategori)',
    featured: 'Produk Unggulan',
    reviews: 'Ulasan Toko',
    withPhoto: 'dengan foto',
    vacation: 'Toko sedang libur',
    customRequests: 'Menerima pesanan khusus',
    shippingPolicy: 'Kebijakan Pengiriman',
    refundPolicy: 'Pengembalian Dana',
    paymentPolicy: 'Kebijakan Pembayaran',
    trendsTitle: 'Riwayat Pelacakan Harian',
    trendsEmpty: 'Pelacakan otomatis harian dimulai setelah sinkronisasi pertama.',
    date: 'Tanggal',
    sales: 'Penjualan',
    active: 'Aktif',
    drafts: 'Draf',
    favs: 'Favorit',
    reviewsCol: 'Ulasan',
    revenue: 'Pendapatan',
    fees: 'Biaya',
  },
} as const;

export function EtsyShopIntelPanels({
  shop,
  locale,
  intlLocale,
  onOpenListing,
}: {
  shop: EtsySearchShop;
  locale: EtsyCopyLocale;
  intlLocale: string;
  onOpenListing: (listing: EtsySearchListing) => void;
}) {
  const t = SHOP_INTEL_LABELS[locale];
  const hasPolicies = Boolean(
    shop.announcement ||
      shop.policy_shipping ||
      shop.policy_refunds ||
      shop.policy_payment ||
      shop.is_vacation ||
      shop.accepts_custom_requests
  );

  const fmtUnixDate = (ts?: number | null) => {
    if (!ts || !Number.isFinite(ts) || ts <= 0) return '—';
    try {
      return new Intl.DateTimeFormat(intlLocale, {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
      }).format(new Date(ts * 1000));
    } catch {
      return '—';
    }
  };

  return (
    <div className="space-y-5">
      {/* Shop Sections */}
      {shop.sections && shop.sections.length > 0 && (
        <div className="rounded-xl border border-neutral-200 bg-white p-5 dark:border-white/10 dark:bg-[#151518]">
          <h3 className="mb-3 flex items-center gap-2 font-display text-sm font-bold text-[#212121] dark:text-white">
            <FolderOpen className="h-4 w-4 text-[#F1641E]" />
            <span>
              {t.sections} ({shop.sections.length})
            </span>
          </h3>
          <div className="flex flex-wrap gap-2">
            {shop.sections.map((sec) => (
              <span
                key={sec.shop_section_id}
                className="inline-flex items-center gap-1.5 rounded-lg border border-neutral-200 bg-[#F5F5F5] px-3 py-1.5 text-xs font-medium text-[#212121] dark:border-white/10 dark:bg-white/[0.04] dark:text-neutral-200"
              >
                <span>{sec.title}</span>
                <span className="font-mono text-[10px] text-neutral-500">
                  ({sec.active_listing_count})
                </span>
              </span>
            ))}
          </div>
        </div>
      )}

      {/* Featured Listings */}
      {shop.featured_listings && shop.featured_listings.length > 0 && (
        <div className="rounded-xl border border-neutral-200 bg-white p-5 dark:border-white/10 dark:bg-[#151518]">
          <h3 className="mb-3 flex items-center gap-2 font-display text-sm font-bold text-[#212121] dark:text-white">
            <Star className="h-4 w-4 text-[#F1641E]" />
            <span>
              {t.featured} ({shop.featured_listings.length})
            </span>
          </h3>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {shop.featured_listings.slice(0, 8).map((item) => (
              <button
                key={item.listing_id}
                type="button"
                onClick={() => onOpenListing(item)}
                className="group overflow-hidden rounded-xl border border-neutral-200 bg-[#F5F5F5] text-left transition hover:border-[#F1641E] dark:border-white/10 dark:bg-white/[0.03]"
              >
                <div className="aspect-square w-full overflow-hidden bg-neutral-200 dark:bg-white/[0.05]">
                  {item.image_url && (
                    <img
                      src={item.image_url}
                      alt={item.title}
                      className="h-full w-full object-cover transition group-hover:scale-105"
                    />
                  )}
                </div>
                <div className="p-2.5">
                  <p className="line-clamp-2 text-[11px] font-semibold text-[#212121] dark:text-white">
                    {item.title}
                  </p>
                  <p className="mt-1 font-mono text-xs font-bold text-[#F1641E]">
                    {item.currency_code} {item.price.toFixed(2)}
                  </p>
                </div>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Announcement & Policies */}
      {hasPolicies && (
        <div className="rounded-xl border border-neutral-200 bg-white p-5 dark:border-white/10 dark:bg-[#151518]">
          <h3 className="mb-3 flex items-center gap-2 font-display text-sm font-bold text-[#212121] dark:text-white">
            <FileText className="h-4 w-4 text-[#F1641E]" />
            <span>{t.announcement}</span>
          </h3>
          <div className="space-y-3 text-xs text-neutral-700 dark:text-neutral-300">
            {(shop.is_vacation || shop.accepts_custom_requests) && (
              <div className="flex flex-wrap gap-2">
                {shop.is_vacation && (
                  <span className="rounded-md bg-amber-100 px-2.5 py-1 text-[11px] font-semibold text-amber-800 dark:bg-amber-500/20 dark:text-amber-300">
                    {t.vacation}
                  </span>
                )}
                {shop.accepts_custom_requests && (
                  <span className="rounded-md bg-emerald-100 px-2.5 py-1 text-[11px] font-semibold text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-300">
                    {t.customRequests}
                  </span>
                )}
              </div>
            )}
            {shop.announcement && (
              <p className="whitespace-pre-wrap rounded-xl bg-[#F5F5F5] p-3 leading-relaxed dark:bg-white/[0.03]">
                {shop.announcement}
              </p>
            )}
            <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
              {shop.policy_shipping && (
                <div className="rounded-xl border border-neutral-200 p-3 dark:border-white/10">
                  <div className="mb-1 text-[11px] font-bold text-[#212121] dark:text-white">
                    {t.shippingPolicy}
                  </div>
                  <p className="line-clamp-4 whitespace-pre-wrap text-[11px] text-neutral-600 dark:text-neutral-400">
                    {shop.policy_shipping}
                  </p>
                </div>
              )}
              {shop.policy_refunds && (
                <div className="rounded-xl border border-neutral-200 p-3 dark:border-white/10">
                  <div className="mb-1 text-[11px] font-bold text-[#212121] dark:text-white">
                    {t.refundPolicy}
                  </div>
                  <p className="line-clamp-4 whitespace-pre-wrap text-[11px] text-neutral-600 dark:text-neutral-400">
                    {shop.policy_refunds}
                  </p>
                </div>
              )}
              {shop.policy_payment && (
                <div className="rounded-xl border border-neutral-200 p-3 dark:border-white/10">
                  <div className="mb-1 text-[11px] font-bold text-[#212121] dark:text-white">
                    {t.paymentPolicy}
                  </div>
                  <p className="line-clamp-4 whitespace-pre-wrap text-[11px] text-neutral-600 dark:text-neutral-400">
                    {shop.policy_payment}
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Shop Reviews Breakdown & Feed */}
      {shop.reviews && shop.reviews.length > 0 && shop.reviews_summary && (
        <div className="rounded-xl border border-neutral-200 bg-white p-5 dark:border-white/10 dark:bg-[#151518]">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <h3 className="flex items-center gap-2 font-display text-sm font-bold text-[#212121] dark:text-white">
              <MessageSquare className="h-4 w-4 text-[#F1641E]" />
              <span>
                {t.reviews} ({shop.reviews_summary.total})
              </span>
            </h3>
            <div className="flex items-center gap-2 text-xs text-neutral-600 dark:text-neutral-300">
              <span className="inline-flex items-center gap-1 font-mono font-bold text-[#212121] dark:text-white">
                <Star className="h-3.5 w-3.5 fill-amber-500 text-amber-500" />
                {shop.reviews_summary.average.toFixed(2)}
              </span>
              {shop.reviews_summary.with_photo > 0 && (
                <span>
                  · {shop.reviews_summary.with_photo} {t.withPhoto}
                </span>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
            <div className="space-y-1.5 lg:col-span-4">
              {(['5', '4', '3', '2', '1'] as const).map((starKey) => {
                const count = shop.reviews_summary?.distribution[starKey] || 0;
                const pct =
                  shop.reviews_summary && shop.reviews_summary.total > 0
                    ? Math.round((count / shop.reviews_summary.total) * 100)
                    : 0;
                return (
                  <div key={starKey} className="flex items-center gap-2 text-[11px]">
                    <span className="w-6 font-mono font-semibold text-neutral-600 dark:text-neutral-300">
                      {starKey}★
                    </span>
                    <div className="h-2 flex-1 overflow-hidden rounded-full bg-neutral-200 dark:bg-white/10">
                      <div className="h-full rounded-full bg-amber-500" style={{ width: `${pct}%` }} />
                    </div>
                    <span className="w-8 text-right font-mono text-neutral-500 tabular-nums">
                      {count}
                    </span>
                  </div>
                );
              })}
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:col-span-8">
              {shop.reviews.slice(0, 6).map((rev, idx) => (
                <div
                  key={`${rev.transaction_id || rev.created_timestamp || idx}-${idx}`}
                  className="rounded-xl border border-neutral-200 bg-[#F5F5F5] p-3 text-xs dark:border-white/10 dark:bg-white/[0.03]"
                >
                  <div className="mb-1 flex items-center justify-between gap-2">
                    <span className="text-amber-500">
                      {'★'.repeat(rev.rating)}
                      <span className="text-neutral-300 dark:text-neutral-600">
                        {'★'.repeat(5 - rev.rating)}
                      </span>
                    </span>
                    <span className="font-mono text-[10px] text-neutral-500">
                      {rev.language ? `${rev.language.toUpperCase()} · ` : ''}
                      {fmtUnixDate(rev.created_timestamp)}
                    </span>
                  </div>
                  {rev.review && (
                    <p className="line-clamp-3 text-neutral-700 dark:text-neutral-300">{rev.review}</p>
                  )}
                  {rev.image_url_fullxfull && (
                    <img
                      src={safeExternalUrl(rev.image_url_fullxfull)}
                      alt="Shop review photo"
                      className="mt-2 h-14 w-14 rounded-lg border border-neutral-200 object-cover dark:border-white/10"
                    />
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export function EtsyDailySnapshotsCard({
  snapshots,
  locale,
}: {
  snapshots: EtsyShopDailySnapshotItem[];
  locale: EtsyCopyLocale;
}) {
  const t = SHOP_INTEL_LABELS[locale];

  const fmtDelta = (val: number, prefix = '') => {
    if (!val) return null;
    const sign = val > 0 ? '+' : '';
    const color = val > 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-500';
    return (
      <span className={`ml-1 font-mono text-[10px] font-semibold ${color}`}>
        ({sign}
        {prefix}
        {val})
      </span>
    );
  };

  return (
    <div className="rounded-xl border border-neutral-200 bg-white p-5 dark:border-white/10 dark:bg-[#151518]">
      <h3 className="mb-3 flex items-center gap-2 font-display text-sm font-bold text-[#212121] dark:text-white">
        <TrendingUp className="h-4 w-4 text-[#F1641E]" />
        <span>{t.trendsTitle}</span>
      </h3>

      {snapshots.length === 0 ? (
        <p className="text-xs text-neutral-500 dark:text-neutral-400">{t.trendsEmpty}</p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[640px] text-left text-xs">
            <thead>
              <tr className="border-b border-neutral-200 text-[11px] font-semibold text-neutral-500 dark:border-white/10">
                <th className="py-2 pr-3">{t.date}</th>
                <th className="py-2 pr-3">{t.sales}</th>
                <th className="py-2 pr-3">{t.active}</th>
                <th className="py-2 pr-3">{t.drafts}</th>
                <th className="py-2 pr-3">{t.favs}</th>
                <th className="py-2 pr-3">{t.reviewsCol}</th>
                <th className="py-2 pr-3">{t.revenue}</th>
                <th className="py-2">{t.fees}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-100 dark:divide-white/5">
              {snapshots.slice(0, 14).map((s) => (
                <tr key={s.snapshot_date} className="font-mono text-[11px] tabular-nums">
                  <td className="py-2 pr-3 font-semibold text-[#212121] dark:text-white">
                    {s.snapshot_date}
                  </td>
                  <td className="py-2 pr-3">
                    {s.transaction_sold_count}
                    {fmtDelta(s.delta_sales)}
                  </td>
                  <td className="py-2 pr-3">
                    {s.listing_active_count}
                    {fmtDelta(s.delta_active_listings)}
                  </td>
                  <td className="py-2 pr-3 text-neutral-500">{s.draft_listing_count}</td>
                  <td className="py-2 pr-3">
                    {s.num_favorers}
                    {fmtDelta(s.delta_favorers)}
                  </td>
                  <td className="py-2 pr-3">
                    {s.review_count}
                    {fmtDelta(s.delta_reviews)}
                  </td>
                  <td className="py-2 pr-3 font-semibold text-[#212121] dark:text-white">
                    ${Number(s.gross_revenue_usd || 0).toFixed(2)}
                  </td>
                  <td className="py-2 text-neutral-500">
                    ${Number(s.ledger_fees_amount || 0).toFixed(2)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
