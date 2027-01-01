import { createAdminClient } from '@/lib/supabase/admin';
import { isMissingTableError, toUsdAmount } from '@/lib/etsy/server';
import { pushToCpanelIngest } from '@/lib/etsy/cpanel-sync.server';
import { upsertListingsIntoPool } from '@/lib/etsy/pool.server';
import type { EtsySearchListing } from '@/components/etsy/EtsyShellTypes';

export type ExtensionCaptureCategory =
  | 'shop_overview'
  | 'orders'
  | 'listings'
  | 'messages'
  | 'stats'
  | 'finances'
  | 'reviews'
  | 'ads';

export interface ExtensionShopMeta {
  etsyShopId?: number | null;
  shopName?: string | null;
  shopUrl?: string | null;
  iconUrl?: string | null;
  currencyCode?: string | null;
  transactionSoldCount?: number | null;
  reviewCount?: number | null;
  reviewAverage?: number | null;
  listingActiveCount?: number | null;
}

export interface ExtensionSyncSummary {
  connectionId: string | null;
  etsyShopId: number | null;
  shopName: string;
  counts: {
    orders: number;
    transactions: number;
    listings: number;
    stats: number;
    finances: number;
    reviews: number;
    messages: number;
    ads: number;
  };
}

function asRecord(v: unknown): Record<string, unknown> | null {
  return v && typeof v === 'object' && !Array.isArray(v) ? (v as Record<string, unknown>) : null;
}

function asArray(v: unknown): unknown[] {
  return Array.isArray(v) ? v : [];
}

function num(v: unknown, fallback = 0): number {
  if (typeof v === 'number' && Number.isFinite(v)) return v;
  if (typeof v === 'string') {
    const cleaned = v.replace(/[^0-9.-]+/g, '');
    const parsed = Number(cleaned);
    if (Number.isFinite(parsed)) return parsed;
  }
  const obj = asRecord(v);
  if (obj && typeof obj.amount === 'number' && typeof obj.divisor === 'number' && obj.divisor > 0) {
    return Math.round((obj.amount / obj.divisor) * 100) / 100;
  }
  if (obj && typeof obj.amount === 'number') {
    return obj.amount > 10000 ? Math.round((obj.amount / 100) * 100) / 100 : obj.amount;
  }
  return fallback;
}

function str(v: unknown, fallback = ''): string {
  if (typeof v === 'string') return v.trim();
  if (typeof v === 'number' && Number.isFinite(v)) return String(v);
  return fallback;
}

function detectCurrencyCode(v: unknown): string | null {
  const s = str(v);
  if (!s) return null;
  if (/^[A-Z]{3}$/i.test(s)) return s.toUpperCase();
  if (s.includes('€') || /\bEUR\b/i.test(s)) return 'EUR';
  if (s.includes('£') || /\bGBP\b/i.test(s)) return 'GBP';
  if (s.includes('₺') || /\bTRY\b/i.test(s) || /\bTL\b/.test(s)) return 'TRY';
  if (/\bCA\$|CAD\b/i.test(s)) return 'CAD';
  if (/\bA\$|AU\$|AUD\b/i.test(s)) return 'AUD';
  if (/\bRp|IDR\b/i.test(s)) return 'IDR';
  if (/\bCHF\b/i.test(s)) return 'CHF';
  if (/\bPLN\b|zł/i.test(s)) return 'PLN';
  if (/\bSEK\b/i.test(s)) return 'SEK';
  if (/\bNOK\b/i.test(s)) return 'NOK';
  if (/\bDKK\b/i.test(s)) return 'DKK';
  if (/\bJPY\b|¥/i.test(s)) return 'JPY';
  if (/\bUS\$|\bUSD\b|\$/.test(s)) return 'USD';
  return null;
}

function isoDate(v: unknown, fallbackIso?: string): string {
  if (typeof v === 'number' && Number.isFinite(v) && v > 0) {
    const ms = v > 1e12 ? v : v * 1000;
    const d = new Date(ms);
    if (!Number.isNaN(d.getTime())) return d.toISOString();
  }
  if (typeof v === 'string' && v.trim()) {
    const parsed = Date.parse(v);
    if (Number.isFinite(parsed)) return new Date(parsed).toISOString();
  }
  return fallbackIso || new Date().toISOString();
}

function unwrapMetricNum(v: unknown, fallback = 0): number {
  const direct = num(v, Number.NaN);
  if (Number.isFinite(direct)) return direct;
  const obj = asRecord(v);
  if (obj) {
    if (obj.total !== undefined) return num(obj.total, fallback);
    if (obj.value !== undefined) return num(obj.value, fallback);
    if (obj.count !== undefined) return num(obj.count, fallback);
    if (obj.current !== undefined) return num(obj.current, fallback);
  }
  return fallback;
}

function cleanValidShopName(raw: unknown): string | null {
  const s = str(raw);
  if (!s || s.length < 2 || s.length > 140) return null;
  const lower = s.toLowerCase();
  if (lower === 'my etsy shop' || lower === 'me' || lower === 'shop' || lower === 'shops') {
    return null;
  }
  return s;
}

function extractRecordsFromContainer(val: unknown): Record<string, unknown>[] {
  if (Array.isArray(val)) {
    return val.map(asRecord).filter((r): r is Record<string, unknown> => Boolean(r));
  }
  const obj = asRecord(val);
  if (!obj) return [];
  // Handle Etsy ID-keyed object maps like { "3456789012": { receipt_id: ... } }
  const entries = Object.entries(obj);
  if (entries.length === 0) return [];
  const numericOrIdValues = entries
    .filter(([k, v]) => /^\d{4,16}$/.test(k) && Boolean(asRecord(v)))
    .map(([, v]) => v as Record<string, unknown>);
  if (numericOrIdValues.length >= Math.max(1, Math.floor(entries.length * 0.5))) {
    return numericOrIdValues;
  }
  return [];
}

function extractArrayCandidates(
  payload: unknown,
  keys: string[],
  depth = 0
): Record<string, unknown>[] {
  if (depth > 5 || !payload) return [];
  if (Array.isArray(payload)) {
    return payload.map(asRecord).filter((r): r is Record<string, unknown> => Boolean(r));
  }
  const root = asRecord(payload);
  if (!root) return [];

  for (const k of keys) {
    if (root[k] === undefined || root[k] === null) continue;
    const direct = extractRecordsFromContainer(root[k]);
    if (direct.length > 0) return direct;
  }

  // Recurse into common Etsy AJAX wrapper keys (output, data, payload, response, body, etc.)
  const wrapperKeys = [
    'output',
    'data',
    'response',
    'payload',
    'body',
    'result',
    'results',
    'seller_orders',
    'orders',
    'receipts',
    'listings',
    ...keys,
  ];
  const seen = new Set<string>();
  for (const wk of wrapperKeys) {
    if (seen.has(wk)) continue;
    seen.add(wk);
    const child = asRecord(root[wk]);
    if (!child) continue;
    const found = extractArrayCandidates(child, keys, depth + 1);
    if (found.length > 0) return found;
  }

  // Last-resort shallow scan of other nested objects on depth <= 2
  if (depth <= 2) {
    for (const val of Object.values(root)) {
      if (val && typeof val === 'object' && !Array.isArray(val)) {
        const found = extractArrayCandidates(val, keys, depth + 1);
        if (found.length > 0) return found;
      }
    }
  }
  return [];
}

function scanDeepShopMeta(
  node: unknown,
  acc: {
    etsyShopId: number | null;
    shopName: string | null;
    currencyCode: string | null;
    iconUrl: string | null;
    transactionSoldCount: number | null;
    listingActiveCount: number | null;
    reviewCount: number | null;
    reviewAverage: number | null;
  },
  depth = 0
): void {
  if (depth > 4 || !node || typeof node !== 'object') return;
  if (Array.isArray(node)) {
    for (const item of node.slice(0, 5)) {
      scanDeepShopMeta(item, acc, depth + 1);
    }
    return;
  }
  const rec = node as Record<string, unknown>;
  if (!acc.etsyShopId) {
    const sid = Math.trunc(
      num(rec.shop_id ?? rec.etsy_shop_id ?? rec.shopId ?? rec.seller_shop_id ?? rec.user_shop_id, 0)
    );
    if (sid > 1000) acc.etsyShopId = sid;
  }
  if (!acc.shopName) {
    const sname =
      cleanValidShopName(rec.shop_name) ||
      cleanValidShopName(rec.shopName) ||
      cleanValidShopName(rec.seller_shop_name) ||
      cleanValidShopName(rec.user_shop_name);
    if (sname) acc.shopName = sname;
  }
  if (!acc.currencyCode) {
    const curr = str(rec.currency_code ?? rec.shop_currency);
    if (/^[A-Z]{3}$/i.test(curr)) acc.currencyCode = curr.toUpperCase();
  }
  if (!acc.iconUrl) {
    const icon = str(rec.icon_url ?? rec.icon_url_fullxfull ?? rec.shop_icon_url);
    if (icon.startsWith('http')) acc.iconUrl = icon;
  }
  if (!acc.transactionSoldCount) {
    const sold = Math.trunc(num(rec.transaction_sold_count ?? rec.num_sales ?? rec.sales_count, 0));
    if (sold > 0) acc.transactionSoldCount = sold;
  }
  if (!acc.listingActiveCount) {
    const active = Math.trunc(
      num(rec.listing_active_count ?? rec.active_listing_count ?? rec.num_active_listings, 0)
    );
    if (active > 0) acc.listingActiveCount = active;
  }
  if (acc.reviewCount === null) {
    const rc = Math.trunc(num(rec.review_count ?? rec.num_reviews, -1));
    if (rc >= 0) acc.reviewCount = rc;
  }
  if (!acc.reviewAverage) {
    const ra = num(rec.review_average ?? rec.average_rating, 0);
    if (ra > 0 && ra <= 5) acc.reviewAverage = Math.round(ra * 100) / 100;
  }

  for (const key of ['shop', 'shop_info', 'shop_data', 'current_shop', 'output', 'data', 'summary']) {
    if (rec[key] && typeof rec[key] === 'object') {
      scanDeepShopMeta(rec[key], acc, depth + 1);
    }
  }
}

function inferShopMetaFromPayload(
  payload: unknown,
  hint?: ExtensionShopMeta,
  sourceUrl?: string
): ExtensionShopMeta & { etsyShopId: number | null; shopName: string; currencyCode: string | null } {
  const hintCurrency = detectCurrencyCode(hint?.currencyCode);
  const acc = {
    etsyShopId: hint?.etsyShopId && hint.etsyShopId > 1000 ? Math.trunc(hint.etsyShopId) : null,
    shopName: cleanValidShopName(hint?.shopName),
    currencyCode: hintCurrency,
    iconUrl: hint?.iconUrl || null,
    transactionSoldCount:
      typeof hint?.transactionSoldCount === 'number' && hint.transactionSoldCount > 0
        ? Math.trunc(hint.transactionSoldCount)
        : null,
    listingActiveCount:
      typeof hint?.listingActiveCount === 'number' && hint.listingActiveCount > 0
        ? Math.trunc(hint.listingActiveCount)
        : null,
    reviewCount:
      typeof hint?.reviewCount === 'number' && hint.reviewCount >= 0
        ? Math.trunc(hint.reviewCount)
        : null,
    reviewAverage:
      typeof hint?.reviewAverage === 'number' && hint.reviewAverage > 0
        ? Math.round(hint.reviewAverage * 100) / 100
        : null,
  };

  if (sourceUrl) {
    if (!acc.etsyShopId) {
      const idM = sourceUrl.match(/\/api\/v3\/ajax\/(?:bespoke\/)?shop\/(\d{4,12})\b/i);
      if (idM && idM[1]) acc.etsyShopId = Math.trunc(Number(idM[1]));
    }
    if (!acc.shopName) {
      const yourM = sourceUrl.match(/\/your\/shops\/([A-Za-z0-9_-]{2,80})(?:\/|\?|$)/i);
      const shopM = sourceUrl.match(/\/shop\/([A-Za-z0-9_-]{2,80})(?:\/|\?|$)/i);
      const candidate = yourM?.[1] || shopM?.[1];
      if (candidate) {
        const cleaned = cleanValidShopName(decodeURIComponent(candidate));
        if (cleaned) acc.shopName = cleaned;
      }
    }
  }

  scanDeepShopMeta(payload, acc, 0);

  return {
    etsyShopId: acc.etsyShopId,
    shopName: (acc.shopName || 'My Etsy Shop').slice(0, 140),
    currencyCode: acc.currencyCode ? acc.currencyCode.slice(0, 10).toUpperCase() : null,
    iconUrl: acc.iconUrl,
    shopUrl:
      hint?.shopUrl ||
      (acc.shopName ? `https://www.etsy.com/shop/${encodeURIComponent(acc.shopName)}` : null),
    transactionSoldCount: acc.transactionSoldCount,
    listingActiveCount: acc.listingActiveCount,
    reviewCount: acc.reviewCount,
    reviewAverage: acc.reviewAverage,
  };
}

export async function ensureExtensionShopConnection(
  userId: string,
  meta: ExtensionShopMeta
): Promise<{ connectionId: string | null; etsyShopId: number; shopName: string; currencyCode: string }> {
  const admin = createAdminClient();
  const nowIso = new Date().toISOString();

  // Check if user already has a connection (by etsy_shop_id, shop_name, or latest)
  let existing: {
    id: string;
    etsy_shop_id: number;
    shop_name: string;
    currency_code?: string | null;
    connection_source?: string | null;
    user_store_id?: string | null;
  } | null = null;

  if (meta.etsyShopId && meta.etsyShopId > 0) {
    const { data } = await admin
      .from('etsy_connections')
      .select('id, etsy_shop_id, shop_name, currency_code, user_store_id')
      .eq('user_id', userId)
      .eq('etsy_shop_id', meta.etsyShopId)
      .maybeSingle();
    if (data) existing = data;
  }

  if (!existing && meta.shopName && meta.shopName !== 'My Etsy Shop') {
    const { data } = await admin
      .from('etsy_connections')
      .select('id, etsy_shop_id, shop_name, currency_code, user_store_id')
      .eq('user_id', userId)
      .ilike('shop_name', meta.shopName)
      .limit(1)
      .maybeSingle();
    if (data) existing = data;
  }

  if (!existing) {
    const { data } = await admin
      .from('etsy_connections')
      .select('id, etsy_shop_id, shop_name, currency_code, user_store_id')
      .eq('user_id', userId)
      .order('updated_at', { ascending: false })
      .limit(1)
      .maybeSingle();
    if (data) existing = data;
  }

  // Compute deterministic numeric shop ID fallback if Etsy didn't expose numeric shop_id yet
  let resolvedShopId =
    meta.etsyShopId && meta.etsyShopId > 0
      ? Math.trunc(meta.etsyShopId)
      : existing?.etsy_shop_id || 0;

  const resolvedShopName =
    (meta.shopName && meta.shopName !== 'My Etsy Shop'
      ? meta.shopName
      : existing?.shop_name || meta.shopName || 'My Etsy Shop'
    ).slice(0, 140);

  if (!resolvedShopId) {
    // Deterministic positive integer derived from userId + shopName
    let hash = 0;
    const seed = `${userId}:${resolvedShopName.toLowerCase()}`;
    for (let i = 0; i < seed.length; i++) {
      hash = (hash * 31 + seed.charCodeAt(i)) % 900_000_000;
    }
    resolvedShopId = 100_000_000 + Math.abs(hash);
  }

  const shopUrl =
    meta.shopUrl ||
    (resolvedShopName && resolvedShopName !== 'My Etsy Shop'
      ? `https://www.etsy.com/shop/${encodeURIComponent(resolvedShopName)}`
      : null);

  if (existing) {
    const updatePayload: Record<string, unknown> = {
      shop_name: resolvedShopName,
      etsy_connection_status: 'CONNECTED',
      last_synced_at: nowIso,
      updated_at: nowIso,
    };
    if (shopUrl) updatePayload.shop_url = shopUrl;
    if (meta.iconUrl) updatePayload.icon_url = meta.iconUrl;
    const validMetaCurrency = detectCurrencyCode(meta.currencyCode);
    if (validMetaCurrency) updatePayload.currency_code = validMetaCurrency;
    if (typeof meta.transactionSoldCount === 'number' && meta.transactionSoldCount > 0) {
      updatePayload.transaction_sold_count = Math.trunc(meta.transactionSoldCount);
    }
    if (typeof meta.reviewCount === 'number' && meta.reviewCount >= 0) {
      updatePayload.review_count = Math.trunc(meta.reviewCount);
    }
    if (typeof meta.reviewAverage === 'number' && meta.reviewAverage > 0) {
      updatePayload.review_average = Math.round(meta.reviewAverage * 100) / 100;
    }
    if (typeof meta.listingActiveCount === 'number' && meta.listingActiveCount >= 0) {
      updatePayload.listing_active_count = Math.trunc(meta.listingActiveCount);
    }

    if (existing.shop_name === 'My Etsy Shop' && meta.etsyShopId && meta.etsyShopId > 1000 && existing.etsy_shop_id !== meta.etsyShopId) {
      updatePayload.etsy_shop_id = Math.trunc(meta.etsyShopId);
    }

    // Try with v3 columns first; gracefully fallback if 0028 not run yet
    const { error: upErr } = await admin
      .from('etsy_connections')
      .update({
        ...updatePayload,
        last_extension_sync_at: nowIso,
      })
      .eq('id', existing.id);

    if (upErr) {
      await admin.from('etsy_connections').update(updatePayload).eq('id', existing.id);
    }

    // Sync user_stores row if we just learned the real shop name
    if (resolvedShopName && resolvedShopName !== 'My Etsy Shop') {
      try {
        if (existing.user_store_id) {
          await admin
            .from('user_stores')
            .update({ store_name: resolvedShopName, ...(shopUrl ? { etsy_url: shopUrl } : {}) })
            .eq('id', existing.user_store_id);
        } else {
          const { data: existingStore } = await admin
            .from('user_stores')
            .select('id')
            .eq('user_id', userId)
            .limit(1)
            .maybeSingle();
          if (!existingStore) {
            const { data: createdStore } = await admin
              .from('user_stores')
              .insert({
                user_id: userId,
                store_name: resolvedShopName,
                etsy_url: shopUrl,
                is_primary: true,
              })
              .select('id')
              .maybeSingle();
            if (createdStore?.id) {
              await admin
                .from('etsy_connections')
                .update({ user_store_id: createdStore.id })
                .eq('id', existing.id);
            }
          }
        }
      } catch {
        // Non-blocking
      }
    }

    return {
      connectionId: existing.id,
      etsyShopId: (updatePayload.etsy_shop_id as number) || existing.etsy_shop_id,
      shopName: resolvedShopName,
      currencyCode: validMetaCurrency || detectCurrencyCode(existing.currency_code) || 'USD',
    };
  }

  // Ensure a linked user_stores row exists so leaderboard & dashboard stay synced
  let userStoreId: string | null = null;
  try {
    const { data: existingStore } = await admin
      .from('user_stores')
      .select('id')
      .eq('user_id', userId)
      .order('created_at', { ascending: false })
      .limit(1)
      .maybeSingle();

    if (existingStore?.id) {
      userStoreId = existingStore.id;
    } else if (resolvedShopName && resolvedShopName !== 'My Etsy Shop') {
      const { data: createdStore } = await admin
        .from('user_stores')
        .insert({
          user_id: userId,
          store_name: resolvedShopName,
          etsy_url: shopUrl,
          is_primary: true,
        })
        .select('id')
        .maybeSingle();
      userStoreId = createdStore?.id || null;
    }
  } catch {
    userStoreId = null;
  }

  const baseInsert = {
    user_id: userId,
    user_store_id: userStoreId,
    etsy_user_id: `ext_${userId.slice(0, 8)}`,
    etsy_shop_id: resolvedShopId,
    shop_name: resolvedShopName,
    shop_url: shopUrl,
    icon_url: meta.iconUrl || null,
    currency_code: (meta.currencyCode || 'USD').slice(0, 10).toUpperCase(),
    transaction_sold_count: Math.max(0, Math.trunc(meta.transactionSoldCount || 0)),
    review_count: Math.max(0, Math.trunc(meta.reviewCount || 0)),
    review_average: Math.max(0, Math.round((meta.reviewAverage || 0) * 100) / 100),
    listing_active_count: Math.max(0, Math.trunc(meta.listingActiveCount || 0)),
    etsy_connection_status: 'CONNECTED',
    last_synced_at: nowIso,
    updated_at: nowIso,
  };

  let insertedId: string | null = null;
  const { data: v3Inserted, error: v3Err } = await admin
    .from('etsy_connections')
    .upsert(
      {
        ...baseInsert,
        connection_source: 'extension',
        last_extension_sync_at: nowIso,
      },
      { onConflict: 'user_id,etsy_shop_id' }
    )
    .select('id')
    .maybeSingle();

  if (!v3Err && v3Inserted?.id) {
    insertedId = v3Inserted.id;
  } else {
    const { data: fallbackInserted } = await admin
      .from('etsy_connections')
      .upsert(baseInsert, { onConflict: 'user_id,etsy_shop_id' })
      .select('id')
      .maybeSingle();
    insertedId = fallbackInserted?.id || null;
  }

  return {
    connectionId: insertedId,
    etsyShopId: resolvedShopId,
    shopName: resolvedShopName,
    currencyCode: baseInsert.currency_code,
  };
}

async function ingestOrders(
  userId: string,
  connectionId: string | null,
  etsyShopId: number,
  rawPayload: unknown,
  shopCurrency?: string | null
): Promise<{ orders: number; transactions: number }> {
  const admin = createAdminClient();
  const candidates = extractArrayCandidates(rawPayload, [
    'orders',
    'receipts',
    'orders_by_id',
    'receipts_by_id',
    'receipt_list',
    'seller_orders',
    'buyer_receipts',
    'search_results',
    'results',
    'items',
    'sold_orders',
  ]);
  if (!candidates.length || !connectionId) return { orders: 0, transactions: 0 };

  const fallbackCurrency = detectCurrencyCode(shopCurrency) || 'USD';
  const nowIso = new Date().toISOString();

  // Preload existing receipts for these IDs so sparse stubs never wipe rich order data
  const incomingIds = candidates
    .slice(0, 120)
    .map((r) => Math.trunc(num(r.receipt_id ?? r.order_id ?? r.receiptId ?? r.id, 0)))
    .filter((id) => id > 0);

  const existingMap = new Map<
    number,
    {
      grandtotal_amount: number;
      currency: string;
      buyer_name: string | null;
      buyer_country_iso: string | null;
      items_json: unknown[];
    }
  >();

  if (incomingIds.length > 0) {
    const { data: existingRows } = await admin
      .from('etsy_receipts')
      .select('etsy_receipt_id, grandtotal_amount, currency, buyer_name, buyer_country_iso, items_json')
      .eq('etsy_connection_id', connectionId)
      .in('etsy_receipt_id', incomingIds);
    if (Array.isArray(existingRows)) {
      for (const ex of existingRows) {
        existingMap.set(Number(ex.etsy_receipt_id), {
          grandtotal_amount: num(ex.grandtotal_amount, 0),
          currency: str(ex.currency) || fallbackCurrency,
          buyer_name: (ex as Record<string, unknown>).buyer_name
            ? str((ex as Record<string, unknown>).buyer_name)
            : null,
          buyer_country_iso: ex.buyer_country_iso ? str(ex.buyer_country_iso) : null,
          items_json: Array.isArray(ex.items_json) ? ex.items_json : [],
        });
      }
    }
  }

  const receiptRows: Record<string, unknown>[] = [];
  const txRows: Record<string, unknown>[] = [];
  const cpanelReceipts: Record<string, unknown>[] = [];
  const cpanelTransactions: Record<string, unknown>[] = [];

  let totalWindowRevenueUsd = 0;

  for (const r of candidates.slice(0, 120)) {
    const receiptId = Math.trunc(num(r.receipt_id ?? r.order_id ?? r.receiptId ?? r.id, 0));
    if (!receiptId || receiptId <= 0) continue;

    const buyerObj =
      asRecord(r.buyer) || asRecord(r.buyer_user) || asRecord(r.buyer_info) || asRecord(r.customer);
    const shipObj =
      asRecord(r.shipping_address) ||
      asRecord(r.shipping) ||
      asRecord(r.address) ||
      asRecord(r.destination);
    const paymentObj = asRecord(r.payment) || asRecord(r.payment_info);
    const totalsObj = asRecord(r.totals) || asRecord(r.order_totals) || asRecord(r.money);

    let grandTotal = num(
      r.grandtotal ??
        r.grandtotal_amount ??
        r.total_price ??
        r.total_cost ??
        r.total ??
        r.amount ??
        r.formatted_total ??
        totalsObj?.grandtotal ??
        totalsObj?.total ??
        paymentObj?.amount_gross ??
        paymentObj?.total,
      0
    );
    const subtotal = num(
      r.subtotal ?? r.subtotal_amount ?? totalsObj?.subtotal ?? paymentObj?.subtotal,
      grandTotal
    );
    const shippingCost = num(
      r.total_shipping_cost ??
        r.shipping_cost ??
        totalsObj?.shipping ??
        totalsObj?.total_shipping_cost ??
        shipObj?.cost,
      0
    );
    const taxCost = num(
      r.total_tax_cost ?? r.tax_cost ?? totalsObj?.tax ?? totalsObj?.total_tax_cost,
      0
    );
    const discount = num(
      r.discount_amt ?? r.discount_amount ?? totalsObj?.discount ?? totalsObj?.discount_amt,
      0
    );

    const currency =
      detectCurrencyCode(r.currency_code) ||
      detectCurrencyCode(asRecord(r.grandtotal)?.currency_code) ||
      detectCurrencyCode(asRecord(r.total_cost)?.currency_code) ||
      detectCurrencyCode(asRecord(r.total_price)?.currency_code) ||
      detectCurrencyCode(totalsObj?.currency_code) ||
      detectCurrencyCode(paymentObj?.currency) ||
      detectCurrencyCode(r.currency) ||
      detectCurrencyCode(r.formatted_total ?? r.total_formatted) ||
      fallbackCurrency;

    const isPaid =
      r.is_paid !== undefined
        ? Boolean(r.is_paid)
        : r.was_paid !== undefined
          ? Boolean(r.was_paid)
          : true;
    const isShipped = Boolean(
      r.is_shipped ??
        r.was_shipped ??
        r.shipped ??
        r.is_completed ??
        (str(r.status).toLowerCase().includes('shipped') ||
          str(r.status).toLowerCase().includes('complete'))
    );
    const status =
      str(r.status ?? r.order_status ?? r.fulfillment_status).toUpperCase() ||
      (isShipped ? 'COMPLETED' : isPaid ? 'PAID' : 'OPEN');
    const createdAt = isoDate(
      r.create_timestamp ??
        r.created_timestamp ??
        r.creation_tsz ??
        r.order_date ??
        r.created_at ??
        r.date_str,
      nowIso
    );

    const rawTxs = asArray(
      r.transactions ?? r.order_items ?? r.items ?? r.line_items ?? r.listings ?? r.products
    )
      .map(asRecord)
      .filter((t): t is Record<string, unknown> => Boolean(t));

    const compactItems = rawTxs.map((tx) => {
      const listingObj = asRecord(tx.listing) || asRecord(tx.product);
      const imgObj = asRecord(tx.image) || asRecord(tx.listing_image) || asRecord(asArray(tx.images)[0]);
      const imageUrl =
        str(tx.image_url ?? tx.thumbnail_url ?? tx.listing_image_url) ||
        str(imgObj?.url_170x135 ?? imgObj?.url_570xN ?? imgObj?.url_fullxfull ?? imgObj?.url) ||
        str(listingObj?.image_url) ||
        null;

      const rawVars = asArray(
        tx.variations ?? tx.selected_variations ?? tx.product_data ?? tx.options
      );
      const normalizedVars: Array<{ formatted_name?: string; formatted_value?: string }> = [];
      for (const v of rawVars) {
        const vr = asRecord(v);
        if (vr) {
          const fname = str(vr.formatted_name ?? vr.name ?? vr.property_name);
          const fval = str(vr.formatted_value ?? vr.value ?? vr.formatted_values);
          if (fname || fval) {
            normalizedVars.push({
              formatted_name: fname || undefined,
              formatted_value: fval || undefined,
            });
          }
        } else if (typeof v === 'string' && v.trim()) {
          normalizedVars.push({ formatted_value: v.trim() });
        }
      }
      const personalization = str(tx.personalization ?? tx.buyer_personalization);
      if (personalization) {
        normalizedVars.push({ formatted_name: 'Personalization', formatted_value: personalization.slice(0, 240) });
      }

      const itemPrice = num(tx.price ?? tx.price_amount ?? tx.unit_price ?? tx.cost, 0);
      const qty = Math.max(1, Math.trunc(num(tx.quantity ?? tx.qty, 1)));
      const lid = Math.trunc(num(tx.listing_id ?? listingObj?.listing_id ?? listingObj?.id, 0)) || null;
      const title =
        str(tx.title ?? tx.listing_title ?? tx.name ?? listingObj?.title).slice(0, 240) ||
        (lid ? `Listing #${lid}` : 'Etsy Item');

      return {
        transaction_id: Math.trunc(num(tx.transaction_id ?? tx.id, 0)) || null,
        listing_id: lid,
        title,
        quantity: qty,
        price: itemPrice,
        image_url: imageUrl,
        variations: normalizedVars,
        sku: str(tx.sku ?? listingObj?.sku) || null,
        is_digital: Boolean(tx.is_digital ?? listingObj?.is_digital),
      };
    });

    // If grandTotal wasn't on the order root, sum item prices * quantity + shipping
    if (grandTotal <= 0 && compactItems.length > 0) {
      const itemsSum = compactItems.reduce((s, it) => s + num(it.price, 0) * Math.max(1, it.quantity), 0);
      if (itemsSum > 0) {
        grandTotal = Math.round((itemsSum + shippingCost + taxCost - discount) * 100) / 100;
      }
    }

    const buyerName =
      str(
        r.name ??
          r.buyer_name ??
          r.to_name ??
          shipObj?.name ??
          buyerObj?.display_name ??
          buyerObj?.real_name ??
          buyerObj?.name ??
          buyerObj?.login_name
      ).slice(0, 160) || null;
    const countryIso =
      str(
        r.country_iso ??
          r.buyer_country_iso ??
          shipObj?.country_iso ??
          shipObj?.country_code ??
          shipObj?.country
      ).slice(0, 12) || null;
    const city = str(r.city ?? shipObj?.city).slice(0, 120) || null;
    const state = str(r.state ?? shipObj?.state ?? shipObj?.region).slice(0, 120) || null;
    const buyerMsg =
      str(r.message_from_buyer ?? r.buyer_note ?? r.note_from_buyer ?? r.note).slice(0, 2000) || null;
    const giftMsg = str(r.gift_message ?? asRecord(r.gift_info)?.message).slice(0, 1000) || null;

    // Never wipe an already-detailed receipt with a sparse stub
    const prev = existingMap.get(receiptId);
    const isSparseIncoming = grandTotal <= 0 && compactItems.length === 0 && !buyerName;
    if (prev && isSparseIncoming && (prev.grandtotal_amount > 0 || prev.items_json.length > 0)) {
      continue;
    }

    const finalGrandTotal = grandTotal > 0 ? grandTotal : prev?.grandtotal_amount || 0;
    const finalItems = compactItems.length > 0 ? compactItems : prev?.items_json || [];
    const finalBuyerName = buyerName || prev?.buyer_name || null;
    const finalCountry = countryIso || prev?.buyer_country_iso || null;
    const finalCurrency =
      currency !== 'USD' || !prev?.currency ? currency : prev.currency;

    const receiptRow: Record<string, unknown> = {
      user_id: userId,
      etsy_connection_id: connectionId,
      etsy_shop_id: etsyShopId,
      etsy_receipt_id: receiptId,
      status: status.slice(0, 40),
      grandtotal_amount: finalGrandTotal,
      subtotal_amount: subtotal > 0 ? subtotal : finalGrandTotal,
      total_price_amount: finalGrandTotal,
      total_shipping_cost: shippingCost,
      total_tax_cost: taxCost,
      discount_amount: discount,
      currency: finalCurrency.slice(0, 10).toUpperCase(),
      is_paid: isPaid,
      is_shipped: isShipped,
      buyer_country_iso: finalCountry,
      buyer_name: finalBuyerName,
      city,
      state,
      message_from_buyer: buyerMsg,
      is_gift: Boolean(r.is_gift || giftMsg),
      gift_message: giftMsg,
      items_count: Math.max(
        1,
        finalItems.length || Math.trunc(num(r.items_count ?? r.quantity, 1))
      ),
      items_json: finalItems,
      transactions_json: finalItems,
      receipt_created_at: createdAt,
      last_synced_at: nowIso,
      raw_receipt_json: r,
    };

    if (isPaid) {
      totalWindowRevenueUsd += toUsdAmount(finalGrandTotal, finalCurrency);
    }
    receiptRows.push(receiptRow);
    cpanelReceipts.push(receiptRow);

    for (const tx of rawTxs) {
      const txId = Math.trunc(num(tx.transaction_id ?? tx.id, 0));
      if (!txId || txId <= 0) continue;
      const listingObj = asRecord(tx.listing) || asRecord(tx.product);
      const txRow: Record<string, unknown> = {
        user_id: userId,
        etsy_connection_id: connectionId,
        etsy_shop_id: etsyShopId,
        transaction_id: txId,
        receipt_id: receiptId,
        listing_id: Math.trunc(num(tx.listing_id ?? listingObj?.listing_id, 0)) || null,
        title: str(tx.title ?? tx.listing_title ?? listingObj?.title).slice(0, 400),
        sku: str(tx.sku ?? listingObj?.sku).slice(0, 120) || null,
        quantity: Math.max(1, Math.trunc(num(tx.quantity ?? tx.qty, 1))),
        price_amount: num(tx.price ?? tx.price_amount ?? tx.unit_price, 0),
        shipping_cost_amount: num(tx.shipping_cost, 0),
        currency: finalCurrency.slice(0, 10).toUpperCase(),
        is_digital: Boolean(tx.is_digital ?? listingObj?.is_digital),
        variations_json: asArray(tx.variations ?? tx.selected_variations),
        tx_created_at: isoDate(tx.created_timestamp ?? tx.create_timestamp, createdAt),
        raw_json: tx,
        synced_at: nowIso,
      };
      txRows.push(txRow);
      cpanelTransactions.push(txRow);
    }
  }

  if (receiptRows.length > 0) {
    const { error } = await admin
      .from('etsy_receipts')
      .upsert(receiptRows, { onConflict: 'etsy_connection_id,etsy_receipt_id' });
    if (error && !isMissingTableError(error.code, error.message)) {
      // Fallback with minimal 0016 columns if 0019 columns not present
      const minimalRows = receiptRows.map((row) => ({
        user_id: row.user_id,
        etsy_connection_id: row.etsy_connection_id,
        etsy_receipt_id: row.etsy_receipt_id,
        status: row.status,
        grandtotal_amount: row.grandtotal_amount,
        currency: row.currency,
        is_paid: row.is_paid,
        is_shipped: row.is_shipped,
        buyer_country_iso: row.buyer_country_iso,
        items_count: row.items_count,
        items_json: row.items_json,
        receipt_created_at: row.receipt_created_at,
        last_synced_at: row.last_synced_at,
      }));
      await admin
        .from('etsy_receipts')
        .upsert(minimalRows, { onConflict: 'etsy_connection_id,etsy_receipt_id' });
    }

    // Recompute total revenue in USD across stored receipts so KPIs stay accurate across currencies
    const { data: allReceipts } = await admin
      .from('etsy_receipts')
      .select('grandtotal_amount, currency, is_paid')
      .eq('etsy_connection_id', connectionId)
      .limit(500);
    const computedRevenueUsd = Array.isArray(allReceipts)
      ? allReceipts.reduce((sum, row) => {
          if (row.is_paid === false) return sum;
          return sum + toUsdAmount(num(row.grandtotal_amount, 0), str(row.currency) || fallbackCurrency);
        }, 0)
      : totalWindowRevenueUsd;
    const finalRevenueUsd = Math.max(totalWindowRevenueUsd, computedRevenueUsd);

    const connUpdates: Record<string, unknown> = {
      last_synced_at: nowIso,
    };
    if (finalRevenueUsd > 0) {
      connUpdates.total_synced_revenue_usd = Math.round(finalRevenueUsd * 100) / 100;
    }
    await admin.from('etsy_connections').update(connUpdates).eq('id', connectionId);

    void pushToCpanelIngest('receipts_full', cpanelReceipts);
  }

  if (txRows.length > 0) {
    const { error } = await admin
      .from('etsy_shop_transactions')
      .upsert(txRows, { onConflict: 'etsy_connection_id,transaction_id' });
    if (!error) {
      void pushToCpanelIngest('transactions_full', cpanelTransactions);
    }
  }

  return { orders: receiptRows.length, transactions: txRows.length };
}

async function ingestListings(
  userId: string,
  connectionId: string | null,
  etsyShopId: number,
  shopName: string,
  rawPayload: unknown
): Promise<number> {
  const admin = createAdminClient();
  const candidates = extractArrayCandidates(rawPayload, [
    'listings',
    'results',
    'items',
    'active_listings',
  ]);
  if (!candidates.length) return 0;

  const today = new Date().toISOString().slice(0, 10);
  const poolListings: EtsySearchListing[] = [];
  const snapshotRows: Record<string, unknown>[] = [];

  for (const item of candidates.slice(0, 120)) {
    const listingId = Math.trunc(num(item.listing_id ?? item.id, 0));
    if (!listingId || listingId <= 0) continue;

    const title = str(item.title).slice(0, 400);
    const price = num(item.price ?? item.price_amount, 0);
    const currency =
      str(item.currency_code) ||
      str(asRecord(item.price)?.currency_code) ||
      'USD';
    const views = Math.max(0, Math.trunc(num(item.views ?? item.total_views, 0)));
    const favs = Math.max(0, Math.trunc(num(item.num_favorers ?? item.favorites, 0)));
    const quantity = Math.max(0, Math.trunc(num(item.quantity, 0)));
    const state = str(item.state, 'active').toLowerCase();
    const isDigital = Boolean(item.is_digital || str(item.listing_type) === 'download');
    const tags = asArray(item.tags).map((t) => str(t)).filter(Boolean).slice(0, 13);
    const imageUrl =
      str(item.image_url) ||
      str(asRecord(asArray(item.images)[0])?.url_570xN) ||
      str(asRecord(asArray(item.images)[0])?.url_fullxfull) ||
      null;

    poolListings.push({
      listing_id: listingId,
      shop_id: etsyShopId,
      shop_name: shopName,
      title: title || `Listing #${listingId}`,
      description: str(item.description).slice(0, 6000),
      state,
      price,
      currency_code: currency.toUpperCase(),
      views,
      num_favorers: favs,
      quantity,
      listing_type: isDigital ? 'download' : 'physical',
      is_digital: isDigital,
      tags,
      materials: asArray(item.materials).map((m) => str(m)).filter(Boolean),
      url: str(item.url) || `https://www.etsy.com/listing/${listingId}`,
      image_url: imageUrl,
      fav_rate: views > 0 ? Math.round((favs / views) * 1000) / 10 : 0,
    });

    snapshotRows.push({
      listing_id: listingId,
      shop_id: etsyShopId,
      user_id: userId,
      snapshot_date: today,
      state,
      price,
      currency_code: currency.toUpperCase(),
      views,
      num_favorers: favs,
      quantity,
      is_digital: isDigital,
      has_variations: Boolean(item.has_variations),
      has_video: Boolean(item.has_video),
      raw_listing_json: item,
    });
  }

  if (poolListings.length > 0) {
    await upsertListingsIntoPool(userId, poolListings);
  }

  if (snapshotRows.length > 0) {
    const { error } = await admin
      .from('etsy_listing_daily_snapshots')
      .upsert(snapshotRows, { onConflict: 'listing_id,snapshot_date' });
    if (!error) {
      void pushToCpanelIngest('listing_snapshots', snapshotRows);
    }
  }

  if (connectionId && poolListings.length > 0) {
    await admin
      .from('etsy_connections')
      .update({
        listing_active_count: poolListings.filter((l) => l.state === 'active').length || poolListings.length,
        last_synced_at: new Date().toISOString(),
      })
      .eq('id', connectionId);
  }

  return poolListings.length;
}

async function ingestStats(
  userId: string,
  connectionId: string | null,
  etsyShopId: number,
  shopName: string,
  rawPayload: unknown
): Promise<number> {
  const admin = createAdminClient();
  const root = asRecord(rawPayload);
  if (!root) return 0;

  const dataNode = asRecord(root.data) || asRecord(root.output) || root;
  const summary =
    asRecord(dataNode.summary) ||
    asRecord(dataNode.stats) ||
    asRecord(dataNode.totals) ||
    asRecord(dataNode.metrics) ||
    asRecord(dataNode.overview) ||
    asRecord(dataNode.current_period) ||
    asRecord(root.summary) ||
    asRecord(root.stats) ||
    asRecord(root.totals) ||
    dataNode;
  const views = Math.max(
    0,
    Math.trunc(unwrapMetricNum(summary.views ?? summary.total_views ?? summary.listing_views, 0))
  );
  const visits = Math.max(
    0,
    Math.trunc(unwrapMetricNum(summary.visits ?? summary.total_visits, 0))
  );
  const orders = Math.max(
    0,
    Math.trunc(unwrapMetricNum(summary.orders ?? summary.total_orders ?? summary.order_count, 0))
  );
  const revenue = Math.max(
    0,
    unwrapMetricNum(summary.revenue ?? summary.total_revenue ?? summary.gross_revenue ?? summary.sales, 0)
  );
  const convRate =
    unwrapMetricNum(summary.conversion_rate, 0) ||
    (visits > 0 ? Math.round((orders / visits) * 10000) / 100 : 0);
  const periodKey = str(root.period_key ?? root.date_range ?? dataNode.period_key ?? 'last_30_days').slice(0, 40);
  const currency =
    detectCurrencyCode(summary.currency ?? summary.currency_code ?? dataNode.currency_code) ||
    'USD';
  const today = new Date().toISOString().slice(0, 10);

  if (views === 0 && visits === 0 && orders === 0 && revenue === 0) {
    return 0;
  }

  const revenueUsd = toUsdAmount(revenue, currency);

  const { error } = await admin.from('etsy_shop_stats_snapshots').upsert(
    {
      user_id: userId,
      etsy_connection_id: connectionId,
      etsy_shop_id: etsyShopId,
      shop_name: shopName,
      snapshot_date: today,
      period_key: periodKey,
      views,
      visits,
      orders,
      revenue,
      conversion_rate: convRate,
      currency,
      traffic_sources_json: asRecord(root.traffic_sources) || {},
      top_search_terms_json: asArray(root.search_terms ?? root.top_search_terms).slice(0, 30),
      raw_json: root,
      captured_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    },
    { onConflict: 'user_id,etsy_shop_id,snapshot_date,period_key' }
  );

  // Also upsert today's daily shop snapshot so My Shop trends immediately update
  if (connectionId) {
    const snapRow = {
      etsy_connection_id: connectionId,
      etsy_shop_id: etsyShopId,
      user_id: userId,
      snapshot_date: today,
      currency_code: currency,
      receipts_count_window: orders,
      gross_revenue_usd: revenueUsd,
      raw_shop_json: root,
      updated_at: new Date().toISOString(),
    };
    const { error: snapErr } = await admin
      .from('etsy_shop_daily_snapshots')
      .upsert(snapRow, { onConflict: 'etsy_connection_id,snapshot_date' });
    if (!snapErr) {
      void pushToCpanelIngest('shop_snapshot', snapRow);
    }
    if (revenueUsd > 0) {
      const { data: currConn } = await admin
        .from('etsy_connections')
        .select('total_synced_revenue_usd')
        .eq('id', connectionId)
        .maybeSingle();
      if (!currConn || Number(currConn.total_synced_revenue_usd || 0) === 0) {
        await admin
          .from('etsy_connections')
          .update({ total_synced_revenue_usd: Math.round(revenueUsd * 100) / 100 })
          .eq('id', connectionId);
      }
    }
  }

  if (error && isMissingTableError(error.code, error.message)) {
    return 1;
  }

  return error ? 0 : 1;
}

async function ingestFinances(
  userId: string,
  connectionId: string | null,
  etsyShopId: number,
  rawPayload: unknown
): Promise<number> {
  if (!connectionId) return 0;
  const admin = createAdminClient();
  const candidates = extractArrayCandidates(rawPayload, [
    'entries',
    'ledger_entries',
    'results',
    'items',
    'activities',
  ]);
  if (!candidates.length) return 0;

  const nowIso = new Date().toISOString();
  const rows: Record<string, unknown>[] = [];
  for (const e of candidates.slice(0, 100)) {
    const entryId = Math.trunc(num(e.entry_id ?? e.id, 0));
    if (!entryId || entryId <= 0) continue;
    rows.push({
      user_id: userId,
      etsy_connection_id: connectionId,
      etsy_shop_id: etsyShopId,
      entry_id: entryId,
      ledger_id: Math.trunc(num(e.ledger_id, 0)) || null,
      ledger_type: str(e.ledger_type ?? e.type).slice(0, 60) || null,
      reference_type: str(e.reference_type).slice(0, 60) || null,
      reference_id: str(e.reference_id).slice(0, 80) || null,
      description: str(e.description ?? e.title).slice(0, 400) || null,
      amount: num(e.amount, 0),
      balance: num(e.balance, 0),
      currency: str(e.currency ?? e.currency_code ?? 'USD').slice(0, 10).toUpperCase(),
      entry_created_at: isoDate(e.create_date ?? e.created_timestamp, nowIso),
      raw_json: e,
      synced_at: nowIso,
    });
  }

  if (rows.length > 0) {
    const { error } = await admin
      .from('etsy_shop_ledger_entries')
      .upsert(rows, { onConflict: 'etsy_connection_id,entry_id' });
    if (!error) {
      void pushToCpanelIngest('ledger_full', rows);
    }
  }
  return rows.length;
}

async function ingestReviews(
  userId: string,
  connectionId: string | null,
  etsyShopId: number,
  rawPayload: unknown
): Promise<number> {
  if (!connectionId) return 0;
  const admin = createAdminClient();
  const candidates = extractArrayCandidates(rawPayload, ['reviews', 'results', 'items', 'feedback']);
  if (!candidates.length) return 0;

  const nowIso = new Date().toISOString();
  const rows: Record<string, unknown>[] = [];
  for (const r of candidates.slice(0, 100)) {
    const txId = Math.trunc(num(r.transaction_id ?? r.id, 0));
    const listingId = Math.trunc(num(r.listing_id, 0));
    const rating = Math.max(1, Math.min(5, Math.trunc(num(r.rating, 5))));
    const createdAt = isoDate(r.create_timestamp ?? r.created_timestamp, nowIso);
    const reviewKey =
      str(r.review_key) ||
      (txId > 0 ? `tx_${txId}` : `ext_${etsyShopId}_${listingId}_${createdAt.slice(0, 10)}_${rating}`);

    rows.push({
      user_id: userId,
      etsy_connection_id: connectionId,
      etsy_shop_id: etsyShopId,
      review_key: reviewKey.slice(0, 120),
      listing_id: listingId > 0 ? listingId : null,
      transaction_id: txId > 0 ? txId : null,
      rating,
      review_text: str(r.review ?? r.review_text ?? r.message).slice(0, 3000) || null,
      language: str(r.language).slice(0, 16) || null,
      image_url_fullxfull: str(r.image_url_fullxfull).slice(0, 500) || null,
      review_created_at: createdAt,
      raw_json: r,
      synced_at: nowIso,
    });
  }

  if (rows.length > 0) {
    const { error } = await admin
      .from('etsy_shop_reviews')
      .upsert(rows, { onConflict: 'etsy_connection_id,review_key' });
    if (!error) {
      void pushToCpanelIngest('reviews', rows);
    }
  }
  return rows.length;
}

async function ingestMessages(
  userId: string,
  connectionId: string | null,
  etsyShopId: number,
  rawPayload: unknown
): Promise<number> {
  const admin = createAdminClient();
  const candidates = extractArrayCandidates(rawPayload, [
    'conversations',
    'threads',
    'messages',
    'results',
    'items',
  ]);
  if (!candidates.length) return 0;

  const nowIso = new Date().toISOString();
  const rows: Record<string, unknown>[] = [];
  for (const c of candidates.slice(0, 60)) {
    const convoId = str(c.conversation_id ?? c.thread_id ?? c.id);
    if (!convoId) continue;
    const otherUser = asRecord(c.other_user) || asRecord(c.buyer) || {};
    const lastMsg = asRecord(c.last_message) || {};
    const snippet = str(
      lastMsg.message ?? lastMsg.body ?? c.last_message_snippet ?? c.snippet ?? c.message
    ).slice(0, 600);

    rows.push({
      user_id: userId,
      etsy_connection_id: connectionId,
      etsy_shop_id: etsyShopId,
      conversation_id: convoId.slice(0, 120),
      buyer_name: str(c.buyer_name ?? otherUser.display_name ?? otherUser.name).slice(0, 140) || null,
      buyer_username: str(c.buyer_username ?? otherUser.login_name).slice(0, 120) || null,
      linked_receipt_id: Math.trunc(num(c.receipt_id ?? c.order_id, 0)) || null,
      linked_listing_id: Math.trunc(num(c.listing_id, 0)) || null,
      last_message_snippet: snippet || null,
      last_message_from:
        c.last_message_from === 'seller' || c.is_from_seller ? 'seller' : 'buyer',
      unread_count: Math.max(0, Math.trunc(num(c.unread_count ?? (c.is_unread ? 1 : 0), 0))),
      status: 'open',
      last_message_at: isoDate(
        lastMsg.create_date ?? c.last_message_date ?? c.updated_at,
        nowIso
      ),
      raw_json: c,
      updated_at: nowIso,
    });
  }

  if (rows.length > 0) {
    const { error } = await admin
      .from('etsy_messages_cache')
      .upsert(rows, { onConflict: 'user_id,conversation_id' });
    if (error && isMissingTableError(error.code, error.message)) {
      return rows.length;
    }
  }
  return rows.length;
}

async function ingestAds(
  userId: string,
  shopName: string,
  rawPayload: unknown
): Promise<number> {
  const admin = createAdminClient();
  const root = asRecord(rawPayload);
  if (!root) return 0;

  const summary = asRecord(root.summary) || asRecord(root.stats) || root;
  const spend = Math.max(0, num(summary.spend ?? summary.ad_spend ?? summary.cost, 0));
  const clicks = Math.max(0, Math.trunc(num(summary.clicks, 0)));
  const views = Math.max(0, Math.trunc(num(summary.views ?? summary.impressions, 0)));
  const orders = Math.max(0, Math.trunc(num(summary.orders ?? summary.orders_from_ads, 0)));
  const revenue = Math.max(0, num(summary.revenue ?? summary.revenue_from_ads, 0));
  const roas = spend > 0 ? Math.round((revenue / spend) * 100) / 100 : num(summary.roas, 0);
  const currency = str(summary.currency ?? 'USD').slice(0, 10).toUpperCase();
  const today = new Date().toISOString().slice(0, 10);

  if (spend === 0 && clicks === 0 && views === 0 && revenue === 0) return 0;

  const { error } = await admin.from('etsy_ads_snapshots').upsert(
    {
      user_id: userId,
      shop_name: shopName.slice(0, 140),
      snapshot_date: today,
      spend,
      clicks,
      views,
      orders_from_ads: orders,
      revenue_from_ads: revenue,
      roas,
      currency,
      source: 'extension_passive',
      raw_json: root,
      captured_at: new Date().toISOString(),
    },
    { onConflict: 'user_id,shop_name,snapshot_date' }
  );

  if (!error) {
    void pushToCpanelIngest('extension_scrape', {
      type: 'ads_passive',
      user_id: userId,
      shop_name: shopName,
      spend,
      clicks,
      views,
      orders,
      revenue,
      roas,
      currency,
    });
  }

  return error && !isMissingTableError(error.code, error.message) ? 0 : 1;
}

async function ingestShopOverview(
  userId: string,
  connectionId: string | null,
  etsyShopId: number,
  shopName: string,
  meta: ExtensionShopMeta,
  rawPayload: unknown
): Promise<{ listings: number; stats: number }> {
  const admin = createAdminClient();
  const today = new Date().toISOString().slice(0, 10);
  let statsCount = 0;

  if (connectionId && (meta.transactionSoldCount || meta.listingActiveCount || meta.reviewCount)) {
    const snapRow = {
      etsy_connection_id: connectionId,
      etsy_shop_id: etsyShopId,
      user_id: userId,
      snapshot_date: today,
      currency_code: (meta.currencyCode || 'USD').slice(0, 10).toUpperCase(),
      transaction_sold_count: Math.max(0, Math.trunc(meta.transactionSoldCount || 0)),
      listing_active_count: Math.max(0, Math.trunc(meta.listingActiveCount || 0)),
      review_count: Math.max(0, Math.trunc(meta.reviewCount || 0)),
      review_average: Math.max(0, Math.round((meta.reviewAverage || 0) * 100) / 100),
      raw_shop_json: asRecord(rawPayload) || {},
      updated_at: new Date().toISOString(),
    };
    const { error: snapErr } = await admin
      .from('etsy_shop_daily_snapshots')
      .upsert(snapRow, { onConflict: 'etsy_connection_id,snapshot_date' });
    if (!snapErr) {
      statsCount = 1;
      void pushToCpanelIngest('shop_snapshot', snapRow);
    }
  }

  let listingsCount = 0;
  const root = asRecord(rawPayload);
  if (root && Array.isArray(root.listings) && root.listings.length > 0) {
    listingsCount = await ingestListings(userId, connectionId, etsyShopId, shopName, root);
  }
  if (root && root.stats && typeof root.stats === 'object') {
    statsCount += await ingestStats(userId, connectionId, etsyShopId, shopName, root.stats);
  }

  return { listings: listingsCount, stats: statsCount };
}

export async function processExtensionCapture(params: {
  userId: string;
  category: ExtensionCaptureCategory;
  payload: unknown;
  shopMeta?: ExtensionShopMeta;
  sourceUrl?: string;
}): Promise<ExtensionSyncSummary> {
  const inferred = inferShopMetaFromPayload(params.payload, params.shopMeta, params.sourceUrl);
  const conn = await ensureExtensionShopConnection(params.userId, {
    ...params.shopMeta,
    ...inferred,
    etsyShopId: inferred.etsyShopId ?? params.shopMeta?.etsyShopId,
    shopName:
      inferred.shopName && inferred.shopName !== 'My Etsy Shop'
        ? inferred.shopName
        : params.shopMeta?.shopName || inferred.shopName,
    currencyCode: inferred.currencyCode || params.shopMeta?.currencyCode,
  });

  const counts = {
    orders: 0,
    transactions: 0,
    listings: 0,
    stats: 0,
    finances: 0,
    reviews: 0,
    messages: 0,
    ads: 0,
  };

  if (params.category === 'shop_overview') {
    const res = await ingestShopOverview(
      params.userId,
      conn.connectionId,
      conn.etsyShopId,
      conn.shopName,
      inferred,
      params.payload
    );
    counts.listings = res.listings;
    counts.stats = res.stats;
  } else if (params.category === 'orders') {
    const res = await ingestOrders(
      params.userId,
      conn.connectionId,
      conn.etsyShopId,
      params.payload,
      conn.currencyCode
    );
    counts.orders = res.orders;
    counts.transactions = res.transactions;
  } else if (params.category === 'listings') {
    counts.listings = await ingestListings(
      params.userId,
      conn.connectionId,
      conn.etsyShopId,
      conn.shopName,
      params.payload
    );
  } else if (params.category === 'stats') {
    counts.stats = await ingestStats(
      params.userId,
      conn.connectionId,
      conn.etsyShopId,
      conn.shopName,
      params.payload
    );
  } else if (params.category === 'finances') {
    counts.finances = await ingestFinances(
      params.userId,
      conn.connectionId,
      conn.etsyShopId,
      params.payload
    );
  } else if (params.category === 'reviews') {
    counts.reviews = await ingestReviews(
      params.userId,
      conn.connectionId,
      conn.etsyShopId,
      params.payload
    );
  } else if (params.category === 'messages') {
    counts.messages = await ingestMessages(
      params.userId,
      conn.connectionId,
      conn.etsyShopId,
      params.payload
    );
  } else if (params.category === 'ads') {
    counts.ads = await ingestAds(params.userId, conn.shopName, params.payload);
  }

  return {
    connectionId: conn.connectionId,
    etsyShopId: conn.etsyShopId,
    shopName: conn.shopName,
    counts,
  };
}
