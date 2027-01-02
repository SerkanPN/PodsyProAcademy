import crypto from 'node:crypto';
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
  | 'ads'
  | 'marketing';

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
    marketing: number;
    rawArchived: number;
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
    if (!cleaned || cleaned === '-' || cleaned === '.') return fallback;
    const parsed = Number(cleaned);
    if (Number.isFinite(parsed)) return parsed;
  }
  const obj = asRecord(v);
  if (obj) {
    // Standard Etsy v3 money object: { amount: 1999, divisor: 100, currency_code: "USD" }
    if (typeof obj.amount === 'number' && typeof obj.divisor === 'number' && obj.divisor > 0) {
      return Math.round((obj.amount / obj.divisor) * 100) / 100;
    }
    if (typeof obj.amount === 'number') {
      return Math.abs(obj.amount) > 10000 ? Math.round((obj.amount / 100) * 100) / 100 : obj.amount;
    }
    // Mission Control payments money object: { value: -9435, currencyCode: "TRY" } (minor units / cents)
    if (typeof obj.value === 'number' && Number.isFinite(obj.value)) {
      if (typeof obj.divisor === 'number' && obj.divisor > 0) {
        return Math.round((obj.value / obj.divisor) * 100) / 100;
      }
      if (typeof obj.currencyCode === 'string' || typeof obj.currency_code === 'string') {
        return Math.round((obj.value / 100) * 100) / 100;
      }
      return obj.value;
    }
  }
  return fallback;
}

function str(v: unknown, fallback = ''): string {
  if (typeof v === 'string') return v.trim();
  if (typeof v === 'number' && Number.isFinite(v)) return String(v);
  return fallback;
}

export function detectCurrencyCode(v: unknown): string | null {
  if (v && typeof v === 'object' && !Array.isArray(v)) {
    const obj = v as Record<string, unknown>;
    const nested = obj.currencyCode ?? obj.currency_code ?? obj.currency;
    if (nested) return detectCurrencyCode(nested);
  }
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

function optionalIsoDate(v: unknown): string | null {
  if (typeof v === 'number' && Number.isFinite(v) && v > 0) {
    const ms = v > 1e12 ? v : v * 1000;
    const d = new Date(ms);
    if (!Number.isNaN(d.getTime())) return d.toISOString();
  }
  if (typeof v === 'string' && v.trim()) {
    const parsed = Date.parse(v);
    if (Number.isFinite(parsed)) return new Date(parsed).toISOString();
  }
  return null;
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

function normalizeListingState(rawState: unknown, inferredState: string): string {
  const allowed = new Set([
    'active',
    'inactive',
    'draft',
    'expired',
    'sold_out',
    'edit',
    'removed',
    'vacation',
    'unavailable',
  ]);

  if (typeof rawState === 'string') {
    const lower = rawState.trim().toLowerCase();
    if (allowed.has(lower)) return lower;
  }

  // Etsy listings/v3/search returns numeric states (e.g. 0 = active).
  // Prefer URL-inferred state when valid; otherwise map numeric codes safely.
  if (allowed.has(inferredState)) return inferredState;

  const numericCode = typeof rawState === 'number' ? rawState : Number(rawState);
  if (Number.isFinite(numericCode)) {
    switch (Math.trunc(numericCode)) {
      case 0:
        return 'active';
      case 1:
        return 'inactive';
      case 2:
        return 'draft';
      case 3:
        return 'expired';
      case 4:
        return 'sold_out';
      case 5:
        return 'removed';
      default:
        return 'active';
    }
  }

  return 'active';
}

function extractRecordsFromContainer(val: unknown): Record<string, unknown>[] {
  if (Array.isArray(val)) {
    return val.map(asRecord).filter((r): r is Record<string, unknown> => Boolean(r));
  }
  const obj = asRecord(val);
  if (!obj) return [];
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

  const wrapperKeys = [
    'orders_search',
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
    'finances',
    'advertising',
    'stats',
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
    const curr = str(rec.currency_code ?? rec.currencyCode ?? rec.shop_currency);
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

export async function archiveRawSyncPayload(params: {
  userId: string;
  connectionId: string | null;
  etsyShopId: number | null;
  shopName: string;
  category: string;
  sourceType: 'extension_passive' | 'extension_active' | 'etsy_open_api' | 'extension';
  endpointPath?: string | null;
  itemCount?: number;
  payload: unknown;
}): Promise<boolean> {
  if (!params.payload || typeof params.payload !== 'object') return false;
  let serialized = '';
  try {
    serialized = JSON.stringify(params.payload);
  } catch {
    return false;
  }
  if (!serialized || serialized.length < 4 || serialized.length > 2_500_000) return false;

  const hash = crypto.createHash('sha256').update(`${params.category}:${serialized}`).digest('hex');
  const admin = createAdminClient();
  const tenMinAgo = new Date(Date.now() - 10 * 60 * 1000).toISOString();

  try {
    const { data: dup } = await admin
      .from('etsy_raw_sync_payloads')
      .select('id')
      .eq('user_id', params.userId)
      .eq('payload_hash', hash)
      .gte('captured_at', tenMinAgo)
      .limit(1)
      .maybeSingle();

    if (dup?.id) return true;

    const { error } = await admin.from('etsy_raw_sync_payloads').insert({
      user_id: params.userId,
      etsy_connection_id: params.connectionId,
      etsy_shop_id: params.etsyShopId,
      shop_name: params.shopName.slice(0, 140),
      category: params.category.slice(0, 60),
      source_type: params.sourceType,
      endpoint_path: params.endpointPath ? params.endpointPath.slice(0, 500) : null,
      payload_hash: hash,
      byte_size: serialized.length,
      item_count: Math.max(0, Math.trunc(params.itemCount || 0)),
      raw_json: params.payload,
      captured_at: new Date().toISOString(),
    });

    if (!error) return true;
    if (isMissingTableError(error.code, error.message)) {
      if (serialized.length <= 400_000) {
        await admin
          .from('etsy_extension_actions')
          .insert({
            user_id: params.userId,
            shop_name: params.shopName.slice(0, 160),
            etsy_shop_id: params.etsyShopId,
            action_type: 'OTHER',
            payload: {
              _raw_archive: true,
              category: params.category,
              source_type: params.sourceType,
              endpoint_path: params.endpointPath || null,
              byte_size: serialized.length,
              item_count: params.itemCount || 0,
              raw_json: params.payload,
            },
            status: 'PROCESSED',
          })
          .then(() => undefined, () => undefined);
      }
      return true;
    }
  } catch {
    return false;
  }
  return false;
}

export async function mergeDailyShopSnapshot(params: {
  userId: string;
  connectionId: string;
  etsyShopId: number;
  currencyCode?: string | null;
  scalarUpdates?: Record<string, unknown>;
  rawShopMerge?: Record<string, unknown>;
  ledgerSummaryMerge?: Record<string, unknown>;
  sectionsJson?: unknown[];
  shippingProfilesJson?: unknown[];
  returnPoliciesJson?: unknown[];
  productionPartnersJson?: unknown[];
  policiesMerge?: Record<string, unknown>;
}): Promise<void> {
  const admin = createAdminClient();
  const today = new Date().toISOString().slice(0, 10);
  const nowIso = new Date().toISOString();

  const { data: existing } = await admin
    .from('etsy_shop_daily_snapshots')
    .select(
      'id, currency_code, raw_shop_json, ledger_summary_json, sections_json, shipping_profiles_json, return_policies_json, production_partners_json, policies_json'
    )
    .eq('etsy_connection_id', params.connectionId)
    .eq('snapshot_date', today)
    .maybeSingle();

  const prevRaw = asRecord(existing?.raw_shop_json) || {};
  const prevLedger = asRecord(existing?.ledger_summary_json) || {};
  const prevPolicies = asRecord(existing?.policies_json) || {};

  // Deep-merge customer_insights if both prevRaw and rawShopMerge carry it
  let mergedRawShop = params.rawShopMerge ? { ...prevRaw, ...params.rawShopMerge } : prevRaw;
  if (
    params.rawShopMerge &&
    asRecord(params.rawShopMerge.customer_insights) &&
    asRecord(prevRaw.customer_insights)
  ) {
    mergedRawShop = {
      ...mergedRawShop,
      customer_insights: {
        ...(asRecord(prevRaw.customer_insights) || {}),
        ...(asRecord(params.rawShopMerge.customer_insights) || {}),
      },
    };
  }

  const row: Record<string, unknown> = {
    user_id: params.userId,
    etsy_connection_id: params.connectionId,
    etsy_shop_id: params.etsyShopId,
    snapshot_date: today,
    currency_code:
      (detectCurrencyCode(params.currencyCode) ||
        detectCurrencyCode(existing?.currency_code) ||
        'USD').toUpperCase(),
    ...(params.scalarUpdates || {}),
    raw_shop_json: mergedRawShop,
    ledger_summary_json: params.ledgerSummaryMerge
      ? { ...prevLedger, ...params.ledgerSummaryMerge }
      : prevLedger,
    policies_json: params.policiesMerge ? { ...prevPolicies, ...params.policiesMerge } : prevPolicies,
    updated_at: nowIso,
  };

  if (Array.isArray(params.sectionsJson) && params.sectionsJson.length > 0) {
    row.sections_json = params.sectionsJson;
  }
  if (Array.isArray(params.shippingProfilesJson) && params.shippingProfilesJson.length > 0) {
    row.shipping_profiles_json = params.shippingProfilesJson;
    row.raw_shipping_profiles_json = params.shippingProfilesJson;
  }
  if (Array.isArray(params.returnPoliciesJson) && params.returnPoliciesJson.length > 0) {
    row.return_policies_json = params.returnPoliciesJson;
    row.raw_return_policies_json = params.returnPoliciesJson;
  }
  if (Array.isArray(params.productionPartnersJson) && params.productionPartnersJson.length > 0) {
    row.production_partners_json = params.productionPartnersJson;
    row.raw_production_partners_json = params.productionPartnersJson;
  }

  const { error } = await admin
    .from('etsy_shop_daily_snapshots')
    .upsert(row, { onConflict: 'etsy_connection_id,snapshot_date' });
  if (error && !isMissingTableError(error.code, error.message)) {
    delete row.raw_shipping_profiles_json;
    delete row.raw_return_policies_json;
    delete row.raw_production_partners_json;
    await admin
      .from('etsy_shop_daily_snapshots')
      .upsert(row, { onConflict: 'etsy_connection_id,snapshot_date' })
      .then(() => undefined, () => undefined);
  } else if (!error) {
    void pushToCpanelIngest('shop_snapshot', row);
  }
}

export async function ensureExtensionShopConnection(
  userId: string,
  meta: ExtensionShopMeta
): Promise<{ connectionId: string | null; etsyShopId: number; shopName: string; currencyCode: string }> {
  const admin = createAdminClient();
  const nowIso = new Date().toISOString();

  let existing: {
    id: string;
    etsy_shop_id: number;
    shop_name: string;
    currency_code?: string | null;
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

    if (
      existing.shop_name === 'My Etsy Shop' &&
      meta.etsyShopId &&
      meta.etsyShopId > 1000 &&
      existing.etsy_shop_id !== meta.etsyShopId
    ) {
      updatePayload.etsy_shop_id = Math.trunc(meta.etsyShopId);
    }

    const { error: upErr } = await admin
      .from('etsy_connections')
      .update({ ...updatePayload, last_extension_sync_at: nowIso })
      .eq('id', existing.id);

    if (upErr) {
      await admin.from('etsy_connections').update(updatePayload).eq('id', existing.id);
    }

    if (resolvedShopName && resolvedShopName !== 'My Etsy Shop') {
      try {
        if (existing.user_store_id) {
          await admin
            .from('user_stores')
            .update({ store_name: resolvedShopName, ...(shopUrl ? { store_url: shopUrl } : {}) })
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
                platform: 'etsy',
                store_name: resolvedShopName,
                store_url: shopUrl,
                status: 'active',
                show_on_leaderboard: true,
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
          platform: 'etsy',
          store_name: resolvedShopName,
          store_url: shopUrl,
          status: 'active',
          show_on_leaderboard: true,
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
    currency_code: (detectCurrencyCode(meta.currencyCode) || 'USD').slice(0, 10).toUpperCase(),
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

function normalizeShipments(raw: unknown): Array<Record<string, unknown>> {
  const arr = asArray(raw);
  const out: Array<Record<string, unknown>> = [];
  for (const s of arr) {
    const r = asRecord(s);
    if (!r) continue;
    const carrierUrl = str(r.tracking_url ?? r.carrierUrl ?? r.carrier_url) || null;
    let trackingCode = str(r.tracking_code ?? r.trackingCode ?? r.tracking_number ?? r.tracking) || null;
    if (!trackingCode && carrierUrl) {
      const tm = carrierUrl.match(/(?:tracking-id|number|tracking)=([A-Za-z0-9_-]{6,40})/i);
      if (tm && tm[1]) trackingCode = tm[1];
    }
    out.push({
      receipt_shipping_id:
        Math.trunc(num(r.receipt_shipping_id ?? r.shipment_id ?? r.shipmentId ?? r.id, 0)) || null,
      order_id: Math.trunc(num(r.order_id ?? r.orderId ?? r.receipt_id ?? r.receiptId, 0)) || null,
      carrier_name: str(r.carrier_name ?? r.carrierName ?? r.carrier ?? r.shipping_carrier) || null,
      tracking_code: trackingCode,
      tracking_url: carrierUrl,
      mail_class: str(r.mail_class ?? r.mailClass ?? r.service_name) || null,
      shipment_notification_timestamp:
        optionalIsoDate(
          r.shipment_notification_timestamp ?? r.shipDate ?? r.ship_date ?? r.mailingDate ?? r.shipped_at ?? r.create_timestamp
        ) || null,
      current_step: str(r.current_step ?? r.currentStep ?? r.status) || null,
    });
  }
  return out;
}

async function mergeShipmentsIntoReceipts(
  connectionId: string,
  rawShipments: unknown[]
): Promise<number> {
  const admin = createAdminClient();
  const normalized = normalizeShipments(rawShipments);
  if (!normalized.length) return 0;

  const byOrderId = new Map<number, Array<Record<string, unknown>>>();
  for (const sh of normalized) {
    const oid = Number(sh.order_id || 0);
    if (!oid || oid <= 0) continue;
    const list = byOrderId.get(oid) || [];
    list.push(sh);
    byOrderId.set(oid, list);
  }

  let updated = 0;
  for (const [orderId, shipList] of byOrderId.entries()) {
    const { data: existing } = await admin
      .from('etsy_receipts')
      .select('id, shipments_json')
      .eq('etsy_connection_id', connectionId)
      .eq('etsy_receipt_id', orderId)
      .maybeSingle();

    if (!existing?.id) continue;
    const prevShips = asArray(existing.shipments_json)
      .map(asRecord)
      .filter((x): x is Record<string, unknown> => Boolean(x));

    const seenKeys = new Set(
      prevShips.map((p) => String(p.receipt_shipping_id || p.tracking_code || p.tracking_url || ''))
    );
    const merged = [...prevShips];
    for (const s of shipList) {
      const k = String(s.receipt_shipping_id || s.tracking_code || s.tracking_url || '');
      if (k && !seenKeys.has(k)) {
        seenKeys.add(k);
        merged.push(s);
      }
    }

    const { error } = await admin
      .from('etsy_receipts')
      .update({
        shipments_json: merged,
        is_shipped: true,
        last_synced_at: new Date().toISOString(),
      })
      .eq('id', existing.id);
    if (!error) updated += 1;
  }

  return updated;
}

async function ingestOrders(
  userId: string,
  connectionId: string | null,
  etsyShopId: number,
  rawPayload: unknown,
  shopCurrency?: string | null,
  sourceUrl?: string
): Promise<{ orders: number; transactions: number }> {
  if (!connectionId) return { orders: 0, transactions: 0 };
  const admin = createAdminClient();
  const rootObj = asRecord(rawPayload);

  // 1. Handle /shipments/by-order payload
  if (rootObj && Array.isArray(rootObj.shipments) && (sourceUrl?.includes('shipments/by-order') || !rootObj.orders_search)) {
    const updated = await mergeShipmentsIntoReceipts(connectionId, rootObj.shipments);
    return { orders: updated, transactions: 0 };
  }

  // 2. Handle /get-overdue-orders-count payload
  if (rootObj && typeof rootObj.count === 'number' && sourceUrl?.includes('get-overdue-orders-count')) {
    await mergeDailyShopSnapshot({
      userId,
      connectionId,
      etsyShopId,
      rawShopMerge: { overdue_orders_count: Math.trunc(rootObj.count) },
    });
    return { orders: 0, transactions: 0 };
  }

  let candidates = extractArrayCandidates(rawPayload, [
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
  if (candidates.length === 0 && rootObj && (rootObj.receipt_id || rootObj.order_id || rootObj.orderId)) {
    candidates = [rootObj];
  }
  if (!candidates.length) return { orders: 0, transactions: 0 };

  const fallbackCurrency = detectCurrencyCode(shopCurrency) || 'USD';
  const nowIso = new Date().toISOString();

  const slice = candidates.slice(0, 500);
  const incomingIds = slice
    .map((r) => Math.trunc(num(r.receipt_id ?? r.order_id ?? r.receiptId ?? r.orderId ?? r.id, 0)))
    .filter((id) => id > 0);

  const existingMap = new Map<
    number,
    {
      grandtotal_amount: number;
      currency: string;
      buyer_name: string | null;
      buyer_country_iso: string | null;
      items_json: unknown[];
      shipments_json: unknown[];
    }
  >();

  if (incomingIds.length > 0) {
    for (let i = 0; i < incomingIds.length; i += 100) {
      const idBatch = incomingIds.slice(i, i + 100);
      const { data: existingRows } = await admin
        .from('etsy_receipts')
        .select('etsy_receipt_id, grandtotal_amount, currency, buyer_name, buyer_country_iso, items_json, shipments_json')
        .eq('etsy_connection_id', connectionId)
        .in('etsy_receipt_id', idBatch);
      if (Array.isArray(existingRows)) {
        for (const ex of existingRows) {
          const rec = ex as Record<string, unknown>;
          existingMap.set(Number(rec.etsy_receipt_id), {
            grandtotal_amount: num(rec.grandtotal_amount, 0),
            currency: str(rec.currency) || fallbackCurrency,
            buyer_name: rec.buyer_name ? str(rec.buyer_name) : null,
            buyer_country_iso: rec.buyer_country_iso ? str(rec.buyer_country_iso) : null,
            items_json: Array.isArray(rec.items_json) ? rec.items_json : [],
            shipments_json: Array.isArray(rec.shipments_json) ? rec.shipments_json : [],
          });
        }
      }
    }
  }

  const receiptRows: Record<string, unknown>[] = [];
  const txRows: Record<string, unknown>[] = [];
  const cpanelReceipts: Record<string, unknown>[] = [];
  const cpanelTransactions: Record<string, unknown>[] = [];

  let totalWindowRevenueUsd = 0;
  const seenReceiptIds = new Set<number>();

  for (const r of slice) {
    const receiptId = Math.trunc(num(r.receipt_id ?? r.order_id ?? r.receiptId ?? r.orderId ?? r.id, 0));
    if (!receiptId || receiptId <= 0 || seenReceiptIds.has(receiptId)) continue;
    seenReceiptIds.add(receiptId);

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
    const vatCost = num(r.total_vat_cost ?? r.vat_cost ?? totalsObj?.vat ?? totalsObj?.total_vat_cost, 0);
    const discount = num(
      r.discount_amt ?? r.discount_amount ?? totalsObj?.discount ?? totalsObj?.discount_amt,
      0
    );
    const giftWrapPrice = num(r.gift_wrap_price ?? asRecord(r.gift_info)?.wrap_price, 0);

    const currency =
      detectCurrencyCode(r.currency_code ?? r.currencyCode) ||
      detectCurrencyCode(r.grandtotal) ||
      detectCurrencyCode(r.total_cost) ||
      detectCurrencyCode(r.total_price) ||
      detectCurrencyCode(totalsObj?.currency_code ?? totalsObj?.currencyCode) ||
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
    const updatedAt = optionalIsoDate(r.update_timestamp ?? r.updated_timestamp ?? r.updated_at);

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
        normalizedVars.push({ formatted_name: 'Personalization', formatted_value: personalization.slice(0, 300) });
      }

      const itemPrice = num(tx.price ?? tx.price_amount ?? tx.unit_price ?? tx.cost, 0);
      const qty = Math.max(1, Math.trunc(num(tx.quantity ?? tx.qty, 1)));
      const lid = Math.trunc(num(tx.listing_id ?? listingObj?.listing_id ?? listingObj?.id, 0)) || null;
      const title =
        str(tx.title ?? tx.listing_title ?? tx.name ?? listingObj?.title).slice(0, 260) ||
        (lid ? `Listing #${lid}` : 'Etsy Item');

      return {
        transaction_id: Math.trunc(num(tx.transaction_id ?? tx.id, 0)) || null,
        listing_id: lid,
        title,
        quantity: qty,
        price: itemPrice,
        shipping_cost: num(tx.shipping_cost, 0),
        image_url: imageUrl,
        variations: normalizedVars,
        sku: str(tx.sku ?? listingObj?.sku) || null,
        is_digital: Boolean(tx.is_digital ?? listingObj?.is_digital),
      };
    });

    if (grandTotal <= 0 && compactItems.length > 0) {
      const itemsSum = compactItems.reduce((s, it) => s + num(it.price, 0) * Math.max(1, it.quantity), 0);
      if (itemsSum > 0) {
        grandTotal = Math.round((itemsSum + shippingCost + taxCost + vatCost - discount) * 100) / 100;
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
    const buyerEmail = str(r.buyer_email ?? buyerObj?.email).slice(0, 200) || null;
    const buyerUserId = Math.trunc(num(r.buyer_user_id ?? buyerObj?.user_id ?? buyerObj?.id, 0)) || null;
    const sellerUserId = Math.trunc(num(r.seller_user_id, 0)) || null;
    const sellerEmail = str(r.seller_email).slice(0, 200) || null;
    const firstLine = str(r.first_line ?? shipObj?.first_line ?? shipObj?.line1 ?? shipObj?.street1).slice(0, 200) || null;
    const secondLine = str(r.second_line ?? shipObj?.second_line ?? shipObj?.line2 ?? shipObj?.street2).slice(0, 200) || null;
    const city = str(r.city ?? shipObj?.city).slice(0, 120) || null;
    const state = str(r.state ?? shipObj?.state ?? shipObj?.region).slice(0, 120) || null;
    const zip = str(r.zip ?? shipObj?.zip ?? shipObj?.postal_code).slice(0, 40) || null;
    const countryIso =
      str(
        r.country_iso ??
          r.buyer_country_iso ??
          shipObj?.country_iso ??
          shipObj?.country_code ??
          shipObj?.country
      ).slice(0, 12) || null;
    const formattedAddress =
      str(r.formatted_address ?? shipObj?.formatted_address).slice(0, 500) ||
      [firstLine, secondLine, [city, state, zip].filter(Boolean).join(', '), countryIso]
        .filter(Boolean)
        .join('\n') ||
      null;
    const paymentMethod = str(r.payment_method ?? paymentObj?.method ?? paymentObj?.payment_method).slice(0, 80) || null;
    const paymentEmail = str(r.payment_email ?? paymentObj?.email).slice(0, 200) || null;
    const buyerMsg =
      str(r.message_from_buyer ?? r.buyer_note ?? r.note_from_buyer ?? r.note).slice(0, 2500) || null;
    const sellerMsg = str(r.message_from_seller ?? r.seller_note).slice(0, 2500) || null;
    const paymentMsg = str(r.message_from_payment).slice(0, 1000) || null;
    const giftMsg = str(r.gift_message ?? asRecord(r.gift_info)?.message).slice(0, 1200) || null;
    const giftSender = str(r.gift_sender ?? asRecord(r.gift_info)?.sender).slice(0, 140) || null;
    const shipments = normalizeShipments(r.shipments ?? r.shipping_notifications ?? r.fulfillments);
    const refunds = asArray(r.refunds);

    const prev = existingMap.get(receiptId);
    const isSparseIncoming = grandTotal <= 0 && compactItems.length === 0 && !buyerName && shipments.length === 0;
    if (prev && isSparseIncoming && (prev.grandtotal_amount > 0 || prev.items_json.length > 0)) {
      continue;
    }

    const finalGrandTotal = grandTotal > 0 ? grandTotal : prev?.grandtotal_amount || 0;
    const finalItems = compactItems.length > 0 ? compactItems : prev?.items_json || [];
    const finalShipments = shipments.length > 0 ? shipments : prev?.shipments_json || [];
    const finalBuyerName = buyerName || prev?.buyer_name || null;
    const finalCountry = countryIso || prev?.buyer_country_iso || null;
    const finalCurrency = currency !== 'USD' || !prev?.currency ? currency : prev.currency;

    const receiptRow: Record<string, unknown> = {
      user_id: userId,
      etsy_connection_id: connectionId,
      etsy_shop_id: etsyShopId,
      etsy_receipt_id: receiptId,
      receipt_type: r.receipt_type !== undefined ? Math.trunc(num(r.receipt_type, 0)) : null,
      seller_user_id: sellerUserId,
      seller_email: sellerEmail,
      buyer_user_id: buyerUserId,
      buyer_email: buyerEmail,
      buyer_name: finalBuyerName,
      first_line: firstLine,
      second_line: secondLine,
      city,
      state,
      zip,
      formatted_address: formattedAddress,
      buyer_country_iso: finalCountry,
      payment_method: paymentMethod,
      payment_email: paymentEmail,
      message_from_seller: sellerMsg,
      message_from_buyer: buyerMsg,
      message_from_payment: paymentMsg,
      status: status.slice(0, 40),
      grandtotal_amount: finalGrandTotal,
      subtotal_amount: subtotal > 0 ? subtotal : finalGrandTotal,
      total_price_amount: finalGrandTotal,
      total_shipping_cost: shippingCost,
      total_tax_cost: taxCost,
      total_vat_cost: vatCost,
      discount_amount: discount,
      gift_wrap_price: giftWrapPrice,
      currency: finalCurrency.slice(0, 10).toUpperCase(),
      is_paid: isPaid,
      is_shipped: isShipped,
      is_gift: Boolean(r.is_gift || giftMsg),
      gift_message: giftMsg,
      gift_sender: giftSender,
      items_count: Math.max(
        1,
        finalItems.length || Math.trunc(num(r.items_count ?? r.quantity, 1))
      ),
      items_json: finalItems,
      transactions_json: rawTxs.length > 0 ? rawTxs : finalItems,
      shipments_json: finalShipments,
      refunds_json: refunds,
      receipt_created_at: createdAt,
      receipt_updated_at: updatedAt,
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
        product_id: Math.trunc(num(tx.product_id ?? listingObj?.product_id, 0)) || null,
        buyer_user_id: Math.trunc(num(tx.buyer_user_id, 0)) || buyerUserId,
        seller_user_id: Math.trunc(num(tx.seller_user_id, 0)) || sellerUserId,
        title: str(tx.title ?? tx.listing_title ?? listingObj?.title).slice(0, 400),
        description: str(tx.description).slice(0, 2000) || null,
        transaction_type: str(tx.transaction_type).slice(0, 60) || null,
        sku: str(tx.sku ?? listingObj?.sku).slice(0, 120) || null,
        quantity: Math.max(1, Math.trunc(num(tx.quantity ?? tx.qty, 1))),
        price_amount: num(tx.price ?? tx.price_amount ?? tx.unit_price, 0),
        shipping_cost_amount: num(tx.shipping_cost, 0),
        currency: finalCurrency.slice(0, 10).toUpperCase(),
        is_digital: Boolean(tx.is_digital ?? listingObj?.is_digital),
        variations_json: asArray(tx.variations ?? tx.selected_variations),
        product_data_json: asArray(tx.product_data),
        shipping_method: str(tx.shipping_method).slice(0, 120) || null,
        shipping_upgrade: str(tx.shipping_upgrade).slice(0, 120) || null,
        expected_ship_date: optionalIsoDate(tx.expected_ship_date),
        buyer_coupon: num(tx.buyer_coupon, 0),
        shop_coupon: num(tx.shop_coupon, 0),
        paid_at: optionalIsoDate(tx.paid_timestamp ?? tx.paid_at),
        shipped_at: optionalIsoDate(tx.shipped_timestamp ?? tx.shipped_at),
        tx_created_at: isoDate(tx.created_timestamp ?? tx.create_timestamp, createdAt),
        raw_json: tx,
        synced_at: nowIso,
      };
      txRows.push(txRow);
      cpanelTransactions.push(txRow);
    }
  }

  if (receiptRows.length > 0) {
    for (let i = 0; i < receiptRows.length; i += 80) {
      const chunk = receiptRows.slice(i, i + 80);
      const { error } = await admin
        .from('etsy_receipts')
        .upsert(chunk, { onConflict: 'etsy_connection_id,etsy_receipt_id' });
      if (error && !isMissingTableError(error.code, error.message)) {
        const minimalRows = chunk.map((row) => ({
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
    }

    const { data: allReceipts } = await admin
      .from('etsy_receipts')
      .select('grandtotal_amount, currency, is_paid')
      .eq('etsy_connection_id', connectionId)
      .limit(1000);
    const computedRevenueUsd = Array.isArray(allReceipts)
      ? allReceipts.reduce((sum, row) => {
          if (row.is_paid === false) return sum;
          return sum + toUsdAmount(num(row.grandtotal_amount, 0), str(row.currency) || fallbackCurrency);
        }, 0)
      : totalWindowRevenueUsd;
    const finalRevenueUsd = Math.max(totalWindowRevenueUsd, computedRevenueUsd);

    const connUpdates: Record<string, unknown> = { last_synced_at: nowIso };
    if (finalRevenueUsd > 0) {
      connUpdates.total_synced_revenue_usd = Math.round(finalRevenueUsd * 100) / 100;
    }
    await admin.from('etsy_connections').update(connUpdates).eq('id', connectionId);
    void pushToCpanelIngest('receipts_full', cpanelReceipts);
  }

  if (txRows.length > 0) {
    for (let i = 0; i < txRows.length; i += 100) {
      const chunk = txRows.slice(i, i + 100);
      const { error } = await admin
        .from('etsy_shop_transactions')
        .upsert(chunk, { onConflict: 'etsy_connection_id,transaction_id' });
      if (!error && i === 0) {
        void pushToCpanelIngest('transactions_full', cpanelTransactions);
      }
    }
  }

  return { orders: receiptRows.length, transactions: txRows.length };
}

async function ingestListings(
  userId: string,
  connectionId: string | null,
  etsyShopId: number,
  shopName: string,
  rawPayload: unknown,
  sourceUrl?: string
): Promise<number> {
  const admin = createAdminClient();
  const root = asRecord(rawPayload);

  // 1. Handle /listings/elasticsearch/facets (tag distribution)
  if (root && asRecord(root.facets) && connectionId) {
    const facets = asRecord(root.facets) || {};
    await mergeDailyShopSnapshot({
      userId,
      connectionId,
      etsyShopId,
      rawShopMerge: { listing_tag_facets: facets.tags ?? facets },
    });
    return Array.isArray(facets.tags) ? facets.tags.length : 1;
  }

  // 2. Handle /listing-manager-data (shop_summary)
  if (root && asRecord(root.shop_summary) && connectionId) {
    await mergeDailyShopSnapshot({
      userId,
      connectionId,
      etsyShopId,
      rawShopMerge: { listing_manager_summary: root.shop_summary },
    });
    return 1;
  }

  const candidates = extractArrayCandidates(rawPayload, [
    'listings',
    'results',
    'items',
    'active_listings',
    'draft_listings',
    'inactive_listings',
    'expired_listings',
    'sold_out_listings',
  ]);
  if (!candidates.length) return 0;

  let inferredState = 'active';
  if (sourceUrl) {
    const sm = sourceUrl.match(/[?&]state=([a-z_]+)/i);
    if (sm && sm[1]) inferredState = sm[1].toLowerCase();
  }

  const today = new Date().toISOString().slice(0, 10);
  const poolListings: EtsySearchListing[] = [];
  const snapshotRows: Record<string, unknown>[] = [];
  const seenIds = new Set<number>();

  for (const item of candidates.slice(0, 500)) {
    const listingId = Math.trunc(num(item.listing_id ?? item.id, 0));
    if (!listingId || listingId <= 0 || seenIds.has(listingId)) continue;
    seenIds.add(listingId);

    const title = str(item.title).slice(0, 400);
    const price = num(item.price ?? item.price_amount, 0) || (typeof item.price_int === 'number' ? Math.round((item.price_int / 100) * 100) / 100 : 0);
    const currency =
      detectCurrencyCode(item.currency_code ?? item.currencyCode) ||
      detectCurrencyCode(item.price) ||
      'USD';
    const views = Math.max(0, Math.trunc(num(item.views ?? item.total_views, 0)));
    const favs = Math.max(0, Math.trunc(num(item.num_favorers ?? item.favorites, 0)));
    const quantity = Math.max(0, Math.trunc(num(item.quantity, 0)));
    const state = normalizeListingState(item.state, inferredState);
    const isDigital = Boolean(item.is_digital || str(item.listing_type) === 'download');
    const tags = asArray(item.tags).map((t) => str(t)).filter(Boolean).slice(0, 13);
    const imagesArr = asArray(item.images);
    const firstImg = asRecord(imagesArr[0]);
    const imageUrl =
      str(item.image_url ?? item.image) ||
      str(firstImg?.url_570xN ?? firstImg?.url_fullxfull ?? firstImg?.url_170x135) ||
      null;

    poolListings.push({
      listing_id: listingId,
      shop_id: etsyShopId,
      shop_name: shopName,
      title: title || `Listing #${listingId}`,
      description: str(item.description).slice(0, 8000),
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
      creation_timestamp: num(item.original_creation_timestamp ?? item.creation_timestamp, 0) || undefined,
      last_modified_timestamp: num(item.last_modified_timestamp ?? item.updated_timestamp, 0) || undefined,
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
      has_video: Boolean(item.has_video || (Array.isArray(item.videos) && item.videos.length > 0)),
      raw_listing_json: item,
    });
  }

  if (poolListings.length > 0) {
    for (let i = 0; i < poolListings.length; i += 100) {
      await upsertListingsIntoPool(userId, poolListings.slice(i, i + 100));
    }
  }

  if (snapshotRows.length > 0) {
    for (let i = 0; i < snapshotRows.length; i += 100) {
      const { error } = await admin
        .from('etsy_listing_daily_snapshots')
        .upsert(snapshotRows.slice(i, i + 100), { onConflict: 'listing_id,snapshot_date' });
      if (!error && i === 0) {
        void pushToCpanelIngest('listing_snapshots', snapshotRows);
      }
    }
  }

  if (connectionId && poolListings.length > 0) {
    const activeCount = poolListings.filter((l) => l.state === 'active').length;
    const draftCount = poolListings.filter((l) => l.state === 'draft').length;
    const inactiveCount = poolListings.filter((l) => l.state === 'inactive').length;
    const expiredCount = poolListings.filter((l) => l.state === 'expired').length;
    const soldOutCount = poolListings.filter((l) => l.state === 'sold_out').length;
    const scalarUpdates: Record<string, unknown> = {};
    if (draftCount > 0) scalarUpdates.draft_listing_count = draftCount;
    if (inactiveCount > 0) scalarUpdates.inactive_listing_count = inactiveCount;
    if (expiredCount > 0) scalarUpdates.expired_listing_count = expiredCount;
    if (soldOutCount > 0) scalarUpdates.sold_out_listing_count = soldOutCount;
    if (Object.keys(scalarUpdates).length > 0) {
      await mergeDailyShopSnapshot({
        userId,
        connectionId,
        etsyShopId,
        scalarUpdates,
      });
    }
    if (activeCount > 0 && inferredState === 'active') {
      const { data: currConn } = await admin
        .from('etsy_connections')
        .select('listing_active_count')
        .eq('id', connectionId)
        .maybeSingle();
      if (!currConn || activeCount > Number(currConn.listing_active_count || 0)) {
        await admin
          .from('etsy_connections')
          .update({
            listing_active_count: activeCount,
            last_synced_at: new Date().toISOString(),
          })
          .eq('id', connectionId);
      }
    }
  }

  return poolListings.length;
}

function extractTrafficDetailSearchTerms(root: Record<string, unknown>, sourceUrl?: string): Array<Record<string, unknown>> {
  const pages = asArray(root.pages);
  if (!pages.length) return [];

  let trafficSource = 'etsy';
  if (sourceUrl) {
    const m = sourceUrl.match(/\/traffic-detail\/([a-z0-9_-]+)/i);
    if (m && m[1]) trafficSource = m[1].toLowerCase();
  }

  const out: Array<Record<string, unknown>> = [];
  for (const p of pages) {
    const pageObj = asRecord(p);
    const listArr = asArray(pageObj?.list);
    for (const item of listArr) {
      const itemObj = asRecord(item);
      const pvArr = asArray(itemObj?.paginated_view);
      for (const pv of pvArr) {
        const pvObj = asRecord(pv);
        const hlc = asRecord(pvObj?.horizontal_line_chart);
        const datasets = asArray(hlc?.datasets);
        for (const ds of datasets) {
          const dsObj = asRecord(ds);
          const entries = asArray(dsObj?.entries);
          for (const e of entries) {
            const eObj = asRecord(e);
            if (!eObj) continue;
            const term = str(eObj.label ?? eObj.term ?? eObj.query);
            if (!term) continue;
            out.push({
              term,
              visits: Math.max(0, Math.trunc(num(eObj.value ?? eObj.visits, 0))),
              source: trafficSource,
            });
          }
        }
      }
    }
  }
  return out;
}

async function ingestStats(
  userId: string,
  connectionId: string | null,
  etsyShopId: number,
  shopName: string,
  rawPayload: unknown,
  sourceUrl?: string
): Promise<number> {
  const admin = createAdminClient();
  const today = new Date().toISOString().slice(0, 10);

  // 1. Handle array payload from /customer-insights/stats-summary
  if (Array.isArray(rawPayload)) {
    const insightsMap: Record<string, unknown> = {};
    for (const item of rawPayload) {
      const rec = asRecord(item);
      const itype = str(rec?.insight_type);
      if (itype && rec && rec[itype] !== undefined) {
        insightsMap[itype] = rec[itype];
      }
    }
    if (Object.keys(insightsMap).length > 0 && connectionId) {
      await mergeDailyShopSnapshot({
        userId,
        connectionId,
        etsyShopId,
        rawShopMerge: { customer_insights: insightsMap },
      });
      return Object.keys(insightsMap).length;
    }
    return 0;
  }

  const root = asRecord(rawPayload);
  if (!root) return 0;

  // 2. Handle /marketplace-insights/saved-search-terms
  if (sourceUrl?.includes('marketplace-insights') && connectionId) {
    await mergeDailyShopSnapshot({
      userId,
      connectionId,
      etsyShopId,
      rawShopMerge: {
        marketplace_saved_search_terms: Array.isArray(root.results) ? root.results : root,
      },
    });
    return Array.isArray(root.results) ? root.results.length : 1;
  }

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

  let urlPeriod = '';
  if (sourceUrl) {
    const pm = sourceUrl.match(/[?&](?:date_range|period|range)=([a-z0-9_-]+)/i);
    if (pm && pm[1]) urlPeriod = pm[1].toLowerCase();
  }
  const rawPeriod = str(root.period_key ?? root.date_range ?? dataNode.period_key ?? urlPeriod ?? 'all_time').toLowerCase();
  const periodKey =
    rawPeriod === 'last_30'
      ? 'last_30_days'
      : rawPeriod === 'last_7'
        ? 'last_7_days'
        : rawPeriod.slice(0, 40) || 'all_time';

  const currency =
    detectCurrencyCode(summary.currency ?? summary.currency_code ?? dataNode.currency_code) || 'USD';

  // Extract traffic breakdown from shop-analytics-stats or legacy traffic-sources
  const trafficSources =
    asRecord(dataNode.traffic_breakdown) ||
    asRecord(dataNode.traffic_sources) ||
    asRecord(root.traffic_sources) ||
    asRecord(dataNode.referrers) ||
    asRecord(dataNode.channels) ||
    (Array.isArray(dataNode.sources) ? { sources: dataNode.sources } : null) ||
    (sourceUrl?.includes('traffic-sources') ? dataNode : null);

  // Extract search terms from traffic-detail paginated_view OR legacy search-terms
  const tdSearchTerms = extractTrafficDetailSearchTerms(root, sourceUrl);
  const legacySearchTerms = asArray(
    dataNode.search_terms ??
      dataNode.top_search_terms ??
      dataNode.keywords ??
      dataNode.queries ??
      root.search_terms ??
      root.top_search_terms ??
      (sourceUrl?.includes('search-terms') ? dataNode.results ?? dataNode.items : [])
  );
  const incomingSearchTerms = (tdSearchTerms.length > 0 ? tdSearchTerms : legacySearchTerms).slice(0, 200);

  const dailySeries = asArray(
    dataNode.daily ?? dataNode.series ?? dataNode.chart_data ?? dataNode.time_series ?? dataNode.points ?? root.series
  ).slice(0, 120);

  const perListingStats = asArray(
    dataNode.listings ??
      dataNode.top_listings ??
      dataNode.listing_stats ??
      (sourceUrl?.includes('/stats/listings') ? dataNode.results : [])
  ).slice(0, 100);

  const hasSubData =
    Boolean(trafficSources && Object.keys(trafficSources).length > 0) ||
    incomingSearchTerms.length > 0 ||
    dailySeries.length > 0 ||
    perListingStats.length > 0;

  if (views === 0 && visits === 0 && orders === 0 && revenue === 0 && !hasSubData) {
    return 0;
  }

  const { data: existingSnap } = await admin
    .from('etsy_shop_stats_snapshots')
    .select(
      'views, visits, orders, revenue, conversion_rate, currency, traffic_sources_json, top_search_terms_json, per_listing_stats_json, raw_json'
    )
    .eq('user_id', userId)
    .eq('etsy_shop_id', etsyShopId)
    .eq('snapshot_date', today)
    .eq('period_key', periodKey)
    .maybeSingle();

  const mergedViews = views > 0 ? views : Number(existingSnap?.views || 0);
  const mergedVisits = visits > 0 ? visits : Number(existingSnap?.visits || 0);
  const mergedOrders = orders > 0 ? orders : Number(existingSnap?.orders || 0);
  const mergedRevenue = revenue > 0 ? revenue : Number(existingSnap?.revenue || 0);
  const mergedConv =
    convRate > 0
      ? convRate
      : Number(existingSnap?.conversion_rate || 0) ||
        (mergedVisits > 0 ? Math.round((mergedOrders / mergedVisits) * 10000) / 100 : 0);
  const mergedTraffic = {
    ...(asRecord(existingSnap?.traffic_sources_json) || {}),
    ...(trafficSources || {}),
  };

  // Deduplicate & accumulate search terms across multiple traffic-detail pages/sources
  const existingTerms = asArray(existingSnap?.top_search_terms_json);
  let mergedSearchTerms = existingTerms;
  if (incomingSearchTerms.length > 0) {
    const termMap = new Map<string, unknown>();
    for (const t of [...existingTerms, ...incomingSearchTerms]) {
      const rec = asRecord(t);
      const key = rec
        ? `${str(rec.source || 'etsy')}:${str(rec.term ?? rec.label ?? rec.query).toLowerCase()}`
        : String(t).toLowerCase();
      if (key) termMap.set(key, t);
    }
    mergedSearchTerms = Array.from(termMap.values()).slice(0, 400);
  }

  // Deduplicate & accumulate per-listing stats across offset pages
  const existingListingStats = asArray(existingSnap?.per_listing_stats_json);
  let mergedListingStats = existingListingStats;
  if (perListingStats.length > 0) {
    const lsMap = new Map<string, unknown>();
    for (const ls of [...existingListingStats, ...perListingStats]) {
      const rec = asRecord(ls);
      const key = rec ? str(rec.id ?? rec.listing_id) : '';
      if (key) lsMap.set(key, ls);
    }
    mergedListingStats = Array.from(lsMap.values()).slice(0, 200);
  }

  const mergedRaw = {
    ...(asRecord(existingSnap?.raw_json) || {}),
    ...(sourceUrl?.includes('traffic-detail')
      ? { last_traffic_detail_payload: root }
      : sourceUrl?.includes('shop-analytics-stats/listings')
        ? { per_listing_payload: root }
        : root),
    ...(dailySeries.length > 0 ? { daily_series: dailySeries } : {}),
    ...(mergedListingStats.length > 0 ? { per_listing_stats: mergedListingStats } : {}),
  };

  const upsertRow: Record<string, unknown> = {
    user_id: userId,
    etsy_connection_id: connectionId,
    etsy_shop_id: etsyShopId,
    shop_name: shopName,
    snapshot_date: today,
    period_key: periodKey,
    views: mergedViews,
    visits: mergedVisits,
    orders: mergedOrders,
    revenue: mergedRevenue,
    conversion_rate: mergedConv,
    currency: currency !== 'USD' || !existingSnap?.currency ? currency : existingSnap.currency,
    traffic_sources_json: mergedTraffic,
    top_search_terms_json: mergedSearchTerms,
    daily_series_json: dailySeries,
    per_listing_stats_json: mergedListingStats,
    raw_json: mergedRaw,
    captured_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  };

  const { error } = await admin
    .from('etsy_shop_stats_snapshots')
    .upsert(upsertRow, { onConflict: 'user_id,etsy_shop_id,snapshot_date,period_key' });

  if (error && !isMissingTableError(error.code, error.message)) {
    delete upsertRow.daily_series_json;
    delete upsertRow.per_listing_stats_json;
    await admin
      .from('etsy_shop_stats_snapshots')
      .upsert(upsertRow, { onConflict: 'user_id,etsy_shop_id,snapshot_date,period_key' });
  }

  if (connectionId && (mergedOrders > 0 || mergedRevenue > 0)) {
    const revenueUsd = toUsdAmount(mergedRevenue, currency);
    await mergeDailyShopSnapshot({
      userId,
      connectionId,
      etsyShopId,
      currencyCode: currency,
      scalarUpdates: {
        ...(mergedOrders > 0 ? { receipts_count_window: mergedOrders } : {}),
        ...(revenueUsd > 0 ? { gross_revenue_usd: revenueUsd } : {}),
      },
      rawShopMerge: {
        latest_stats_summary: {
          periodKey,
          views: mergedViews,
          visits: mergedVisits,
          orders: mergedOrders,
          revenue: mergedRevenue,
          conversion_rate: mergedConv,
        },
      },
    });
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

  return Math.max(1, incomingSearchTerms.length || perListingStats.length);
}

async function ingestFinances(
  userId: string,
  connectionId: string | null,
  etsyShopId: number,
  rawPayload: unknown
): Promise<number> {
  if (!connectionId) return 0;
  const admin = createAdminClient();
  const root = asRecord(rawPayload);
  const dataNode = asRecord(root?.data) || asRecord(root?.output) || root;

  // 1. Parse ledger entries (supports both legacy ledger_entries AND Mission Control ledger-entry-groups `groups`)
  const candidates = extractArrayCandidates(rawPayload, [
    'groups',
    'entries',
    'ledger_entries',
    'activities',
    'statements',
    'results',
    'items',
  ]);

  const nowIso = new Date().toISOString();
  const rows: Record<string, unknown>[] = [];
  let sumFees = 0;
  let sumNet = 0;
  let detectedCurr: string | null = null;

  for (const e of candidates.slice(0, 500)) {
    const entryId = Math.trunc(num(e.entry_id ?? e.id ?? e.sequence_number, 0));
    if (!entryId || entryId <= 0) continue;

    const activityObj = asRecord(e.activity);
    const amountRaw = e.amount ?? activityObj?.amount ?? e.net_amount ?? e.salesAndCredits;
    const amount = num(amountRaw, 0);
    const balance = num(e.balance ?? activityObj?.balance, 0);
    const curr =
      detectCurrencyCode(e.currency ?? e.currency_code ?? e.currencyCode) ||
      detectCurrencyCode(amountRaw) ||
      'USD';
    if (!detectedCurr) detectedCurr = curr;

    const lType = str(e.ledger_type ?? e.parent_category ?? e.type).slice(0, 60) || null;
    if (amount < 0 && lType && /fee|tax|vat|shipping|ad|marketing/i.test(lType)) {
      sumFees += Math.abs(amount);
    }
    sumNet += amount;

    rows.push({
      user_id: userId,
      etsy_connection_id: connectionId,
      etsy_shop_id: etsyShopId,
      entry_id: entryId,
      ledger_id: Math.trunc(num(e.ledger_id, 0)) || null,
      sequence_number: Math.trunc(num(e.sequence_number, 0)) || null,
      ledger_type: lType,
      reference_type: str(e.reference_type ?? e.pinning_origin_reference_type ?? e.leader_reference_type).slice(0, 60) || null,
      reference_id: str(e.reference_id).slice(0, 80) || null,
      description: str(e.description ?? activityObj?.title ?? e.title ?? e.label).slice(0, 400) || null,
      amount,
      balance,
      currency: curr.slice(0, 10).toUpperCase(),
      payment_adjustments_json: asArray(e.payment_adjustments),
      entry_created_at: isoDate(e.create_date ?? e.created_timestamp ?? e.created_at, nowIso),
      raw_json: e,
      synced_at: nowIso,
    });
  }

  if (rows.length > 0) {
    for (let i = 0; i < rows.length; i += 100) {
      const { error } = await admin
        .from('etsy_shop_ledger_entries')
        .upsert(rows.slice(i, i + 100), { onConflict: 'etsy_connection_id,entry_id' });
      if (!error && i === 0) {
        void pushToCpanelIngest('ledger_full', rows);
      }
    }
  }

  // 2. Payment Account Summary / Activity Summary / Monthly Statement (camelCase & snake_case)
  const summaryNode =
    asRecord(dataNode?.summary) ||
    asRecord(dataNode?.payment_account) ||
    asRecord(dataNode?.monthly_statement) ||
    asRecord(dataNode?.statement) ||
    dataNode;

  let savedSummary = 0;
  if (summaryNode) {
    const ledgerSummary: Record<string, unknown> = {};
    const amountDueObj = asRecord(summaryNode.amountDue);
    const salesObj = asRecord(summaryNode.sales);
    const salesChildren = asRecord(salesObj?.children);
    const refundsObj = asRecord(salesChildren?.refunds);

    // Direct camelCase Mission Control mappings
    if (summaryNode.netProfit !== undefined) {
      ledgerSummary.net_profit = num(summaryNode.netProfit, 0);
      detectedCurr = detectCurrencyCode(summaryNode.netProfit) || detectedCurr;
    }
    if (summaryNode.salesMoney !== undefined) {
      ledgerSummary.total_sales = num(summaryNode.salesMoney, 0);
      detectedCurr = detectCurrencyCode(summaryNode.salesMoney) || detectedCurr;
    }
    if (summaryNode.totalFeeAndTaxesMoney !== undefined) {
      ledgerSummary.total_fees = Math.abs(num(summaryNode.totalFeeAndTaxesMoney, 0));
      detectedCurr = detectCurrencyCode(summaryNode.totalFeeAndTaxesMoney) || detectedCurr;
    }
    if (salesObj?.amount !== undefined) {
      ledgerSummary.total_sales = num(salesObj.amount, 0);
      detectedCurr = detectCurrencyCode(salesObj.amount) || detectedCurr;
    }
    if (refundsObj?.amount !== undefined) {
      ledgerSummary.refunds = Math.abs(num(refundsObj.amount, 0));
    }
    if (amountDueObj?.amountDueMoney !== undefined) {
      ledgerSummary.amount_due = num(amountDueObj.amountDueMoney, 0);
      ledgerSummary.is_overdue = Boolean(amountDueObj.isOverdue);
      detectedCurr = detectCurrencyCode(amountDueObj.amountDueMoney) || detectedCurr;
    }
    if (asRecord(summaryNode.status)) {
      ledgerSummary.payment_account_status = summaryNode.status;
    }

    // Legacy snake_case mappings
    const fields: Array<[string, string[]]> = [
      ['current_balance', ['current_balance', 'balance', 'amount_due']],
      ['available_for_deposit', ['available_for_deposit', 'available_balance', 'deposit_amount']],
      ['reserve_amount', ['reserve', 'reserve_amount', 'payment_reserve']],
      ['total_sales', ['sales', 'total_sales', 'gross_sales']],
      ['total_fees', ['fees', 'total_fees']],
      ['listing_fees', ['listing_fees']],
      ['transaction_fees', ['transaction_fees']],
      ['processing_fees', ['processing_fees', 'payment_processing_fees']],
      ['shipping_labels', ['shipping_labels', 'shipping_cost', 'shipping']],
      ['marketing_fees', ['marketing', 'marketing_fees', 'etsy_ads_fees']],
      ['offsite_ads_fees', ['offsite_ads', 'offsite_ads_fees']],
      ['vat_tax', ['vat', 'tax', 'vat_and_tax']],
      ['refunds', ['refunds', 'total_refunds']],
      ['net_profit', ['net_profit', 'net_amount', 'net']],
    ];
    for (const [targetKey, sourceKeys] of fields) {
      if (ledgerSummary[targetKey] !== undefined) continue;
      for (const sk of sourceKeys) {
        if (summaryNode[sk] !== undefined && summaryNode[sk] !== null) {
          const val = num(summaryNode[sk], Number.NaN);
          if (Number.isFinite(val)) {
            ledgerSummary[targetKey] = val;
            break;
          }
        }
      }
    }

    const summaryCurr =
      detectCurrencyCode(summaryNode.currency ?? summaryNode.currency_code ?? summaryNode.currencyCode) || detectedCurr;
    if (summaryCurr) ledgerSummary.currency = summaryCurr;

    if (Object.keys(ledgerSummary).length > 0 || rows.length > 0) {
      savedSummary = 1;
      await mergeDailyShopSnapshot({
        userId,
        connectionId,
        etsyShopId,
        currencyCode: summaryCurr,
        scalarUpdates: {
          ...(rows.length > 0 ? { ledger_entry_count: rows.length } : {}),
          ...(sumNet !== 0 ? { ledger_net_amount: Math.round(sumNet * 100) / 100 } : {}),
          ...(sumFees > 0 ? { ledger_fees_amount: Math.round(sumFees * 100) / 100 } : {}),
        },
        ledgerSummaryMerge: {
          ...ledgerSummary,
          synced_at: nowIso,
        },
      });
    }
  }

  return Math.max(rows.length, savedSummary);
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
  for (const r of candidates.slice(0, 250)) {
    const txId = Math.trunc(num(r.transaction_id ?? r.id, 0));
    const listingId = Math.trunc(num(r.listing_id, 0));
    const buyerUserId = Math.trunc(num(r.buyer_user_id, 0));
    const rating = Math.max(1, Math.min(5, Math.trunc(num(r.rating, 5))));
    const createdAt = isoDate(r.create_timestamp ?? r.created_timestamp ?? r.created_at, nowIso);
    const updatedAt = optionalIsoDate(r.update_timestamp ?? r.updated_timestamp);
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
      buyer_user_id: buyerUserId > 0 ? buyerUserId : null,
      rating,
      review_text: str(r.review ?? r.review_text ?? r.message).slice(0, 3000) || null,
      language: str(r.language).slice(0, 16) || null,
      image_url_fullxfull: str(r.image_url_fullxfull ?? r.image_url).slice(0, 500) || null,
      review_created_at: createdAt,
      review_updated_at: updatedAt,
      raw_json: r,
      synced_at: nowIso,
    });
  }

  if (rows.length > 0) {
    for (let i = 0; i < rows.length; i += 100) {
      const { error } = await admin
        .from('etsy_shop_reviews')
        .upsert(rows.slice(i, i + 100), { onConflict: 'etsy_connection_id,review_key' });
      if (!error && i === 0) {
        void pushToCpanelIngest('reviews', rows);
      }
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
  const root = asRecord(rawPayload);

  // Handle /conversations/unread-tag-counts
  if (root && Array.isArray(root.system_tags) && connectionId) {
    await mergeDailyShopSnapshot({
      userId,
      connectionId,
      etsyShopId,
      rawShopMerge: { message_tag_counts: root.system_tags },
    });
    return root.system_tags.length;
  }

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
  for (const c of candidates.slice(0, 150)) {
    const convoId = str(c.conversation_id ?? c.thread_id ?? c.id);
    if (!convoId) continue;
    const otherUser = asRecord(c.other_user) || asRecord(c.buyer) || asRecord(c.sender) || {};
    const lastMsg = asRecord(c.last_message) || {};
    const snippet = str(
      lastMsg.message ??
        lastMsg.body ??
        c.last_message_snippet ??
        c.excerpt ??
        c.snippet ??
        c.message ??
        c.title ??
        c.subject
    ).slice(0, 1000);

    // Try extracting order ID from title like "Help with order #4295220247"
    let linkedReceiptId = Math.trunc(num(c.receipt_id ?? c.order_id, 0)) || null;
    if (!linkedReceiptId && typeof c.title === 'string') {
      const om = c.title.match(/#(\d{7,14})/);
      if (om && om[1]) linkedReceiptId = Math.trunc(Number(om[1]));
    }

    rows.push({
      user_id: userId,
      etsy_connection_id: connectionId,
      etsy_shop_id: etsyShopId,
      conversation_id: convoId.slice(0, 120),
      buyer_name:
        str(c.buyer_name ?? otherUser.display_name ?? otherUser.real_name ?? otherUser.name).slice(0, 140) || null,
      buyer_username: str(c.buyer_username ?? otherUser.login_name ?? otherUser.username).slice(0, 120) || null,
      linked_receipt_id: linkedReceiptId,
      linked_listing_id: Math.trunc(num(c.listing_id, 0)) || null,
      last_message_snippet: snippet || null,
      last_message_from:
        c.last_message_from === 'seller' || c.is_from_seller || c.has_replied ? 'seller' : 'buyer',
      unread_count: Math.max(0, Math.trunc(num(c.unread_count ?? (c.is_unread ? 1 : 0), 0))),
      status: c.is_archived ? 'archived' : c.is_spam ? 'spam' : 'open',
      last_message_at: isoDate(
        lastMsg.create_date ?? lastMsg.created_timestamp ?? c.last_message_date ?? c.updated_at,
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
  rawPayload: unknown,
  sourceUrl?: string
): Promise<number> {
  const admin = createAdminClient();
  const root = asRecord(rawPayload);
  if (!root) return 0;

  const dataNode = asRecord(root.data) || asRecord(root.output) || root;
  const campaignNode = asRecord(dataNode.campaign);
  const campaignStatsNode = asRecord(dataNode.campaignShopStats);
  const summary =
    asRecord(dataNode.summary) ||
    asRecord(dataNode.stats) ||
    asRecord(dataNode.totals) ||
    campaignStatsNode ||
    asRecord(root.summary) ||
    asRecord(root.stats) ||
    dataNode;

  const perListingRaw = extractArrayCandidates(rawPayload, [
    'promoted_listings',
    'listings',
    'campaigns',
    'ad_listings',
    'results',
    'items',
  ]).slice(0, 150);

  const perListingNormalized = perListingRaw
    .map((l) => {
      const lid = Math.trunc(num(l.listing_id ?? l.listingId ?? l.id, 0));
      if (!lid) return null;
      const spend = Math.max(0, num(l.spend ?? l.ad_spend ?? l.cost ?? l.spendInCents, 0));
      const revenue = Math.max(0, num(l.revenue ?? l.revenue_from_ads ?? l.sales_revenue, 0));
      return {
        listing_id: lid,
        title: str(l.title ?? l.listing_title ?? l.listingTitle).slice(0, 200) || `Listing #${lid}`,
        is_promoted: l.is_promoted !== undefined ? Boolean(l.is_promoted) : l.isPromoted !== undefined ? Boolean(l.isPromoted) : true,
        spend,
        clicks: Math.max(0, Math.trunc(num(l.clicks ?? l.clickCount ?? l.click_count, 0))),
        views: Math.max(0, Math.trunc(num(l.views ?? l.impressions ?? l.impressionCount ?? l.impression_count, 0))),
        orders: Math.max(0, Math.trunc(num(l.orders ?? l.orders_from_ads ?? l.orderCount ?? l.order_count, 0))),
        revenue,
        roas: spend > 0 ? Math.round((revenue / spend) * 100) / 100 : num(l.roas, 0),
        image_url: str(l.image_url ?? l.imageUrl) || null,
      };
    })
    .filter((x): x is NonNullable<typeof x> => Boolean(x));

  let spend = Math.max(0, num(summary.spend ?? summary.ad_spend ?? summary.cost ?? summary.total_spend ?? summary.totalSpend, 0));
  let clicks = Math.max(0, Math.trunc(num(summary.clicks ?? summary.total_clicks ?? summary.clickCount ?? summary.totalClicks, 0)));
  let views = Math.max(0, Math.trunc(num(summary.views ?? summary.impressions ?? summary.total_views ?? summary.impressionCount ?? summary.totalImpressions, 0)));
  let orders = Math.max(0, Math.trunc(num(summary.orders ?? summary.orders_from_ads ?? summary.total_orders ?? summary.orderCount ?? summary.totalOrders, 0)));
  let revenue = Math.max(0, num(summary.revenue ?? summary.revenue_from_ads ?? summary.total_revenue ?? summary.totalRevenue, 0));

  // Daily budget from camelCase /etsyads (campaign.totalDailyBudget is in cents, or totalDailyBudgetFormatted "$1.00")
  let dailyBudget = Math.max(0, num(summary.daily_budget ?? summary.budget ?? dataNode.daily_budget, 0));
  if (dailyBudget === 0 && campaignNode) {
    if (campaignNode.totalDailyBudgetFormattedNoCurrencySymbol) {
      dailyBudget = num(campaignNode.totalDailyBudgetFormattedNoCurrencySymbol, 0);
    } else if (typeof campaignNode.totalDailyBudget === 'number') {
      dailyBudget = Math.round((campaignNode.totalDailyBudget / 100) * 100) / 100;
    }
  }

  if (spend === 0 && clicks === 0 && views === 0 && perListingNormalized.length > 0) {
    spend = Math.round(perListingNormalized.reduce((s, x) => s + x.spend, 0) * 100) / 100;
    clicks = perListingNormalized.reduce((s, x) => s + x.clicks, 0);
    views = perListingNormalized.reduce((s, x) => s + x.views, 0);
    orders = perListingNormalized.reduce((s, x) => s + x.orders, 0);
    revenue = Math.round(perListingNormalized.reduce((s, x) => s + x.revenue, 0) * 100) / 100;
  }

  // Extra structured ad domains (Offsite Ads, Attribution Events, Listing Groups)
  const extraAdsRaw: Record<string, unknown> = {};
  if (asRecord(root.performanceStats)) {
    extraAdsRaw.offsite_ads = root;
  } else if (sourceUrl?.includes('offsite-ads-data/ad-traffic') && Array.isArray(root.stats)) {
    extraAdsRaw.offsite_ads_traffic = root.stats;
  } else if (sourceUrl?.includes('offsite-ads-data/channel-performance') && Array.isArray(root.list)) {
    extraAdsRaw.offsite_ads_channels = root.list;
  } else if (Array.isArray(root.attributionEvents)) {
    extraAdsRaw.attribution_events = root.attributionEvents;
  } else if (sourceUrl?.includes('prolist/listing-groups') && Array.isArray(root.groups)) {
    extraAdsRaw.ad_listing_groups = root.groups;
  }

  const hasExtraAds = Object.keys(extraAdsRaw).length > 0;
  if (spend === 0 && clicks === 0 && views === 0 && revenue === 0 && dailyBudget === 0 && perListingNormalized.length === 0 && !hasExtraAds) {
    return 0;
  }

  const roas = spend > 0 ? Math.round((revenue / spend) * 100) / 100 : num(summary.roas, 0);
  const currency =
    detectCurrencyCode(summary.currency ?? summary.currency_code ?? summary.currencyCode ?? dataNode.currency_code) ||
    detectCurrencyCode(campaignNode?.totalDailyBudgetFormatted) ||
    'USD';
  const today = new Date().toISOString().slice(0, 10);

  const { data: existingAds } = await admin
    .from('etsy_ads_snapshots')
    .select('spend, clicks, views, orders_from_ads, revenue_from_ads, roas, daily_budget, per_listing_json, currency, raw_json')
    .eq('user_id', userId)
    .eq('shop_name', shopName.slice(0, 140))
    .eq('snapshot_date', today)
    .maybeSingle();

  const prevRaw = asRecord(existingAds?.raw_json) || {};
  const mergedRaw = {
    ...prevRaw,
    ...(hasExtraAds ? extraAdsRaw : root),
    ...(dailyBudget > 0 ? { daily_budget: dailyBudget } : {}),
    ...(perListingNormalized.length > 0 ? { per_listing: perListingNormalized } : {}),
  };

  const finalSpend = spend > 0 ? spend : Number(existingAds?.spend || 0);
  const finalClicks = clicks > 0 ? clicks : Number(existingAds?.clicks || 0);
  const finalViews = views > 0 ? views : Number(existingAds?.views || 0);
  const finalOrders = orders > 0 ? orders : Number(existingAds?.orders_from_ads || 0);
  const finalRevenue = revenue > 0 ? revenue : Number(existingAds?.revenue_from_ads || 0);
  const finalBudget = dailyBudget > 0 ? dailyBudget : Number(existingAds?.daily_budget || 0);
  const finalPerListing =
    perListingNormalized.length > 0 ? perListingNormalized : asArray(existingAds?.per_listing_json);
  const finalRoas = finalSpend > 0 ? Math.round((finalRevenue / finalSpend) * 100) / 100 : roas;

  const adsRow: Record<string, unknown> = {
    user_id: userId,
    shop_name: shopName.slice(0, 140),
    snapshot_date: today,
    spend: finalSpend,
    clicks: finalClicks,
    views: finalViews,
    orders_from_ads: finalOrders,
    revenue_from_ads: finalRevenue,
    roas: finalRoas,
    daily_budget: finalBudget,
    per_listing_json: finalPerListing,
    currency: currency !== 'USD' || !existingAds?.currency ? currency : existingAds.currency,
    source: 'extension_passive',
    raw_json: mergedRaw,
    captured_at: new Date().toISOString(),
  };

  let { error } = await admin
    .from('etsy_ads_snapshots')
    .upsert(adsRow, { onConflict: 'user_id,shop_name,snapshot_date' });

  if (error && !isMissingTableError(error.code, error.message)) {
    delete adsRow.daily_budget;
    delete adsRow.per_listing_json;
    const retry = await admin
      .from('etsy_ads_snapshots')
      .upsert(adsRow, { onConflict: 'user_id,shop_name,snapshot_date' });
    error = retry.error;
  }

  if (!error) {
    void pushToCpanelIngest('extension_scrape', {
      type: 'ads_passive',
      user_id: userId,
      shop_name: shopName,
      spend: finalSpend,
      clicks: finalClicks,
      views: finalViews,
      orders: finalOrders,
      revenue: finalRevenue,
      roas: finalRoas,
      currency: adsRow.currency,
      per_listing_count: finalPerListing.length,
    });
  }

  return error && !isMissingTableError(error.code, error.message) ? 0 : Math.max(1, perListingNormalized.length);
}

async function ingestMarketing(
  userId: string,
  connectionId: string | null,
  etsyShopId: number,
  rawPayload: unknown,
  sourceUrl?: string
): Promise<number> {
  if (!connectionId) return 0;
  const root = asRecord(rawPayload);
  if (!root && !Array.isArray(rawPayload)) return 0;

  const sections = extractArrayCandidates(rawPayload, ['sections', 'shop_sections']);
  const shippingProfiles = extractArrayCandidates(rawPayload, ['shipping_profiles', 'shippingProfiles']);
  const returnPolicies = extractArrayCandidates(rawPayload, ['return_policies', 'returnPolicies']);
  const productionPartners = extractArrayCandidates(rawPayload, ['production_partners']);
  const promotions = extractArrayCandidates(rawPayload, [
    'targeted_offers',
    'promotions',
    'coupons',
    'sales',
    'discounts',
  ]);

  const lowerUrl = (sourceUrl || '').toLowerCase();
  const genericResults = extractArrayCandidates(rawPayload, ['results', 'items']);

  const finalSections = sections.length > 0 ? sections : lowerUrl.includes('section') ? genericResults : [];
  const finalShipping =
    shippingProfiles.length > 0 ? shippingProfiles : lowerUrl.includes('shipping-profile') ? genericResults : [];
  const finalReturns =
    returnPolicies.length > 0 ? returnPolicies : lowerUrl.includes('return-polic') ? genericResults : [];
  const finalPartners =
    productionPartners.length > 0 ? productionPartners : lowerUrl.includes('production-partner') ? genericResults : [];
  const finalPromos =
    promotions.length > 0
      ? promotions
      : lowerUrl.includes('promotion') || lowerUrl.includes('coupon') || lowerUrl.includes('sales-coupons')
        ? genericResults
        : [];

  const shareAndSave = lowerUrl.includes('share-and-save') && root ? root : null;

  const totalItems =
    finalSections.length +
    finalShipping.length +
    finalReturns.length +
    finalPartners.length +
    finalPromos.length;

  await mergeDailyShopSnapshot({
    userId,
    connectionId,
    etsyShopId,
    sectionsJson: finalSections,
    shippingProfilesJson: finalShipping,
    returnPoliciesJson: finalReturns,
    productionPartnersJson: finalPartners,
    rawShopMerge: {
      ...(finalPromos.length > 0 ? { promotions: finalPromos } : {}),
      ...(finalShipping.length > 0 ? { shipping_profiles: finalShipping } : {}),
      ...(finalSections.length > 0 ? { sections: finalSections } : {}),
      ...(finalReturns.length > 0 ? { return_policies: finalReturns } : {}),
      ...(shareAndSave ? { share_and_save: shareAndSave } : {}),
    },
  });

  return Math.max(totalItems, root ? 1 : 0);
}

async function ingestShopOverview(
  userId: string,
  connectionId: string | null,
  etsyShopId: number,
  shopName: string,
  meta: ExtensionShopMeta,
  rawPayload: unknown,
  sourceUrl?: string
): Promise<{ listings: number; stats: number }> {
  let statsCount = 0;
  const root = asRecord(rawPayload);
  const lowerUrl = (sourceUrl || '').toLowerCase();

  // Route Mission Control shop health, Star Seller, violations, activity & badges into raw_shop_json cleanly
  if (connectionId && root) {
    const rawShopMerge: Record<string, unknown> = {};
    if (lowerUrl.includes('star-seller-data') || root.currentReviewPeriodData) {
      rawShopMerge.star_seller = root;
      statsCount = 1;
    } else if (lowerUrl.includes('search-dashboard-data') || root.hasShopCompletenessIssues !== undefined) {
      rawShopMerge.search_visibility = root;
      statsCount = 1;
    } else if (lowerUrl.includes('content-compliance-violations-data') || root.violations) {
      rawShopMerge.policy_violations = root.violations ?? root;
      statsCount = 1;
    } else if (lowerUrl.includes('dashboard/activity') || root.feed) {
      rawShopMerge.recent_activity = root.feed ?? root;
      statsCount = 1;
    } else if (lowerUrl.includes('nav-badge-counts') || root.counts) {
      rawShopMerge.nav_badges = root.counts ?? root;
      statsCount = 1;
    } else if (lowerUrl.includes('mission-control/shop-data')) {
      rawShopMerge.mission_control_shop_data = root;
      statsCount = 1;
    } else if (meta.transactionSoldCount || meta.listingActiveCount || meta.reviewCount) {
      Object.assign(rawShopMerge, root);
      statsCount = 1;
    }

    if (Object.keys(rawShopMerge).length > 0 || meta.transactionSoldCount || meta.listingActiveCount || meta.reviewCount) {
      await mergeDailyShopSnapshot({
        userId,
        connectionId,
        etsyShopId,
        currencyCode: meta.currencyCode,
        scalarUpdates: {
          ...(meta.transactionSoldCount ? { transaction_sold_count: Math.trunc(meta.transactionSoldCount) } : {}),
          ...(meta.listingActiveCount ? { listing_active_count: Math.trunc(meta.listingActiveCount) } : {}),
          ...(meta.reviewCount ? { review_count: Math.trunc(meta.reviewCount) } : {}),
          ...(meta.reviewAverage ? { review_average: Math.round(meta.reviewAverage * 100) / 100 } : {}),
        },
        rawShopMerge,
      });
    }
  }

  let listingsCount = 0;
  if (root && Array.isArray(root.listings) && root.listings.length > 0) {
    listingsCount = await ingestListings(userId, connectionId, etsyShopId, shopName, root, sourceUrl);
  }
  if (root && root.stats && typeof root.stats === 'object') {
    statsCount += await ingestStats(userId, connectionId, etsyShopId, shopName, root.stats, sourceUrl);
  }

  return { listings: listingsCount, stats: statsCount };
}

export async function processExtensionCapture(params: {
  userId: string;
  category: ExtensionCaptureCategory;
  payload: unknown;
  shopMeta?: ExtensionShopMeta;
  sourceUrl?: string;
  sourceType?: 'extension_passive' | 'extension_active';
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
    marketing: 0,
    rawArchived: 0,
  };

  if (params.category === 'shop_overview') {
    const res = await ingestShopOverview(
      params.userId,
      conn.connectionId,
      conn.etsyShopId,
      conn.shopName,
      inferred,
      params.payload,
      params.sourceUrl
    );
    counts.listings = res.listings;
    counts.stats = res.stats;
  } else if (params.category === 'orders') {
    const res = await ingestOrders(
      params.userId,
      conn.connectionId,
      conn.etsyShopId,
      params.payload,
      conn.currencyCode,
      params.sourceUrl
    );
    counts.orders = res.orders;
    counts.transactions = res.transactions;
  } else if (params.category === 'listings') {
    counts.listings = await ingestListings(
      params.userId,
      conn.connectionId,
      conn.etsyShopId,
      conn.shopName,
      params.payload,
      params.sourceUrl
    );
  } else if (params.category === 'stats') {
    counts.stats = await ingestStats(
      params.userId,
      conn.connectionId,
      conn.etsyShopId,
      conn.shopName,
      params.payload,
      params.sourceUrl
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
    counts.ads = await ingestAds(params.userId, conn.shopName, params.payload, params.sourceUrl);
  } else if (params.category === 'marketing') {
    counts.marketing = await ingestMarketing(
      params.userId,
      conn.connectionId,
      conn.etsyShopId,
      params.payload,
      params.sourceUrl
    );
  }

  const itemCount =
    counts.orders +
    counts.listings +
    counts.stats +
    counts.finances +
    counts.reviews +
    counts.messages +
    counts.ads +
    counts.marketing;

  const archived = await archiveRawSyncPayload({
    userId: params.userId,
    connectionId: conn.connectionId,
    etsyShopId: conn.etsyShopId,
    shopName: conn.shopName,
    category: params.category,
    sourceType: params.sourceType || 'extension_passive',
    endpointPath: params.sourceUrl || null,
    itemCount,
    payload: params.payload,
  });
  if (archived) counts.rawArchived = 1;

  return {
    connectionId: conn.connectionId,
    etsyShopId: conn.etsyShopId,
    shopName: conn.shopName,
    counts,
  };
}
