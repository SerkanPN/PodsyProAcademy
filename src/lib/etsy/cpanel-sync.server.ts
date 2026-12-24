/**
 * Optional HTTPS Offload Connector for cPanel MySQL Storage.
 *
 * Keeps Supabase lean (well under the 500 MB free tier) by optionally streaming
 * full Etsy analysis events, catalog records, daily shop/listing snapshots, and
 * non-PII summaries to your cPanel PHP/MySQL ingest endpoint.
 *
 * Configure via server-only environment variables:
 *   CPANEL_INGEST_URL=https://yourdomain.com/api/etsy_ingest.php
 *   CPANEL_INGEST_SECRET=<long-random-secret>
 */

export type CpanelIngestKind =
  | 'analysis'
  | 'listing'
  | 'shop'
  | 'shop_snapshot'
  | 'listing_snapshots'
  | 'reviews'
  | 'receipts_full'
  | 'transactions_full'
  | 'ledger_full'
  | 'payments_full'
  | 'user_design'
  | 'keyword_snapshot'
  | 'competitor_snapshot'
  | 'tracked_listings'
  | 'tracked_shops'
  | 'extension_scrape'
  | 'admin_analytics_query';

export function isCpanelIngestConfigured(): boolean {
  const url = (process.env.CPANEL_INGEST_URL || '').trim();
  const secret = (process.env.CPANEL_INGEST_SECRET || '').trim();
  if (!url || !secret) return false;
  try {
    const parsed = new URL(url);
    // Require HTTPS in production and block local/loopback targets
    if (parsed.protocol !== 'https:') return false;
    const host = parsed.hostname.toLowerCase();
    if (
      host === 'localhost' ||
      host === '127.0.0.1' ||
      host === '::1' ||
      host === '169.254.169.254' ||
      host.startsWith('10.') ||
      host.startsWith('192.168.') ||
      /^172\.(1[6-9]|2\d|3[01])\./.test(host)
    ) {
      return false;
    }
    return true;
  } catch {
    return false;
  }
}

export async function pushToCpanelIngest(
  kind: CpanelIngestKind,
  payload: unknown
): Promise<{ ok: boolean; skipped?: boolean; status?: number }> {
  if (!isCpanelIngestConfigured()) {
    return { ok: true, skipped: true };
  }

  const url = (process.env.CPANEL_INGEST_URL || '').trim();
  const secret = (process.env.CPANEL_INGEST_SECRET || '').trim();

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 8_000);

  try {
    const res = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${secret}`,
      },
      body: JSON.stringify({
        kind,
        sent_at: new Date().toISOString(),
        payload,
      }),
      cache: 'no-store',
      signal: controller.signal,
    });
    return { ok: res.ok, status: res.status };
  } catch {
    // Non-blocking offload: never break live user flows or cron runs if cPanel is briefly unreachable
    return { ok: false };
  } finally {
    clearTimeout(timeout);
  }
}

export async function queryCpanelAnalytics<T = Record<string, unknown>>(
  scope = 'full'
): Promise<T | null> {
  if (!isCpanelIngestConfigured()) {
    return null;
  }

  const url = (process.env.CPANEL_INGEST_URL || '').trim();
  const secret = (process.env.CPANEL_INGEST_SECRET || '').trim();

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 10_000);

  try {
    const res = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${secret}`,
      },
      body: JSON.stringify({
        kind: 'admin_analytics_query',
        sent_at: new Date().toISOString(),
        payload: { scope },
      }),
      cache: 'no-store',
      signal: controller.signal,
    });
    if (!res.ok) return null;
    const json = (await res.json()) as { ok?: boolean; data?: T };
    if (!json.ok || !json.data) return null;
    return json.data;
  } catch {
    return null;
  } finally {
    clearTimeout(timeout);
  }
}

