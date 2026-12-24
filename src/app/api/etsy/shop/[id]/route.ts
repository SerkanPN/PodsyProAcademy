import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { checkRateLimit } from '@/lib/security/validation';
import { buildEtsyHeaders, isEtsyApiConfigured } from '@/lib/etsy/server';
import { pushToCpanelIngest } from '@/lib/etsy/cpanel-sync.server';
import {
  computeAnalysisSummary,
  normalizeListing,
  normalizeReviews,
  normalizeShop,
  normalizeShopSections,
  type RawEtsyListing,
  type RawEtsyReview,
  type RawEtsyShop,
} from '@/lib/etsy/normalize';
import { saveAnalysisToPool } from '@/lib/etsy/pool.server';
import type { EtsySearchListing } from '@/components/etsy/EtsyShellTypes';

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const supabase = await createClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
  }

  const rate = checkRateLimit(`etsy:shop:${user.id}`, 30, 60_000);
  if (!rate.allowed) {
    return NextResponse.json(
      { error: 'Too many requests' },
      { status: 429, headers: { 'Retry-After': String(rate.retryAfterSeconds) } }
    );
  }

  if (!isEtsyApiConfigured()) {
    return NextResponse.json(
      { configured: false, error: 'ETSY_API_KEY_MISSING' },
      { status: 503 }
    );
  }

  const { id } = await context.params;
  if (!/^[a-zA-Z0-9_-]{1,64}$/.test(id)) {
    return NextResponse.json({ error: 'Invalid Etsy shop identifier' }, { status: 400 });
  }

  const headers = buildEtsyHeaders();
  let shopRaw: RawEtsyShop | null = null;
  let shopId: number | null = /^\d+$/.test(id) ? Number(id) : null;

  if (shopId) {
    const res = await fetch(`https://openapi.etsy.com/v3/application/shops/${shopId}`, {
      headers,
      cache: 'no-store',
    });
    if (res.ok) {
      shopRaw = (await res.json()) as RawEtsyShop;
    }
  } else {
    const res = await fetch(
      `https://openapi.etsy.com/v3/application/shops?shop_name=${encodeURIComponent(id)}&limit=1`,
      { headers, cache: 'no-store' }
    );
    if (res.ok) {
      const json = (await res.json()) as { results?: RawEtsyShop[] };
      shopRaw = json.results?.[0] || null;
      if (shopRaw && typeof shopRaw.shop_id === 'number') {
        shopId = shopRaw.shop_id;
      }
    }
  }

  if (!shopRaw || !shopId) {
    return NextResponse.json({ error: 'Etsy shop not found' }, { status: 404 });
  }

  const normalizedShop = normalizeShop(shopRaw);

  // Pull active listings, featured listings, shop sections, and shop reviews in parallel
  const [listingsRes, featuredRes, sectionsRes, reviewsRes] = await Promise.allSettled([
    fetch(
      `https://openapi.etsy.com/v3/application/shops/${shopId}/listings/active?limit=100&includes=Images,Videos`,
      { headers, cache: 'no-store' }
    ),
    fetch(
      `https://openapi.etsy.com/v3/application/shops/${shopId}/listings/featured?limit=12&includes=Images`,
      { headers, cache: 'no-store' }
    ),
    fetch(`https://openapi.etsy.com/v3/application/shops/${shopId}/sections`, {
      headers,
      cache: 'no-store',
    }),
    fetch(`https://openapi.etsy.com/v3/application/shops/${shopId}/reviews?limit=100`, {
      headers,
      cache: 'no-store',
    }),
  ]);

  let listings: EtsySearchListing[] = [];
  if (listingsRes.status === 'fulfilled' && listingsRes.value.ok) {
    try {
      const lJson = (await listingsRes.value.json()) as { results?: RawEtsyListing[] };
      listings = (lJson.results || []).map((r) => normalizeListing(r, normalizedShop));
    } catch {
      listings = [];
    }
  }

  if (featuredRes.status === 'fulfilled' && featuredRes.value.ok) {
    try {
      const fJson = (await featuredRes.value.json()) as { results?: RawEtsyListing[] };
      const feat = (fJson.results || []).map((r) => normalizeListing(r, normalizedShop));
      if (feat.length > 0) normalizedShop.featured_listings = feat;
    } catch {
      // Optional
    }
  }

  if (sectionsRes.status === 'fulfilled' && sectionsRes.value.ok) {
    try {
      const sJson = (await sectionsRes.value.json()) as { results?: unknown[] };
      const secs = normalizeShopSections(sJson.results);
      if (secs.length > 0) normalizedShop.sections = secs;
    } catch {
      // Optional
    }
  }

  let rawReviewsForArchive: RawEtsyReview[] = [];
  if (reviewsRes.status === 'fulfilled' && reviewsRes.value.ok) {
    try {
      const rJson = (await reviewsRes.value.json()) as { results?: RawEtsyReview[] };
      rawReviewsForArchive = rJson.results || [];
      const { reviews, summary } = normalizeReviews(rawReviewsForArchive);
      normalizedShop.reviews = reviews;
      normalizedShop.reviews_summary = summary;
    } catch {
      // Optional
    }
  }

  const summary = computeAnalysisSummary(listings);
  const analysisId = await saveAnalysisToPool({
    userId: user.id,
    analysisType: 'shop',
    query: normalizedShop.shop_name || id,
    filters: { lookup: 'full_shop_detail' },
    totalCount: normalizedShop.listing_active_count || listings.length,
    shop: normalizedShop,
    listings,
    summary,
    source: 'etsy_api',
  });

  if (rawReviewsForArchive.length > 0) {
    void pushToCpanelIngest('reviews', rawReviewsForArchive);
  }

  return NextResponse.json({
    configured: true,
    shop: normalizedShop,
    listings,
    summary,
    analysisId,
  });
}
