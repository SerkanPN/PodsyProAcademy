'use client';

import { useCallback, useEffect, useState } from 'react';
import {
  ExternalLink,
  Loader2,
  Package,
  RefreshCw,
  ShoppingBag,
  Store,
  TrendingUp,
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
    is_shipped: boolean;
    buyer_country_iso?: string | null;
    items_count: number;
    items_json?: Array<{ title?: string; quantity?: number; variations?: unknown[] }>;
    receipt_created_at: string;
  }>;
  podProviders?: Array<{
    id: string;
    provider: string;
    shop_label?: string | null;
    is_active: boolean;
  }>;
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
                {conn.connection_source === 'extension' ? t.sourceExtension : t.sourceOauth}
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
          <KpiBox
            label={t.revenue}
            value={`$${Number(conn.total_synced_revenue_usd || 0).toLocaleString(undefined, {
              maximumFractionDigits: 0,
            })}`}
          />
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
            onClick={() => onOpenExternalUrl('https://podsy.pro/etsy')}
            className="inline-flex items-center gap-1 rounded-lg border border-neutral-200 px-3 py-2 text-xs font-bold text-neutral-700 hover:bg-neutral-50 dark:border-white/15 dark:text-neutral-200"
          >
            <ExternalLink className="h-3.5 w-3.5" />
            {t.openFull}
          </button>
        </div>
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
          <div className="mt-2 max-h-56 space-y-1.5 overflow-y-auto">
            {receipts.slice(0, 15).map((r) => {
              const firstTitle = r.items_json?.[0]?.title || `Order #${r.etsy_receipt_id}`;
              return (
                <div
                  key={r.id || r.etsy_receipt_id}
                  className="rounded-lg border border-neutral-100 bg-neutral-50 p-2.5 dark:border-white/5 dark:bg-white/[0.04]"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-[11px] font-bold text-[#212121] dark:text-white">
                      #{r.etsy_receipt_id}
                    </span>
                    <span className="font-mono text-xs font-extrabold text-emerald-600 dark:text-emerald-400">
                      ${Number(r.grandtotal_amount || 0).toFixed(2)}
                    </span>
                  </div>
                  <p className="mt-0.5 truncate text-[11px] text-neutral-600 dark:text-neutral-300">
                    {firstTitle}
                  </p>
                  <div className="mt-1 flex items-center justify-between text-[10px] text-neutral-500">
                    <span>
                      {r.is_shipped ? 'Shipped' : r.status}
                      {r.buyer_country_iso ? ` · ${r.buyer_country_iso}` : ''}
                    </span>
                    <span>{new Date(r.receipt_created_at).toLocaleDateString()}</span>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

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
