import { NextRequest, NextResponse } from 'next/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { checkRateLimit } from '@/lib/security/validation';
import {
  buildEtsyHeaders,
  isEtsyApiConfigured,
  isMissingTableError,
} from '@/lib/etsy/server';
import {
  computeAnalysisSummary,
  normalizeImages,
  normalizeListing,
  normalizeReviews,
  normalizeShop,
  type RawEtsyImage,
  type RawEtsyListing,
  type RawEtsyReview,
  type RawEtsyShop,
} from '@/lib/etsy/normalize';
import { upsertListingsIntoPool } from '@/lib/etsy/pool.server';
import { pushToCpanelIngest } from '@/lib/etsy/cpanel-sync.server';
import { computeKeywordOpportunityScore } from '@/lib/etsy/opportunity';
import {
  authenticateExtensionRequest,
  buildExtensionCorsHeaders,
} from '@/lib/etsy/extension-auth.server';
import type { EtsySearchListing, EtsySearchShop } from '@/components/etsy/EtsyShellTypes';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const maxDuration = 30;

const FRESH_CACHE_MS = 6 * 60 * 60 * 1000;

export async function OPTIONS(request: NextRequest) {
  return new NextResponse(null, {
    status: 204,
    headers: buildExtensionCorsHeaders(request),
  });
}

function computeListingSeoScore(params: {
  titleLen: number;
  tagCount: number;
  descLen: number;
  hasVideo: boolean;
  imageCount: number;
}): number {
  let score = 0;
  if (params.titleLen >= 100) score += 25;
  else if (params.titleLen >= 60) score += 18;
  else if (params.titleLen >= 30) score += 10;

  score += Math.round((Math.min(13, params.tagCount) / 13) * 30);

  if (params.descLen >= 400) score += 20;
  else if (params.descLen >= 200) score += 12;
  else if (params.descLen > 0) score += 5;

  if (params.hasVideo) score += 15;
  if (params.imageCount >= 5) score += 10;
  else if (params.imageCount >= 1) score += 5;

  return Math.min(100, score);
}

function estimateSalesBand(views: number, favs: number, ageDays: number | null) {
  // Industry benchmark: Etsy listings average ~1% - 3% conversion on views and ~8% - 18% of favorites
  const byViewsLow = Math.floor(views * 0.01);
  const byFavsLow = Math.floor(favs * 0.08);
  const byViewsHigh = Math.ceil(views * 0.03);
  const byFavsHigh = Math.ceil(favs * 0.22);

  const minSales = Math.max(0, Math.min(byViewsLow || byFavsLow, Math.max(byViewsLow, byFavsLow)));
  const maxSales = Math.max(minSales, Math.max(byViewsHigh, byFavsHigh));
  const avgSales = Math.round((minSales + maxSales) / 2);
  const monthlySalesEst =
    ageDays && ageDays > 30
      ? Math.max(0, Math.round((avgSales / ageDays) * 30))
      : avgSales;

  return { minSales, maxSales, avgSales, monthlySalesEst };
}

async function fetchLiveListingFromEtsy(
  listingId: number,
  userId: string
): Promise<EtsySearchListing | null> {
  if (!isEtsyApiConfigured()) return null;
  const headers = buildEtsyHeaders();

  try {
    let res = await fetch(
      `https://openapi.etsy.com/v3/application/listings/${listingId}?includes=Images,Shop,Videos`,
      { headers, cache: 'no-store' }
    );
    if (!res.ok && res.status === 400) {
      res = await fetch(
        `https://openapi.etsy.com/v3/application/listings/${listingId}?includes=Images,Shop`,
        { headers, cache: 'no-store' }
      );
    }
    if (!res.ok) return null;

    const raw = (await res.json()) as RawEtsyListing;
    const normalized = normalizeListing(raw);

    const [reviewsRes, imagesRes] = await Promise.allSettled([
      fetch(`https://openapi.etsy.com/v3/application/listings/${listingId}/reviews?limit=25`, {
        headers,
        cache: 'no-store',
      }),
      normalized.images && normalized.images.length > 0
        ? Promise.resolve(null)
        : fetch(`https://openapi.etsy.com/v3/application/listings/${listingId}/images`, {
            headers,
            cache: 'no-store',
          }),
    ]);

    if (reviewsRes.status === 'fulfilled' && reviewsRes.value?.ok) {
      try {
        const json = (await reviewsRes.value.json()) as { results?: RawEtsyReview[] };
        const { reviews, summary } = normalizeReviews(json.results || []);
        normalized.reviews = reviews;
        normalized.reviews_summary = summary;
      } catch {
        // Optional
      }
    }

    if (imagesRes.status === 'fulfilled' && imagesRes.value && imagesRes.value.ok) {
      try {
        const json = (await imagesRes.value.json()) as { results?: RawEtsyImage[] };
        if (Array.isArray(json.results) && json.results.length > 0) {
          normalized.images = normalizeImages(json.results);
          if (!normalized.image_url && normalized.images[0]) {
            normalized.image_url =
              normalized.images[0].url_570 || normalized.images[0].url_full;
          }
        }
      } catch {
        // Optional
      }
    }

    void upsertListingsIntoPool(userId, [normalized]);
    void pushToCpanelIngest('listing', [normalized]);

    return normalized;
  } catch {
    return null;
  }
}

async function fetchLiveShopFromEtsy(
  shopName: string,
  userId: string
): Promise<{ shop: EtsySearchShop; listings: EtsySearchListing[] } | null> {
  if (!isEtsyApiConfigured()) return null;
  const headers = buildEtsyHeaders();

  try {
    const findRes = await fetch(
      `https://openapi.etsy.com/v3/application/shops?shop_name=${encodeURIComponent(shopName)}`,
      { headers, cache: 'no-store' }
    );
    if (!findRes.ok) return null;

    const findJson = (await findRes.json()) as { results?: RawEtsyShop[] };
    const rawShop = findJson.results?.[0];
    if (!rawShop?.shop_id) return null;

    const normalizedShop = normalizeShop(rawShop);

    const listRes = await fetch(
      `https://openapi.etsy.com/v3/application/shops/${rawShop.shop_id}/listings/active?limit=25&sort_on=score&sort_order=desc&includes=Images`,
      { headers, cache: 'no-store' }
    );

    let listings: EtsySearchListing[] = [];
    if (listRes.ok) {
      const listJson = (await listRes.json()) as { results?: RawEtsyListing[] };
      listings = (listJson.results || []).map((r) => ({
        ...normalizeListing(r),
        shop_id: normalizedShop.shop_id,
        shop_name: normalizedShop.shop_name,
      }));
    }

    const admin = createAdminClient();
    void admin
      .from('etsy_shops_pool')
      .upsert(
        {
          shop_id: normalizedShop.shop_id,
          shop_name: normalizedShop.shop_name,
          title: normalizedShop.title,
          url: normalizedShop.url,
          icon_url: normalizedShop.icon_url,
          currency_code: normalizedShop.currency_code,
          transaction_sold_count: normalizedShop.transaction_sold_count,
          listing_active_count: normalizedShop.listing_active_count,
          review_count: normalizedShop.review_count,
          review_average: normalizedShop.review_average,
          raw_data: normalizedShop,
          last_seen_at: new Date().toISOString(),
          last_fetched_by: userId,
        },
        { onConflict: 'shop_id' }
      )
      .then(() => undefined, () => undefined);

    if (listings.length > 0) {
      void upsertListingsIntoPool(userId, listings);
      void pushToCpanelIngest('listing', listings);
    }

    return { shop: normalizedShop, listings };
  } catch {
    return null;
  }
}

export async function GET(request: NextRequest) {
  const corsHeaders = buildExtensionCorsHeaders(request);
  const auth = await authenticateExtensionRequest(request);
  if (!auth) {
    return NextResponse.json(
      { ok: false, error: 'Authentication required' },
      { status: 401, headers: corsHeaders }
    );
  }

  const rate = checkRateLimit(`ext:lookup:${auth.userId}`, 60, 60_000);
  if (!rate.allowed) {
    return NextResponse.json(
      { ok: false, error: 'Too many requests' },
      { status: 429, headers: { ...corsHeaders, 'Retry-After': String(rate.retryAfterSeconds) } }
    );
  }

  const listingIdParam = (request.nextUrl.searchParams.get('listingId') || '').trim();
  const shopNameParam = (request.nextUrl.searchParams.get('shopName') || '').trim();
  const keywordParam = (request.nextUrl.searchParams.get('keyword') || '').trim();
  const admin = createAdminClient();

  if (listingIdParam && /^\d{1,20}$/.test(listingIdParam)) {
    const lid = Number(listingIdParam);
    const [poolRes, trackedRes] = await Promise.all([
      admin
        .from('etsy_listings_pool')
        .select(
          'listing_id, shop_id, shop_name, title, description, price, currency_code, views, num_favorers, quantity, is_digital, tags, url, image_url, images_json, creation_timestamp, last_seen_at, raw_data'
        )
        .eq('listing_id', lid)
        .maybeSingle(),
      admin
        .from('etsy_tracked_listings')
        .select('last_delta_views, last_delta_favs, last_checked_date, source_keyword')
        .eq('listing_id', lid)
        .maybeSingle(),
    ]);

    const pool = poolRes.data;
    const tracked =
      trackedRes.error && isMissingTableError(trackedRes.error.code, trackedRes.error.message)
        ? null
        : trackedRes.data;

    const cacheAgeMs = pool?.last_seen_at ? Date.now() - Date.parse(pool.last_seen_at) : Infinity;
    const cacheHasStats =
      Boolean(pool) &&
      (Number(pool?.views || 0) > 0 || Number(pool?.num_favorers || 0) > 0) &&
      Array.isArray(pool?.tags) &&
      pool.tags.length > 0;

    let liveListing: EtsySearchListing | null = null;
    if (!pool || !cacheHasStats || cacheAgeMs > FRESH_CACHE_MS) {
      liveListing = await fetchLiveListingFromEtsy(lid, auth.userId);
    }

    if (!pool && !liveListing) {
      return NextResponse.json(
        {
          ok: true,
          found: false,
          apiConfigured: isEtsyApiConfigured(),
          kind: 'listing',
          listingId: lid,
        },
        { headers: corsHeaders }
      );
    }

    const rawPool =
      pool?.raw_data && typeof pool.raw_data === 'object'
        ? (pool.raw_data as Partial<EtsySearchListing>)
        : {};

    const sourceListing = liveListing || rawPool;
    const titleStr = String(liveListing?.title || pool?.title || '');
    const descStr = String(liveListing?.description || pool?.description || rawPool.description || '');
    const tags = Array.isArray(liveListing?.tags)
      ? liveListing.tags
      : Array.isArray(pool?.tags)
        ? (pool.tags as string[])
        : [];
    const views = Number(liveListing?.views ?? pool?.views ?? 0);
    const numFavorers = Number(liveListing?.num_favorers ?? pool?.num_favorers ?? 0);
    const price = Number(liveListing?.price ?? pool?.price ?? 0);
    const currencyCode = String(liveListing?.currency_code || pool?.currency_code || 'USD');
    const quantity = Number(liveListing?.quantity ?? pool?.quantity ?? 0);
    const isDigital = Boolean(liveListing?.is_digital ?? pool?.is_digital);
    const videos = Array.isArray(sourceListing.videos) ? sourceListing.videos : [];
    const images = Array.isArray(sourceListing.images)
      ? sourceListing.images
      : Array.isArray(pool?.images_json)
        ? pool.images_json
        : [];

    const creationTs = liveListing?.creation_timestamp
      ? liveListing.creation_timestamp * 1000
      : pool?.creation_timestamp
        ? Date.parse(pool.creation_timestamp)
        : null;
    const ageDays =
      creationTs && Number.isFinite(creationTs)
        ? Math.max(1, Math.floor((Date.now() - creationTs) / 86_400_000))
        : null;

    const favRate = views > 0 ? Math.round((numFavorers / views) * 1000) / 10 : 0;
    const viewsPerDay = ageDays ? Math.round((views / ageDays) * 10) / 10 : null;
    const favsPerDay = ageDays ? Math.round((numFavorers / ageDays) * 10) / 10 : null;
    const salesEst = estimateSalesBand(views, numFavorers, ageDays);
    const seoScore = computeListingSeoScore({
      titleLen: titleStr.length,
      tagCount: tags.length,
      descLen: descStr.length,
      hasVideo: videos.length > 0,
      imageCount: Math.max(images.length, pool?.image_url || liveListing?.image_url ? 1 : 0),
    });

    return NextResponse.json(
      {
        ok: true,
        found: true,
        source: liveListing ? 'live_etsy_api' : 'workspace_cache',
        kind: 'listing',
        listing: {
          listing_id: lid,
          shop_id: liveListing?.shop_id ?? (pool?.shop_id ? Number(pool.shop_id) : null),
          shop_name: liveListing?.shop_name || pool?.shop_name || null,
          shop_sales: liveListing?.shop_sales ?? rawPool.shop_sales ?? null,
          shop_review_count:
            liveListing?.reviews_summary?.total ??
            liveListing?.shop_review_count ??
            rawPool.shop_review_count ??
            null,
          shop_review_average:
            liveListing?.reviews_summary?.average ??
            liveListing?.shop_review_average ??
            rawPool.shop_review_average ??
            null,
          title: titleStr,
          description_length: descStr.length,
          price,
          currency_code: currencyCode,
          views,
          num_favorers: numFavorers,
          fav_rate: favRate,
          views_per_day: viewsPerDay,
          favs_per_day: favsPerDay,
          quantity,
          is_digital: isDigital,
          tags: tags.slice(0, 13),
          tag_count: tags.length,
          title_length: titleStr.length,
          has_video: videos.length > 0,
          image_count: images.length,
          listing_age_days: ageDays,
          seo_score: seoScore,
          estimated_sales_min: salesEst.minSales,
          estimated_sales_max: salesEst.maxSales,
          estimated_monthly_sales: salesEst.monthlySalesEst,
          estimated_revenue: Math.round(salesEst.avgSales * price * 100) / 100,
          last_delta_views: Number(tracked?.last_delta_views || 0),
          last_delta_favs: Number(tracked?.last_delta_favs || 0),
          source_keyword: tracked?.source_keyword || null,
          image_url: liveListing?.image_url || pool?.image_url || null,
        },
      },
      { headers: corsHeaders }
    );
  }

  if (shopNameParam) {
    const cleanShop = shopNameParam.slice(0, 160);
    const [poolShopRes, trackedShopRes, poolListingsRes] = await Promise.all([
      admin
        .from('etsy_shops_pool')
        .select(
          'shop_id, shop_name, title, transaction_sold_count, listing_active_count, review_count, review_average, icon_url, url, last_seen_at, raw_data'
        )
        .ilike('shop_name', cleanShop)
        .maybeSingle(),
      admin
        .from('etsy_tracked_shops')
        .select('last_delta_sales, last_delta_reviews, last_synced_date')
        .ilike('shop_name', cleanShop)
        .maybeSingle(),
      admin
        .from('etsy_listings_pool')
        .select('listing_id, title, price, currency_code, views, num_favorers, image_url')
        .ilike('shop_name', cleanShop)
        .order('num_favorers', { ascending: false })
        .limit(12),
    ]);

    const cachedShop = poolShopRes.data;
    const tracked =
      trackedShopRes.error && isMissingTableError(trackedShopRes.error.code, trackedShopRes.error.message)
        ? null
        : trackedShopRes.data;
    const cacheAgeMs = cachedShop?.last_seen_at
      ? Date.now() - Date.parse(cachedShop.last_seen_at)
      : Infinity;

    let liveShopData: { shop: EtsySearchShop; listings: EtsySearchListing[] } | null = null;
    if (!cachedShop || cacheAgeMs > FRESH_CACHE_MS || (poolListingsRes.data || []).length === 0) {
      liveShopData = await fetchLiveShopFromEtsy(cleanShop, auth.userId);
    }

    const shopObj = liveShopData?.shop || cachedShop;
    const topListings =
      liveShopData && liveShopData.listings.length > 0
        ? liveShopData.listings.slice(0, 12).map((l) => ({
            listing_id: l.listing_id,
            title: l.title,
            price: l.price,
            currency_code: l.currency_code,
            views: l.views,
            num_favorers: l.num_favorers,
            image_url: l.image_url,
          }))
        : (poolListingsRes.data || []).map((l) => ({
            listing_id: Number(l.listing_id),
            title: String(l.title || ''),
            price: Number(l.price || 0),
            currency_code: String(l.currency_code || 'USD'),
            views: Number(l.views || 0),
            num_favorers: Number(l.num_favorers || 0),
            image_url: l.image_url || null,
          }));

    return NextResponse.json(
      {
        ok: true,
        found: Boolean(shopObj),
        source: liveShopData ? 'live_etsy_api' : 'workspace_cache',
        kind: 'shop',
        shop: shopObj
          ? {
              shop_id: Number(shopObj.shop_id),
              shop_name: shopObj.shop_name,
              title: shopObj.title,
              icon_url: shopObj.icon_url || null,
              transaction_sold_count: Number(shopObj.transaction_sold_count || 0),
              listing_active_count: Number(shopObj.listing_active_count || 0),
              review_count: Number(shopObj.review_count || 0),
              review_average: Number(shopObj.review_average || 0),
              last_delta_sales: Number(tracked?.last_delta_sales || 0),
              last_delta_reviews: Number(tracked?.last_delta_reviews || 0),
              last_synced_date: tracked?.last_synced_date || null,
              top_listings: topListings,
            }
          : null,
      },
      { headers: corsHeaders }
    );
  }

  if (keywordParam) {
    const norm = keywordParam.toLowerCase().trim().replace(/\s+/g, ' ').slice(0, 120);
    const { data: snap, error } = await admin
      .from('etsy_keyword_daily_snapshots')
      .select('*')
      .eq('normalized_keyword', norm)
      .order('snapshot_date', { ascending: false })
      .limit(1)
      .maybeSingle();

    const snapValid =
      snap && !(error && isMissingTableError(error.code, error.message));

    if (snapValid) {
      const opp = computeKeywordOpportunityScore({
        etsyTotalCount: Number(snap.etsy_total_count || 0),
        avgViews: Number(snap.avg_views || 0),
        avgFavorers: Number(snap.avg_favorers || 0),
        deltaAvgViews: Number(snap.delta_avg_views || 0),
        deltaAvgFavorers: Number(snap.delta_avg_favorers || 0),
        deltaTotalCount: Number(snap.delta_total_count || 0),
        fetchedCount: Number(snap.fetched_count || 0),
        qualifiedCount: Number(snap.qualified_count || 0),
      });

      const relTags = Array.isArray(snap.related_tags_json)
        ? (snap.related_tags_json as Array<{ tag?: string }>)
            .map((r) => String(r?.tag || '').trim())
            .filter(Boolean)
            .slice(0, 15)
        : [];

      return NextResponse.json(
        {
          ok: true,
          found: true,
          source: 'workspace_cache',
          kind: 'keyword',
          keyword: {
            keyword: snap.keyword,
            snapshot_date: snap.snapshot_date,
            etsy_total_count: Number(snap.etsy_total_count || 0),
            avg_price: Number(snap.avg_price || 0),
            median_price: Number(snap.median_price || 0),
            avg_views: Number(snap.avg_views || 0),
            avg_favorers: Number(snap.avg_favorers || 0),
            digital_ratio: Number(snap.digital_ratio || 0),
            related_tags: relTags,
            opportunity: opp,
          },
        },
        { headers: corsHeaders }
      );
    }

    // Live Etsy search fallback when keyword snapshot is missing
    if (isEtsyApiConfigured()) {
      try {
        const headers = buildEtsyHeaders();
        const searchRes = await fetch(
          `https://openapi.etsy.com/v3/application/listings/active?keywords=${encodeURIComponent(norm)}&limit=36&sort_on=score&sort_order=desc&includes=Images,Shop`,
          { headers, cache: 'no-store' }
        );
        if (searchRes.ok) {
          const searchJson = (await searchRes.json()) as {
            count?: number;
            results?: RawEtsyListing[];
          };
          const listings = (searchJson.results || []).map((r) => normalizeListing(r));
          const totalCount = Number(searchJson.count || listings.length);
          const summary = computeAnalysisSummary(listings);
          const prices = listings
            .map((l) => Number(l.price || 0))
            .filter((p) => p > 0)
            .sort((a, b) => a - b);
          const medianPrice =
            prices.length === 0
              ? 0
              : prices.length % 2 === 1
                ? prices[(prices.length - 1) / 2]
                : Math.round(((prices[prices.length / 2 - 1] + prices[prices.length / 2]) / 2) * 100) /
                  100;
          const opp = computeKeywordOpportunityScore({
            etsyTotalCount: totalCount,
            avgViews: summary.avg_views,
            avgFavorers: summary.avg_favs,
            deltaAvgViews: 0,
            deltaAvgFavorers: 0,
            deltaTotalCount: 0,
            fetchedCount: listings.length,
            qualifiedCount: listings.length,
          });

          const tagFreq = new Map<string, number>();
          for (const l of listings) {
            for (const tag of l.tags || []) {
              const t = tag.trim().toLowerCase();
              if (t.length >= 2) tagFreq.set(t, (tagFreq.get(t) || 0) + 1);
            }
          }
          const topTags = Array.from(tagFreq.entries())
            .sort((a, b) => b[1] - a[1])
            .slice(0, 15)
            .map(([t]) => t);

          if (listings.length > 0) {
            void upsertListingsIntoPool(auth.userId, listings);
          }

          return NextResponse.json(
            {
              ok: true,
              found: true,
              source: 'live_etsy_api',
              kind: 'keyword',
              keyword: {
                keyword: keywordParam,
                snapshot_date: new Date().toISOString().slice(0, 10),
                etsy_total_count: totalCount,
                avg_price: summary.avg_price,
                median_price: medianPrice,
                avg_views: summary.avg_views,
                avg_favorers: summary.avg_favs,
                digital_ratio:
                  listings.length > 0 ? Math.round((summary.digital_count / listings.length) * 100) : 0,
                related_tags: topTags,
                opportunity: opp,
              },
            },
            { headers: corsHeaders }
          );
        }
      } catch {
        // Fallback cleanly below
      }
    }

    return NextResponse.json(
      { ok: true, found: false, kind: 'keyword', keyword: norm },
      { headers: corsHeaders }
    );
  }

  return NextResponse.json(
    { ok: true, found: false, isAdmin: auth.isAdmin },
    { headers: corsHeaders }
  );
}
