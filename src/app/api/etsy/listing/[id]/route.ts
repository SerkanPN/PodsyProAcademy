import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { checkRateLimit } from '@/lib/security/validation';
import { buildEtsyHeaders, isEtsyApiConfigured } from '@/lib/etsy/server';
import { pushToCpanelIngest } from '@/lib/etsy/cpanel-sync.server';
import {
  computeAnalysisSummary,
  normalizeImages,
  normalizeListing,
  normalizeListingProperties,
  normalizeReviews,
  normalizeVariationImages,
  type RawEtsyImage,
  type RawEtsyListing,
  type RawEtsyReview,
} from '@/lib/etsy/normalize';
import { saveAnalysisToPool } from '@/lib/etsy/pool.server';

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

  const rate = checkRateLimit(`etsy:listing:${user.id}`, 40, 60_000);
  if (!rate.allowed) {
    return NextResponse.json(
      { error: 'Too many requests' },
      { status: 429, headers: { 'Retry-After': String(rate.retryAfterSeconds) } }
    );
  }

  const { id } = await context.params;
  if (!/^\d{1,20}$/.test(id)) {
    return NextResponse.json({ error: 'Invalid Etsy listing ID' }, { status: 400 });
  }

  async function tryPoolFallback() {
    const admin = createAdminClient();
    const { data: profile } = await admin
      .from('profiles')
      .select('role, account_status')
      .eq('id', user!.id)
      .maybeSingle();

    const isSuspended = profile?.account_status === 'suspended';
    const isUnpaid =
      profile?.role !== 'admin' &&
      (profile?.role === 'free' || profile?.account_status === 'pending_payment');

    if (isSuspended || isUnpaid) {
      return null;
    }

    const { data: poolRow } = await admin
      .from('etsy_listings_pool')
      .select('raw_data, listing_id, shop_id, shop_name, title, description, price, currency_code, views, num_favorers, quantity, listing_type, is_digital, tags, materials, image_url, images_json, url, taxonomy_id')
      .eq('listing_id', Number(id))
      .maybeSingle();
    if (!poolRow) return null;
    if (poolRow.raw_data && typeof poolRow.raw_data === 'object' && 'listing_id' in poolRow.raw_data) {
      return poolRow.raw_data;
    }
    return {
      listing_id: Number(poolRow.listing_id),
      shop_id: poolRow.shop_id ? Number(poolRow.shop_id) : null,
      shop_name: poolRow.shop_name || null,
      title: String(poolRow.title || ''),
      description: String(poolRow.description || ''),
      price: Number(poolRow.price || 0),
      currency_code: String(poolRow.currency_code || 'USD'),
      views: Number(poolRow.views || 0),
      num_favorers: Number(poolRow.num_favorers || 0),
      quantity: Number(poolRow.quantity || 0),
      listing_type: String(poolRow.listing_type || 'physical'),
      is_digital: Boolean(poolRow.is_digital),
      tags: Array.isArray(poolRow.tags) ? poolRow.tags : [],
      materials: Array.isArray(poolRow.materials) ? poolRow.materials : [],
      image_url: poolRow.image_url || null,
      images: Array.isArray(poolRow.images_json) ? poolRow.images_json : [],
      url: poolRow.url || `https://www.etsy.com/listing/${id}`,
      taxonomy_id: poolRow.taxonomy_id ?? null,
    };
  }

  if (!isEtsyApiConfigured()) {
    const cached = await tryPoolFallback();
    if (cached) {
      return NextResponse.json({
        configured: false,
        listing: cached,
        source: 'pool_cache',
      });
    }
    return NextResponse.json(
      { configured: false, error: 'ETSY_API_KEY_MISSING' },
      { status: 503 }
    );
  }

  const headers = buildEtsyHeaders();
  // Fetch primary listing with maximum supported associations
  let res = await fetch(
    `https://openapi.etsy.com/v3/application/listings/${id}?includes=Images,Shop,Videos,Translations,Shipping`,
    { headers, cache: 'no-store' }
  );

  // Fallback if Etsy rejects one of the optional includes for this listing type
  if (!res.ok && res.status === 400) {
    res = await fetch(
      `https://openapi.etsy.com/v3/application/listings/${id}?includes=Images,Shop,Videos`,
      { headers, cache: 'no-store' }
    );
  }

  if (!res.ok) {
    const cached = await tryPoolFallback();
    if (cached) {
      return NextResponse.json({
        configured: true,
        listing: cached,
        source: 'pool_cache',
      });
    }
    return NextResponse.json(
      { error: `Etsy lookup returned ${res.status}` },
      { status: res.status === 404 ? 404 : 502 }
    );
  }

  const raw = (await res.json()) as RawEtsyListing;
  const normalized = normalizeListing(raw);
  const shopId = normalized.shop_id;

  // Fetch complementary public endpoints in parallel (non-blocking if any fails)
  const [reviewsRes, imagesRes, videosRes, propsRes, varImgsRes] = await Promise.allSettled([
    fetch(`https://openapi.etsy.com/v3/application/listings/${id}/reviews?limit=50`, {
      headers,
      cache: 'no-store',
    }),
    fetch(`https://openapi.etsy.com/v3/application/listings/${id}/images`, {
      headers,
      cache: 'no-store',
    }),
    fetch(`https://openapi.etsy.com/v3/application/listings/${id}/videos`, {
      headers,
      cache: 'no-store',
    }),
    shopId
      ? fetch(
          `https://openapi.etsy.com/v3/application/shops/${shopId}/listings/${id}/properties`,
          { headers, cache: 'no-store' }
        )
      : Promise.resolve(null),
    shopId
      ? fetch(
          `https://openapi.etsy.com/v3/application/shops/${shopId}/listings/${id}/variation-images`,
          { headers, cache: 'no-store' }
        )
      : Promise.resolve(null),
  ]);

  let rawReviewsForArchive: RawEtsyReview[] = [];
  if (reviewsRes.status === 'fulfilled' && reviewsRes.value?.ok) {
    try {
      const json = (await reviewsRes.value.json()) as { results?: RawEtsyReview[] };
      rawReviewsForArchive = json.results || [];
      const { reviews, summary } = normalizeReviews(rawReviewsForArchive);
      normalized.reviews = reviews;
      normalized.reviews_summary = summary;
    } catch {
      // Keep base listing
    }
  }

  if (imagesRes.status === 'fulfilled' && imagesRes.value?.ok) {
    try {
      const json = (await imagesRes.value.json()) as { results?: RawEtsyImage[] };
      if (Array.isArray(json.results) && json.results.length > 0) {
        normalized.images = normalizeImages(json.results);
        if (!normalized.image_url && normalized.images[0]) {
          normalized.image_url = normalized.images[0].url_570 || normalized.images[0].url_full;
        }
      }
    } catch {
      // Keep included images
    }
  }

  if (videosRes.status === 'fulfilled' && videosRes.value?.ok) {
    try {
      const json = (await videosRes.value.json()) as {
        results?: Array<{
          video_id?: number;
          video_url?: string;
          thumbnail_url?: string;
          width?: number;
          height?: number;
        }>;
      };
      if (Array.isArray(json.results) && json.results.length > 0) {
        normalized.videos = json.results
          .filter((v) => Boolean(v.video_url || v.thumbnail_url))
          .map((v) => ({
            video_id: typeof v.video_id === 'number' ? v.video_id : null,
            video_url: v.video_url || null,
            thumbnail_url: v.thumbnail_url || null,
            width: typeof v.width === 'number' ? v.width : null,
            height: typeof v.height === 'number' ? v.height : null,
          }));
      }
    } catch {
      // Keep included videos
    }
  }

  if (propsRes.status === 'fulfilled' && propsRes.value && propsRes.value.ok) {
    try {
      const json = (await propsRes.value.json()) as { results?: unknown[] };
      const props = normalizeListingProperties(json.results);
      if (props.length > 0) normalized.properties = props;
    } catch {
      // Optional
    }
  }

  if (varImgsRes.status === 'fulfilled' && varImgsRes.value && varImgsRes.value.ok) {
    try {
      const json = (await varImgsRes.value.json()) as { results?: unknown[] };
      const vImgs = normalizeVariationImages(json.results);
      if (vImgs.length > 0) normalized.variation_images = vImgs;
    } catch {
      // Optional
    }
  }

  const analysisId = await saveAnalysisToPool({
    userId: user.id,
    analysisType: 'listing',
    query: String(normalized.listing_id || id),
    filters: { lookup: 'full_detail' },
    totalCount: 1,
    listings: [normalized],
    summary: computeAnalysisSummary([normalized]),
    source: 'etsy_api',
  });

  if (rawReviewsForArchive.length > 0) {
    void pushToCpanelIngest('reviews', rawReviewsForArchive);
  }

  return NextResponse.json({
    configured: true,
    listing: normalized,
    analysisId,
  });
}
