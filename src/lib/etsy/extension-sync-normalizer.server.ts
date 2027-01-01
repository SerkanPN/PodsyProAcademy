import { createAdminClient } from '@/lib/supabase/admin';
import { isMissingTableError } from '@/lib/etsy/server';
import { pushToCpanelIngest } from '@/lib/etsy/cpanel-sync.server';
import { upsertListingsIntoPool } from '@/lib/etsy/pool.server';
import type { EtsySearchListing } from '@/components/etsy/EtsyShellTypes';

export type ExtensionCaptureCategory =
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

function extractArrayCandidates(payload: unknown, keys: string[]): Record<string, unknown>[] {
  if (Array.isArray(payload)) {
    return payload.map(asRecord).filter((r): r is Record<string, unknown> => Boolean(r));
  }
  const root = asRecord(payload);
  if (!root) return [];

  for (const k of keys) {
    const direct = root[k];
    if (Array.isArray(direct) && direct.length > 0) {
      return direct.map(asRecord).filter((r): r is Record<string, unknown> => Boolean(r));
    }
    const nested = asRecord(direct);
    if (nested) {
      for (const nk of ['results', 'items', 'data', 'list', ...keys]) {
        if (Array.isArray(nested[nk]) && (nested[nk] as unknown[]).length > 0) {
          return (nested[nk] as unknown[])
            .map(asRecord)
            .filter((r): r is Record<string, unknown> => Boolean(r));
        }
      }
    }
  }
  return [];
}

function inferShopMetaFromPayload(
  payload: unknown,
  hint?: ExtensionShopMeta
): { etsyShopId: number | null; shopName: string; currencyCode: string } {
  const root = asRecord(payload) || {};
  const nestedShop = asRecord(root.shop) || asRecord(root.shop_info) || {};
  const shopIdCandidate =
    num(hint?.etsyShopId, 0) ||
    num(root.shop_id, 0) ||
    num(root.etsy_shop_id, 0) ||
    num(nestedShop.shop_id, 0);

  const shopNameCandidate =
    str(hint?.shopName) ||
    str(root.shop_name) ||
    str(nestedShop.shop_name) ||
    str(nestedShop.name) ||
    'My Etsy Shop';

  const currencyCode =
    str(hint?.currencyCode) ||
    str(root.currency_code) ||
    str(nestedShop.currency_code) ||
    'USD';

  return {
    etsyShopId: shopIdCandidate > 0 ? Math.trunc(shopIdCandidate) : null,
    shopName: shopNameCandidate.slice(0, 140),
    currencyCode: currencyCode.slice(0, 10).toUpperCase(),
  };
}

export async function ensureExtensionShopConnection(
  userId: string,
  meta: ExtensionShopMeta
): Promise<{ connectionId: string | null; etsyShopId: number; shopName: string }> {
  const admin = createAdminClient();
  const nowIso = new Date().toISOString();

  // Check if user already has a connection (by etsy_shop_id, shop_name, or latest)
  let existing: {
    id: string;
    etsy_shop_id: number;
    shop_name: string;
    connection_source?: string | null;
    user_store_id?: string | null;
  } | null = null;

  if (meta.etsyShopId && meta.etsyShopId > 0) {
    const { data } = await admin
      .from('etsy_connections')
      .select('id, etsy_shop_id, shop_name, user_store_id')
      .eq('user_id', userId)
      .eq('etsy_shop_id', meta.etsyShopId)
      .maybeSingle();
    if (data) existing = data;
  }

  if (!existing && meta.shopName && meta.shopName !== 'My Etsy Shop') {
    const { data } = await admin
      .from('etsy_connections')
      .select('id, etsy_shop_id, shop_name, user_store_id')
      .eq('user_id', userId)
      .ilike('shop_name', meta.shopName)
      .limit(1)
      .maybeSingle();
    if (data) existing = data;
  }

  if (!existing) {
    const { data } = await admin
      .from('etsy_connections')
      .select('id, etsy_shop_id, shop_name, user_store_id')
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
    if (meta.currencyCode) updatePayload.currency_code = meta.currencyCode;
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

    return {
      connectionId: existing.id,
      etsyShopId: existing.etsy_shop_id,
      shopName: resolvedShopName,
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
  };
}

async function ingestOrders(
  userId: string,
  connectionId: string | null,
  etsyShopId: number,
  rawPayload: unknown
): Promise<{ orders: number; transactions: number }> {
  const admin = createAdminClient();
  const candidates = extractArrayCandidates(rawPayload, [
    'orders',
    'receipts',
    'results',
    'items',
    'sold_orders',
  ]);
  if (!candidates.length || !connectionId) return { orders: 0, transactions: 0 };

  const nowIso = new Date().toISOString();
  const receiptRows: Record<string, unknown>[] = [];
  const txRows: Record<string, unknown>[] = [];
  const cpanelReceipts: Record<string, unknown>[] = [];
  const cpanelTransactions: Record<string, unknown>[] = [];

  let totalWindowRevenue = 0;

  for (const r of candidates.slice(0, 100)) {
    const receiptId = Math.trunc(num(r.receipt_id ?? r.order_id ?? r.id, 0));
    if (!receiptId || receiptId <= 0) continue;

    const grandTotal = num(
      r.grandtotal ?? r.grandtotal_amount ?? r.total_price ?? r.total ?? r.amount,
      0
    );
    const subtotal = num(r.subtotal ?? r.subtotal_amount, grandTotal);
    const shippingCost = num(r.total_shipping_cost ?? r.shipping_cost, 0);
    const taxCost = num(r.total_tax_cost ?? r.tax_cost, 0);
    const discount = num(r.discount_amt ?? r.discount_amount, 0);
    const currency =
      str(r.currency_code) ||
      str(asRecord(r.grandtotal)?.currency_code) ||
      str(r.currency) ||
      'USD';
    const isPaid = r.is_paid !== undefined ? Boolean(r.is_paid) : true;
    const isShipped = Boolean(r.is_shipped ?? r.was_shipped ?? r.shipped);
    const status =
      str(r.status).toUpperCase() ||
      (isShipped ? 'COMPLETED' : isPaid ? 'PAID' : 'OPEN');
    const createdAt = isoDate(
      r.create_timestamp ?? r.created_timestamp ?? r.creation_tsz ?? r.order_date,
      nowIso
    );

    const rawTxs = asArray(r.transactions ?? r.items ?? r.line_items)
      .map(asRecord)
      .filter((t): t is Record<string, unknown> => Boolean(t));

    const compactItems = rawTxs.map((tx) => ({
      transaction_id: Math.trunc(num(tx.transaction_id ?? tx.id, 0)) || null,
      listing_id: Math.trunc(num(tx.listing_id, 0)) || null,
      title: str(tx.title ?? tx.listing_title).slice(0, 240),
      quantity: Math.max(1, Math.trunc(num(tx.quantity, 1))),
      price: num(tx.price ?? tx.price_amount, 0),
      variations: asArray(tx.variations ?? tx.selected_variations),
      sku: str(tx.sku) || null,
      is_digital: Boolean(tx.is_digital),
    }));

    const receiptRow: Record<string, unknown> = {
      user_id: userId,
      etsy_connection_id: connectionId,
      etsy_shop_id: etsyShopId,
      etsy_receipt_id: receiptId,
      status: status.slice(0, 40),
      grandtotal_amount: grandTotal,
      subtotal_amount: subtotal,
      total_price_amount: grandTotal,
      total_shipping_cost: shippingCost,
      total_tax_cost: taxCost,
      discount_amount: discount,
      currency: currency.slice(0, 10).toUpperCase(),
      is_paid: isPaid,
      is_shipped: isShipped,
      buyer_country_iso: str(r.country_iso ?? r.buyer_country_iso).slice(0, 12) || null,
      buyer_name: str(r.name ?? r.buyer_name).slice(0, 160) || null,
      city: str(r.city).slice(0, 120) || null,
      state: str(r.state).slice(0, 120) || null,
      message_from_buyer: str(r.message_from_buyer ?? r.buyer_note).slice(0, 2000) || null,
      is_gift: Boolean(r.is_gift),
      gift_message: str(r.gift_message).slice(0, 1000) || null,
      items_count: Math.max(1, compactItems.length || Math.trunc(num(r.items_count, 1))),
      items_json: compactItems,
      transactions_json: compactItems,
      receipt_created_at: createdAt,
      last_synced_at: nowIso,
      raw_receipt_json: r,
    };

    totalWindowRevenue += grandTotal;
    receiptRows.push(receiptRow);
    cpanelReceipts.push(receiptRow);

    for (const tx of rawTxs) {
      const txId = Math.trunc(num(tx.transaction_id ?? tx.id, 0));
      if (!txId || txId <= 0) continue;
      const txRow: Record<string, unknown> = {
        user_id: userId,
        etsy_connection_id: connectionId,
        etsy_shop_id: etsyShopId,
        transaction_id: txId,
        receipt_id: receiptId,
        listing_id: Math.trunc(num(tx.listing_id, 0)) || null,
        title: str(tx.title ?? tx.listing_title).slice(0, 400),
        sku: str(tx.sku).slice(0, 120) || null,
        quantity: Math.max(1, Math.trunc(num(tx.quantity, 1))),
        price_amount: num(tx.price ?? tx.price_amount, 0),
        shipping_cost_amount: num(tx.shipping_cost, 0),
        currency: currency.slice(0, 10).toUpperCase(),
        is_digital: Boolean(tx.is_digital),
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

    if (totalWindowRevenue > 0) {
      await admin
        .from('etsy_connections')
        .update({
          total_synced_revenue_usd: Math.round(totalWindowRevenue * 100) / 100,
          last_synced_at: nowIso,
        })
        .eq('id', connectionId);
    }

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

  const summary = asRecord(root.summary) || asRecord(root.stats) || asRecord(root.totals) || root;
  const views = Math.max(0, Math.trunc(num(summary.views ?? summary.total_views, 0)));
  const visits = Math.max(0, Math.trunc(num(summary.visits ?? summary.total_visits, 0)));
  const orders = Math.max(0, Math.trunc(num(summary.orders ?? summary.total_orders, 0)));
  const revenue = Math.max(0, num(summary.revenue ?? summary.total_revenue ?? summary.gross_revenue, 0));
  const convRate =
    num(summary.conversion_rate, 0) ||
    (visits > 0 ? Math.round((orders / visits) * 10000) / 100 : 0);
  const periodKey = str(root.period_key ?? root.date_range ?? 'last_30_days').slice(0, 40);
  const currency = str(summary.currency ?? summary.currency_code ?? 'USD').slice(0, 10).toUpperCase();
  const today = new Date().toISOString().slice(0, 10);

  if (views === 0 && visits === 0 && orders === 0 && revenue === 0) {
    return 0;
  }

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
      gross_revenue_usd: revenue,
      raw_shop_json: root,
      updated_at: new Date().toISOString(),
    };
    const { error: snapErr } = await admin
      .from('etsy_shop_daily_snapshots')
      .upsert(snapRow, { onConflict: 'etsy_connection_id,snapshot_date' });
    if (!snapErr) {
      void pushToCpanelIngest('shop_snapshot', snapRow);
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

export async function processExtensionCapture(params: {
  userId: string;
  category: ExtensionCaptureCategory;
  payload: unknown;
  shopMeta?: ExtensionShopMeta;
  sourceUrl?: string;
}): Promise<ExtensionSyncSummary> {
  const inferred = inferShopMetaFromPayload(params.payload, params.shopMeta);
  const conn = await ensureExtensionShopConnection(params.userId, {
    ...params.shopMeta,
    etsyShopId: inferred.etsyShopId ?? params.shopMeta?.etsyShopId,
    shopName: inferred.shopName || params.shopMeta?.shopName,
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

  if (params.category === 'orders') {
    const res = await ingestOrders(params.userId, conn.connectionId, conn.etsyShopId, params.payload);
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
