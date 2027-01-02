'use client';

import { useCallback, useEffect, useState } from 'react';
import {
  BarChart3,
  Database,
  ExternalLink,
  Loader2,
  Megaphone,
  MessageSquare,
  Package,
  RefreshCw,
  ShoppingBag,
  Star,
  Store,
  TrendingUp,
  Wallet,
} from 'lucide-react';
import { COCKPIT_COPY } from './i18n';
import { authedFetch, type ExtensionLocale } from './types';

interface WorkspaceResponse {
  connected?: boolean;
  connection?: {
    shop_name: string;
    etsy_shop_id: number;
    transaction_sold_count: number;
    listing_active_count: number;
    review_count: number;
    review_average: number;
    total_synced_revenue_usd: number;
    currency_code: string;
    icon_url?: string | null;
    last_synced_at?: string | null;
    connection_source?: string | null;
  } | null;
  receipts?: Array<{
    id: string;
    etsy_receipt_id: number;
    status: string;
    grandtotal_amount: number;
    currency: string;
    is_paid?: boolean;
    is_shipped: boolean;
    buyer_name?: string | null;
    city?: string | null;
    buyer_country_iso?: string | null;
    message_from_buyer?: string | null;
    shipments_json?: Array<{ carrier_name?: string | null; tracking_code?: string | null }>;
    items_count: number;
    items_json?: Array<{
      title?: string;
      quantity?: number;
      price?: number;
      image_url?: string | null;
      variations?: Array<{ formatted_name?: string; formatted_value?: string }>;
    }>;
    receipt_created_at: string;
  }>;
  shopListings?: Array<{
    listing_id: number;
    title: string;
    state?: string;
    price: number;
    currency_code: string;
    views: number;
    num_favorers: number;
    image_url?: string | null;
    url?: string | null;
  }>;
  shopReviews?: Array<{
    id: string;
    rating: number;
    review_text?: string | null;
    review_created_at?: string | null;
  }>;
  shopStats?: Array<{
    period_key: string;
    views: number;
    visits: number;
    orders: number;
    revenue: number;
    conversion_rate: number;
    currency: string;
  }>;
  shopFinances?: Array<{
    id: string;
    ledger_type?: string | null;
    description?: string | null;
    amount: number;
    balance: number;
    currency: string;
  }>;
  shopAds?: Array<{
    id: string;
    snapshot_date: string;
    spend: number;
    revenue_from_ads: number;
    roas: number;
    clicks: number;
    views: number;
    currency: string;
  }>;
  shopMessages?: Array<{
    id: string;
    conversation_id: string;
    buyer_name?: string | null;
    last_message_snippet?: string | null;
    last_message_from: string;
    unread_count: number;
  }>;
  rawSyncArchive?: Array<{
    id: string;
    category: string;
    item_count: number;
  }>;
  podProviders?: Array<{
    id: string;
    provider: string;
    shop_label?: string | null;
    is_active: boolean;
  }>;
}

function fmtCurr(amount: number, currencyCode?: string | null): string {
  const code = (currencyCode || 'USD').toUpperCase();
  try {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: code,
      maximumFractionDigits: code === 'IDR' || code === 'JPY' ? 0 : 2,
    }).format(amount);
  } catch {
    return `${code} ${amount.toFixed(2)}`;
  }
}

interface SnapshotRow {
  snapshot_date: string;
  transaction_sold_count: number;
  listing_active_count: number;
  gross_revenue_usd: number;
  receipts_count_window: number;
}

interface MyShopTabProps {
  locale: ExtensionLocale;
  token: string | null;
  refreshTick: number;
  onStartSync: () => void;
  onOpenExternalUrl: (url: string) => void;
}

export function MyShopTab({
  locale,
  token,
  refreshTick,
  onStartSync,
  onOpenExternalUrl,
}: MyShopTabProps) {
  const t = COCKPIT_COPY[locale].myShop;
  const [loading, setLoading] = useState(true);
  const [workspace, setWorkspace] = useState<WorkspaceResponse | null>(null);
  const [snapshots, setSnapshots] = useState<SnapshotRow[]>([]);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [statusRes, snapRes] = await Promise.all([
        authedFetch('/api/etsy/status', token),
        authedFetch('/api/etsy/shop-snapshots?days=14', token),
      ]);
      if (statusRes.ok) {
        setWorkspace((await statusRes.json()) as WorkspaceResponse);
      }
      if (snapRes.ok) {
        const snapJson = (await snapRes.json()) as { snapshots?: SnapshotRow[] };
        setSnapshots(snapJson.snapshots || []);
      }
    } catch {
      // Ignore transient network errors
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    void loadData();
  }, [loadData, refreshTick]);

  if (loading && !workspace) {
    return (
      <div className="flex items-center justify-center py-12 text-neutral-400">
        <Loader2 className="h-5 w-5 animate-spin" />
      </div>
    );
  }

  const conn = workspace?.connection;
  const receipts = workspace?.receipts || [];
  const shopListings = workspace?.shopListings || [];
  const shopReviews = workspace?.shopReviews || [];
  const shopStats = workspace?.shopStats || [];
  const shopFinances = workspace?.shopFinances || [];
  const shopAds = workspace?.shopAds || [];
  const shopMessages = workspace?.shopMessages || [];
  const rawArchive = workspace?.rawSyncArchive || [];
  const podProviders = workspace?.podProviders || [];

  if (!conn) {
    return (
      <div className="rounded-xl border border-neutral-200 bg-white p-5 text-center dark:border-white/10 dark:bg-[#151518]">
        <div className="mx-auto flex h-10 w-10 items-center justify-center rounded-xl bg-[#FFF1EB] text-[#F1641E] dark:bg-[#F1641E]/20">
          <Store className="h-5 w-5" />
        </div>
        <h2 className="mt-3 text-sm font-extrabold text-[#212121] dark:text-white">
          {t.notConnected}
        </h2>
        <p className="mt-1.5 text-xs leading-relaxed text-neutral-500 dark:text-neutral-400">
          {t.notConnectedSub}
        </p>
        <button
          type="button"
          onClick={onStartSync}
          className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-[#F1641E] px-4 py-2 text-xs font-bold text-white hover:bg-[#D95314]"
        >
          <RefreshCw className="h-3.5 w-3.5" />
          {t.syncNow}
        </button>
      </div>
    );
  }

  const shopCurr = (conn.currency_code || 'USD').toUpperCase();
  const primaryStat =
    shopStats.find((s) => s.period_key === 'last_30_days') || shopStats[0] || null;
  const totalAdsSpend = shopAds.reduce((sum, a) => sum + Number(a.spend || 0), 0);
  const totalAdsRev = shopAds.reduce((sum, a) => sum + Number(a.revenue_from_ads || 0), 0);
  const adsRoas = totalAdsSpend > 0 ? totalAdsRev / totalAdsSpend : 0;
  const unreadMessages = shopMessages.reduce((sum, m) => sum + Math.max(0, m.unread_count || 0), 0);
  const latestBalance = shopFinances[0]?.balance;

  return (
    <div className="space-y-3">
      {/* Shop KPI Card */}
      <div className="rounded-xl border border-neutral-200 bg-white p-3.5 dark:border-white/10 dark:bg-[#151518]">
        <div className="flex items-center justify-between gap-2">
          <div className="flex min-w-0 items-center gap-2.5">
            {conn.icon_url ? (
              <img src={conn.icon_url} alt="" className="h-9 w-9 rounded-lg object-cover" />
            ) : (
              <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#FFF1EB] text-[#F1641E] dark:bg-[#F1641E]/20">
                <Store className="h-4 w-4" />
              </div>
            )}
            <div className="min-w-0">
              <h2 className="truncate text-sm font-extrabold text-[#212121] dark:text-white">
                {conn.shop_name}
              </h2>
              <span className="inline-block rounded bg-emerald-50 px-1.5 py-0.5 text-[10px] font-bold text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300">
                {conn.connection_source === 'extension' ? t.sourceExtension : t.sourceOauth} ·{' '}
                {shopCurr}
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={() => void loadData()}
            className="rounded-lg border border-neutral-200 p-1.5 text-neutral-600 hover:bg-neutral-50 dark:border-white/10 dark:text-neutral-300"
            title="Refresh"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
          </button>
        </div>

        <div className="mt-3 grid grid-cols-2 gap-2">
          <KpiBox label={t.sales} value={Number(conn.transaction_sold_count || 0).toLocaleString()} />
          <KpiBox
            label={t.activeListings}
            value={Number(conn.listing_active_count || 0).toLocaleString()}
          />
          <KpiBox
            label={t.rating}
            value={
              conn.review_average
                ? `${Number(conn.review_average).toFixed(1)}★ (${conn.review_count || 0})`
                : '—'
            }
          />
          {(() => {
            const nativeSum = receipts
              .filter((r) => r.is_paid !== false && (r.currency || shopCurr).toUpperCase() === shopCurr)
              .reduce((s, r) => s + Number(r.grandtotal_amount || 0), 0);
            const revVal =
              nativeSum > 0
                ? fmtCurr(nativeSum, shopCurr)
                : fmtCurr(Number(conn.total_synced_revenue_usd || 0), 'USD');
            return <KpiBox label={t.revenue} value={revVal} />;
          })()}
        </div>

        <div className="mt-3 flex gap-2">
          <button
            type="button"
            onClick={onStartSync}
            className="flex flex-1 items-center justify-center gap-1.5 rounded-lg bg-[#F1641E] py-2 text-xs font-bold text-white hover:bg-[#D95314]"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            {t.syncNow}
          </button>
          <button
            type="button"
            onClick={() => onOpenExternalUrl('https://podsy.pro/etsy?view=my-shop')}
            className="inline-flex items-center gap-1 rounded-lg border border-neutral-200 px-3 py-2 text-xs font-bold text-neutral-700 hover:bg-neutral-50 dark:border-white/15 dark:text-neutral-200"
          >
            <ExternalLink className="h-3.5 w-3.5" />
            {t.openFull}
          </button>
        </div>
      </div>

      {/* Full-Depth Sync Coverage Matrix */}
      <div className="rounded-xl border border-neutral-200 bg-white p-3.5 dark:border-white/10 dark:bg-[#151518]">
        <div className="flex items-center justify-between text-xs font-bold text-[#212121] dark:text-white">
          <span className="flex items-center gap-1.5">
            <BarChart3 className="h-3.5 w-3.5 text-[#F1641E]" />
            {locale === 'tr' ? 'Senkronize Veri Özeti' : locale === 'id' ? 'Ringkasan Data Sinkron' : 'Synced Data Overview'}
          </span>
          <span className="font-mono text-[10px] text-neutral-500">
            {rawArchive.length} JSON
          </span>
        </div>

        <div className="mt-2.5 grid grid-cols-2 gap-2">
          <div className="rounded-lg border border-neutral-100 bg-neutral-50 px-2.5 py-2 dark:border-white/5 dark:bg-white/[0.04]">
            <div className="flex items-center gap-1 text-[10px] text-neutral-500">
              <BarChart3 className="h-3 w-3 text-sky-500" />
              <span>{locale === 'tr' ? 'Trafik (30G)' : 'Traffic (30D)'}</span>
            </div>
            <p className="mt-0.5 font-mono text-xs font-extrabold text-[#212121] dark:text-white">
              {primaryStat
                ? `${primaryStat.views.toLocaleString()}v · ${Number(primaryStat.conversion_rate || 0).toFixed(1)}%`
                : '—'}
            </p>
          </div>

          <div className="rounded-lg border border-neutral-100 bg-neutral-50 px-2.5 py-2 dark:border-white/5 dark:bg-white/[0.04]">
            <div className="flex items-center gap-1 text-[10px] text-neutral-500">
              <Wallet className="h-3 w-3 text-emerald-500" />
              <span>{locale === 'tr' ? 'Finans Defteri' : 'Ledger'}</span>
            </div>
            <p className="mt-0.5 font-mono text-xs font-extrabold text-[#212121] dark:text-white">
              {latestBalance != null
                ? fmtCurr(Number(latestBalance), shopFinances[0]?.currency || shopCurr)
                : `${shopFinances.length} rec`}
            </p>
          </div>

          <div className="rounded-lg border border-neutral-100 bg-neutral-50 px-2.5 py-2 dark:border-white/5 dark:bg-white/[0.04]">
            <div className="flex items-center gap-1 text-[10px] text-neutral-500">
              <Megaphone className="h-3 w-3 text-[#F1641E]" />
              <span>Etsy Ads</span>
            </div>
            <p className="mt-0.5 font-mono text-xs font-extrabold text-[#212121] dark:text-white">
              {totalAdsSpend > 0
                ? `${fmtCurr(totalAdsSpend, shopAds[0]?.currency || shopCurr)} · ${adsRoas.toFixed(1)}x`
                : `${shopAds.length} snap`}
            </p>
          </div>

          <div className="rounded-lg border border-neutral-100 bg-neutral-50 px-2.5 py-2 dark:border-white/5 dark:bg-white/[0.04]">
            <div className="flex items-center gap-1 text-[10px] text-neutral-500">
              <MessageSquare className="h-3 w-3 text-amber-500" />
              <span>{locale === 'tr' ? 'Mesaj / Yorum' : 'Msgs / Reviews'}</span>
            </div>
            <p className="mt-0.5 font-mono text-xs font-extrabold text-[#212121] dark:text-white">
              {shopMessages.length} msg
              {unreadMessages > 0 ? ` (${unreadMessages}!)` : ''} · {shopReviews.length}★
            </p>
          </div>
        </div>

        {rawArchive.length > 0 && (
          <button
            type="button"
            onClick={() => onOpenExternalUrl('https://podsy.pro/etsy?view=my-shop')}
            className="mt-2.5 flex w-full items-center justify-center gap-1.5 rounded-lg border border-neutral-200 py-1.5 text-[11px] font-bold text-neutral-700 hover:border-[#F1641E] hover:text-[#F1641E] dark:border-white/10 dark:text-neutral-200"
          >
            <Database className="h-3 w-3" />
            {locale === 'tr'
              ? `Tüm Detayları & ${rawArchive.length} Ham JSON Paketini Panelde Aç`
              : `Open Full Details & ${rawArchive.length} Raw JSON Packets`}
          </button>
        )}
      </div>

      {/* Recent Synced Orders */}
      <div className="rounded-xl border border-neutral-200 bg-white p-3.5 dark:border-white/10 dark:bg-[#151518]">
        <div className="flex items-center gap-1.5 text-xs font-bold text-[#212121] dark:text-white">
          <ShoppingBag className="h-3.5 w-3.5 text-[#F1641E]" />
          {t.recentOrders} ({receipts.length})
        </div>
        {receipts.length === 0 ? (
          <p className="mt-2 text-xs text-neutral-500 dark:text-neutral-400">{t.noOrders}</p>
        ) : (
          <div className="mt-2 max-h-64 space-y-2 overflow-y-auto">
            {receipts.slice(0, 15).map((r) => {
              const items = Array.isArray(r.items_json) ? r.items_json : [];
              const firstTitle = items[0]?.title || `Order #${r.etsy_receipt_id}`;
              const loc = [r.city, r.buyer_country_iso].filter(Boolean).join(', ');
              const track = r.shipments_json?.[0]?.tracking_code;
              return (
                <div
                  key={r.id || r.etsy_receipt_id}
                  className="rounded-lg border border-neutral-100 bg-neutral-50 p-2.5 dark:border-white/5 dark:bg-white/[0.04]"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-[11px] font-bold text-[#212121] dark:text-white">
                      #{r.etsy_receipt_id}
                      {r.buyer_name ? ` · ${r.buyer_name}` : ''}
                    </span>
                    <span className="font-mono text-xs font-extrabold text-emerald-600 dark:text-emerald-400">
                      {fmtCurr(Number(r.grandtotal_amount || 0), r.currency || shopCurr)}
                    </span>
                  </div>
                  <p className="mt-0.5 truncate text-[11px] text-neutral-700 dark:text-neutral-200">
                    {firstTitle}
                    {items.length > 1 ? ` (+${items.length - 1})` : ''}
                  </p>
                  {r.message_from_buyer && (
                    <p className="mt-1 truncate rounded bg-white/80 px-1.5 py-0.5 text-[10px] text-neutral-600 dark:bg-black/30 dark:text-neutral-300">
                      “{r.message_from_buyer}”
                    </p>
                  )}
                  <div className="mt-1 flex items-center justify-between text-[10px] text-neutral-500">
                    <span className="truncate">
                      {r.is_shipped ? 'Shipped' : r.status}
                      {loc ? ` · ${loc}` : ''}
                      {track ? ` · ${track}` : ''}
                    </span>
                    <span className="shrink-0">{new Date(r.receipt_created_at).toLocaleDateString()}</span>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Synced Shop Listings */}
      {shopListings.length > 0 && (
        <div className="rounded-xl border border-neutral-200 bg-white p-3.5 dark:border-white/10 dark:bg-[#151518]">
          <div className="flex items-center justify-between gap-1.5 text-xs font-bold text-[#212121] dark:text-white">
            <span className="flex items-center gap-1.5">
              <Store className="h-3.5 w-3.5 text-[#F1641E]" />
              {t.activeListings} ({shopListings.length})
            </span>
          </div>
          <div className="mt-2 max-h-48 space-y-1.5 overflow-y-auto">
            {shopListings.slice(0, 12).map((l) => (
              <button
                key={l.listing_id}
                type="button"
                onClick={() =>
                  onOpenExternalUrl(l.url || `https://www.etsy.com/listing/${l.listing_id}`)
                }
                className="flex w-full items-center gap-2 rounded-lg border border-neutral-100 bg-neutral-50 p-2 text-left transition hover:border-[#F1641E]/40 dark:border-white/5 dark:bg-white/[0.04]"
              >
                {l.image_url && (
                  <img
                    src={l.image_url}
                    alt=""
                    className="h-8 w-8 shrink-0 rounded object-cover"
                  />
                )}
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[11px] font-semibold text-[#212121] dark:text-white">
                    {l.title}
                  </p>
                  <p className="font-mono text-[10px] text-neutral-500">
                    {fmtCurr(Number(l.price || 0), l.currency_code || shopCurr)} · {l.views} views ·{' '}
                    {l.num_favorers} fav
                  </p>
                </div>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Recent Messages */}
      {shopMessages.length > 0 && (
        <div className="rounded-xl border border-neutral-200 bg-white p-3.5 dark:border-white/10 dark:bg-[#151518]">
          <div className="flex items-center justify-between text-xs font-bold text-[#212121] dark:text-white">
            <span className="flex items-center gap-1.5">
              <MessageSquare className="h-3.5 w-3.5 text-[#F1641E]" />
              {locale === 'tr' ? 'Son Müşteri Mesajları' : 'Recent Messages'} ({shopMessages.length})
            </span>
          </div>
          <div className="mt-2 max-h-40 space-y-1.5 overflow-y-auto">
            {shopMessages.slice(0, 6).map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() =>
                  onOpenExternalUrl(
                    `https://www.etsy.com/messages/thread/${encodeURIComponent(m.conversation_id)}`
                  )
                }
                className="w-full rounded-lg border border-neutral-100 bg-neutral-50 p-2 text-left transition hover:border-[#F1641E]/40 dark:border-white/5 dark:bg-white/[0.04]"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="truncate text-[11px] font-bold text-[#212121] dark:text-white">
                    {m.buyer_name || `#${m.conversation_id}`}
                  </span>
                  {m.unread_count > 0 && (
                    <span className="rounded-full bg-rose-500 px-1.5 py-0.5 font-mono text-[9px] font-bold text-white">
                      {m.unread_count}
                    </span>
                  )}
                </div>
                <p className="mt-0.5 truncate text-[10px] text-neutral-500">
                  {m.last_message_snippet || '—'}
                </p>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Recent Reviews */}
      {shopReviews.length > 0 && (
        <div className="rounded-xl border border-neutral-200 bg-white p-3.5 dark:border-white/10 dark:bg-[#151518]">
          <div className="flex items-center gap-1.5 text-xs font-bold text-[#212121] dark:text-white">
            <Star className="h-3.5 w-3.5 text-amber-500" />
            {locale === 'tr' ? 'Son Yorumlar' : 'Recent Reviews'} ({shopReviews.length})
          </div>
          <div className="mt-2 space-y-1.5">
            {shopReviews.slice(0, 4).map((rev) => (
              <div
                key={rev.id}
                className="rounded-lg bg-neutral-50 p-2 text-[11px] dark:bg-white/[0.04]"
              >
                <span className="font-mono text-amber-500">
                  {'★'.repeat(Math.max(1, Math.min(5, Math.round(rev.rating))))}
                </span>
                <p className="mt-0.5 line-clamp-2 text-neutral-600 dark:text-neutral-300">
                  {rev.review_text || '—'}
                </p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Daily Snapshots */}
      {snapshots.length > 0 && (
        <div className="rounded-xl border border-neutral-200 bg-white p-3.5 dark:border-white/10 dark:bg-[#151518]">
          <div className="flex items-center gap-1.5 text-xs font-bold text-[#212121] dark:text-white">
            <TrendingUp className="h-3.5 w-3.5 text-[#F1641E]" />
            {t.snapshotsTitle}
          </div>
          <div className="mt-2 space-y-1">
            {snapshots.slice(0, 7).map((s) => (
              <div
                key={s.snapshot_date}
                className="flex items-center justify-between rounded bg-neutral-50 px-2.5 py-1.5 text-[11px] dark:bg-white/[0.04]"
              >
                <span className="font-mono text-neutral-600 dark:text-neutral-300">
                  {s.snapshot_date}
                </span>
                <span className="font-mono font-bold text-[#212121] dark:text-white">
                  ${Number(s.gross_revenue_usd || 0).toFixed(0)} · {s.receipts_count_window || 0} ord
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* POD Providers */}
      <div className="rounded-xl border border-neutral-200 bg-white p-3.5 dark:border-white/10 dark:bg-[#151518]">
        <div className="flex items-center gap-1.5 text-xs font-bold text-[#212121] dark:text-white">
          <Package className="h-3.5 w-3.5 text-[#F1641E]" />
          {t.podTitle}
        </div>
        {podProviders.length === 0 ? (
          <p className="mt-1.5 text-[11px] text-neutral-500 dark:text-neutral-400">{t.noPod}</p>
        ) : (
          <div className="mt-2 flex flex-wrap gap-1.5">
            {podProviders.map((p) => (
              <span
                key={p.id}
                className="rounded-md border border-neutral-200 px-2 py-1 text-[11px] font-semibold uppercase text-neutral-700 dark:border-white/10 dark:text-neutral-200"
              >
                {p.provider} {p.is_active ? '●' : '○'}
              </span>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

function KpiBox({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-lg border border-neutral-100 bg-neutral-50 px-2.5 py-2 dark:border-white/5 dark:bg-white/[0.04]">
      <p className="text-[10px] font-medium text-neutral-500 dark:text-neutral-400">{label}</p>
      <p className="mt-0.5 font-mono text-sm font-extrabold text-[#212121] dark:text-white">
        {value}
      </p>
    </div>
  );
}
