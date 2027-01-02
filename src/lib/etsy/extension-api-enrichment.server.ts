import { createAdminClient } from '@/lib/supabase/admin';
import { executeEtsyApiCall } from '@/lib/etsy/endpoints.server';
import { isEtsyApiConfigured } from '@/lib/etsy/server';
import { upsertListingsIntoPool } from '@/lib/etsy/pool.server';
import { pushToCpanelIngest } from '@/lib/etsy/cpanel-sync.server';
import {
  archiveRawSyncPayload,
  mergeDailyShopSnapshot,
} from '@/lib/etsy/extension-sync-normalizer.server';
import type { EtsySearchListing } from '@/components/etsy/EtsyShellTypes';

export interface EtsyOpenApiEnrichmentResult {
  enriched: boolean;
  reason?: string;
  etsyShopId: number | null;
  shopName: string | null;
  currencyCode: string | null;
  transactionSoldCount: number;
  listingActiveCount: number;
  reviewCount: number;
  reviewAverage: number;
  listingsFetched: number;
  reviewsFetched: number;
  sectionsFetched: number;
  featuredFetched: number;
  receiptItemsEnriched: number;
}

interface RawV3Money {
  amount?: number;
  divisor?: number;
  currency_code?: string;
}

interface RawV3Shop {
  shop_id?: number;
  shop_name?: string;
  title?: string | null;
  announcement?: string | null;
  currency_code?: string | null;
  url?: string | null;
  icon_url_fullxfull?: string | null;
  image_url_760x100?: string | null;
  transaction_sold_count?: number;
  listing_active_count?: number;
  digital_listing_count?: number;
  review_count?: number;
  review_average?: number;
  num_favorers?: number;
  create_date?: number;
  created_timestamp?: number;
  is_vacation?: boolean;
  vacation_message?: string | null;
  sale_message?: string | null;
  digital_sale_message?: string | null;
  languages?: string[];
  [key: string]: unknown;
}

interface RawV3Listing {
  listing_id?: number;
  shop_id?: number;
  title?: string;
  description?: string;
  state?: string;
  price?: RawV3Money;
  views?: number;
  num_favorers?: number;
  quantity?: number;
  listing_type?: string;
  is_digital?: boolean;
  tags?: string[];
  materials?: string[];
  url?: string;
  taxonomy_id?: number;
  shop_section_id?: number;
  shipping_profile_id?: number;
  creation_timestamp?: number;
  original_creation_timestamp?: number;
  last_modified_timestamp?: number;
  has_variations?: boolean;
  images?: Array<{ url_570xN?: string; url_fullxfull?: string; url_170x135?: string }>;
  videos?: Array<{ video_id?: number; video_url?: string; thumbnail_url?: string }>;
  [key: string]: unknown;
}

interface RawV3Review {
  shop_id?: number;
  listing_id?: number;
  transaction_id?: number;
  buyer_user_id?: number;
  rating?: number;
  review?: string | null;
  language?: string | null;
  image_url_fullxfull?: string | null;
  create_timestamp?: number;
  created_timestamp?: number;
  update_timestamp?: number;
  updated_timestamp?: number;
  [key: string]: unknown;
}

function parseMoney(m?: RawV3Money | number | null): { amount: number; currency: string | null } {
  if (typeof m === 'number' && Number.isFinite(m)) {
    return { amount: Math.round(m * 100) / 100, currency: null };
  }
  if (m && typeof m === 'object') {
    const raw = Number(m.amount);
    const div = Number(m.divisor || 100);
    const val = Number.isFinite(raw) && div > 0 ? Math.round((raw / div) * 100) / 100 : 0;
    const curr =
      typeof m.currency_code === 'string' && /^[A-Z]{3}$/i.test(m.currency_code.trim())
        ? m.currency_code.trim().toUpperCase()
        : null;
    return { amount: val, currency: curr };
  }
  return { amount: 0, currency: null };
}

function toIso(ts?: number | null): string {
  if (typeof ts === 'number' && Number.isFinite(ts) && ts > 0) {
    const ms = ts > 1e12 ? ts : ts * 1000;
    const d = new Date(ms);
    if (!Number.isNaN(d.getTime())) return d.toISOString();
  }
  return new Date().toISOString();
}

function mapRawV3Listing(
  item: RawV3Listing,
  shopId: number,
  shopName: string,
  fallbackCurrency: string
): EtsySearchListing | null {
  const lid = Number(item.listing_id || 0);
  if (!Number.isFinite(lid) || lid <= 0) return null;

  const { amount, currency } = parseMoney(item.price);
  const views = Math.max(0, Math.trunc(Number(item.views || 0)));
  const favs = Math.max(0, Math.trunc(Number(item.num_favorers || 0)));
  const isDigital = Boolean(item.is_digital || item.listing_type === 'download');
  const firstImg = Array.isArray(item.images) && item.images.length > 0 ? item.images[0] : null;
  const imageUrl = firstImg?.url_570xN || firstImg?.url_fullxfull || firstImg?.url_170x135 || null;
  const createdTs = Number(item.original_creation_timestamp || item.creation_timestamp || 0) || undefined;

  return {
    listing_id: Math.trunc(lid),
    shop_id: shopId,
    shop_name: shopName,
    title: String(item.title || `Listing #${lid}`).trim().slice(0, 400),
    description: String(item.description || '').slice(0, 8000),
    state: String(item.state || 'active').toLowerCase(),
    price: amount,
    currency_code: (currency || fallbackCurrency || 'USD').toUpperCase(),
    views,
    num_favorers: favs,
    quantity: Math.max(0, Math.trunc(Number(item.quantity || 0))),
    listing_type: isDigital ? 'download' : 'physical',
    is_digital: isDigital,
    tags: Array.isArray(item.tags)
      ? item.tags.map((t) => String(t || '').trim()).filter(Boolean).slice(0, 13)
      : [],
    materials: Array.isArray(item.materials)
      ? item.materials.map((m) => String(m || '').trim()).filter(Boolean).slice(0, 13)
      : [],
    url: item.url || `https://www.etsy.com/listing/${Math.trunc(lid)}`,
    image_url: imageUrl,
    creation_timestamp: createdTs,
    last_modified_timestamp: Number(item.last_modified_timestamp || 0) || undefined,
    fav_rate: views > 0 ? Math.round((favs / views) * 1000) / 10 : 0,
  };
}

/**
 * Full-depth Etsy Open API v3 enrichment (public keystring, zero OAuth needed):
 * 1. Official shop profile (exact shop_id, currency_code, sales, reviews, favorers, announcement, policies, digital count)
 * 2. ALL active listings paginated up to 10 pages (1,000 listings) with Images & Videos
 * 3. Featured listings + Shop Sections
 * 4. Shop Reviews paginated up to 4 pages (400 reviews)
 * 5. Batch enrichment for ANY listing IDs referenced in receipts/reviews missing from active catalog
 * 6. Full raw JSON archival into `etsy_raw_sync_payloads` + non-destructive merge into `etsy_shop_daily_snapshots`
 */
export async function enrichShopFromEtsyOpenApi(params: {
  userId: string;
  connectionId: string | null;
  etsyShopId?: number | null;
  shopName?: string | null;
}): Promise<EtsyOpenApiEnrichmentResult> {
  const empty: EtsyOpenApiEnrichmentResult = {
    enriched: false,
    etsyShopId: params.etsyShopId ?? null,
    shopName: params.shopName ?? null,
    currencyCode: null,
    transactionSoldCount: 0,
    listingActiveCount: 0,
    reviewCount: 0,
    reviewAverage: 0,
    listingsFetched: 0,
    reviewsFetched: 0,
    sectionsFetched: 0,
    featuredFetched: 0,
    receiptItemsEnriched: 0,
  };

  if (!isEtsyApiConfigured()) {
    return { ...empty, reason: 'ETSY_API_KEY not configured' };
  }

  const cleanName =
    params.shopName && params.shopName.trim() && params.shopName.trim() !== 'My Etsy Shop'
      ? params.shopName.trim()
      : null;
  const candidateId =
    params.etsyShopId && Number.isFinite(params.etsyShopId) && params.etsyShopId > 0
      ? Math.trunc(params.etsyShopId)
      : null;

  if (!cleanName && !candidateId) {
    return { ...empty, reason: 'Neither shopName nor etsyShopId available' };
  }

  // 1. Fetch official Shop record via getShop (by ID) or findShops (by name)
  let officialShop: RawV3Shop | null = null;

  if (candidateId) {
    const res = await executeEtsyApiCall('getShop', null, { shop_id: candidateId }, {}, { timeoutMs: 9000 });
    if (res.ok && res.data && typeof res.data === 'object' && (res.data as RawV3Shop).shop_id) {
      officialShop = res.data as RawV3Shop;
    }
  }

  if (!officialShop && cleanName) {
    const searchRes = await executeEtsyApiCall(
      'findShops',
      null,
      {},
      { shop_name: cleanName, limit: 10 },
      { timeoutMs: 9000 }
    );
    if (searchRes.ok && searchRes.data && typeof searchRes.data === 'object') {
      const results = (searchRes.data as { results?: RawV3Shop[] }).results || [];
      const exact = results.find(
        (s) => typeof s.shop_name === 'string' && s.shop_name.toLowerCase() === cleanName.toLowerCase()
      );
      officialShop = exact || results[0] || null;
    }
  }

  if (!officialShop || !officialShop.shop_id) {
    return { ...empty, reason: 'Shop not found on Etsy Open API v3' };
  }

  const officialShopId = Math.trunc(Number(officialShop.shop_id));
  const officialShopName = String(officialShop.shop_name || cleanName || 'My Etsy Shop').trim().slice(0, 140);
  const officialCurrency =
    typeof officialShop.currency_code === 'string' && /^[A-Z]{3}$/i.test(officialShop.currency_code.trim())
      ? officialShop.currency_code.trim().toUpperCase()
      : 'USD';
  const officialShopUrl =
    officialShop.url || `https://www.etsy.com/shop/${encodeURIComponent(officialShopName)}`;
  const officialIconUrl = officialShop.icon_url_fullxfull || null;
  const totalSales = Math.max(0, Math.trunc(Number(officialShop.transaction_sold_count || 0)));
  const activeCount = Math.max(0, Math.trunc(Number(officialShop.listing_active_count || 0)));
  const digitalCount = Math.max(0, Math.trunc(Number(officialShop.digital_listing_count || 0)));
  const numFavorers = Math.max(0, Math.trunc(Number(officialShop.num_favorers || 0)));
  const reviewCount = Math.max(0, Math.trunc(Number(officialShop.review_count || 0)));
  const reviewAverage =
    Number.isFinite(Number(officialShop.review_average))
      ? Math.round(Number(officialShop.review_average) * 100) / 100
      : 0;

  const admin = createAdminClient();
  const nowIso = new Date().toISOString();
  const today = nowIso.slice(0, 10);

  // 2. Update etsy_connections + etsy_shops_pool + user_stores
  let connectionId = params.connectionId;
  if (!connectionId) {
    const { data: existingConn } = await admin
      .from('etsy_connections')
      .select('id')
      .eq('user_id', params.userId)
      .order('updated_at', { ascending: false })
      .limit(1)
      .maybeSingle();
    connectionId = existingConn?.id || null;
  }

  if (connectionId) {
    const updatePayload: Record<string, unknown> = {
      etsy_shop_id: officialShopId,
      shop_name: officialShopName,
      shop_url: officialShopUrl,
      icon_url: officialIconUrl,
      currency_code: officialCurrency,
      transaction_sold_count: totalSales,
      listing_active_count: activeCount,
      review_count: reviewCount,
      review_average: reviewAverage,
      etsy_connection_status: 'CONNECTED',
      last_synced_at: nowIso,
      updated_at: nowIso,
    };
    const { error: upErr } = await admin
      .from('etsy_connections')
      .update(updatePayload)
      .eq('id', connectionId);
    if (upErr) {
      delete updatePayload.etsy_shop_id;
      await admin.from('etsy_connections').update(updatePayload).eq('id', connectionId);
    }

    const { data: connRow } = await admin
      .from('etsy_connections')
      .select('user_store_id')
      .eq('id', connectionId)
      .maybeSingle();
    if (connRow?.user_store_id) {
      await admin
        .from('user_stores')
        .update({
          store_name: officialShopName,
          store_url: officialShopUrl,
          total_sales: totalSales,
          active_listings: activeCount,
          updated_at: nowIso,
        })
        .eq('id', connRow.user_store_id);
    }
  }

  await admin
    .from('etsy_shops_pool')
    .upsert(
      {
        shop_id: officialShopId,
        shop_name: officialShopName,
        title: officialShop.title ? String(officialShop.title).slice(0, 255) : null,
        url: officialShopUrl,
        icon_url: officialIconUrl,
        currency_code: officialCurrency,
        transaction_sold_count: totalSales,
        listing_active_count: activeCount,
        review_count: reviewCount,
        review_average: reviewAverage,
        last_seen_at: nowIso,
        last_fetched_by: params.userId,
      },
      { onConflict: 'shop_id' }
    )
    .then(() => undefined, () => undefined);

  // 3. Fetch Page 1 of Active Listings + Reviews + Shop Sections + Featured Listings in parallel
  const [listingsPage1, reviewsPage1, sectionsRes, featuredRes] = await Promise.all([
    executeEtsyApiCall(
      'findAllActiveListingsByShop',
      null,
      { shop_id: officialShopId },
      { limit: 100, offset: 0, includes: 'Images,Videos' },
      { timeoutMs: 12000 }
    ),
    executeEtsyApiCall(
      'getReviewsByShop',
      null,
      { shop_id: officialShopId },
      { limit: 100, offset: 0 },
      { timeoutMs: 10000 }
    ),
    executeEtsyApiCall(
      'getShopSections',
      null,
      { shop_id: officialShopId },
      {},
      { timeoutMs: 8000 }
    ),
    executeEtsyApiCall(
      'getFeaturedListingsByShop',
      null,
      { shop_id: officialShopId },
      { limit: 25, offset: 0 },
      { timeoutMs: 8000 }
    ),
  ]);

  // Paginate ALL remaining active listings (up to 10 pages = 1,000 listings)
  const rawListings: RawV3Listing[] = [];
  if (listingsPage1.ok && listingsPage1.data && typeof listingsPage1.data === 'object') {
    const p1 = listingsPage1.data as { count?: number; results?: RawV3Listing[] };
    const totalExpected = Math.min(1000, Number(p1.count || activeCount || 0));
    if (Array.isArray(p1.results)) rawListings.push(...p1.results);

    if (rawListings.length === 100 && totalExpected > 100) {
      const maxPages = Math.min(10, Math.ceil(totalExpected / 100));
      for (let page = 1; page < maxPages; page++) {
        const nextPage = await executeEtsyApiCall(
          'findAllActiveListingsByShop',
          null,
          { shop_id: officialShopId },
          { limit: 100, offset: page * 100, includes: 'Images,Videos' },
          { timeoutMs: 12000 }
        );
        if (!nextPage.ok || !nextPage.data || typeof nextPage.data !== 'object') break;
        const batch = (nextPage.data as { results?: RawV3Listing[] }).results || [];
        if (batch.length === 0) break;
        rawListings.push(...batch);
        if (batch.length < 100) break;
      }
    }
  }

  const poolListings: EtsySearchListing[] = [];
  const listingSnapshots: Record<string, unknown>[] = [];
  const listingLookup = new Map<number, EtsySearchListing>();

  for (const raw of rawListings) {
    const mapped = mapRawV3Listing(raw, officialShopId, officialShopName, officialCurrency);
    if (!mapped) continue;
    poolListings.push(mapped);
    listingLookup.set(mapped.listing_id, mapped);
    listingSnapshots.push({
      listing_id: mapped.listing_id,
      shop_id: officialShopId,
      user_id: params.userId,
      snapshot_date: today,
      state: mapped.state,
      price: mapped.price,
      currency_code: mapped.currency_code,
      views: mapped.views,
      num_favorers: mapped.num_favorers,
      quantity: mapped.quantity,
      is_digital: mapped.is_digital,
      has_variations: Boolean(raw.has_variations),
      has_video: Array.isArray(raw.videos) && raw.videos.length > 0,
      raw_listing_json: raw,
    });
  }

  if (poolListings.length > 0) {
    for (let i = 0; i < poolListings.length; i += 100) {
      await upsertListingsIntoPool(params.userId, poolListings.slice(i, i + 100));
    }
    for (let i = 0; i < listingSnapshots.length; i += 100) {
      const { error: snapErr } = await admin
        .from('etsy_listing_daily_snapshots')
        .upsert(listingSnapshots.slice(i, i + 100), { onConflict: 'listing_id,snapshot_date' });
      if (!snapErr && i === 0) {
        void pushToCpanelIngest('listing_snapshots', listingSnapshots);
      }
    }
  }

  // 4. Paginate Official Shop Reviews (up to 4 pages = 400 reviews)
  let reviewsFetched = 0;
  const rawReviews: RawV3Review[] = [];
  if (reviewsPage1.ok && reviewsPage1.data && typeof reviewsPage1.data === 'object') {
    const r1 = reviewsPage1.data as { count?: number; results?: RawV3Review[] };
    if (Array.isArray(r1.results)) rawReviews.push(...r1.results);
    const totalReviewsExpected = Math.min(400, Number(r1.count || reviewCount || 0));
    if (rawReviews.length === 100 && totalReviewsExpected > 100) {
      const maxRevPages = Math.min(4, Math.ceil(totalReviewsExpected / 100));
      for (let rp = 1; rp < maxRevPages; rp++) {
        const nextRev = await executeEtsyApiCall(
          'getReviewsByShop',
          null,
          { shop_id: officialShopId },
          { limit: 100, offset: rp * 100 },
          { timeoutMs: 10000 }
        );
        if (!nextRev.ok || !nextRev.data || typeof nextRev.data !== 'object') break;
        const batch = (nextRev.data as { results?: RawV3Review[] }).results || [];
        if (batch.length === 0) break;
        rawReviews.push(...batch);
        if (batch.length < 100) break;
      }
    }
  }

  if (connectionId && rawReviews.length > 0) {
    const reviewRows: Record<string, unknown>[] = [];
    for (const rv of rawReviews) {
      const txId = Math.trunc(Number(rv.transaction_id || 0));
      const lid = Math.trunc(Number(rv.listing_id || 0));
      const buyerUserId = Math.trunc(Number(rv.buyer_user_id || 0));
      const rating = Math.max(1, Math.min(5, Math.trunc(Number(rv.rating || 5))));
      const createdIso = toIso(rv.created_timestamp || rv.create_timestamp);
      const reviewKey =
        txId > 0 ? `tx_${txId}` : `api_${officialShopId}_${lid}_${createdIso.slice(0, 10)}_${rating}`;
      reviewRows.push({
        user_id: params.userId,
        etsy_connection_id: connectionId,
        etsy_shop_id: officialShopId,
        review_key: reviewKey.slice(0, 120),
        listing_id: lid > 0 ? lid : null,
        transaction_id: txId > 0 ? txId : null,
        buyer_user_id: buyerUserId > 0 ? buyerUserId : null,
        rating,
        review_text: rv.review ? String(rv.review).slice(0, 3000) : null,
        language: rv.language ? String(rv.language).slice(0, 16) : null,
        image_url_fullxfull: rv.image_url_fullxfull ? String(rv.image_url_fullxfull).slice(0, 500) : null,
        review_created_at: createdIso,
        raw_json: rv,
        synced_at: nowIso,
      });
    }
    for (let i = 0; i < reviewRows.length; i += 100) {
      const { error: revErr } = await admin
        .from('etsy_shop_reviews')
        .upsert(reviewRows.slice(i, i + 100), { onConflict: 'etsy_connection_id,review_key' });
      if (!revErr) {
        reviewsFetched += Math.min(100, reviewRows.length - i);
      }
    }
    if (reviewsFetched > 0) {
      void pushToCpanelIngest('reviews', reviewRows);
    }
  }

  // 5. Enrich ALL synced receipt line-items missing details via batch Open API v3
  let receiptItemsEnriched = 0;
  if (connectionId) {
    try {
      const { data: recentReceipts } = await admin
        .from('etsy_receipts')
        .select('id, items_json')
        .eq('etsy_connection_id', connectionId)
        .order('receipt_created_at', { ascending: false })
        .limit(120);

      if (Array.isArray(recentReceipts) && recentReceipts.length > 0) {
        const missingIds = new Set<number>();
        for (const rec of recentReceipts) {
          const items = Array.isArray(rec.items_json) ? rec.items_json : [];
          for (const it of items) {
            const lid = Number((it as Record<string, unknown>)?.listing_id || 0);
            if (lid > 0 && !listingLookup.has(lid)) {
              missingIds.add(Math.trunc(lid));
            }
          }
        }

        const missingArr = Array.from(missingIds).slice(0, 150);
        for (let b = 0; b < missingArr.length; b += 50) {
          const batchIds = missingArr.slice(b, b + 50);
          const batchRes = await executeEtsyApiCall(
            'getListingsByListingIds',
            null,
            {},
            { listing_ids: batchIds, includes: 'Images,Videos' },
            { timeoutMs: 10000 }
          );
          if (batchRes.ok && batchRes.data && typeof batchRes.data === 'object') {
            const batchItems = (batchRes.data as { results?: RawV3Listing[] }).results || [];
            const extraPool: EtsySearchListing[] = [];
            for (const raw of batchItems) {
              const mapped = mapRawV3Listing(raw, officialShopId, officialShopName, officialCurrency);
              if (mapped) {
                listingLookup.set(mapped.listing_id, mapped);
                extraPool.push(mapped);
              }
            }
            if (extraPool.length > 0) {
              await upsertListingsIntoPool(params.userId, extraPool);
            }
          }
        }

        for (const rec of recentReceipts) {
          const items = Array.isArray(rec.items_json) ? (rec.items_json as Record<string, unknown>[]) : [];
          let changed = false;
          const patched = items.map((it) => {
            const lid = Math.trunc(Number(it.listing_id || 0));
            const info = lid > 0 ? listingLookup.get(lid) : undefined;
            if (!info) return it;
            const next = { ...it };
            if (!next.title || String(next.title).startsWith('Listing #')) {
              next.title = info.title;
              changed = true;
            }
            if (!next.image_url && info.image_url) {
              next.image_url = info.image_url;
              changed = true;
            }
            if ((!next.price || Number(next.price) === 0) && info.price > 0) {
              next.price = info.price;
              changed = true;
            }
            return next;
          });
          if (changed) {
            receiptItemsEnriched += 1;
            await admin.from('etsy_receipts').update({ items_json: patched }).eq('id', rec.id);
          }
        }
      }
    } catch {
      // Non-blocking receipt enrichment
    }

    const sections =
      sectionsRes.ok && sectionsRes.data && typeof sectionsRes.data === 'object'
        ? (sectionsRes.data as { results?: unknown[] }).results || []
        : [];
    const featured =
      featuredRes.ok && featuredRes.data && typeof featuredRes.data === 'object'
        ? (featuredRes.data as { results?: RawV3Listing[] }).results || []
        : [];
    const featuredIds = featured.map((f) => Number(f.listing_id || 0)).filter((id) => id > 0);

    // Non-destructively merge official shop profile + sections + featured into daily snapshot
    await mergeDailyShopSnapshot({
      userId: params.userId,
      connectionId,
      etsyShopId: officialShopId,
      currencyCode: officialCurrency,
      scalarUpdates: {
        transaction_sold_count: totalSales,
        listing_active_count: activeCount,
        digital_listing_count: digitalCount,
        num_favorers: numFavorers,
        review_count: reviewCount,
        review_average: reviewAverage,
      },
      sectionsJson: sections,
      rawShopMerge: {
        ...officialShop,
        sections,
        featured_listing_ids: featuredIds,
        api_enriched_at: nowIso,
      },
    });

    // Archive official Open API v3 payload into raw archive table
    await archiveRawSyncPayload({
      userId: params.userId,
      connectionId,
      etsyShopId: officialShopId,
      shopName: officialShopName,
      category: 'shop_overview',
      sourceType: 'etsy_open_api',
      endpointPath: `https://openapi.etsy.com/v3/application/shops/${officialShopId}`,
      itemCount: poolListings.length + reviewsFetched + sections.length,
      payload: {
        shop: officialShop,
        sections,
        featured_listing_ids: featuredIds,
        listings_count: poolListings.length,
        reviews_count: reviewsFetched,
      },
    });

    return {
      enriched: true,
      etsyShopId: officialShopId,
      shopName: officialShopName,
      currencyCode: officialCurrency,
      transactionSoldCount: totalSales,
      listingActiveCount: activeCount,
      reviewCount,
      reviewAverage,
      listingsFetched: poolListings.length,
      reviewsFetched,
      sectionsFetched: sections.length,
      featuredFetched: featuredIds.length,
      receiptItemsEnriched,
    };
  }

  return {
    enriched: true,
    etsyShopId: officialShopId,
    shopName: officialShopName,
    currencyCode: officialCurrency,
    transactionSoldCount: totalSales,
    listingActiveCount: activeCount,
    reviewCount,
    reviewAverage,
    listingsFetched: poolListings.length,
    reviewsFetched,
    sectionsFetched: 0,
    featuredFetched: 0,
    receiptItemsEnriched,
  };
}
