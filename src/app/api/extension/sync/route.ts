import { NextRequest, NextResponse } from 'next/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { checkRateLimit } from '@/lib/security/validation';
import { isMissingTableError } from '@/lib/etsy/server';
import { pushToCpanelIngest } from '@/lib/etsy/cpanel-sync.server';
import { upsertListingsIntoPool } from '@/lib/etsy/pool.server';
import { normalizeKeywordText } from '@/lib/etsy/intel-automation.server';
import {
  authenticateExtensionRequest,
  buildExtensionCorsHeaders,
} from '@/lib/etsy/extension-auth.server';
import {
  processExtensionCapture,
  type ExtensionCaptureCategory,
  type ExtensionShopMeta,
} from '@/lib/etsy/extension-sync-normalizer.server';
import {
  enrichShopFromEtsyOpenApi,
  type EtsyOpenApiEnrichmentResult,
} from '@/lib/etsy/extension-api-enrichment.server';
import type { EtsySearchListing } from '@/components/etsy/EtsyShellTypes';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const maxDuration = 60;

const lastPassiveEnrichAt = new Map<string, number>();
const PASSIVE_ENRICH_TTL_MS = 10 * 60 * 1000;

function safeHttpUrl(raw: unknown, fallback: string): string {
  if (typeof raw !== 'string') return fallback;
  const trimmed = raw.trim();
  if (!trimmed) return fallback;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString();
    }
  } catch {
    return fallback;
  }
  return fallback;
}

function toPosInt(val: unknown, max = 1_000_000_000): number {
  const n = Number(val);
  if (!Number.isFinite(n) || n < 0) return 0;
  return Math.min(max, Math.round(n));
}

function toPosMoney(val: unknown, max = 10_000_000): number {
  const n = Number(val);
  if (!Number.isFinite(n) || n < 0) return 0;
  return Math.min(max, Math.round(n * 100) / 100);
}

async function logExtensionAction(params: {
  userId: string;
  actionType:
    | 'SALES_SCRAPE'
    | 'ADS_SCRAPE'
    | 'LISTING_SCRAPE'
    | 'SHOP_SCRAPE'
    | 'SEARCH_SCRAPE'
    | 'PASSIVE_CAPTURE'
    | 'ACTIVE_SHOP_SYNC'
    | 'WATCHLIST_ADD'
    | 'OTHER';
  shopName?: string | null;
  etsyShopId?: number | null;
  etsyListingId?: number | null;
  payload: Record<string, unknown>;
}) {
  const admin = createAdminClient();
  const baseRow = {
    user_id: params.userId,
    shop_name: params.shopName ? params.shopName.slice(0, 160) : null,
    etsy_shop_id: params.etsyShopId ?? null,
    etsy_listing_id: params.etsyListingId ?? null,
    payload: params.payload,
    status: 'PROCESSED',
  };
  const { error } = await admin.from('etsy_extension_actions').insert({
    ...baseRow,
    action_type: params.actionType,
  });
  if (error && !isMissingTableError(error.code, error.message)) {
    // Fallback to OTHER if CHECK constraint hasn't been migrated via 0028 yet
    if (params.actionType === 'PASSIVE_CAPTURE' || params.actionType === 'ACTIVE_SHOP_SYNC') {
      await admin.from('etsy_extension_actions').insert({
        ...baseRow,
        action_type: 'OTHER',
      });
    }
  }
}

export async function OPTIONS(request: NextRequest) {
  return new NextResponse(null, {
    status: 204,
    headers: buildExtensionCorsHeaders(request),
  });
}

export async function POST(request: NextRequest) {
  const corsHeaders = buildExtensionCorsHeaders(request);
  const auth = await authenticateExtensionRequest(request);
  if (!auth) {
    return NextResponse.json(
      { ok: false, error: 'Authentication required' },
      { status: 401, headers: corsHeaders }
    );
  }

  const rate = checkRateLimit(`ext:sync:${auth.userId}`, 60, 60_000);
  if (!rate.allowed) {
    return NextResponse.json(
      { ok: false, error: 'Too many requests' },
      {
        status: 429,
        headers: { ...corsHeaders, 'Retry-After': String(rate.retryAfterSeconds) },
      }
    );
  }

  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json(
      { ok: false, error: 'Invalid JSON payload' },
      { status: 400, headers: corsHeaders }
    );
  }

  const type = String(body.type || '').trim().toLowerCase();
  const admin = createAdminClient();

  if (type === 'listing_scrape') {
    const listingId = toPosInt(body.listingId, Number.MAX_SAFE_INTEGER);
    if (!listingId) {
      return NextResponse.json(
        { ok: false, error: 'Valid listingId is required' },
        { status: 400, headers: corsHeaders }
      );
    }

    const title = String(body.title || `Listing #${listingId}`).trim().slice(0, 500);
    const price = toPosMoney(body.price);
    const currency = String(body.currency || 'USD').trim().slice(0, 12) || 'USD';
    const shopName = body.shopName ? String(body.shopName).trim().slice(0, 160) : null;
    const shopId = body.shopId ? toPosInt(body.shopId, Number.MAX_SAFE_INTEGER) : null;
    const tags = Array.isArray(body.tags)
      ? body.tags.map((t) => String(t || '').trim().slice(0, 40)).filter(Boolean).slice(0, 13)
      : [];
    const imageUrl = body.imageUrl ? safeHttpUrl(body.imageUrl, '') || null : null;
    const listingUrl = safeHttpUrl(body.url, `https://www.etsy.com/listing/${listingId}`);

    const listingRecord: EtsySearchListing = {
      listing_id: listingId,
      title,
      description: String(body.description || '').slice(0, 12000),
      state: 'active',
      price,
      currency_code: currency,
      views: toPosInt(body.views),
      num_favorers: toPosInt(body.numFavorers),
      quantity: Math.max(1, toPosInt(body.quantity || 1)),
      listing_type: body.isDigital ? 'download' : 'physical',
      is_digital: Boolean(body.isDigital),
      tags,
      materials: [],
      url: listingUrl,
      image_url: imageUrl,
      shop_id: shopId,
      shop_name: shopName,
      shop_review_count: body.totalReviews ? toPosInt(body.totalReviews) : null,
      shop_review_average:
        body.itemAverage !== undefined && Number.isFinite(Number(body.itemAverage))
          ? Math.min(5, Math.max(0, Number(body.itemAverage)))
          : null,
    };

    await upsertListingsIntoPool(auth.userId, [listingRecord]);

    let savedToFavorites = false;
    const { error: favErr } = await admin.from('etsy_favorites').upsert(
      {
        user_id: auth.userId,
        item_type: 'listing',
        item_key: String(listingId),
        title,
        metadata_json: {
          listing_id: listingId,
          price,
          currency,
          url: listingUrl,
          image_url: imageUrl,
          views: listingRecord.views,
          num_favorers: listingRecord.num_favorers,
          quantity: listingRecord.quantity,
          is_digital: listingRecord.is_digital,
          listing_type: listingRecord.listing_type,
          tags,
          description: listingRecord.description.slice(0, 1500),
          shop_id: shopId,
          shop_name: shopName,
          creation_timestamp:
            body.creationTimestamp && Number.isFinite(Number(body.creationTimestamp))
              ? Number(body.creationTimestamp)
              : null,
          listing_age_days:
            body.listingAgeDays && Number.isFinite(Number(body.listingAgeDays))
              ? Number(body.listingAgeDays)
              : null,
          source: 'chrome-extension',
          saved_at: new Date().toISOString(),
        },
      },
      { onConflict: 'user_id,item_type,item_key' }
    );
    if (!favErr) savedToFavorites = true;

    const actionPayload = {
      action_type: 'LISTING_SCRAPE',
      etsy_listing_id: listingId,
      etsy_shop_id: shopId,
      shop_name: shopName,
      price,
      currency,
      totalReviews: listingRecord.shop_review_count,
      itemAverage: listingRecord.shop_review_average,
      tagsCount: tags.length,
      savedToFavorites,
    };

    await logExtensionAction({
      userId: auth.userId,
      actionType: 'LISTING_SCRAPE',
      shopName,
      etsyShopId: shopId,
      etsyListingId: listingId,
      payload: actionPayload,
    });

    void pushToCpanelIngest('listing', [listingRecord]);
    void pushToCpanelIngest('extension_scrape', actionPayload);

    return NextResponse.json(
      { ok: true, type, listingId, synced: true, savedToFavorites },
      { headers: corsHeaders }
    );
  }

  if (type === 'shop_scrape') {
    const shopName = String(body.shopName || '').trim().slice(0, 160);
    if (!shopName) {
      return NextResponse.json(
        { ok: false, error: 'shopName is required' },
        { status: 400, headers: corsHeaders }
      );
    }

    const totalSales = toPosInt(body.totalSales);
    const activeListings = toPosInt(body.activeListings);
    const shopId = body.shopId ? toPosInt(body.shopId, Number.MAX_SAFE_INTEGER) : null;
    const shopTitle = body.shopTitle ? String(body.shopTitle).trim().slice(0, 255) : null;
    const shopUrl = safeHttpUrl(
      body.url,
      `https://www.etsy.com/shop/${encodeURIComponent(shopName)}`
    );
    const iconUrl = body.iconUrl ? safeHttpUrl(body.iconUrl, '') || null : null;
    const reviewCount = body.reviewCount !== undefined ? toPosInt(body.reviewCount) : null;
    const reviewAverage =
      body.reviewAverage !== undefined && Number.isFinite(Number(body.reviewAverage))
        ? Math.min(5, Math.max(0, Number(body.reviewAverage)))
        : null;
    const createdTimestamp =
      body.createdTimestamp && Number.isFinite(Number(body.createdTimestamp))
        ? Number(body.createdTimestamp)
        : null;

    if (shopId) {
      await admin
        .from('etsy_shops_pool')
        .upsert(
          {
            shop_id: shopId,
            shop_name: shopName,
            title: shopTitle,
            url: shopUrl,
            icon_url: iconUrl,
            transaction_sold_count: totalSales,
            listing_active_count: activeListings,
            review_count: reviewCount ?? 0,
            review_average: reviewAverage ?? 0,
            last_seen_at: new Date().toISOString(),
            last_fetched_by: auth.userId,
          },
          { onConflict: 'shop_id' }
        )
        .then(() => undefined, () => undefined);
    }

    let savedToFavorites = false;
    const shopFavKey = shopId ? String(shopId) : shopName.toLowerCase();
    const { error: favErr } = await admin.from('etsy_favorites').upsert(
      {
        user_id: auth.userId,
        item_type: 'shop',
        item_key: shopFavKey,
        title: shopName,
        metadata_json: {
          shop_id: shopId,
          shop_name: shopName,
          shop_title: shopTitle,
          url: shopUrl,
          image_url: iconUrl,
          sales: totalSales,
          active_listings: activeListings,
          review_count: reviewCount,
          review_average: reviewAverage,
          created_timestamp: createdTimestamp,
          source: 'chrome-extension',
          saved_at: new Date().toISOString(),
        },
      },
      { onConflict: 'user_id,item_type,item_key' }
    );
    if (!favErr) savedToFavorites = true;

    const actionPayload = {
      action_type: 'SHOP_SCRAPE',
      etsy_shop_id: shopId,
      shop_name: shopName,
      totalSales,
      activeListings,
      isSalesPublic: Boolean(body.isSalesPublic),
      salesUrl: body.salesUrl ? safeHttpUrl(body.salesUrl, '') : null,
      savedToFavorites,
    };

    await logExtensionAction({
      userId: auth.userId,
      actionType: 'SHOP_SCRAPE',
      shopName,
      etsyShopId: shopId,
      payload: actionPayload,
    });

    void pushToCpanelIngest('extension_scrape', actionPayload);

    return NextResponse.json(
      { ok: true, type, shopName, synced: true, savedToFavorites },
      { headers: corsHeaders }
    );
  }

  if (type === 'sales_analysis') {
    const shopName = String(body.shopName || '').trim().slice(0, 160);
    if (!shopName) {
      return NextResponse.json(
        { ok: false, error: 'shopName is required' },
        { status: 400, headers: corsHeaders }
      );
    }

    const rawResults = Array.isArray(body.data) ? body.data : [];
    const normalizedResults = rawResults
      .slice(0, 500)
      .map((item) => {
        const rec = item as Record<string, unknown>;
        return {
          listingId: toPosInt(rec.listingId, Number.MAX_SAFE_INTEGER),
          salesCount: toPosInt(rec.salesCount, 1_000_000),
        };
      })
      .filter((r) => r.listingId > 0);

    const shopId = body.shopId ? toPosInt(body.shopId, Number.MAX_SAFE_INTEGER) : null;
    const actionPayload = {
      action_type: 'SALES_SCRAPE',
      etsy_shop_id: shopId,
      shop_name: shopName,
      listings_analyzed: normalizedResults.length,
      top_listings: normalizedResults.slice(0, 50),
      scrapedAt: Date.now(),
    };

    await logExtensionAction({
      userId: auth.userId,
      actionType: 'SALES_SCRAPE',
      shopName,
      etsyShopId: shopId,
      payload: actionPayload,
    });

    void pushToCpanelIngest('extension_scrape', actionPayload);

    return NextResponse.json(
      { ok: true, type, shopName, count: normalizedResults.length },
      { headers: corsHeaders }
    );
  }

  if (type === 'search_scrape') {
    const keyword = normalizeKeywordText(String(body.keyword || ''));
    const rawListings = Array.isArray(body.listings) ? body.listings : [];
    const mapped: EtsySearchListing[] = [];

    for (const item of rawListings.slice(0, 60)) {
      const rec = item as Record<string, unknown>;
      const lid = toPosInt(rec.listingId, Number.MAX_SAFE_INTEGER);
      if (!lid) continue;
      mapped.push({
        listing_id: lid,
        title: String(rec.title || `Listing #${lid}`).trim().slice(0, 500),
        description: '',
        state: 'active',
        price: toPosMoney(rec.price),
        currency_code: String(rec.currency || 'USD').trim().slice(0, 12) || 'USD',
        views: 0,
        num_favorers: 0,
        quantity: 1,
        listing_type: 'physical',
        is_digital: Boolean(rec.isDigital),
        tags: keyword ? [keyword.slice(0, 40)] : [],
        materials: [],
        url: safeHttpUrl(rec.url, `https://www.etsy.com/listing/${lid}`),
        image_url: rec.imageUrl ? safeHttpUrl(rec.imageUrl, '') || null : null,
        shop_id: null,
        shop_name: rec.shopName ? String(rec.shopName).trim().slice(0, 160) : null,
      });
    }

    if (mapped.length > 0) {
      await upsertListingsIntoPool(auth.userId, mapped);
      void pushToCpanelIngest('listing', mapped);
    }

    let addedToWatchlist = false;
    let savedToFavorites = false;
    if (keyword && Boolean(body.addToWatchlist)) {
      if (auth.isAdmin) {
        const { error: wlErr } = await admin
          .from('etsy_keyword_watchlist')
          .upsert(
            {
              keyword,
              normalized_keyword: keyword.toLowerCase(),
              category: 'chrome-extension',
              source_batch: 'chrome-extension',
              status: 'active',
              priority: 15,
              min_views: 20,
              min_favorers: 2,
              min_shop_sales: 5,
              max_results: 100,
              created_by: auth.userId,
              updated_at: new Date().toISOString(),
            },
            { onConflict: 'normalized_keyword' }
          );
        if (!wlErr) addedToWatchlist = true;
      }

      const { error: favErr } = await admin.from('etsy_favorites').upsert(
        {
          user_id: auth.userId,
          item_type: 'keyword',
          item_key: keyword.toLowerCase(),
          title: keyword,
          metadata_json: {
            source: 'chrome-extension',
            sample_count: mapped.length,
            url: `https://www.etsy.com/search?q=${encodeURIComponent(keyword)}`,
            saved_at: new Date().toISOString(),
          },
        },
        { onConflict: 'user_id,item_type,item_key' }
      );
      if (!favErr) savedToFavorites = true;
    }

    const actionPayload = {
      action_type: 'SEARCH_SCRAPE',
      keyword,
      captured_count: mapped.length,
      addedToWatchlist,
      savedToFavorites,
    };

    await logExtensionAction({
      userId: auth.userId,
      actionType: 'SEARCH_SCRAPE',
      payload: actionPayload,
    });

    return NextResponse.json(
      {
        ok: true,
        type,
        keyword,
        captured: mapped.length,
        addedToWatchlist,
        savedToFavorites,
      },
      { headers: corsHeaders }
    );
  }

  if (type === 'ads_scrape') {
    const shopName = String(body.shopName || 'My Shop').trim().slice(0, 160);
    const shopId = body.shopId ? toPosInt(body.shopId, Number.MAX_SAFE_INTEGER) : null;
    const snapshotDate = /^\d{4}-\d{2}-\d{2}$/.test(String(body.snapshotDate || ''))
      ? String(body.snapshotDate)
      : new Date().toISOString().slice(0, 10);

    const spend = toPosMoney(body.spend);
    const clicks = toPosInt(body.clicks);
    const views = toPosInt(body.views);
    const ordersFromAds = toPosInt(body.ordersFromAds);
    const revenueFromAds = toPosMoney(body.revenueFromAds);
    const roas =
      body.roas !== undefined && Number.isFinite(Number(body.roas))
        ? Math.min(1000, Math.max(0, Math.round(Number(body.roas) * 100) / 100))
        : spend > 0
          ? Math.round((revenueFromAds / spend) * 100) / 100
          : 0;
    const currency = String(body.currency || 'USD').trim().slice(0, 12) || 'USD';

    await admin
      .from('etsy_ads_snapshots')
      .upsert(
        {
          user_id: auth.userId,
          shop_name: shopName,
          snapshot_date: snapshotDate,
          spend,
          clicks,
          views,
          orders_from_ads: ordersFromAds,
          revenue_from_ads: revenueFromAds,
          roas,
          currency,
          source: 'extension_scrape',
          raw_json: { captured_url: body.url ? safeHttpUrl(body.url, '') : null },
          captured_at: new Date().toISOString(),
        },
        { onConflict: 'user_id,shop_name,snapshot_date' }
      )
      .then(() => undefined, () => undefined);

    const adsPayload = {
      action_type: 'ADS_SCRAPE',
      etsy_shop_id: shopId,
      shop_name: shopName,
      ads: {
        snapshot_date: snapshotDate,
        spend,
        clicks,
        views,
        orders_from_ads: ordersFromAds,
        revenue_from_ads: revenueFromAds,
        roas,
      },
    };

    await logExtensionAction({
      userId: auth.userId,
      actionType: 'ADS_SCRAPE',
      shopName,
      etsyShopId: shopId,
      payload: adsPayload,
    });

    void pushToCpanelIngest('extension_scrape', adsPayload);

    return NextResponse.json(
      { ok: true, type, snapshotDate, spend, clicks, views, ordersFromAds, revenueFromAds, roas },
      { headers: corsHeaders }
    );
  }

  if (type === 'passive_network_capture') {
    const validCategories: ExtensionCaptureCategory[] = [
      'shop_overview',
      'orders',
      'listings',
      'messages',
      'stats',
      'finances',
      'reviews',
      'ads',
      'marketing',
    ];
    const category = String(body.category || '').trim().toLowerCase() as ExtensionCaptureCategory;
    if (!validCategories.includes(category)) {
      return NextResponse.json(
        { ok: false, error: 'Unsupported capture category' },
        { status: 400, headers: corsHeaders }
      );
    }

    const shopMetaRaw =
      body.shopMeta && typeof body.shopMeta === 'object'
        ? (body.shopMeta as Record<string, unknown>)
        : {};
    const rawShopId = shopMetaRaw.etsyShopId ?? shopMetaRaw.shop_id ?? body.shopId ?? body.shop_id;
    const rawShopName = shopMetaRaw.shopName ?? shopMetaRaw.shop_name ?? body.shopName ?? body.shop_name;
    const rawSourceUrl = body.sourceUrl ?? body.url;

    const shopMeta: ExtensionShopMeta = {
      etsyShopId: rawShopId ? toPosInt(rawShopId, Number.MAX_SAFE_INTEGER) : null,
      shopName: typeof rawShopName === 'string' && rawShopName.trim() ? rawShopName.trim() : null,
      shopUrl: typeof shopMetaRaw.shopUrl === 'string' ? safeHttpUrl(shopMetaRaw.shopUrl, '') || null : null,
      iconUrl: typeof shopMetaRaw.iconUrl === 'string' ? safeHttpUrl(shopMetaRaw.iconUrl, '') || null : null,
      currencyCode:
        typeof shopMetaRaw.currencyCode === 'string'
          ? shopMetaRaw.currencyCode
          : typeof body.currencyCode === 'string'
            ? body.currencyCode
            : null,
      transactionSoldCount: shopMetaRaw.transactionSoldCount
        ? toPosInt(shopMetaRaw.transactionSoldCount)
        : null,
      listingActiveCount: shopMetaRaw.listingActiveCount
        ? toPosInt(shopMetaRaw.listingActiveCount)
        : null,
      reviewCount: shopMetaRaw.reviewCount !== undefined && shopMetaRaw.reviewCount !== null
        ? toPosInt(shopMetaRaw.reviewCount)
        : null,
      reviewAverage:
        shopMetaRaw.reviewAverage !== undefined && Number.isFinite(Number(shopMetaRaw.reviewAverage))
          ? Math.min(5, Math.max(0, Number(shopMetaRaw.reviewAverage)))
          : null,
    };

    const normalizedSourceUrl = rawSourceUrl
      ? safeHttpUrl(
          typeof rawSourceUrl === 'string' && rawSourceUrl.startsWith('/')
            ? `https://www.etsy.com${rawSourceUrl}`
            : rawSourceUrl,
          ''
        )
      : undefined;

    const summary = await processExtensionCapture({
      userId: auth.userId,
      category,
      payload: body.payload,
      shopMeta,
      sourceUrl: normalizedSourceUrl,
      sourceType: 'extension_passive',
    });

    // Auto-enrich via Etsy Open API v3 (public key, no OAuth) on first sight or after 10-min TTL
    let apiEnrichment: EtsyOpenApiEnrichmentResult | null = null;
    const enrichKey = `${auth.userId}:${summary.etsyShopId || summary.shopName}`;
    const lastEnriched = lastPassiveEnrichAt.get(enrichKey) || 0;
    const shouldEnrich =
      (summary.shopName !== 'My Etsy Shop' || Boolean(summary.etsyShopId)) &&
      (Date.now() - lastEnriched > PASSIVE_ENRICH_TTL_MS ||
        (category === 'orders' && summary.counts.orders > 0));

    if (shouldEnrich) {
      lastPassiveEnrichAt.set(enrichKey, Date.now());
      try {
        apiEnrichment = await enrichShopFromEtsyOpenApi({
          userId: auth.userId,
          connectionId: summary.connectionId,
          etsyShopId: summary.etsyShopId,
          shopName: summary.shopName,
        });
        if (apiEnrichment.enriched) {
          if (apiEnrichment.shopName) summary.shopName = apiEnrichment.shopName;
          if (apiEnrichment.etsyShopId) summary.etsyShopId = apiEnrichment.etsyShopId;
        }
      } catch {
        apiEnrichment = null;
      }
    }

    const payloadKeys =
      body.payload && typeof body.payload === 'object' && !Array.isArray(body.payload)
        ? Object.keys(body.payload as Record<string, unknown>).slice(0, 20)
        : [];

    await logExtensionAction({
      userId: auth.userId,
      actionType: 'PASSIVE_CAPTURE',
      shopName: summary.shopName,
      etsyShopId: summary.etsyShopId,
      payload: {
        category,
        counts: summary.counts,
        payloadKeys,
        sourceUrl: normalizedSourceUrl || null,
        apiEnriched: Boolean(apiEnrichment?.enriched),
      },
    });

    return NextResponse.json(
      { ok: true, type, category, summary, apiEnrichment },
      { headers: corsHeaders }
    );
  }

  if (type === 'active_shop_sync_batch') {
    const validCategories: ExtensionCaptureCategory[] = [
      'shop_overview',
      'orders',
      'listings',
      'messages',
      'stats',
      'finances',
      'reviews',
      'ads',
      'marketing',
    ];
    const itemsRaw = Array.isArray(body.items) ? body.items : [];
    if (itemsRaw.length === 0) {
      return NextResponse.json(
        { ok: false, error: 'Batch items array is required' },
        { status: 400, headers: corsHeaders }
      );
    }

    const runOpenApiEnrichment = body.runOpenApiEnrichment !== false;

    const shopMetaRaw =
      body.shopMeta && typeof body.shopMeta === 'object'
        ? (body.shopMeta as Record<string, unknown>)
        : {};
    const rawShopId = shopMetaRaw.etsyShopId ?? shopMetaRaw.shop_id ?? body.shopId ?? body.shop_id;
    const rawShopName = shopMetaRaw.shopName ?? shopMetaRaw.shop_name ?? body.shopName ?? body.shop_name;

    const shopMeta: ExtensionShopMeta = {
      etsyShopId: rawShopId ? toPosInt(rawShopId, Number.MAX_SAFE_INTEGER) : null,
      shopName: typeof rawShopName === 'string' && rawShopName.trim() ? rawShopName.trim() : null,
      shopUrl: typeof shopMetaRaw.shopUrl === 'string' ? safeHttpUrl(shopMetaRaw.shopUrl, '') || null : null,
      iconUrl: typeof shopMetaRaw.iconUrl === 'string' ? safeHttpUrl(shopMetaRaw.iconUrl, '') || null : null,
      currencyCode: typeof shopMetaRaw.currencyCode === 'string' ? shopMetaRaw.currencyCode : null,
      transactionSoldCount: shopMetaRaw.transactionSoldCount
        ? toPosInt(shopMetaRaw.transactionSoldCount)
        : null,
      listingActiveCount: shopMetaRaw.listingActiveCount
        ? toPosInt(shopMetaRaw.listingActiveCount)
        : null,
      reviewCount: shopMetaRaw.reviewCount !== undefined && shopMetaRaw.reviewCount !== null
        ? toPosInt(shopMetaRaw.reviewCount)
        : null,
      reviewAverage:
        shopMetaRaw.reviewAverage !== undefined && Number.isFinite(Number(shopMetaRaw.reviewAverage))
          ? Math.min(5, Math.max(0, Number(shopMetaRaw.reviewAverage)))
          : null,
    };

    const totals = {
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
    let lastShopName = shopMeta.shopName || 'My Etsy Shop';
    let lastShopId = shopMeta.etsyShopId || null;
    let lastConnectionId: string | null = null;

    for (const entry of itemsRaw.slice(0, 60)) {
      const rec = entry && typeof entry === 'object' ? (entry as Record<string, unknown>) : null;
      if (!rec) continue;
      const cat = String(rec.category || '').trim().toLowerCase() as ExtensionCaptureCategory;
      if (!validCategories.includes(cat)) continue;

      const entryUrlRaw = rec.sourceUrl ?? rec.url;
      const entrySourceUrl = entryUrlRaw
        ? safeHttpUrl(
            typeof entryUrlRaw === 'string' && entryUrlRaw.startsWith('/')
              ? `https://www.etsy.com${entryUrlRaw}`
              : entryUrlRaw,
            ''
          )
        : undefined;

      const summary = await processExtensionCapture({
        userId: auth.userId,
        category: cat,
        payload: rec.payload,
        shopMeta,
        sourceUrl: entrySourceUrl,
        sourceType: 'extension_active',
      });
      if (summary.connectionId) {
        lastConnectionId = summary.connectionId;
      }
      if (summary.shopName && summary.shopName !== 'My Etsy Shop') {
        lastShopName = summary.shopName;
        shopMeta.shopName = summary.shopName;
      }
      if (summary.etsyShopId) {
        lastShopId = summary.etsyShopId;
        shopMeta.etsyShopId = summary.etsyShopId;
      }
      totals.orders += summary.counts.orders;
      totals.transactions += summary.counts.transactions;
      totals.listings += summary.counts.listings;
      totals.stats += summary.counts.stats;
      totals.finances += summary.counts.finances;
      totals.reviews += summary.counts.reviews;
      totals.messages += summary.counts.messages;
      totals.ads += summary.counts.ads;
      totals.marketing += summary.counts.marketing;
      totals.rawArchived += summary.counts.rawArchived;
    }

    // Run full Etsy Open API v3 enrichment on the final chunk (or single-chunk batch)
    let apiEnrichment: EtsyOpenApiEnrichmentResult | null = null;
    if (runOpenApiEnrichment) {
      try {
        apiEnrichment = await enrichShopFromEtsyOpenApi({
          userId: auth.userId,
          connectionId: lastConnectionId,
          etsyShopId: lastShopId,
          shopName: lastShopName,
        });
        if (apiEnrichment.enriched) {
          if (apiEnrichment.shopName) lastShopName = apiEnrichment.shopName;
          if (apiEnrichment.etsyShopId) lastShopId = apiEnrichment.etsyShopId;
          lastPassiveEnrichAt.set(`${auth.userId}:${lastShopId || lastShopName}`, Date.now());
        }
      } catch {
        apiEnrichment = null;
      }
    }

    await logExtensionAction({
      userId: auth.userId,
      actionType: 'ACTIVE_SHOP_SYNC',
      shopName: lastShopName,
      etsyShopId: lastShopId,
      payload: {
        batchCount: itemsRaw.length,
        totals,
        apiEnrichment: apiEnrichment
          ? {
              enriched: apiEnrichment.enriched,
              currencyCode: apiEnrichment.currencyCode,
              listingsFetched: apiEnrichment.listingsFetched,
              reviewsFetched: apiEnrichment.reviewsFetched,
              sectionsFetched: apiEnrichment.sectionsFetched,
              featuredFetched: apiEnrichment.featuredFetched,
              receiptItemsEnriched: apiEnrichment.receiptItemsEnriched,
              transactionSoldCount: apiEnrichment.transactionSoldCount,
            }
          : null,
        syncedAt: new Date().toISOString(),
      },
    });

    return NextResponse.json(
      {
        ok: true,
        type,
        shopName: lastShopName,
        etsyShopId: lastShopId,
        currencyCode: apiEnrichment?.currencyCode || shopMeta.currencyCode || null,
        totals,
        apiEnrichment,
      },
      { headers: corsHeaders }
    );
  }

  return NextResponse.json(
    { ok: false, error: 'Unsupported sync type' },
    { status: 400, headers: corsHeaders }
  );
}
