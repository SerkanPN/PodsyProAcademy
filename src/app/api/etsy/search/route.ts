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

interface EtsySearchListingItem {
  listing_id: number;
  title: string;
  description: string;
  price: number;
  currency_code: string;
  views: number;
  num_favorers: number;
  quantity: number;
  listing_type: string;
  tags: string[];
  url: string;
  image_url: string | null;
  shop_id: number | null;
  shop_name: string | null;
  creation_timestamp: number | null;
}

interface EtsySearchShopSummary {
  shop_id: number;
  shop_name: string;
  title: string | null;
  url: string | null;
  icon_url: string | null;
  transaction_sold_count: number;
  listing_active_count: number;
  review_count: number;
  review_average: number;
  currency_code: string;
}

interface CachedSearchResult {
  expiresAt: number;
  payload: {
    configured: true;
    kind: 'listings' | 'shop';
    query: string;
    totalCount: number;
    shop?: EtsySearchShopSummary | null;
    listings: EtsySearchListingItem[];
  };
}

const CACHE_TTL_MS = 24 * 60 * 60 * 1000;
const MAX_CACHE_KEYS = 200;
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

interface RawEtsyListing {
  listing_id?: number;
  title?: string;
  description?: string;
  price?: { amount?: number; divisor?: number; currency_code?: string };
  views?: number;
  num_favorers?: number;
  quantity?: number;
  listing_type?: string;
  tags?: string[];
  url?: string;
  shop_id?: number;
  Shop?: { shop_id?: number; shop_name?: string };
  shop?: { shop_id?: number; shop_name?: string };
  Images?: Array<{ url_570xN?: string; url_fullxfull?: string; url_170x135?: string }>;
  images?: Array<{ url_570xN?: string; url_fullxfull?: string; url_170x135?: string }>;
  creation_timestamp?: number;
  original_creation_timestamp?: number;
}

function normalizeListing(raw: RawEtsyListing): EtsySearchListingItem {
  const divisor = raw.price?.divisor || 100;
  const priceVal = raw.price?.amount ? Math.round((raw.price.amount / divisor) * 100) / 100 : 0;
  const imgs = raw.Images || raw.images || [];
  const firstImg = imgs[0]?.url_570xN || imgs[0]?.url_fullxfull || imgs[0]?.url_170x135 || null;
  const shop = raw.Shop || raw.shop;

  return {
    listing_id: Number(raw.listing_id || 0),
    title: String(raw.title || ''),
    description: String(raw.description || ''),
    price: priceVal,
    currency_code: String(raw.price?.currency_code || 'USD'),
    views: Number(raw.views || 0),
    num_favorers: Number(raw.num_favorers || 0),
    quantity: Number(raw.quantity || 0),
    listing_type: String(raw.listing_type || 'physical'),
    tags: Array.isArray(raw.tags) ? raw.tags.map(String) : [],
    url: String(raw.url || `https://www.etsy.com/listing/${raw.listing_id || ''}`),
    image_url: firstImg,
    shop_id: shop?.shop_id ?? raw.shop_id ?? null,
    shop_name: shop?.shop_name ?? null,
    creation_timestamp: raw.original_creation_timestamp ?? raw.creation_timestamp ?? null,
  };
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

  const rate = checkRateLimit(`etsy:search:${user.id}`, 30, 60_000);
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
        message: 'ETSY_API_KEY server environment variable is not configured.',
      },
      { status: 503 }
    );
  }

  const url = new URL(request.url);
  const rawQuery = (url.searchParams.get('q') || '').trim().slice(0, 140);
  const mode = (url.searchParams.get('type') || 'all').trim();
  const minPrice = url.searchParams.get('min_price')?.trim() || '';
  const maxPrice = url.searchParams.get('max_price')?.trim() || '';
  const productType = url.searchParams.get('product_type')?.trim() || 'all';
  const sort = url.searchParams.get('sort')?.trim() || 'relevant';

  if (!rawQuery) {
    return NextResponse.json({ error: 'Search query (q) is required.' }, { status: 400 });
  }

  const cacheKey = JSON.stringify({ rawQuery: rawQuery.toLowerCase(), mode, minPrice, maxPrice, productType, sort });
  const cached = getCachedSearch(cacheKey);
  if (cached) {
    return NextResponse.json(cached);
  }

  const userToken = await resolveOptionalUserEtsyToken(user.id);
  const headers = buildEtsyHeaders(userToken);

  const { listingId, shopNameFromUrl } = extractListingIdOrShopName(rawQuery);

  // 1. Direct Listing ID or Etsy listing URL lookup
  if (listingId) {
    const res = await fetch(
      `https://openapi.etsy.com/v3/application/listings/${listingId}?includes=Images,Shop`,
      { headers, cache: 'no-store' }
    );
    if (!res.ok) {
      return NextResponse.json(
        { configured: true, error: `Etsy API returned ${res.status}` },
        { status: res.status === 404 ? 404 : 502 }
      );
    }
    const raw = (await res.json()) as RawEtsyListing;
    const item = normalizeListing(raw);
    const payload: CachedSearchResult['payload'] = {
      configured: true,
      kind: 'listings',
      query: rawQuery,
      totalCount: 1,
      listings: [item],
    };
    setCachedSearch(cacheKey, payload);
    return NextResponse.json(payload);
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
      results?: Array<{
        shop_id: number;
        shop_name: string;
        title?: string;
        url?: string;
        icon_url_fullxfull?: string;
        transaction_sold_count?: number;
        listing_active_count?: number;
        review_count?: number;
        review_average?: number;
        currency_code?: string;
      }>;
    };

    const matchedShop = shopJson.results?.[0];
    if (!matchedShop) {
      return NextResponse.json({
        configured: true,
        kind: 'shop',
        query: rawQuery,
        totalCount: 0,
        shop: null,
        listings: [],
      });
    }

    const listingsRes = await fetch(
      `https://openapi.etsy.com/v3/application/shops/${matchedShop.shop_id}/listings/active?limit=24&includes=Images`,
      { headers, cache: 'no-store' }
    );

    let listings: EtsySearchListingItem[] = [];
    if (listingsRes.ok) {
      const lJson = (await listingsRes.json()) as { results?: RawEtsyListing[] };
      listings = (lJson.results || []).map((r) => ({
        ...normalizeListing(r),
        shop_id: matchedShop.shop_id,
        shop_name: matchedShop.shop_name,
      }));
    }

    const payload: CachedSearchResult['payload'] = {
      configured: true,
      kind: 'shop',
      query: rawQuery,
      totalCount: listings.length,
      shop: {
        shop_id: matchedShop.shop_id,
        shop_name: matchedShop.shop_name,
        title: matchedShop.title || null,
        url: matchedShop.url || `https://www.etsy.com/shop/${encodeURIComponent(matchedShop.shop_name)}`,
        icon_url: matchedShop.icon_url_fullxfull || null,
        transaction_sold_count: Number(matchedShop.transaction_sold_count || 0),
        listing_active_count: Number(matchedShop.listing_active_count || 0),
        review_count: Number(matchedShop.review_count || 0),
        review_average: Number(matchedShop.review_average || 0),
        currency_code: matchedShop.currency_code || 'USD',
      },
      listings,
    };
    setCachedSearch(cacheKey, payload);
    return NextResponse.json(payload);
  }

  // 3. Keyword Marketplace Search + Batch Images/Shop Enrichment
  const params = new URLSearchParams({
    keywords: rawQuery,
    limit: '36',
    sort_on: sort === 'price_asc' || sort === 'price_desc' ? 'price' : sort === 'favorites' ? 'score' : 'score',
    sort_order: sort === 'price_asc' ? 'asc' : 'desc',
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

  let rawListings = activeJson.results || [];
  if (productType === 'digital' || productType === 'physical') {
    rawListings = rawListings.filter(
      (item) => (item.listing_type || 'physical').toLowerCase() === productType
    );
  }

  const ids = rawListings
    .map((r) => r.listing_id)
    .filter((id): id is number => typeof id === 'number' && id > 0)
    .slice(0, 36);

  let enriched: EtsySearchListingItem[] = rawListings.map(normalizeListing);

  if (ids.length > 0) {
    try {
      const batchRes = await fetch(
        `https://openapi.etsy.com/v3/application/listings/batch?listing_ids=${ids.join(',')}&includes=Images,Shop`,
        { headers, cache: 'no-store' }
      );
      if (batchRes.ok) {
        const batchJson = (await batchRes.json()) as { results?: RawEtsyListing[] };
        if (Array.isArray(batchJson.results) && batchJson.results.length > 0) {
          enriched = batchJson.results.map(normalizeListing);
        }
      }
    } catch {
      // Keep base listings if batch enrichment partially fails
    }
  }

  if (sort === 'views') {
    enriched.sort((a, b) => b.views - a.views);
  } else if (sort === 'favorites') {
    enriched.sort((a, b) => b.num_favorers - a.num_favorers);
  } else if (sort === 'price_asc') {
    enriched.sort((a, b) => a.price - b.price);
  } else if (sort === 'price_desc') {
    enriched.sort((a, b) => b.price - a.price);
  }

  const payload: CachedSearchResult['payload'] = {
    configured: true,
    kind: 'listings',
    query: rawQuery,
    totalCount: Number(activeJson.count || enriched.length),
    listings: enriched,
  };
  setCachedSearch(cacheKey, payload);
  return NextResponse.json(payload);
}
