import crypto from 'node:crypto';
import { createAdminClient } from '@/lib/supabase/admin';
import { FALLBACK_FX_RATES } from '@/lib/geo';
import type {
  EtsyAiHistoryItem,
  EtsyConnectionSummary,
  EtsyFavoriteItem,
  EtsyPodProviderItem,
  EtsyReceiptItem,
} from '@/lib/types';

export interface EtsySuiteWorkspaceData {
  suiteReady: boolean;
  etsyApiConfigured: boolean;
  geminiConfigured: boolean;
  connection: EtsyConnectionSummary | null;
  receipts: EtsyReceiptItem[];
  favorites: EtsyFavoriteItem[];
  podProviders: EtsyPodProviderItem[];
  aiHistory: EtsyAiHistoryItem[];
}

export interface RawEtsyConnectionRow extends EtsyConnectionSummary {
  user_id: string;
  user_store_id: string | null;
  access_token: string | null;
  refresh_token: string | null;
  token_expires_at: string | null;
}

const EPHEMERAL_STATE_KEY = crypto.randomBytes(32);

function getStateSigningKey(): Buffer | string {
  return (
    process.env.ETSY_STATE_SECRET ||
    process.env.SUPABASE_SERVICE_ROLE_KEY ||
    EPHEMERAL_STATE_KEY
  );
}

export function isEtsyApiConfigured(): boolean {
  return Boolean((process.env.ETSY_API_KEY || '').trim());
}

export function buildEtsyHeaders(accessToken?: string | null): Record<string, string> {
  const apiKey = (process.env.ETSY_API_KEY || '').trim();
  const sharedSecret = (process.env.ETSY_SHARED_SECRET || '').trim();
  const xApiKey = sharedSecret ? `${apiKey}:${sharedSecret}` : apiKey;
  const headers: Record<string, string> = {
    'x-api-key': xApiKey,
  };
  if (accessToken) {
    headers.Authorization = `Bearer ${accessToken}`;
  }
  return headers;
}

export function getEtsyCallbackUrl(requestUrl: string): string {
  const configured = (process.env.ETSY_CALLBACK_URL || '').trim();
  if (configured) return configured.replace(/\/+$/, '');
  const u = new URL(requestUrl);
  const rootDomain = (process.env.NEXT_PUBLIC_ROOT_DOMAIN || 'podsy.pro').trim().toLowerCase();
  const host = u.hostname.toLowerCase();
  if (host === rootDomain || host.endsWith(`.${rootDomain}`)) {
    return `https://${rootDomain}/api/etsy/callback`;
  }
  return `${u.origin}/api/etsy/callback`;
}

export interface PkceStateCookiePayload {
  state: string;
  codeVerifier: string;
  userId: string;
  locale: string;
  returnTo?: 'account' | 'etsy';
  origin?: string;
  exp: number;
}

export function signPkcePayload(payload: PkceStateCookiePayload): string {
  const jsonB64 = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
  const sig = crypto
    .createHmac('sha256', getStateSigningKey())
    .update(jsonB64)
    .digest('base64url');
  return `${jsonB64}.${sig}`;
}

export function verifyPkcePayload(rawCookie: string | undefined): PkceStateCookiePayload | null {
  if (!rawCookie || !rawCookie.includes('.')) return null;
  const [jsonB64, sig] = rawCookie.split('.');
  if (!jsonB64 || !sig) return null;

  const expectedSig = crypto
    .createHmac('sha256', getStateSigningKey())
    .update(jsonB64)
    .digest('base64url');

  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    return null;
  }

  try {
    const parsed = JSON.parse(
      Buffer.from(jsonB64, 'base64url').toString('utf8')
    ) as PkceStateCookiePayload;
    if (!parsed.exp || Date.now() > parsed.exp) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function toUsdAmount(amount: number, currency: string): number {
  if (!Number.isFinite(amount) || amount <= 0) return 0;
  const code = (currency || 'USD').toUpperCase();
  if (code === 'USD') return Math.round(amount * 100) / 100;
  const rate = FALLBACK_FX_RATES[code];
  if (!rate || rate <= 0) return Math.round(amount * 100) / 100;
  return Math.round((amount / rate) * 100) / 100;
}

export function isMissingTableError(code?: string, message?: string): boolean {
  return (
    code === '42P01' ||
    code === 'PGRST205' ||
    Boolean(message && message.includes('relation') && message.includes('does not exist'))
  );
}

export async function refreshEtsyTokenIfNeeded(
  conn: RawEtsyConnectionRow
): Promise<string | null> {
  if (!conn.access_token) return null;
  const expiresMs = conn.token_expires_at ? new Date(conn.token_expires_at).getTime() : 0;
  if (!expiresMs || expiresMs - Date.now() > 120_000) {
    return conn.access_token;
  }

  if (!conn.refresh_token || !isEtsyApiConfigured()) {
    return conn.access_token;
  }

  try {
    const res = await fetch('https://api.etsy.com/v3/public/oauth/token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        grant_type: 'refresh_token',
        client_id: (process.env.ETSY_API_KEY || '').trim(),
        refresh_token: conn.refresh_token,
      }),
    });

    if (!res.ok) {
      const admin = createAdminClient();
      await admin
        .from('etsy_connections')
        .update({ etsy_connection_status: 'NEEDS_REAUTH', updated_at: new Date().toISOString() })
        .eq('id', conn.id);
      return null;
    }

    const data = (await res.json()) as {
      access_token: string;
      refresh_token?: string;
      expires_in?: number;
    };

    const nextExpires = new Date(
      Date.now() + Math.max(60, Number(data.expires_in || 3600)) * 1000
    ).toISOString();

    const admin = createAdminClient();
    await admin
      .from('etsy_connections')
      .update({
        access_token: data.access_token,
        refresh_token: data.refresh_token || conn.refresh_token,
        token_expires_at: nextExpires,
        etsy_connection_status: 'CONNECTED',
        updated_at: new Date().toISOString(),
      })
      .eq('id', conn.id);

    return data.access_token;
  } catch {
    return conn.access_token;
  }
}

export async function syncEtsyShopForUser(userId: string, connectionId?: string): Promise<{
  ok: boolean;
  error?: string;
  syncedReceipts?: number;
  connection?: EtsyConnectionSummary;
}> {
  if (!isEtsyApiConfigured()) {
    return { ok: false, error: 'ETSY_API_KEY is not configured.' };
  }

  const admin = createAdminClient();
  let query = admin
    .from('etsy_connections')
    .select('*')
    .eq('user_id', userId)
    .neq('etsy_connection_status', 'DISCONNECTED');

  if (connectionId) {
    query = query.eq('id', connectionId);
  } else {
    query = query.order('updated_at', { ascending: false }).limit(1);
  }

  const { data: connRow, error: connErr } = await query.maybeSingle();
  if (connErr || !connRow) {
    return { ok: false, error: 'No connected Etsy shop found.' };
  }

  const conn = connRow as RawEtsyConnectionRow;
  const accessToken = await refreshEtsyTokenIfNeeded(conn);
  if (!accessToken) {
    return { ok: false, error: 'Etsy authorization expired. Please reconnect your shop.' };
  }

  const headers = buildEtsyHeaders(accessToken);

  // 1. Fetch live Shop stats
  const shopRes = await fetch(
    `https://openapi.etsy.com/v3/application/shops/${conn.etsy_shop_id}`,
    { headers, cache: 'no-store' }
  );

  if (shopRes.status === 401) {
    await admin
      .from('etsy_connections')
      .update({ etsy_connection_status: 'NEEDS_REAUTH', updated_at: new Date().toISOString() })
      .eq('id', conn.id);
    return { ok: false, error: 'Etsy authorization expired. Please reconnect.' };
  }

  let shopName = conn.shop_name;
  let shopUrl = conn.shop_url;
  let iconUrl = conn.icon_url;
  let currencyCode = conn.currency_code || 'USD';
  let totalSales = conn.transaction_sold_count || 0;
  let reviewCount = conn.review_count || 0;
  let reviewAverage = Number(conn.review_average || 0);
  let activeListings = conn.listing_active_count || 0;

  if (shopRes.ok) {
    const shopData = (await shopRes.json()) as {
      shop_name?: string;
      url?: string;
      icon_url_fullxfull?: string;
      currency_code?: string;
      transaction_sold_count?: number;
      review_count?: number;
      review_average?: number;
      listing_active_count?: number;
    };
    shopName = shopData.shop_name || shopName;
    shopUrl = shopData.url || shopUrl;
    iconUrl = shopData.icon_url_fullxfull || iconUrl;
    currencyCode = shopData.currency_code || currencyCode;
    totalSales = Number(shopData.transaction_sold_count ?? totalSales);
    reviewCount = Number(shopData.review_count ?? reviewCount);
    reviewAverage = Number(shopData.review_average ?? reviewAverage);
    activeListings = Number(shopData.listing_active_count ?? activeListings);
  }

  // 2. Fetch latest Receipts / Orders
  let syncedReceipts = 0;
  let totalRevenueUsd = Number(conn.total_synced_revenue_usd || 0);

  try {
    const recRes = await fetch(
      `https://openapi.etsy.com/v3/application/shops/${conn.etsy_shop_id}/receipts?limit=100&includes=Transactions`,
      { headers, cache: 'no-store' }
    );
    if (recRes.ok) {
      const recJson = (await recRes.json()) as {
        results?: Array<{
          receipt_id: number;
          status?: string;
          is_paid?: boolean;
          is_shipped?: boolean;
          country_iso?: string;
          create_timestamp?: number;
          created_timestamp?: number;
          grandtotal?: { amount: number; divisor: number; currency_code?: string };
          transactions?: Array<{
            title?: string;
            quantity?: number;
            sku?: string;
            listing_id?: number;
            price?: { amount: number; divisor: number };
          }>;
        }>;
      };

      const receipts = recJson.results || [];
      let computedRevenueUsd = 0;

      for (const r of receipts) {
        if (!r.receipt_id) continue;
        const divisor = r.grandtotal?.divisor || 100;
        const amount = r.grandtotal ? r.grandtotal.amount / divisor : 0;
        const cur = r.grandtotal?.currency_code || currencyCode || 'USD';
        if (r.is_paid !== false) {
          computedRevenueUsd += toUsdAmount(amount, cur);
        }

        const txItems = Array.isArray(r.transactions)
          ? r.transactions.slice(0, 10).map((t) => ({
              title: t.title || 'Etsy Item',
              quantity: t.quantity || 1,
              sku: t.sku || null,
              listing_id: t.listing_id || null,
              price: t.price ? t.price.amount / (t.price.divisor || 100) : 0,
            }))
          : [];

        const createdSec = r.create_timestamp || r.created_timestamp;
        await admin.from('etsy_receipts').upsert(
          {
            user_id: userId,
            etsy_connection_id: conn.id,
            etsy_receipt_id: r.receipt_id,
            status: r.status || (r.is_shipped ? 'SHIPPED' : 'PAID'),
            grandtotal_amount: Math.round(amount * 100) / 100,
            currency: cur,
            is_paid: r.is_paid ?? true,
            is_shipped: r.is_shipped ?? false,
            buyer_country_iso: r.country_iso || null,
            items_count: txItems.reduce((sum, item) => sum + (item.quantity || 1), 0) || 1,
            items_json: txItems,
            receipt_created_at: createdSec
              ? new Date(createdSec * 1000).toISOString()
              : new Date().toISOString(),
            last_synced_at: new Date().toISOString(),
          },
          { onConflict: 'etsy_connection_id,etsy_receipt_id' }
        );
        syncedReceipts += 1;
      }

      if (receipts.length > 0) {
        totalRevenueUsd = Math.round(computedRevenueUsd * 100) / 100;
      }
    }
  } catch {
    // Receipts permission optional or temporarily unavailable; keep shop stats synced
  }

  // 3. Mirror verified stats into user_stores (preserving any manual store link)
  let linkedStoreId = conn.user_store_id;
  if (linkedStoreId) {
    await admin
      .from('user_stores')
      .update({
        store_name: shopName,
        store_url: shopUrl || `https://www.etsy.com/shop/${encodeURIComponent(shopName)}`,
        status: 'active',
        total_sales: totalSales,
        total_revenue_usd: totalRevenueUsd,
        active_listings: activeListings,
        updated_at: new Date().toISOString(),
      })
      .eq('id', linkedStoreId);
  } else {
    const { data: existingStore } = await admin
      .from('user_stores')
      .select('id')
      .eq('user_id', userId)
      .eq('platform', 'etsy')
      .ilike('store_name', shopName)
      .limit(1)
      .maybeSingle();

    if (existingStore?.id) {
      linkedStoreId = existingStore.id;
      await admin
        .from('user_stores')
        .update({
          store_url: shopUrl || `https://www.etsy.com/shop/${encodeURIComponent(shopName)}`,
          status: 'active',
          total_sales: totalSales,
          total_revenue_usd: totalRevenueUsd,
          active_listings: activeListings,
          updated_at: new Date().toISOString(),
        })
        .eq('id', linkedStoreId);
    } else {
      const { data: insertedStore } = await admin
        .from('user_stores')
        .insert({
          user_id: userId,
          platform: 'etsy',
          store_name: shopName,
          store_url: shopUrl || `https://www.etsy.com/shop/${encodeURIComponent(shopName)}`,
          status: 'active',
          total_sales: totalSales,
          total_revenue_usd: totalRevenueUsd,
          active_listings: activeListings,
          show_on_leaderboard: true,
        })
        .select('id')
        .single();
      linkedStoreId = insertedStore?.id || null;
    }
  }

  const nowIso = new Date().toISOString();
  const { data: updatedConn } = await admin
    .from('etsy_connections')
    .update({
      user_store_id: linkedStoreId,
      shop_name: shopName,
      shop_url: shopUrl,
      icon_url: iconUrl,
      currency_code: currencyCode,
      transaction_sold_count: totalSales,
      review_count: reviewCount,
      review_average: reviewAverage,
      listing_active_count: activeListings,
      total_synced_revenue_usd: totalRevenueUsd,
      etsy_connection_status: 'CONNECTED',
      last_synced_at: nowIso,
      updated_at: nowIso,
    })
    .eq('id', conn.id)
    .select(
      'id, etsy_user_id, etsy_shop_id, shop_name, shop_url, icon_url, currency_code, transaction_sold_count, review_count, review_average, listing_active_count, total_synced_revenue_usd, etsy_connection_status, last_synced_at'
    )
    .single();

  return {
    ok: true,
    syncedReceipts,
    connection: (updatedConn || undefined) as EtsyConnectionSummary | undefined,
  };
}

export async function loadEtsySuiteWorkspace(
  userId: string
): Promise<EtsySuiteWorkspaceData> {
  const etsyApiConfigured = isEtsyApiConfigured();
  const geminiConfigured = Boolean((process.env.GEMINI_API_KEY || '').trim());

  try {
    const admin = createAdminClient();
    const [connRes, favRes, podRes, aiRes] = await Promise.all([
      admin
        .from('etsy_connections')
        .select(
          'id, etsy_user_id, etsy_shop_id, shop_name, shop_url, icon_url, currency_code, transaction_sold_count, review_count, review_average, listing_active_count, total_synced_revenue_usd, etsy_connection_status, last_synced_at'
        )
        .eq('user_id', userId)
        .neq('etsy_connection_status', 'DISCONNECTED')
        .order('updated_at', { ascending: false })
        .limit(1)
        .maybeSingle(),
      admin
        .from('etsy_favorites')
        .select('id, item_type, item_key, title, metadata_json, created_at')
        .eq('user_id', userId)
        .order('created_at', { ascending: false })
        .limit(100),
      admin
        .from('etsy_pod_providers')
        .select('id, provider, api_key_masked, shop_label, is_active, connected_at')
        .eq('user_id', userId)
        .order('connected_at', { ascending: false }),
      admin
        .from('etsy_ai_generations')
        .select('id, studio_type, prompt, result_json, created_at')
        .eq('user_id', userId)
        .order('created_at', { ascending: false })
        .limit(15),
    ]);

    const missing = isMissingTableError(connRes.error?.code, connRes.error?.message);
    const activeConn = (!missing && connRes.data ? connRes.data : null) as
      | EtsyConnectionSummary
      | null;

    let receipts: EtsyReceiptItem[] = [];
    if (!missing && activeConn?.id) {
      const recRes = await admin
        .from('etsy_receipts')
        .select(
          'id, etsy_receipt_id, status, grandtotal_amount, currency, is_paid, is_shipped, buyer_country_iso, items_count, items_json, receipt_created_at'
        )
        .eq('user_id', userId)
        .eq('etsy_connection_id', activeConn.id)
        .order('receipt_created_at', { ascending: false })
        .limit(50);
      receipts = (recRes.data || []) as EtsyReceiptItem[];
    }

    return {
      suiteReady: !missing,
      etsyApiConfigured,
      geminiConfigured,
      connection: activeConn,
      receipts,
      favorites: (!missing && favRes.data ? favRes.data : []) as EtsyFavoriteItem[],
      podProviders: (!missing && podRes.data ? podRes.data : []) as EtsyPodProviderItem[],
      aiHistory: (!missing && aiRes.data ? aiRes.data : []) as EtsyAiHistoryItem[],
    };
  } catch {
    return {
      suiteReady: false,
      etsyApiConfigured,
      geminiConfigured,
      connection: null,
      receipts: [],
      favorites: [],
      podProviders: [],
      aiHistory: [],
    };
  }
}
