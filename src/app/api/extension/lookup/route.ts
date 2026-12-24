import { NextRequest, NextResponse } from 'next/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { checkRateLimit } from '@/lib/security/validation';
import { isMissingTableError } from '@/lib/etsy/server';
import { computeKeywordOpportunityScore } from '@/lib/etsy/opportunity';
import {
  authenticateExtensionRequest,
  buildExtensionCorsHeaders,
} from '@/lib/etsy/extension-auth.server';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function OPTIONS(request: NextRequest) {
  return new NextResponse(null, {
    status: 204,
    headers: buildExtensionCorsHeaders(request),
  });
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
        .select('listing_id, shop_id, shop_name, title, price, currency_code, views, num_favorers, quantity, is_digital, tags, url, image_url, creation_timestamp, raw_data')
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

    if (!pool) {
      return NextResponse.json(
        { ok: true, found: false, kind: 'listing', listingId: lid },
        { headers: corsHeaders }
      );
    }

    const tags = Array.isArray(pool.tags) ? (pool.tags as string[]) : [];
    const titleStr = String(pool.title || '');
    const rawObj =
      pool.raw_data && typeof pool.raw_data === 'object'
        ? (pool.raw_data as Record<string, unknown>)
        : {};
    const videos = Array.isArray(rawObj.videos) ? rawObj.videos : [];
    const ageDays = pool.creation_timestamp
      ? Math.max(1, Math.floor((Date.now() - Date.parse(pool.creation_timestamp)) / 86_400_000))
      : null;

    return NextResponse.json(
      {
        ok: true,
        found: true,
        kind: 'listing',
        listing: {
          listing_id: Number(pool.listing_id),
          shop_name: pool.shop_name,
          title: titleStr,
          price: Number(pool.price || 0),
          currency_code: pool.currency_code || 'USD',
          views: Number(pool.views || 0),
          num_favorers: Number(pool.num_favorers || 0),
          quantity: Number(pool.quantity || 0),
          is_digital: Boolean(pool.is_digital),
          tags: tags.slice(0, 13),
          tag_count: tags.length,
          title_length: titleStr.length,
          has_video: videos.length > 0,
          listing_age_days: ageDays,
          last_delta_views: Number(tracked?.last_delta_views || 0),
          last_delta_favs: Number(tracked?.last_delta_favs || 0),
          source_keyword: tracked?.source_keyword || null,
          image_url: pool.image_url,
        },
      },
      { headers: corsHeaders }
    );
  }

  if (shopNameParam) {
    const cleanShop = shopNameParam.slice(0, 160);
    const [poolShopRes, trackedShopRes] = await Promise.all([
      admin
        .from('etsy_shops_pool')
        .select('shop_id, shop_name, title, transaction_sold_count, listing_active_count, review_count, review_average, icon_url, url')
        .ilike('shop_name', cleanShop)
        .maybeSingle(),
      admin
        .from('etsy_tracked_shops')
        .select('last_delta_sales, last_delta_reviews, last_synced_date')
        .ilike('shop_name', cleanShop)
        .maybeSingle(),
    ]);

    const shop = poolShopRes.data;
    const tracked =
      trackedShopRes.error && isMissingTableError(trackedShopRes.error.code, trackedShopRes.error.message)
        ? null
        : trackedShopRes.data;

    return NextResponse.json(
      {
        ok: true,
        found: Boolean(shop),
        kind: 'shop',
        shop: shop
          ? {
              shop_id: Number(shop.shop_id),
              shop_name: shop.shop_name,
              title: shop.title,
              transaction_sold_count: Number(shop.transaction_sold_count || 0),
              listing_active_count: Number(shop.listing_active_count || 0),
              review_count: Number(shop.review_count || 0),
              review_average: Number(shop.review_average || 0),
              last_delta_sales: Number(tracked?.last_delta_sales || 0),
              last_delta_reviews: Number(tracked?.last_delta_reviews || 0),
              last_synced_date: tracked?.last_synced_date || null,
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

    if (error && isMissingTableError(error.code, error.message)) {
      return NextResponse.json(
        { ok: true, found: false, kind: 'keyword' },
        { headers: corsHeaders }
      );
    }

    if (!snap) {
      return NextResponse.json(
        { ok: true, found: false, kind: 'keyword', keyword: norm },
        { headers: corsHeaders }
      );
    }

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

    return NextResponse.json(
      {
        ok: true,
        found: true,
        kind: 'keyword',
        keyword: {
          keyword: snap.keyword,
          snapshot_date: snap.snapshot_date,
          etsy_total_count: Number(snap.etsy_total_count || 0),
          avg_price: Number(snap.avg_price || 0),
          avg_views: Number(snap.avg_views || 0),
          avg_favorers: Number(snap.avg_favorers || 0),
          opportunity: opp,
        },
      },
      { headers: corsHeaders }
    );
  }

  return NextResponse.json(
    { ok: true, found: false, isAdmin: auth.isAdmin },
    { headers: corsHeaders }
  );
}
