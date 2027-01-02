import crypto from 'node:crypto';
import { createAdminClient } from '@/lib/supabase/admin';
import { FALLBACK_FX_RATES } from '@/lib/geo';
import type { RawEtsyShop } from '@/lib/etsy/normalize';
import {
  runFullShopIntelSnapshot,
  summarizeReceiptFinancials,
  type FullShopSyncResult,
} from '@/lib/etsy/full-sync.server';
import { pushToCpanelIngest } from '@/lib/etsy/cpanel-sync.server';
import {
  enrichShopFromEtsyOpenApi,
  type EtsyOpenApiEnrichmentResult,
} from '@/lib/etsy/extension-api-enrichment.server';
import type {
  EtsyAiHistoryItem,
  EtsyConnectionSummary,
  EtsyFavoriteItem,
  EtsyPodProviderItem,
  EtsyRawSyncArchiveItem,
  EtsyReceiptItem,
  EtsyShopAdsItem,
  EtsyShopLedgerEntryItem,
  EtsyShopListingItem,
  EtsyShopMessageItem,
  EtsyShopProfileIntel,
  EtsyShopReviewItem,
  EtsyShopStatsItem,
} from '@/lib/types';

export interface EtsySuiteWorkspaceData {
  suiteReady: boolean;
  etsyApiConfigured: boolean;
  geminiConfigured: boolean;
  connection: EtsyConnectionSummary | null;
  shopProfile: EtsyShopProfileIntel | null;
  receipts: EtsyReceiptItem[];
  shopListings: EtsyShopListingItem[];
  shopReviews: EtsyShopReviewItem[];
  shopStats: EtsyShopStatsItem[];
  shopFinances: EtsyShopLedgerEntryItem[];
  shopAds: EtsyShopAdsItem[];
  shopMessages: EtsyShopMessageItem[];
  rawSyncArchive: EtsyRawSyncArchiveItem[];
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
  snapshot?: FullShopSyncResult;
  enrichment?: EtsyOpenApiEnrichmentResult;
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

  // Extension-connected shops do not use OAuth tokens — enrich directly via public Etsy Open API v3
  if (!accessToken) {
    const enrichment = await enrichShopFromEtsyOpenApi({
      userId,
      connectionId: conn.id,
      etsyShopId: conn.etsy_shop_id,
      shopName: conn.shop_name,
    });
    const { data: refreshedConn } = await admin
      .from('etsy_connections')
      .select(
        'id, etsy_user_id, etsy_shop_id, shop_name, shop_url, icon_url, currency_code, transaction_sold_count, review_count, review_average, listing_active_count, total_synced_revenue_usd, etsy_connection_status, last_synced_at'
      )
      .eq('id', conn.id)
      .maybeSingle();

    if (!enrichment.enriched) {
      return {
        ok: false,
        error:
          enrichment.reason ||
          'Open Etsy Seller Manager and click Sync in the PodsyPro Chrome Extension first.',
        enrichment,
        connection: (refreshedConn || undefined) as EtsyConnectionSummary | undefined,
      };
    }

    return {
      ok: true,
      syncedReceipts: 0,
      enrichment,
      connection: (refreshedConn || undefined) as EtsyConnectionSummary | undefined,
    };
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

  let rawShopData: RawEtsyShop | null = null;
  if (shopRes.ok) {
    const shopData = (await shopRes.json()) as RawEtsyShop;
    rawShopData = shopData;
    shopName = shopData.shop_name || shopName;
    shopUrl = shopData.url || shopUrl;
    iconUrl = shopData.icon_url_fullxfull || iconUrl;
    currencyCode = shopData.currency_code || currencyCode;
    totalSales = Number(shopData.transaction_sold_count ?? totalSales);
    reviewCount = Number(shopData.review_count ?? reviewCount);
    reviewAverage = Number(shopData.review_average ?? reviewAverage);
    activeListings = Number(shopData.listing_active_count ?? activeListings);
  }

  // 2. Fetch ALL Receipts / Orders (paginated up to 500 per sync) with COMPLETE unfiltered fields
  let syncedReceipts = 0;
  let totalRevenueUsd = Number(conn.total_synced_revenue_usd || 0);
  let receiptFinancials = {
    grossRevenueUsd: totalRevenueUsd,
    shippingRevenueUsd: 0,
    discountTotalUsd: 0,
    taxTotalUsd: 0,
  };

  interface RawReceiptFull {
    receipt_id: number;
    receipt_type?: number;
    seller_user_id?: number;
    seller_email?: string;
    buyer_user_id?: number;
    buyer_email?: string;
    name?: string;
    first_line?: string;
    second_line?: string;
    city?: string;
    state?: string;
    zip?: string;
    status?: string;
    formatted_address?: string;
    country_iso?: string;
    payment_method?: string;
    payment_email?: string;
    message_from_seller?: string;
    message_from_buyer?: string;
    message_from_payment?: string;
    is_paid?: boolean;
    is_shipped?: boolean;
    is_gift?: boolean;
    gift_message?: string;
    gift_sender?: string;
    create_timestamp?: number;
    created_timestamp?: number;
    update_timestamp?: number;
    updated_timestamp?: number;
    grandtotal?: { amount: number; divisor: number; currency_code?: string };
    subtotal?: { amount: number; divisor: number; currency_code?: string };
    total_price?: { amount: number; divisor: number; currency_code?: string };
    total_shipping_cost?: { amount: number; divisor: number; currency_code?: string };
    total_tax_cost?: { amount: number; divisor: number; currency_code?: string };
    total_vat_cost?: { amount: number; divisor: number; currency_code?: string };
    discount_amt?: { amount: number; divisor: number; currency_code?: string };
    gift_wrap_price?: { amount: number; divisor: number; currency_code?: string };
    shipments?: unknown[];
    refunds?: unknown[];
    transactions?: Array<{
      transaction_id?: number;
      title?: string;
      description?: string;
      quantity?: number;
      sku?: string;
      listing_id?: number;
      product_id?: number;
      buyer_user_id?: number;
      is_digital?: boolean;
      price?: { amount: number; divisor: number; currency_code?: string };
      shipping_cost?: { amount: number; divisor: number; currency_code?: string };
      variations?: Array<{
        property_id?: number;
        value_id?: number;
        formatted_name?: string;
        formatted_value?: string;
      }>;
      product_data?: unknown[];
      [key: string]: unknown;
    }>;
    [key: string]: unknown;
  }

  const toDec = (m?: { amount: number; divisor: number }) =>
    m && typeof m.amount === 'number'
      ? Math.round((m.amount / (m.divisor || 100)) * 100) / 100
      : 0;

  try {
    const allReceipts: RawReceiptFull[] = [];
    const maxPages = 5; // Up to 500 receipts per sync within serverless timeout
    for (let page = 0; page < maxPages; page++) {
      const offset = page * 100;
      const recRes = await fetch(
        `https://openapi.etsy.com/v3/application/shops/${conn.etsy_shop_id}/receipts?limit=100&offset=${offset}&includes=Transactions`,
        { headers, cache: 'no-store' }
      );
      if (!recRes.ok) break;
      const recJson = (await recRes.json()) as { count?: number; results?: RawReceiptFull[] };
      const batch = recJson.results || [];
      allReceipts.push(...batch);
      if (batch.length < 100) break;
    }

    if (allReceipts.length > 0) {
      receiptFinancials = summarizeReceiptFinancials(allReceipts, currencyCode);
      let computedRevenueUsd = 0;
      const fullReceiptRowsForArchive: Array<Record<string, unknown>> = [];

      for (const r of allReceipts) {
        if (!r.receipt_id) continue;
        const amount = toDec(r.grandtotal);
        const cur = r.grandtotal?.currency_code || currencyCode || 'USD';
        if (r.is_paid !== false) {
          computedRevenueUsd += toUsdAmount(amount, cur);
        }

        const txItems = Array.isArray(r.transactions)
          ? r.transactions.map((t) => ({
              transaction_id: t.transaction_id || null,
              title: t.title || 'Etsy Item',
              quantity: t.quantity || 1,
              sku: t.sku || null,
              listing_id: t.listing_id || null,
              product_id: t.product_id || null,
              is_digital: Boolean(t.is_digital),
              price: toDec(t.price),
              shipping_cost: toDec(t.shipping_cost),
              variations: Array.isArray(t.variations) ? t.variations : [],
            }))
          : [];

        const createdSec = r.create_timestamp || r.created_timestamp;
        const updatedSec = r.update_timestamp || r.updated_timestamp;
        const baseRow = {
          user_id: userId,
          etsy_connection_id: conn.id,
          etsy_receipt_id: r.receipt_id,
          status: r.status || (r.is_shipped ? 'SHIPPED' : 'PAID'),
          grandtotal_amount: amount,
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
        };

        const fullRow = {
          ...baseRow,
          etsy_shop_id: Number(conn.etsy_shop_id),
          receipt_type: r.receipt_type ?? null,
          seller_user_id: r.seller_user_id ?? null,
          seller_email: r.seller_email ?? null,
          buyer_user_id: r.buyer_user_id ?? null,
          buyer_email: r.buyer_email ?? null,
          buyer_name: r.name ?? null,
          first_line: r.first_line ?? null,
          second_line: r.second_line ?? null,
          city: r.city ?? null,
          state: r.state ?? null,
          zip: r.zip ?? null,
          formatted_address: r.formatted_address ?? null,
          payment_method: r.payment_method ?? null,
          payment_email: r.payment_email ?? null,
          message_from_seller: r.message_from_seller ?? null,
          message_from_buyer: r.message_from_buyer ?? null,
          message_from_payment: r.message_from_payment ?? null,
          is_gift: Boolean(r.is_gift),
          gift_message: r.gift_message ?? null,
          gift_sender: r.gift_sender ?? null,
          gift_wrap_price: toDec(r.gift_wrap_price),
          subtotal_amount: toDec(r.subtotal),
          total_price_amount: toDec(r.total_price),
          total_shipping_cost: toDec(r.total_shipping_cost),
          total_tax_cost: toDec(r.total_tax_cost),
          total_vat_cost: toDec(r.total_vat_cost),
          discount_amount: toDec(r.discount_amt),
          shipments_json: Array.isArray(r.shipments) ? r.shipments : [],
          refunds_json: Array.isArray(r.refunds) ? r.refunds : [],
          transactions_json: Array.isArray(r.transactions) ? r.transactions : [],
          receipt_updated_at: updatedSec ? new Date(updatedSec * 1000).toISOString() : null,
          raw_receipt_json: r,
        };

        const { error: upErr } = await admin
          .from('etsy_receipts')
          .upsert(fullRow, { onConflict: 'etsy_connection_id,etsy_receipt_id' });
        if (upErr) {
          // Graceful fallback if migration 0019 columns are not yet applied
          await admin
            .from('etsy_receipts')
            .upsert(baseRow, { onConflict: 'etsy_connection_id,etsy_receipt_id' });
        }

        fullReceiptRowsForArchive.push(fullRow);
        syncedReceipts += 1;
      }

      if (fullReceiptRowsForArchive.length > 0) {
        void pushToCpanelIngest('receipts_full', fullReceiptRowsForArchive);
      }
      totalRevenueUsd = Math.round(computedRevenueUsd * 100) / 100;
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

  // 4. Full Etsy Open API v3 Intelligence Snapshot (non-PII, daily delta tracking + optional cPanel offload)
  let snapshot: FullShopSyncResult | undefined;
  try {
    snapshot = await runFullShopIntelSnapshot({
      userId,
      connectionId: conn.id,
      etsyShopId: Number(conn.etsy_shop_id),
      accessToken,
      currencyCode,
      shopData: rawShopData,
      receiptsSummary: {
        count: syncedReceipts,
        grossRevenueUsd: receiptFinancials.grossRevenueUsd || totalRevenueUsd,
        shippingRevenueUsd: receiptFinancials.shippingRevenueUsd,
        discountTotalUsd: receiptFinancials.discountTotalUsd,
        taxTotalUsd: receiptFinancials.taxTotalUsd,
      },
    });
  } catch {
    // Keep base shop sync successful even if optional snapshot endpoints fail
  }

  return {
    ok: true,
    syncedReceipts,
    snapshot,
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

    let shopProfile: EtsyShopProfileIntel | null = null;
    let receipts: EtsyReceiptItem[] = [];
    let shopListings: EtsyShopListingItem[] = [];
    let shopReviews: EtsyShopReviewItem[] = [];
    let shopStats: EtsyShopStatsItem[] = [];
    let shopFinances: EtsyShopLedgerEntryItem[] = [];
    let shopAds: EtsyShopAdsItem[] = [];
    let shopMessages: EtsyShopMessageItem[] = [];
    let rawSyncArchive: EtsyRawSyncArchiveItem[] = [];

    if (!missing && activeConn?.id) {
      const [
        richRecRes,
        listingsRes,
        reviewsRes,
        statsRes,
        financesRes,
        adsRes,
        messagesRes,
        latestSnapRes,
        rawArchiveRes,
      ] = await Promise.all([
        admin
          .from('etsy_receipts')
          .select(
            'id, etsy_receipt_id, status, grandtotal_amount, subtotal_amount, total_shipping_cost, total_tax_cost, total_vat_cost, discount_amount, gift_wrap_price, currency, is_paid, is_shipped, buyer_country_iso, buyer_name, buyer_email, first_line, second_line, city, state, zip, formatted_address, payment_method, message_from_buyer, message_from_seller, is_gift, gift_message, gift_sender, shipments_json, refunds_json, items_count, items_json, receipt_created_at'
          )
          .eq('user_id', userId)
          .eq('etsy_connection_id', activeConn.id)
          .order('receipt_created_at', { ascending: false })
          .limit(150),
        activeConn.etsy_shop_id
          ? admin
              .from('etsy_listings_pool')
              .select(
                'listing_id, shop_id, title, state, price, currency_code, views, num_favorers, quantity, is_digital, tags, url, image_url, last_seen_at'
              )
              .eq('shop_id', activeConn.etsy_shop_id)
              .order('views', { ascending: false })
              .limit(300)
          : Promise.resolve({ data: null, error: null }),
        admin
          .from('etsy_shop_reviews')
          .select(
            'id, review_key, listing_id, rating, review_text, language, image_url_fullxfull, review_created_at'
          )
          .eq('etsy_connection_id', activeConn.id)
          .order('review_created_at', { ascending: false })
          .limit(100),
        admin
          .from('etsy_shop_stats_snapshots')
          .select(
            'id, snapshot_date, period_key, views, visits, orders, revenue, conversion_rate, currency, traffic_sources_json, top_search_terms_json, captured_at'
          )
          .eq('user_id', userId)
          .order('snapshot_date', { ascending: false })
          .order('captured_at', { ascending: false })
          .limit(30),
        admin
          .from('etsy_shop_ledger_entries')
          .select(
            'id, entry_id, ledger_type, reference_type, reference_id, description, amount, balance, currency, entry_created_at'
          )
          .eq('etsy_connection_id', activeConn.id)
          .order('entry_created_at', { ascending: false })
          .limit(150),
        admin
          .from('etsy_ads_snapshots')
          .select(
            'id, shop_name, snapshot_date, spend, clicks, views, orders_from_ads, revenue_from_ads, roas, currency, source, raw_json, captured_at'
          )
          .eq('user_id', userId)
          .order('snapshot_date', { ascending: false })
          .limit(30),
        admin
          .from('etsy_messages_cache')
          .select(
            'id, conversation_id, buyer_name, buyer_username, linked_receipt_id, linked_listing_id, last_message_snippet, last_message_from, unread_count, status, last_message_at'
          )
          .eq('user_id', userId)
          .order('last_message_at', { ascending: false })
          .limit(60),
        admin
          .from('etsy_shop_daily_snapshots')
          .select(
            'digital_listing_count, draft_listing_count, inactive_listing_count, expired_listing_count, sold_out_listing_count, num_favorers, sections_json, shipping_profiles_json, return_policies_json, ledger_summary_json, raw_shop_json'
          )
          .eq('etsy_connection_id', activeConn.id)
          .order('snapshot_date', { ascending: false })
          .limit(1)
          .maybeSingle(),
        admin
          .from('etsy_raw_sync_payloads')
          .select('id, category, source_type, endpoint_path, byte_size, item_count, captured_at')
          .eq('user_id', userId)
          .order('captured_at', { ascending: false })
          .limit(40),
      ]);

      if (!richRecRes.error && richRecRes.data) {
        receipts = richRecRes.data as EtsyReceiptItem[];
      } else {
        const minRecRes = await admin
          .from('etsy_receipts')
          .select(
            'id, etsy_receipt_id, status, grandtotal_amount, currency, is_paid, is_shipped, buyer_country_iso, items_count, items_json, receipt_created_at'
          )
          .eq('user_id', userId)
          .eq('etsy_connection_id', activeConn.id)
          .order('receipt_created_at', { ascending: false })
          .limit(150);
        receipts = (minRecRes.data || []) as EtsyReceiptItem[];
      }

      if (!listingsRes.error && Array.isArray(listingsRes.data)) {
        shopListings = listingsRes.data as EtsyShopListingItem[];
      }
      if (!reviewsRes.error && Array.isArray(reviewsRes.data)) {
        shopReviews = reviewsRes.data as EtsyShopReviewItem[];
      }
      if (!statsRes.error && Array.isArray(statsRes.data)) {
        shopStats = statsRes.data as EtsyShopStatsItem[];
      }
      if (!financesRes.error && Array.isArray(financesRes.data)) {
        shopFinances = financesRes.data as EtsyShopLedgerEntryItem[];
      }
      if (!adsRes.error && Array.isArray(adsRes.data)) {
        shopAds = adsRes.data as EtsyShopAdsItem[];
      }
      if (!messagesRes.error && Array.isArray(messagesRes.data)) {
        shopMessages = messagesRes.data as EtsyShopMessageItem[];
      }
      if (!latestSnapRes.error && latestSnapRes.data) {
        const snap = latestSnapRes.data as Record<string, unknown>;
        const rawShop =
          snap.raw_shop_json && typeof snap.raw_shop_json === 'object'
            ? (snap.raw_shop_json as Record<string, unknown>)
            : {};
        const sectionsArr = Array.isArray(snap.sections_json) && snap.sections_json.length > 0
          ? snap.sections_json
          : Array.isArray(rawShop.sections)
            ? rawShop.sections
            : [];
        const shipArr = Array.isArray(snap.shipping_profiles_json) && snap.shipping_profiles_json.length > 0
          ? snap.shipping_profiles_json
          : Array.isArray(rawShop.shipping_profiles)
            ? rawShop.shipping_profiles
            : [];
        const retArr = Array.isArray(snap.return_policies_json) && snap.return_policies_json.length > 0
          ? snap.return_policies_json
          : Array.isArray(rawShop.return_policies)
            ? rawShop.return_policies
            : [];
        shopProfile = {
          title: typeof rawShop.title === 'string' ? rawShop.title : null,
          announcement: typeof rawShop.announcement === 'string' ? rawShop.announcement : null,
          is_vacation: Boolean(rawShop.is_vacation),
          num_favorers: Number(snap.num_favorers || rawShop.num_favorers || 0),
          digital_listing_count: Number(snap.digital_listing_count || rawShop.digital_listing_count || 0),
          draft_listing_count: Number(snap.draft_listing_count || 0),
          inactive_listing_count: Number(snap.inactive_listing_count || 0),
          expired_listing_count: Number(snap.expired_listing_count || 0),
          sold_out_listing_count: Number(snap.sold_out_listing_count || 0),
          sections: sectionsArr as EtsyShopProfileIntel['sections'],
          shipping_profiles: shipArr as Array<Record<string, unknown>>,
          return_policies: retArr as Array<Record<string, unknown>>,
          promotions: Array.isArray(rawShop.promotions)
            ? (rawShop.promotions as Array<Record<string, unknown>>)
            : [],
          ledger_summary:
            snap.ledger_summary_json && typeof snap.ledger_summary_json === 'object'
              ? (snap.ledger_summary_json as Record<string, unknown>)
              : {},
          featured_listing_ids: Array.isArray(rawShop.featured_listing_ids)
            ? rawShop.featured_listing_ids.map((n) => Number(n)).filter((n) => Number.isFinite(n) && n > 0)
            : [],
        };
      }

      if (!rawArchiveRes.error && Array.isArray(rawArchiveRes.data)) {
        rawSyncArchive = (rawArchiveRes.data as EtsyRawSyncArchiveItem[]).map((r) => ({
          ...r,
          storage: 'archive',
        }));
      } else {
        // Graceful fallback if migration 0029 hasn't been applied yet
        const { data: fallbackActions } = await admin
          .from('etsy_extension_actions')
          .select('id, action_type, payload, created_at')
          .eq('user_id', userId)
          .order('created_at', { ascending: false })
          .limit(30);
        if (Array.isArray(fallbackActions)) {
          rawSyncArchive = fallbackActions.map((a) => {
            const p = (a.payload && typeof a.payload === 'object' ? a.payload : {}) as Record<string, unknown>;
            return {
              id: String(a.id),
              category: String(p.category || a.action_type || 'sync'),
              source_type: String(p.source_type || a.action_type || 'extension'),
              endpoint_path: typeof p.endpoint_path === 'string'
                ? p.endpoint_path
                : typeof p.sourceUrl === 'string'
                  ? p.sourceUrl
                  : null,
              byte_size: Number(p.byte_size || JSON.stringify(p).length),
              item_count: Number(p.item_count || 0),
              captured_at: String(a.created_at),
              storage: 'action',
            };
          });
        }
      }
    }

    return {
      suiteReady: !missing,
      etsyApiConfigured,
      geminiConfigured,
      connection: activeConn,
      shopProfile,
      receipts,
      shopListings,
      shopReviews,
      shopStats,
      shopFinances,
      shopAds,
      shopMessages,
      rawSyncArchive,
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
      shopProfile: null,
      receipts: [],
      shopListings: [],
      shopReviews: [],
      shopStats: [],
      shopFinances: [],
      shopAds: [],
      shopMessages: [],
      rawSyncArchive: [],
      favorites: [],
      podProviders: [],
      aiHistory: [],
    };
  }
}
