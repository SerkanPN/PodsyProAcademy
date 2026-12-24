import crypto from 'node:crypto';
import { createAdminClient } from '@/lib/supabase/admin';
import {
  buildEtsyHeaders,
  isMissingTableError,
  toUsdAmount,
} from '@/lib/etsy/server';
import {
  isDigitalListingType,
  normalizeListing,
  normalizeReviews,
  normalizeShop,
  normalizeShopSections,
  type RawEtsyListing,
  type RawEtsyReview,
  type RawEtsyShop,
} from '@/lib/etsy/normalize';
import { upsertListingsIntoPool, upsertShopIntoPool } from '@/lib/etsy/pool.server';
import { pushToCpanelIngest } from '@/lib/etsy/cpanel-sync.server';
import type { EtsySearchListing } from '@/components/etsy/EtsyShellTypes';

export interface FullShopSyncContext {
  userId: string;
  connectionId: string;
  etsyShopId: number;
  accessToken: string;
  currencyCode: string;
  shopData: RawEtsyShop | null;
  receiptsSummary: {
    count: number;
    grossRevenueUsd: number;
    shippingRevenueUsd: number;
    discountTotalUsd: number;
    taxTotalUsd: number;
  };
}

export interface FullShopSyncResult {
  snapshotDate: string;
  endpointsOk: Record<string, boolean>;
  listingCounts: {
    active: number;
    digital: number;
    inactive: number;
    draft: number;
    soldOut: number;
    expired: number;
  };
  listingSnapshotsWritten: number;
  transactionsWritten: number;
  reviewsWritten: number;
  ledgerEntriesWritten: number;
  paymentsWritten: number;
  shopSnapshotWritten: boolean;
}

function moneyToDecimal(val?: { amount?: number; divisor?: number } | null): number {
  if (!val || typeof val.amount !== 'number') return 0;
  const div = val.divisor && val.divisor > 0 ? val.divisor : 100;
  return Math.round((val.amount / div) * 100) / 100;
}

function tsToIso(sec?: number | null): string | null {
  if (!sec || !Number.isFinite(sec) || sec <= 0) return null;
  try {
    return new Date(sec * 1000).toISOString();
  } catch {
    return null;
  }
}

async function fetchJsonSafe(
  url: string,
  headers: Record<string, string>,
  timeoutMs = 12_000
): Promise<{ ok: boolean; status: number; data: Record<string, unknown> | null }> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, {
      headers,
      cache: 'no-store',
      signal: controller.signal,
    });
    if (!res.ok) return { ok: false, status: res.status, data: null };
    const data = (await res.json()) as Record<string, unknown>;
    return { ok: true, status: res.status, data };
  } catch {
    return { ok: false, status: 0, data: null };
  } finally {
    clearTimeout(timer);
  }
}

function getTodayUtcDate(): string {
  return new Date().toISOString().slice(0, 10);
}

/**
 * Pulls EVERY usable read-only Etsy Open API v3 OAuth endpoint for a connected
 * shop WITHOUT stripping any returned fields. Stores raw JSON plus indexed
 * columns for receipts, buyer details, addresses, variations (size/color),
 * reviews, ledger entries, payments, shipping/return/readiness profiles,
 * production partners, holiday preferences, listings, and daily deltas.
 */
export async function runFullShopIntelSnapshot(
  ctx: FullShopSyncContext
): Promise<FullShopSyncResult> {
  const headers = buildEtsyHeaders(ctx.accessToken);
  const baseShopUrl = `https://openapi.etsy.com/v3/application/shops/${ctx.etsyShopId}`;
  const snapshotDate = getTodayUtcDate();
  const ninetyDaysAgoSec = Math.floor(Date.now() / 1000) - 90 * 86400;
  const nowSec = Math.floor(Date.now() / 1000);

  const [
    activeRes,
    inactiveRes,
    draftRes,
    soldOutRes,
    expiredRes,
    featuredRes,
    sectionsRes,
    reviewsRes,
    transactionsRes,
    ledgerRes,
    shippingProfilesRes,
    returnPoliciesRes,
    productionPartnersRes,
    readinessRes,
    holidayRes,
  ] = await Promise.allSettled([
    fetchJsonSafe(`${baseShopUrl}/listings?state=active&limit=100&includes=Images,Videos`, headers, 12_000),
    fetchJsonSafe(`${baseShopUrl}/listings?state=inactive&limit=100`, headers),
    fetchJsonSafe(`${baseShopUrl}/listings?state=draft&limit=100`, headers),
    fetchJsonSafe(`${baseShopUrl}/listings?state=sold_out&limit=100`, headers),
    fetchJsonSafe(`${baseShopUrl}/listings?state=expired&limit=100`, headers),
    fetchJsonSafe(`${baseShopUrl}/listings/featured?limit=25&includes=Images`, headers),
    fetchJsonSafe(`${baseShopUrl}/sections`, headers),
    fetchJsonSafe(`${baseShopUrl}/reviews?limit=100`, headers),
    fetchJsonSafe(`${baseShopUrl}/transactions?limit=100`, headers),
    fetchJsonSafe(
      `${baseShopUrl}/payment-account/ledger-entries?min_created=${ninetyDaysAgoSec}&max_created=${nowSec}&limit=100`,
      headers
    ),
    fetchJsonSafe(`${baseShopUrl}/shipping-profiles`, headers),
    fetchJsonSafe(`${baseShopUrl}/policies/return`, headers),
    fetchJsonSafe(`${baseShopUrl}/production-partners`, headers),
    fetchJsonSafe(`${baseShopUrl}/readiness-state-definitions`, headers),
    fetchJsonSafe(`${baseShopUrl}/holiday-preferences`, headers),
  ]);

  const unpack = (r: PromiseSettledResult<{ ok: boolean; status: number; data: Record<string, unknown> | null }>) =>
    r.status === 'fulfilled' ? r.value : { ok: false, status: 0, data: null };

  const activeData = unpack(activeRes);
  const inactiveData = unpack(inactiveRes);
  const draftData = unpack(draftRes);
  const soldOutData = unpack(soldOutRes);
  const expiredData = unpack(expiredRes);
  const featuredData = unpack(featuredRes);
  const sectionsData = unpack(sectionsRes);
  const reviewsData = unpack(reviewsRes);
  const txData = unpack(transactionsRes);
  const ledgerData = unpack(ledgerRes);
  const shippingData = unpack(shippingProfilesRes);
  const returnData = unpack(returnPoliciesRes);
  const partnersData = unpack(productionPartnersRes);
  const readinessData = unpack(readinessRes);
  const holidayData = unpack(holidayRes);

  const rawLedger = Array.isArray(ledgerData.data?.results)
    ? (ledgerData.data.results as Array<Record<string, unknown>>)
    : [];

  // Pull full Payment records linked to ledger entries (up to 100 IDs)
  let rawPayments: Array<Record<string, unknown>> = [];
  let paymentsEndpointOk = false;
  const ledgerEntryIds = rawLedger
    .map((e) => Number(e.entry_id || 0))
    .filter((id) => id > 0)
    .slice(0, 100);
  if (ledgerEntryIds.length > 0) {
    const qs = ledgerEntryIds.map((id) => `ledger_entry_ids=${id}`).join('&');
    const payRes = await fetchJsonSafe(
      `${baseShopUrl}/payment-account/ledger-entries/payments?${qs}`,
      headers,
      10_000
    );
    if (payRes.ok && Array.isArray(payRes.data?.results)) {
      rawPayments = payRes.data.results as Array<Record<string, unknown>>;
      paymentsEndpointOk = true;
    }
  }

  const endpointsOk: Record<string, boolean> = {
    shop: Boolean(ctx.shopData),
    listings_active: activeData.ok,
    listings_inactive: inactiveData.ok,
    listings_draft: draftData.ok,
    listings_sold_out: soldOutData.ok,
    listings_expired: expiredData.ok,
    featured_listings: featuredData.ok,
    sections: sectionsData.ok,
    reviews: reviewsData.ok,
    transactions: txData.ok,
    ledger_entries: ledgerData.ok,
    payments: paymentsEndpointOk,
    shipping_profiles: shippingData.ok,
    return_policies: returnData.ok,
    production_partners: partnersData.ok,
    readiness_profiles: readinessData.ok,
    holiday_preferences: holidayData.ok,
  };

  const normalizedShop = ctx.shopData ? normalizeShop(ctx.shopData) : null;
  const rawActiveListings = Array.isArray(activeData.data?.results)
    ? (activeData.data.results as RawEtsyListing[])
    : [];
  const rawListingById = new Map<number, RawEtsyListing>();
  for (const rl of rawActiveListings) {
    if (rl.listing_id) rawListingById.set(Number(rl.listing_id), rl);
  }
  const activeListings: EtsySearchListing[] = rawActiveListings.map((r) =>
    normalizeListing(r, normalizedShop || undefined)
  );

  const sections = sectionsData.ok ? normalizeShopSections(sectionsData.data?.results) : [];
  const rawReviews = Array.isArray(reviewsData.data?.results)
    ? (reviewsData.data.results as Array<Record<string, unknown>>)
    : [];
  const { reviews: normalizedReviews, summary: reviewsSummary } = normalizeReviews(
    rawReviews as RawEtsyReview[]
  );

  if (normalizedShop) {
    if (sections.length > 0) normalizedShop.sections = sections;
    if (normalizedReviews.length > 0) {
      normalizedShop.reviews = normalizedReviews.slice(0, 100);
      normalizedShop.reviews_summary = reviewsSummary;
    }
    if (featuredData.ok && Array.isArray(featuredData.data?.results)) {
      normalizedShop.featured_listings = (featuredData.data.results as RawEtsyListing[]).map((r) =>
        normalizeListing(r, normalizedShop)
      );
    }
  }

  // Enrich top 8 active listings with FULL inventory & digital files JSON
  const sampleListings = activeListings.slice(0, 8);
  const inventoryMap = new Map<number, Record<string, unknown>>();
  const rawInventoryMap = new Map<number, Record<string, unknown>>();
  const rawFilesMap = new Map<number, unknown[]>();
  const filesCountMap = new Map<number, number>();

  await Promise.allSettled(
    sampleListings.map(async (item) => {
      const [invRes, filesRes] = await Promise.allSettled([
        fetchJsonSafe(
          `https://openapi.etsy.com/v3/application/listings/${item.listing_id}/inventory`,
          headers,
          8_000
        ),
        item.is_digital
          ? fetchJsonSafe(`${baseShopUrl}/listings/${item.listing_id}/files`, headers, 8_000)
          : Promise.resolve(null),
      ]);

      if (invRes.status === 'fulfilled' && invRes.value.ok && invRes.value.data) {
        rawInventoryMap.set(item.listing_id, invRes.value.data);
        const products = Array.isArray(invRes.value.data.products)
          ? (invRes.value.data.products as Array<Record<string, unknown>>)
          : [];
        const skus = products
          .map((p) => (p.sku ? String(p.sku) : ''))
          .filter(Boolean);
        const minOfferPrice = products.reduce<number | null>((acc, p) => {
          const offerings = Array.isArray(p.offerings)
            ? (p.offerings as Array<Record<string, unknown>>)
            : [];
          for (const o of offerings) {
            const pr = o.price as { amount?: number; divisor?: number } | undefined;
            if (pr?.amount) {
              const val = Math.round((pr.amount / (pr.divisor || 100)) * 100) / 100;
              if (acc === null || val < acc) return val;
            }
          }
          return acc;
        }, null);
        inventoryMap.set(item.listing_id, {
          variants_count: products.length,
          sku_sample: skus.slice(0, 30),
          min_offering_price: minOfferPrice,
        });
      }

      if (filesRes.status === 'fulfilled' && filesRes.value && filesRes.value.ok && filesRes.value.data) {
        const filesArr = Array.isArray(filesRes.value.data.results)
          ? filesRes.value.data.results
          : [];
        rawFilesMap.set(item.listing_id, filesArr);
        filesCountMap.set(item.listing_id, filesArr.length);
      }
    })
  );

  // Full Admin Client writes
  const admin = createAdminClient();
  const nowIso = new Date().toISOString();
  let shopSnapshotWritten = false;
  let listingSnapshotsWritten = 0;
  let transactionsWritten = 0;
  let reviewsWritten = 0;
  let ledgerEntriesWritten = 0;
  let paymentsWritten = 0;

  // 1. Persist ALL Shop Transactions (size, color, variations, personalization, coupons, raw JSON)
  const rawTx = Array.isArray(txData.data?.results)
    ? (txData.data.results as Array<Record<string, unknown>>)
    : [];
  const txRows = rawTx
    .filter((t) => Number(t.transaction_id || 0) > 0)
    .map((t) => {
      const priceObj = t.price as { amount?: number; divisor?: number; currency_code?: string } | undefined;
      const shipObj = t.shipping_cost as { amount?: number; divisor?: number } | undefined;
      return {
        user_id: ctx.userId,
        etsy_connection_id: ctx.connectionId,
        etsy_shop_id: ctx.etsyShopId,
        transaction_id: Number(t.transaction_id),
        receipt_id: t.receipt_id ? Number(t.receipt_id) : null,
        listing_id: t.listing_id ? Number(t.listing_id) : null,
        product_id: t.product_id ? Number(t.product_id) : null,
        buyer_user_id: t.buyer_user_id ? Number(t.buyer_user_id) : null,
        seller_user_id: t.seller_user_id ? Number(t.seller_user_id) : null,
        title: t.title ? String(t.title) : null,
        description: t.description ? String(t.description) : null,
        transaction_type: t.transaction_type ? String(t.transaction_type) : null,
        sku: t.sku ? String(t.sku) : null,
        quantity: Math.max(1, Number(t.quantity || 1)),
        price_amount: moneyToDecimal(priceObj),
        shipping_cost_amount: moneyToDecimal(shipObj),
        currency: String(priceObj?.currency_code || ctx.currencyCode || 'USD'),
        is_digital: Boolean(t.is_digital),
        file_data: t.file_data ? String(t.file_data) : null,
        variations_json: Array.isArray(t.variations) ? t.variations : [],
        product_data_json: Array.isArray(t.product_data) ? t.product_data : [],
        shipping_method: t.shipping_method ? String(t.shipping_method) : null,
        shipping_upgrade: t.shipping_upgrade ? String(t.shipping_upgrade) : null,
        expected_ship_date: tsToIso(t.expected_ship_date as number | undefined),
        buyer_coupon: Number(t.buyer_coupon || 0),
        shop_coupon: Number(t.shop_coupon || 0),
        paid_at: tsToIso(t.paid_timestamp as number | undefined),
        shipped_at: tsToIso(t.shipped_timestamp as number | undefined),
        tx_created_at: tsToIso((t.created_timestamp || t.create_timestamp) as number | undefined),
        raw_json: t,
        synced_at: nowIso,
      };
    });

  if (txRows.length > 0) {
    try {
      const { error } = await admin
        .from('etsy_shop_transactions')
        .upsert(txRows, { onConflict: 'etsy_connection_id,transaction_id' });
      if (!error) transactionsWritten = txRows.length;
    } catch {
      // Migration 0019 may not be applied yet
    }
  }

  // 2. Persist ALL Shop Reviews (full raw JSON including buyer_user_id & photos)
  const reviewRows = rawReviews.map((r) => {
    const txId = r.transaction_id ? Number(r.transaction_id) : null;
    const listId = r.listing_id ? Number(r.listing_id) : null;
    const createdTs = Number(r.created_timestamp || r.create_timestamp || 0);
    const reviewKey = crypto
      .createHash('sha256')
      .update(`${ctx.etsyShopId}:${txId || listId || ''}:${createdTs}:${r.rating || ''}`)
      .digest('hex');
    return {
      user_id: ctx.userId,
      etsy_connection_id: ctx.connectionId,
      etsy_shop_id: ctx.etsyShopId,
      review_key: reviewKey,
      listing_id: listId,
      transaction_id: txId,
      buyer_user_id: r.buyer_user_id ? Number(r.buyer_user_id) : null,
      rating: Math.max(1, Math.min(5, Number(r.rating || 5))),
      review_text: r.review ? String(r.review) : null,
      language: r.language ? String(r.language) : null,
      image_url_fullxfull: r.image_url_fullxfull ? String(r.image_url_fullxfull) : null,
      review_created_at: tsToIso(createdTs || null),
      review_updated_at: tsToIso((r.updated_timestamp || r.update_timestamp) as number | undefined),
      raw_json: r,
      synced_at: nowIso,
    };
  });

  if (reviewRows.length > 0) {
    try {
      const { error } = await admin
        .from('etsy_shop_reviews')
        .upsert(reviewRows, { onConflict: 'etsy_connection_id,review_key' });
      if (!error) reviewsWritten = reviewRows.length;
    } catch {
      // Optional before migration 0019
    }
  }

  // 3. Persist ALL Ledger Entries
  let ledgerNet = 0;
  let ledgerFees = 0;
  const ledgerByType: Record<string, { count: number; total: number }> = {};

  const ledgerRows = rawLedger
    .filter((e) => Number(e.entry_id || 0) > 0)
    .map((e) => {
      const rawAmt = Number(e.amount || 0) / 100;
      const balanceVal = Number(e.balance || 0) / 100;
      const type = String(e.ledger_type || 'other');
      ledgerNet += rawAmt;
      if (rawAmt < 0 && type.toLowerCase().includes('fee')) {
        ledgerFees += Math.abs(rawAmt);
      }
      const prev = ledgerByType[type] || { count: 0, total: 0 };
      prev.count += 1;
      prev.total = Math.round((prev.total + rawAmt) * 100) / 100;
      ledgerByType[type] = prev;

      return {
        user_id: ctx.userId,
        etsy_connection_id: ctx.connectionId,
        etsy_shop_id: ctx.etsyShopId,
        entry_id: Number(e.entry_id),
        ledger_id: e.ledger_id ? Number(e.ledger_id) : null,
        sequence_number: e.sequence_number ? Number(e.sequence_number) : null,
        ledger_type: type,
        reference_type: e.reference_type ? String(e.reference_type) : null,
        reference_id: e.reference_id !== undefined && e.reference_id !== null ? String(e.reference_id) : null,
        description: e.description ? String(e.description) : null,
        amount: Math.round(rawAmt * 100) / 100,
        balance: Math.round(balanceVal * 100) / 100,
        currency: String(e.currency || ctx.currencyCode || 'USD'),
        payment_adjustments_json: Array.isArray(e.payment_adjustments) ? e.payment_adjustments : [],
        entry_created_at: tsToIso((e.created_timestamp || e.create_date) as number | undefined),
        raw_json: e,
        synced_at: nowIso,
      };
    });

  if (ledgerRows.length > 0) {
    try {
      const { error } = await admin
        .from('etsy_shop_ledger_entries')
        .upsert(ledgerRows, { onConflict: 'etsy_connection_id,entry_id' });
      if (!error) ledgerEntriesWritten = ledgerRows.length;
    } catch {
      // Optional before migration 0019
    }
  }

  // 4. Persist ALL Payments records
  const paymentRows = rawPayments
    .filter((p) => Number(p.payment_id || 0) > 0)
    .map((p) => ({
      user_id: ctx.userId,
      etsy_connection_id: ctx.connectionId,
      etsy_shop_id: ctx.etsyShopId,
      payment_id: Number(p.payment_id),
      receipt_id: p.receipt_id ? Number(p.receipt_id) : null,
      buyer_user_id: p.buyer_user_id ? Number(p.buyer_user_id) : null,
      status: p.status ? String(p.status) : null,
      currency: String(p.currency || p.shop_currency || ctx.currencyCode || 'USD'),
      amount_gross: moneyToDecimal(p.amount_gross as { amount?: number; divisor?: number }),
      amount_fees: moneyToDecimal(p.amount_fees as { amount?: number; divisor?: number }),
      amount_net: moneyToDecimal(p.amount_net as { amount?: number; divisor?: number }),
      adjusted_gross: moneyToDecimal(p.adjusted_gross as { amount?: number; divisor?: number }),
      adjusted_fees: moneyToDecimal(p.adjusted_fees as { amount?: number; divisor?: number }),
      adjusted_net: moneyToDecimal(p.adjusted_net as { amount?: number; divisor?: number }),
      payment_adjustments_json: Array.isArray(p.payment_adjustments) ? p.payment_adjustments : [],
      payment_created_at: tsToIso((p.created_timestamp || p.create_timestamp) as number | undefined),
      raw_json: p,
      synced_at: nowIso,
    }));

  if (paymentRows.length > 0) {
    try {
      const { error } = await admin
        .from('etsy_shop_payments')
        .upsert(paymentRows, { onConflict: 'etsy_connection_id,payment_id' });
      if (!error) paymentsWritten = paymentRows.length;
    } catch {
      // Optional before migration 0019
    }
  }

  // Summarize top-selling listings
  let txUnits = 0;
  const txListingCounts = new Map<number, number>();
  for (const t of rawTx) {
    const qty = Math.max(1, Number(t.quantity || 1));
    txUnits += qty;
    const lid = Number(t.listing_id || 0);
    if (lid > 0) txListingCounts.set(lid, (txListingCounts.get(lid) || 0) + qty);
  }
  const topTxListings = Array.from(txListingCounts.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 15)
    .map(([listing_id, units]) => ({ listing_id, units }));

  // Listing counts by state
  const activeCount = Number(
    ctx.shopData?.listing_active_count ?? activeData.data?.count ?? activeListings.length
  );
  const digitalCount = Number(
    ctx.shopData?.digital_listing_count ??
      activeListings.filter((l) => l.is_digital || isDigitalListingType(l.listing_type)).length
  );
  const inactiveCount = Number(inactiveData.data?.count ?? 0);
  const draftCount = Number(draftData.data?.count ?? 0);
  const soldOutCount = Number(soldOutData.data?.count ?? 0);
  const expiredCount = Number(expiredData.data?.count ?? 0);

  const totalSales = Number(ctx.shopData?.transaction_sold_count || 0);
  const reviewCount = Number(ctx.shopData?.review_count || 0);
  const reviewAvg = Number(ctx.shopData?.review_average || 0);
  const numFavorers = Number(ctx.shopData?.num_favorers || 0);
  const grossRevUsd = Math.round(ctx.receiptsSummary.grossRevenueUsd * 100) / 100;

  const rawShippingProfiles = Array.isArray(shippingData.data?.results)
    ? shippingData.data.results
    : [];
  const rawReturnPolicies = Array.isArray(returnData.data?.results)
    ? returnData.data.results
    : [];
  const rawProductionPartners = Array.isArray(partnersData.data?.results)
    ? partnersData.data.results
    : [];
  const rawReadinessProfiles = Array.isArray(readinessData.data?.results)
    ? readinessData.data.results
    : [];
  const holidayPrefs = Array.isArray(holidayData.data?.results)
    ? holidayData.data.results
    : [];

  const policiesJson = ctx.shopData ? { ...ctx.shopData } : {};

  const ledgerSummaryJson = {
    entry_count: rawLedger.length,
    payments_count: rawPayments.length,
    net_amount: Math.round(ledgerNet * 100) / 100,
    fees_amount: Math.round(ledgerFees * 100) / 100,
    by_type: ledgerByType,
    tx_count: rawTx.length,
    tx_units: txUnits,
    top_tx_listings: topTxListings,
  };

  // Previous shop snapshot for daily deltas
  let prevShopSnap: Record<string, unknown> | null = null;
  try {
    const { data, error } = await admin
      .from('etsy_shop_daily_snapshots')
      .select(
        'transaction_sold_count, review_count, num_favorers, listing_active_count, gross_revenue_usd'
      )
      .eq('etsy_connection_id', ctx.connectionId)
      .lt('snapshot_date', snapshotDate)
      .order('snapshot_date', { ascending: false })
      .limit(1)
      .maybeSingle();
    if (!error && data) prevShopSnap = data;
  } catch {
    // Migration 0018 may not exist yet
  }

  const deltaSales = prevShopSnap ? totalSales - Number(prevShopSnap.transaction_sold_count || 0) : 0;
  const deltaReviews = prevShopSnap ? reviewCount - Number(prevShopSnap.review_count || 0) : 0;
  const deltaFavorers = prevShopSnap ? numFavorers - Number(prevShopSnap.num_favorers || 0) : 0;
  const deltaActiveListings = prevShopSnap
    ? activeCount - Number(prevShopSnap.listing_active_count || 0)
    : 0;
  const deltaRevenueUsd = prevShopSnap
    ? Math.round((grossRevUsd - Number(prevShopSnap.gross_revenue_usd || 0)) * 100) / 100
    : 0;

  const baseShopSnapshotRow = {
    user_id: ctx.userId,
    etsy_connection_id: ctx.connectionId,
    etsy_shop_id: ctx.etsyShopId,
    snapshot_date: snapshotDate,
    currency_code: ctx.currencyCode || 'USD',
    transaction_sold_count: totalSales,
    listing_active_count: activeCount,
    digital_listing_count: digitalCount,
    inactive_listing_count: inactiveCount,
    draft_listing_count: draftCount,
    sold_out_listing_count: soldOutCount,
    expired_listing_count: expiredCount,
    num_favorers: numFavorers,
    review_count: reviewCount,
    review_average: reviewAvg,
    receipts_count_window: ctx.receiptsSummary.count,
    gross_revenue_usd: grossRevUsd,
    shipping_revenue_usd: Math.round(ctx.receiptsSummary.shippingRevenueUsd * 100) / 100,
    discount_total_usd: Math.round(ctx.receiptsSummary.discountTotalUsd * 100) / 100,
    tax_total_usd: Math.round(ctx.receiptsSummary.taxTotalUsd * 100) / 100,
    ledger_entry_count: rawLedger.length,
    ledger_net_amount: Math.round(ledgerNet * 100) / 100,
    ledger_fees_amount: Math.round(ledgerFees * 100) / 100,
    delta_sales: deltaSales,
    delta_reviews: deltaReviews,
    delta_favorers: deltaFavorers,
    delta_active_listings: deltaActiveListings,
    delta_revenue_usd: deltaRevenueUsd,
    sections_json: sections,
    policies_json: policiesJson,
    shipping_profiles_json: rawShippingProfiles,
    return_policies_json: rawReturnPolicies,
    production_partners_json: rawProductionPartners,
    readiness_profiles_json: rawReadinessProfiles,
    holiday_prefs_json: holidayPrefs,
    ledger_summary_json: ledgerSummaryJson,
    reviews_summary_json: reviewsSummary,
    endpoint_status_json: endpointsOk,
    updated_at: nowIso,
  };

  const fullShopSnapshotRow = {
    ...baseShopSnapshotRow,
    raw_shop_json: ctx.shopData || {},
    raw_shipping_profiles_json: rawShippingProfiles,
    raw_return_policies_json: rawReturnPolicies,
    raw_production_partners_json: rawProductionPartners,
    raw_readiness_profiles_json: rawReadinessProfiles,
  };

  try {
    const { error } = await admin
      .from('etsy_shop_daily_snapshots')
      .upsert(fullShopSnapshotRow, { onConflict: 'etsy_connection_id,snapshot_date' });
    if (!error) {
      shopSnapshotWritten = true;
    } else if (!isMissingTableError(error.code, error.message)) {
      // Fallback if migration 0019 columns haven't been added yet
      const { error: fbErr } = await admin
        .from('etsy_shop_daily_snapshots')
        .upsert(baseShopSnapshotRow, { onConflict: 'etsy_connection_id,snapshot_date' });
      if (!fbErr) shopSnapshotWritten = true;
    }
  } catch {
    // Non-fatal
  }

  // Upsert daily listing snapshots with full raw listing, inventory & files JSON
  const listingIds = activeListings.map((l) => l.listing_id).filter((id) => id > 0);
  const prevListingMap = new Map<number, { views: number; num_favorers: number; quantity: number }>();

  if (listingIds.length > 0) {
    try {
      const { data: prevRows, error } = await admin
        .from('etsy_listing_daily_snapshots')
        .select('listing_id, views, num_favorers, quantity, snapshot_date')
        .in('listing_id', listingIds)
        .lt('snapshot_date', snapshotDate)
        .order('snapshot_date', { ascending: false })
        .limit(listingIds.length * 2);

      if (!error && Array.isArray(prevRows)) {
        for (const row of prevRows) {
          const lid = Number(row.listing_id);
          if (!prevListingMap.has(lid)) {
            prevListingMap.set(lid, {
              views: Number(row.views || 0),
              num_favorers: Number(row.num_favorers || 0),
              quantity: Number(row.quantity || 0),
            });
          }
        }
      }
    } catch {
      // Non-fatal
    }
  }

  const baseListingRows = activeListings
    .filter((l) => l.listing_id > 0)
    .map((l) => {
      const prev = prevListingMap.get(l.listing_id);
      return {
        listing_id: l.listing_id,
        shop_id: ctx.etsyShopId,
        user_id: ctx.userId,
        snapshot_date: snapshotDate,
        state: l.state || 'active',
        price: Number.isFinite(l.price) ? l.price : 0,
        currency_code: l.currency_code || ctx.currencyCode || 'USD',
        views: Math.max(0, Math.round(l.views || 0)),
        num_favorers: Math.max(0, Math.round(l.num_favorers || 0)),
        quantity: Math.max(0, Math.round(l.quantity || 0)),
        is_digital: Boolean(l.is_digital || isDigitalListingType(l.listing_type)),
        has_variations: Boolean(l.has_variations),
        has_video: Boolean(l.videos && l.videos.length > 0),
        delta_views: prev ? Math.max(0, Math.round(l.views || 0)) - prev.views : 0,
        delta_favs: prev ? Math.max(0, Math.round(l.num_favorers || 0)) - prev.num_favorers : 0,
        delta_quantity: prev ? Math.max(0, Math.round(l.quantity || 0)) - prev.quantity : 0,
        inventory_summary_json: inventoryMap.get(l.listing_id) || {},
        files_count: filesCountMap.get(l.listing_id) || 0,
      };
    });

  const fullListingRows = baseListingRows.map((row) => ({
    ...row,
    raw_listing_json: rawListingById.get(row.listing_id) || {},
    raw_inventory_json: rawInventoryMap.get(row.listing_id) || {},
    raw_files_json: rawFilesMap.get(row.listing_id) || [],
  }));

  if (fullListingRows.length > 0) {
    try {
      const { error } = await admin
        .from('etsy_listing_daily_snapshots')
        .upsert(fullListingRows, { onConflict: 'listing_id,snapshot_date' });
      if (!error) {
        listingSnapshotsWritten = fullListingRows.length;
      } else if (!isMissingTableError(error.code, error.message)) {
        const { error: fbErr } = await admin
          .from('etsy_listing_daily_snapshots')
          .upsert(baseListingRows, { onConflict: 'listing_id,snapshot_date' });
        if (!fbErr) listingSnapshotsWritten = baseListingRows.length;
      }
    } catch {
      // Non-fatal
    }
  }

  // Feed pools & optional cPanel HTTPS archive in parallel
  await Promise.all([
    normalizedShop ? upsertShopIntoPool(ctx.userId, normalizedShop) : Promise.resolve(),
    activeListings.length > 0 ? upsertListingsIntoPool(ctx.userId, activeListings) : Promise.resolve(),
    pushToCpanelIngest('shop_snapshot', fullShopSnapshotRow),
    fullListingRows.length > 0
      ? pushToCpanelIngest('listing_snapshots', fullListingRows)
      : Promise.resolve(),
    rawReviews.length > 0 ? pushToCpanelIngest('reviews', rawReviews) : Promise.resolve(),
    txRows.length > 0 ? pushToCpanelIngest('transactions_full', txRows) : Promise.resolve(),
    ledgerRows.length > 0 ? pushToCpanelIngest('ledger_full', ledgerRows) : Promise.resolve(),
    paymentRows.length > 0 ? pushToCpanelIngest('payments_full', paymentRows) : Promise.resolve(),
  ]);

  return {
    snapshotDate,
    endpointsOk,
    listingCounts: {
      active: activeCount,
      digital: digitalCount,
      inactive: inactiveCount,
      draft: draftCount,
      soldOut: soldOutCount,
      expired: expiredCount,
    },
    listingSnapshotsWritten,
    transactionsWritten,
    reviewsWritten,
    ledgerEntriesWritten,
    paymentsWritten,
    shopSnapshotWritten,
  };
}

/**
 * Helper to extract financial totals from Etsy receipts.
 */
export function summarizeReceiptFinancials(
  receipts: Array<{
    is_paid?: boolean;
    grandtotal?: { amount: number; divisor: number; currency_code?: string };
    total_shipping_cost?: { amount: number; divisor: number; currency_code?: string };
    discount_amt?: { amount: number; divisor: number; currency_code?: string };
    total_tax_cost?: { amount: number; divisor: number; currency_code?: string };
    total_vat_cost?: { amount: number; divisor: number; currency_code?: string };
  }>,
  fallbackCurrency: string
): {
  grossRevenueUsd: number;
  shippingRevenueUsd: number;
  discountTotalUsd: number;
  taxTotalUsd: number;
} {
  let grossRevenueUsd = 0;
  let shippingRevenueUsd = 0;
  let discountTotalUsd = 0;
  let taxTotalUsd = 0;

  for (const r of receipts) {
    if (r.is_paid === false) continue;
    if (r.grandtotal?.amount) {
      grossRevenueUsd += toUsdAmount(
        r.grandtotal.amount / (r.grandtotal.divisor || 100),
        r.grandtotal.currency_code || fallbackCurrency
      );
    }
    if (r.total_shipping_cost?.amount) {
      shippingRevenueUsd += toUsdAmount(
        r.total_shipping_cost.amount / (r.total_shipping_cost.divisor || 100),
        r.total_shipping_cost.currency_code || fallbackCurrency
      );
    }
    if (r.discount_amt?.amount) {
      discountTotalUsd += toUsdAmount(
        r.discount_amt.amount / (r.discount_amt.divisor || 100),
        r.discount_amt.currency_code || fallbackCurrency
      );
    }
    if (r.total_tax_cost?.amount) {
      taxTotalUsd += toUsdAmount(
        r.total_tax_cost.amount / (r.total_tax_cost.divisor || 100),
        r.total_tax_cost.currency_code || fallbackCurrency
      );
    }
    if (r.total_vat_cost?.amount) {
      taxTotalUsd += toUsdAmount(
        r.total_vat_cost.amount / (r.total_vat_cost.divisor || 100),
        r.total_vat_cost.currency_code || fallbackCurrency
      );
    }
  }

  return {
    grossRevenueUsd: Math.round(grossRevenueUsd * 100) / 100,
    shippingRevenueUsd: Math.round(shippingRevenueUsd * 100) / 100,
    discountTotalUsd: Math.round(discountTotalUsd * 100) / 100,
    taxTotalUsd: Math.round(taxTotalUsd * 100) / 100,
  };
}
