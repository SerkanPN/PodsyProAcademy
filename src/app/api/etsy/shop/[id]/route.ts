import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { checkRateLimit } from '@/lib/security/validation';
import { buildEtsyHeaders, isEtsyApiConfigured } from '@/lib/etsy/server';
import {
  computeAnalysisSummary,
  normalizeListing,
  normalizeShop,
  type RawEtsyListing,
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

  const listingsRes = await fetch(
    `https://openapi.etsy.com/v3/application/shops/${shopId}/listings/active?limit=48&includes=Images,Videos`,
    { headers, cache: 'no-store' }
  );

  let listings: EtsySearchListing[] = [];
  if (listingsRes.ok) {
    const lJson = (await listingsRes.json()) as { results?: RawEtsyListing[] };
    listings = (lJson.results || []).map((r) => normalizeListing(r, normalizedShop));
  }

  const summary = computeAnalysisSummary(listings);
  const analysisId = await saveAnalysisToPool({
    userId: user.id,
    analysisType: 'shop',
    query: normalizedShop.shop_name || id,
    filters: { lookup: 'shop_detail' },
    totalCount: normalizedShop.listing_active_count || listings.length,
    shop: normalizedShop,
    listings,
    summary,
    source: 'etsy_api',
  });

  return NextResponse.json({
    configured: true,
    shop: normalizedShop,
    listings,
    summary,
    analysisId,
  });
}
