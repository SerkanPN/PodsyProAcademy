import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { checkRateLimit } from '@/lib/security/validation';
import {
  buildEtsyHeaders,
  isEtsyApiConfigured,
  refreshEtsyTokenIfNeeded,
  type RawEtsyConnectionRow,
} from '@/lib/etsy/server';
import {
  computeAnalysisSummary,
  isDigitalListingType,
  normalizeListing,
  normalizeShop,
  type EtsyAnalysisSummary,
  type RawEtsyListing,
  type RawEtsyShop,
} from '@/lib/etsy/normalize';
import { saveAnalysisToPool } from '@/lib/etsy/pool.server';
import type {
  EtsyAnalysisType,
  EtsySearchListing,
  EtsySearchShop,
} from '@/components/etsy/EtsyShellTypes';

interface CachedSearchResult {
  expiresAt: number;
  payload: {
    configured: true;
    kind: 'listings' | 'shop';
    query: string;
    totalCount: number;
    shop?: EtsySearchShop | null;
    listings: EtsySearchListing[];
    summary: EtsyAnalysisSummary;
  };
}

const CACHE_TTL_MS = 6 * 60 * 60 * 1000;
const MAX_CACHE_KEYS = 250;
const searchCache = new Map<string, CachedSearchResult>();

function setCachedSearch(key: string, payload: CachedSearchResult['payload']) {
  if (searchCache.size >= MAX_CACHE_KEYS) {
    const oldestKey = searchCache.keys().next().value;
    if (oldestKey) searchCache.delete(oldestKey);
  }
  searchCache.set(key, { expiresAt: Date.now() + CACHE_TTL_MS, payload });
}

function getCachedSearch(key: string): CachedSearchResult['payload'] | null {
  const hit = searchCache.get(key);
  if (!hit) return null;
  if (Date.now() > hit.expiresAt) {
    searchCache.delete(key);
    return null;
  }
  return hit.payload;
}

function extractListingIdOrShopName(rawQuery: string): {
  listingId: string | null;
  shopNameFromUrl: string | null;
} {
  const trimmed = rawQuery.trim();
  if (/^\d{6,16}$/.test(trimmed)) {
    return { listingId: trimmed, shopNameFromUrl: null };
  }
  const listingMatch = trimmed.match(/etsy\.com\/(?:[a-z]{2}\/)?listing\/(\d{6,16})/i);
  if (listingMatch) {
    return { listingId: listingMatch[1], shopNameFromUrl: null };
  }
  const shopMatch = trimmed.match(/etsy\.com\/(?:[a-z]{2}\/)?shop\/([a-zA-Z0-9_-]{2,64})/i);
  if (shopMatch) {
    return { listingId: null, shopNameFromUrl: shopMatch[1] };
  }
  return { listingId: null, shopNameFromUrl: null };
}

function mapViewToAnalysisType(rawView?: string | null, fallback: EtsyAnalysisType = 'keyword'): EtsyAnalysisType {
  if (rawView === 'trend' || rawView === 'trend-analysis') return 'trend';
  if (rawView === 'competitor' || rawView === 'competitor-analysis') return 'competitor';
  if (rawView === 'market' || rawView === 'market-analysis') return 'market';
  if (rawView === 'shop' || rawView === 'shop-analysis') return 'shop';
  if (rawView === 'listing' || rawView === 'listing-analysis') return 'listing';
  return fallback;
}

function applyListingFiltersAndSort(
  items: EtsySearchListing[],
  opts: {
    productType: string;
    minPrice: string;
    maxPrice: string;
    minAgeDays?: string;
    maxAgeDays?: string;
    minShopAgeDays?: string;
    maxShopAgeDays?: string;
    sort: string;
  }
): EtsySearchListing[] {
  let out = [...items];

  if (opts.productType === 'digital') {
    out = out.filter((item) => item.is_digital || isDigitalListingType(item.listing_type));
  } else if (opts.productType === 'physical') {
    out = out.filter((item) => !(item.is_digital || isDigitalListingType(item.listing_type)));
  }

  const minP = Number(opts.minPrice);
  if (opts.minPrice.trim() && Number.isFinite(minP) && minP >= 0) {
    out = out.filter((item) => item.price >= minP);
  }
  const maxP = Number(opts.maxPrice);
  if (opts.maxPrice.trim() && Number.isFinite(maxP) && maxP > 0) {
    out = out.filter((item) => item.price <= maxP);
  }

  const minAge = Number(opts.minAgeDays || '');
  if ((opts.minAgeDays || '').trim() && Number.isFinite(minAge) && minAge > 0) {
    out = out.filter(
      (item) => typeof item.listing_age_days === 'number' && item.listing_age_days >= minAge
    );
  }
  const maxAge = Number(opts.maxAgeDays || '');
  if ((opts.maxAgeDays || '').trim() && Number.isFinite(maxAge) && maxAge > 0) {
    out = out.filter(
      (item) => typeof item.listing_age_days === 'number' && item.listing_age_days <= maxAge
    );
  }

  const minShopAge = Number(opts.minShopAgeDays || '');
  if ((opts.minShopAgeDays || '').trim() && Number.isFinite(minShopAge) && minShopAge > 0) {
    out = out.filter(
      (item) => typeof item.shop_age_days === 'number' && item.shop_age_days >= minShopAge
    );
  }
  const maxShopAge = Number(opts.maxShopAgeDays || '');
  if ((opts.maxShopAgeDays || '').trim() && Number.isFinite(maxShopAge) && maxShopAge > 0) {
    out = out.filter(
      (item) => typeof item.shop_age_days === 'number' && item.shop_age_days <= maxShopAge
    );
  }

  if (opts.sort === 'views') {
    out.sort((a, b) => b.views - a.views);
  } else if (opts.sort === 'favorites') {
    out.sort((a, b) => b.num_favorers - a.num_favorers);
  } else if (opts.sort === 'price_asc') {
    out.sort((a, b) => a.price - b.price);
  } else if (opts.sort === 'price_desc') {
    out.sort((a, b) => b.price - a.price);
  } else if (opts.sort === 'fav_rate') {
    out.sort((a, b) => (b.fav_rate || 0) - (a.fav_rate || 0));
  } else if (opts.sort === 'newest') {
    out.sort((a, b) => (b.creation_timestamp || 0) - (a.creation_timestamp || 0));
  } else if (opts.sort === 'oldest') {
    out.sort(
      (a, b) =>
        (a.creation_timestamp || Number.MAX_SAFE_INTEGER) -
        (b.creation_timestamp || Number.MAX_SAFE_INTEGER)
    );
  } else if (opts.sort === 'newest_shop') {
    out.sort((a, b) => (b.shop_created_timestamp || 0) - (a.shop_created_timestamp || 0));
  } else if (opts.sort === 'oldest_shop') {
    out.sort(
      (a, b) =>
        (a.shop_created_timestamp || Number.MAX_SAFE_INTEGER) -
        (b.shop_created_timestamp || Number.MAX_SAFE_INTEGER)
    );
  }

  return out;
}

async function resolveOptionalUserEtsyToken(userId: string): Promise<string | null> {
  try {
    const admin = createAdminClient();
    const { data } = await admin
      .from('etsy_connections')
      .select('*')
      .eq('user_id', userId)
      .eq('etsy_connection_status', 'CONNECTED')
      .order('updated_at', { ascending: false })
      .limit(1)
      .maybeSingle();

    if (!data) return null;
    return await refreshEtsyTokenIfNeeded(data as RawEtsyConnectionRow);
  } catch {
    return null;
  }
}

export async function GET(request: NextRequest) {
  const supabase = await createClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
  }

  const rate = checkRateLimit(`etsy:search:${user.id}`, 35, 60_000);
  if (!rate.allowed) {
    return NextResponse.json(
      { error: 'Too many search requests. Please wait a moment.' },
      { status: 429, headers: { 'Retry-After': String(rate.retryAfterSeconds) } }
    );
  }

  if (!isEtsyApiConfigured()) {
    return NextResponse.json(
      {
        configured: false,
        error: 'ETSY_API_KEY_MISSING',
        message: 'Live Etsy search is temporarily unavailable.',
      },
      { status: 503 }
    );
  }

  const url = new URL(request.url);
  const rawQuery = (url.searchParams.get('q') || '').trim().slice(0, 140);
  const mode = (url.searchParams.get('type') || 'all').trim();
  const analysisView = url.searchParams.get('view')?.trim() || '';
  const minPrice = url.searchParams.get('min_price')?.trim() || '';
  const maxPrice = url.searchParams.get('max_price')?.trim() || '';
  const minAgeDays = url.searchParams.get('min_age_days')?.trim() || '';
  const maxAgeDays = url.searchParams.get('max_age_days')?.trim() || '';
  const minShopAgeDays = url.searchParams.get('min_shop_age_days')?.trim() || '';
  const maxShopAgeDays = url.searchParams.get('max_shop_age_days')?.trim() || '';
  const productType = url.searchParams.get('product_type')?.trim().toLowerCase() || 'all';
  const sort = url.searchParams.get('sort')?.trim().toLowerCase() || 'relevant';

  if (!rawQuery) {
    return NextResponse.json({ error: 'Search query (q) is required.' }, { status: 400 });
  }

  const filters = {
    type: mode,
    product_type: productType,
    min_price: minPrice || null,
    max_price: maxPrice || null,
    min_age_days: minAgeDays || null,
    max_age_days: maxAgeDays || null,
    min_shop_age_days: minShopAgeDays || null,
    max_shop_age_days: maxShopAgeDays || null,
    sort,
  };

  const cacheKey = JSON.stringify({
    rawQuery: rawQuery.toLowerCase(),
    mode,
    minPrice,
    maxPrice,
    minAgeDays,
    maxAgeDays,
    minShopAgeDays,
    maxShopAgeDays,
    productType,
    sort,
  });

  const cached = getCachedSearch(cacheKey);
  if (cached) {
    // Still log this user's analysis event into the central pool so their personal history & admin analytics stay complete
    const analysisType = cached.kind === 'shop' ? 'shop' : mapViewToAnalysisType(analysisView, 'keyword');
    const savedId = await saveAnalysisToPool({
      userId: user.id,
      analysisType,
      query: rawQuery,
      filters,
      totalCount: cached.totalCount,
      shop: cached.shop || null,
      listings: cached.listings,
      summary: cached.summary,
      source: 'cache',
    });
    return NextResponse.json({ ...cached, analysisId: savedId });
  }

  const userToken = await resolveOptionalUserEtsyToken(user.id);
  const headers = buildEtsyHeaders(userToken);

  const { listingId, shopNameFromUrl } = extractListingIdOrShopName(rawQuery);

  // 1. Direct Listing ID or Etsy listing URL lookup
  if (listingId) {
    const res = await fetch(
      `https://openapi.etsy.com/v3/application/listings/${listingId}?includes=Images,Shop,Videos`,
      { headers, cache: 'no-store' }
    );
    if (!res.ok) {
      return NextResponse.json(
        { configured: true, error: `Etsy lookup returned ${res.status}` },
        { status: res.status === 404 ? 404 : 502 }
      );
    }
    const raw = (await res.json()) as RawEtsyListing;
    const item = normalizeListing(raw);
    const summary = computeAnalysisSummary([item]);
    const payload: CachedSearchResult['payload'] = {
      configured: true,
      kind: 'listings',
      query: rawQuery,
      totalCount: 1,
      listings: [item],
      summary,
    };
    setCachedSearch(cacheKey, payload);
    const savedId = await saveAnalysisToPool({
      userId: user.id,
      analysisType: 'listing',
      query: String(item.listing_id || rawQuery),
      filters,
      totalCount: 1,
      listings: [item],
      summary,
      rawPayload: { lookup: 'listing_id' },
      source: 'etsy_api',
    });
    return NextResponse.json({ ...payload, analysisId: savedId });
  }

  // 2. Shop lookup (explicit type=shop or /shop/ URL)
  if (mode === 'shop' || shopNameFromUrl) {
    const shopHandle = (shopNameFromUrl || rawQuery).replace(/^@/, '').trim();
    const shopSearchRes = await fetch(
      `https://openapi.etsy.com/v3/application/shops?shop_name=${encodeURIComponent(shopHandle)}&limit=5`,
      { headers, cache: 'no-store' }
    );

    if (!shopSearchRes.ok) {
      return NextResponse.json(
        { configured: true, error: `Etsy shop lookup returned ${shopSearchRes.status}` },
        { status: 502 }
      );
    }

    const shopJson = (await shopSearchRes.json()) as {
      results?: RawEtsyShop[];
    };

    const matchedRaw = shopJson.results?.[0];
    if (!matchedRaw || !matchedRaw.shop_id) {
      const emptySummary = computeAnalysisSummary([]);
      return NextResponse.json({
        configured: true,
        kind: 'shop',
        query: rawQuery,
        totalCount: 0,
        shop: null,
        listings: [],
        summary: emptySummary,
      });
    }

    const normalizedShop = normalizeShop(matchedRaw);

    const listingsRes = await fetch(
      `https://openapi.etsy.com/v3/application/shops/${normalizedShop.shop_id}/listings/active?limit=48&includes=Images,Videos`,
      { headers, cache: 'no-store' }
    );

    let listings: EtsySearchListing[] = [];
    if (listingsRes.ok) {
      const lJson = (await listingsRes.json()) as { results?: RawEtsyListing[] };
      listings = (lJson.results || []).map((r) => normalizeListing(r, normalizedShop));
    }

    const filteredListings = applyListingFiltersAndSort(listings, {
      productType,
      minPrice,
      maxPrice,
      minAgeDays,
      maxAgeDays,
      minShopAgeDays,
      maxShopAgeDays,
      sort,
    });
    const summary = computeAnalysisSummary(filteredListings);

    const payload: CachedSearchResult['payload'] = {
      configured: true,
      kind: 'shop',
      query: rawQuery,
      totalCount: listings.length,
      shop: normalizedShop,
      listings: filteredListings,
      summary,
    };
    setCachedSearch(cacheKey, payload);

    const savedId = await saveAnalysisToPool({
      userId: user.id,
      analysisType: 'shop',
      query: normalizedShop.shop_name || rawQuery,
      filters,
      totalCount: normalizedShop.listing_active_count || listings.length,
      shop: normalizedShop,
      listings,
      summary: computeAnalysisSummary(listings),
      rawPayload: { lookup: 'shop_name' },
      source: 'etsy_api',
    });

    return NextResponse.json({ ...payload, analysisId: savedId });
  }

  // 3. Keyword Marketplace Search + Full Batch Images/Shop/Videos Enrichment
  const params = new URLSearchParams({
    keywords: rawQuery,
    limit: '48',
    sort_on:
      sort === 'price_asc' || sort === 'price_desc'
        ? 'price'
        : sort === 'newest' || sort === 'oldest'
          ? 'created'
          : 'score',
    sort_order: sort === 'price_asc' || sort === 'oldest' ? 'asc' : 'desc',
  });

  const minP = Number(minPrice);
  const maxP = Number(maxPrice);
  if (Number.isFinite(minP) && minP > 0) params.set('min_price', String(minP));
  if (Number.isFinite(maxP) && maxP > 0) params.set('max_price', String(maxP));

  const activeRes = await fetch(
    `https://openapi.etsy.com/v3/application/listings/active?${params.toString()}`,
    { headers, cache: 'no-store' }
  );

  if (!activeRes.ok) {
    return NextResponse.json(
      { configured: true, error: `Etsy search failed (${activeRes.status})` },
      { status: 502 }
    );
  }

  const activeJson = (await activeRes.json()) as {
    count?: number;
    results?: RawEtsyListing[];
  };

  const rawListings = activeJson.results || [];
  const ids = rawListings
    .map((r) => r.listing_id)
    .filter((id): id is number => typeof id === 'number' && id > 0)
    .slice(0, 48);

  let enrichedAll: EtsySearchListing[] = rawListings.map((r) => normalizeListing(r));

  if (ids.length > 0) {
    try {
      const batchRes = await fetch(
        `https://openapi.etsy.com/v3/application/listings/batch?listing_ids=${ids.join(',')}&includes=Images,Shop,Videos`,
        { headers, cache: 'no-store' }
      );
      if (batchRes.ok) {
        const batchJson = (await batchRes.json()) as { results?: RawEtsyListing[] };
        if (Array.isArray(batchJson.results) && batchJson.results.length > 0) {
          const byId = new Map<number, EtsySearchListing>();
          for (const raw of batchJson.results) {
            const norm = normalizeListing(raw);
            if (norm.listing_id > 0) byId.set(norm.listing_id, norm);
          }
          // Preserve Etsy relevance order from activeJson
          enrichedAll = ids
            .map((id) => byId.get(id))
            .filter((item): item is EtsySearchListing => Boolean(item));
          if (enrichedAll.length === 0) {
            enrichedAll = batchJson.results.map((r) => normalizeListing(r));
          }
        }
      }
    } catch {
      // Keep base listings if batch enrichment partially fails
    }
  }

  // Apply post-enrichment filtering (handles Etsy 'download' digital type properly!) & sorting
  const filteredListings = applyListingFiltersAndSort(enrichedAll, {
    productType,
    minPrice,
    maxPrice,
    minAgeDays,
    maxAgeDays,
    minShopAgeDays,
    maxShopAgeDays,
    sort,
  });

  const summary = computeAnalysisSummary(filteredListings);
  const fullPoolSummary = computeAnalysisSummary(enrichedAll);

  const payload: CachedSearchResult['payload'] = {
    configured: true,
    kind: 'listings',
    query: rawQuery,
    totalCount: Number(activeJson.count || filteredListings.length),
    listings: filteredListings,
    summary,
  };
  setCachedSearch(cacheKey, payload);

  const analysisType = mapViewToAnalysisType(analysisView, 'keyword');
  const savedId = await saveAnalysisToPool({
    userId: user.id,
    analysisType,
    query: rawQuery,
    filters,
    totalCount: Number(activeJson.count || enrichedAll.length),
    listings: enrichedAll,
    summary: fullPoolSummary,
    rawPayload: {
      etsy_total_count: Number(activeJson.count || 0),
      returned_count: enrichedAll.length,
      filtered_count: filteredListings.length,
    },
    source: 'etsy_api',
  });

  return NextResponse.json({ ...payload, analysisId: savedId });
}
