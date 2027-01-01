import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { isMissingTableError } from '@/lib/etsy/server';
import type { EtsySearchListing, EtsySearchShop } from '@/components/etsy/EtsyShellTypes';

export const dynamic = 'force-dynamic';

function mapPoolListingRow(row: Record<string, unknown>): EtsySearchListing {
  const listingId = Number(row.listing_id || 0);
  const views = Number(row.views || 0);
  const favs = Number(row.num_favorers || 0);
  const raw = (row.raw_json && typeof row.raw_json === 'object'
    ? (row.raw_json as Record<string, unknown>)
    : null);

  const creationTs =
    typeof raw?.creation_timestamp === 'number'
      ? raw.creation_timestamp
      : typeof row.creation_timestamp === 'number'
        ? row.creation_timestamp
        : null;
  const nowSec = Math.floor(Date.now() / 1000);
  const ageDays =
    typeof raw?.listing_age_days === 'number'
      ? raw.listing_age_days
      : creationTs && creationTs > 0
        ? Math.max(1, Math.floor((nowSec - creationTs) / 86400))
        : null;

  const tags = Array.isArray(row.tags)
    ? row.tags.map(String).filter(Boolean)
    : Array.isArray(raw?.tags)
      ? (raw.tags as unknown[]).map(String).filter(Boolean)
      : [];

  const listingType = String(row.listing_type || raw?.listing_type || 'physical').toLowerCase();
  const isDigital =
    Boolean(row.is_digital) || listingType === 'download' || listingType === 'digital';

  return {
    listing_id: listingId,
    title: String(row.title || raw?.title || `Listing #${listingId}`),
    description: String(row.description || raw?.description || ''),
    state: typeof row.state === 'string' ? row.state : 'active',
    price: Number(row.price || raw?.price || 0),
    currency_code: String(row.currency_code || raw?.currency_code || 'USD'),
    views,
    num_favorers: favs,
    quantity: Number(row.quantity || raw?.quantity || 1),
    listing_type: listingType,
    is_digital: isDigital,
    tags,
    materials: Array.isArray(raw?.materials) ? (raw.materials as unknown[]).map(String) : [],
    url: String(
      row.url ||
        raw?.url ||
        (listingId ? `https://www.etsy.com/listing/${listingId}` : 'https://www.etsy.com')
    ),
    image_url:
      typeof row.image_url === 'string'
        ? row.image_url
        : typeof raw?.image_url === 'string'
          ? raw.image_url
          : null,
    images: Array.isArray(raw?.images) ? (raw.images as EtsySearchListing['images']) : undefined,
    videos: Array.isArray(raw?.videos) ? (raw.videos as EtsySearchListing['videos']) : undefined,
    shop_id: typeof row.shop_id === 'number' ? row.shop_id : null,
    shop_name: typeof row.shop_name === 'string' ? row.shop_name : null,
    shop_url:
      typeof raw?.shop_url === 'string'
        ? raw.shop_url
        : typeof row.shop_name === 'string' && row.shop_name
          ? `https://www.etsy.com/shop/${encodeURIComponent(row.shop_name)}`
          : null,
    shop_icon_url: typeof raw?.shop_icon_url === 'string' ? raw.shop_icon_url : null,
    shop_sales: typeof raw?.shop_sales === 'number' ? raw.shop_sales : null,
    shop_active_listings:
      typeof raw?.shop_active_listings === 'number' ? raw.shop_active_listings : null,
    shop_review_count: typeof raw?.shop_review_count === 'number' ? raw.shop_review_count : null,
    shop_review_average:
      typeof raw?.shop_review_average === 'number' ? raw.shop_review_average : null,
    shop_created_timestamp:
      typeof raw?.shop_created_timestamp === 'number' ? raw.shop_created_timestamp : null,
    shop_age_days: typeof raw?.shop_age_days === 'number' ? raw.shop_age_days : null,
    creation_timestamp: creationTs,
    last_modified_timestamp:
      typeof raw?.last_modified_timestamp === 'number' ? raw.last_modified_timestamp : null,
    fav_rate: views > 0 ? Math.round((favs / views) * 10000) / 100 : 0,
    listing_age_days: ageDays,
    views_per_day: ageDays ? Math.round((views / ageDays) * 10) / 10 : null,
    favs_per_day: ageDays ? Math.round((favs / ageDays) * 100) / 100 : null,
  };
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

  const url = new URL(request.url);
  const itemType = (url.searchParams.get('item_type') || '').trim().toLowerCase();
  const itemKey = (url.searchParams.get('item_key') || '').trim();
  const shopNameParam = (url.searchParams.get('shop_name') || '').trim();

  if (!itemType || !itemKey) {
    return NextResponse.json({ error: 'item_type and item_key are required' }, { status: 400 });
  }

  const admin = createAdminClient();

  if (itemType === 'listing') {
    const listingId = /^\d{5,20}$/.test(itemKey) ? Number(itemKey) : null;
    if (!listingId) {
      return NextResponse.json({ ok: true, found: false, listing: null });
    }

    const { data, error } = await admin
      .from('etsy_listings_pool')
      .select('*')
      .eq('listing_id', listingId)
      .maybeSingle();

    if (error && !isMissingTableError(error.code, error.message)) {
      return NextResponse.json({ ok: true, found: false, listing: null });
    }

    if (!data) {
      return NextResponse.json({ ok: true, found: false, listing: null });
    }

    return NextResponse.json({
      ok: true,
      found: true,
      listing: mapPoolListingRow(data as Record<string, unknown>),
    });
  }

  if (itemType === 'shop') {
    const numericId = /^\d{1,20}$/.test(itemKey) ? Number(itemKey) : null;
    const shopLookupName = shopNameParam || (!numericId ? itemKey : '');

    let shopRow: Record<string, unknown> | null = null;
    if (numericId) {
      const { data } = await admin
        .from('etsy_shops_pool')
        .select('*')
        .eq('shop_id', numericId)
        .maybeSingle();
      if (data) shopRow = data as Record<string, unknown>;
    }
    if (!shopRow && shopLookupName) {
      const { data } = await admin
        .from('etsy_shops_pool')
        .select('*')
        .ilike('shop_name', shopLookupName)
        .limit(1)
        .maybeSingle();
      if (data) shopRow = data as Record<string, unknown>;
    }

    const resolvedShopId = shopRow?.shop_id ? Number(shopRow.shop_id) : numericId;
    const resolvedShopName =
      typeof shopRow?.shop_name === 'string' && shopRow.shop_name
        ? shopRow.shop_name
        : shopLookupName;

    let cachedListings: EtsySearchListing[] = [];
    if (resolvedShopId) {
      const { data: listRows } = await admin
        .from('etsy_listings_pool')
        .select('*')
        .eq('shop_id', resolvedShopId)
        .order('views', { ascending: false })
        .limit(48);
      if (Array.isArray(listRows)) {
        cachedListings = listRows.map((r) => mapPoolListingRow(r as Record<string, unknown>));
      }
    } else if (resolvedShopName) {
      const { data: listRows } = await admin
        .from('etsy_listings_pool')
        .select('*')
        .ilike('shop_name', resolvedShopName)
        .order('views', { ascending: false })
        .limit(48);
      if (Array.isArray(listRows)) {
        cachedListings = listRows.map((r) => mapPoolListingRow(r as Record<string, unknown>));
      }
    }

    let shop: EtsySearchShop | null = null;
    if (shopRow) {
      const rawShop =
        shopRow.raw_json && typeof shopRow.raw_json === 'object'
          ? (shopRow.raw_json as Record<string, unknown>)
          : null;
      const name = String(shopRow.shop_name || resolvedShopName || itemKey);
      shop = {
        shop_id: Number(shopRow.shop_id || 0),
        shop_name: name,
        title: typeof shopRow.title === 'string' ? shopRow.title : null,
        url:
          typeof shopRow.url === 'string'
            ? shopRow.url
            : `https://www.etsy.com/shop/${encodeURIComponent(name)}`,
        icon_url: typeof shopRow.icon_url === 'string' ? shopRow.icon_url : null,
        transaction_sold_count: Number(shopRow.transaction_sold_count || 0),
        listing_active_count: Number(shopRow.listing_active_count || 0),
        review_count: Number(shopRow.review_count || 0),
        review_average: Number(shopRow.review_average || 0),
        currency_code: String(shopRow.currency_code || 'USD'),
        country_iso: typeof shopRow.country_iso === 'string' ? shopRow.country_iso : null,
        created_timestamp:
          typeof rawShop?.created_timestamp === 'number'
            ? rawShop.created_timestamp
            : typeof rawShop?.create_date === 'number'
              ? rawShop.create_date
              : null,
      };
    }

    return NextResponse.json({
      ok: true,
      found: Boolean(shop || cachedListings.length > 0),
      shop,
      listings: cachedListings,
    });
  }

  if (itemType === 'keyword') {
    const normalized = itemKey.toLowerCase();
    // 1. Check user's own recent saved analysis history for this exact keyword
    const { data: histRow } = await admin
      .from('etsy_analysis_history')
      .select('id, query, results_json')
      .eq('user_id', user.id)
      .in('analysis_type', ['keyword', 'trend', 'competitor', 'market'])
      .ilike('query', normalized)
      .order('created_at', { ascending: false })
      .limit(1)
      .maybeSingle();

    if (histRow && Array.isArray(histRow.results_json) && histRow.results_json.length > 0) {
      return NextResponse.json({
        ok: true,
        found: true,
        query: String(histRow.query || itemKey),
        listings: histRow.results_json as EtsySearchListing[],
      });
    }

    // 2. Fallback to pooled listings tagged with this keyword
    const { data: poolRows } = await admin
      .from('etsy_listings_pool')
      .select('*')
      .contains('tags', [normalized])
      .order('views', { ascending: false })
      .limit(48);

    const mapped = Array.isArray(poolRows)
      ? poolRows.map((r) => mapPoolListingRow(r as Record<string, unknown>))
      : [];

    return NextResponse.json({
      ok: true,
      found: mapped.length > 0,
      query: itemKey,
      listings: mapped,
    });
  }

  return NextResponse.json({ ok: true, found: false });
}
