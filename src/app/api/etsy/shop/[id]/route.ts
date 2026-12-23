import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { checkRateLimit } from '@/lib/security/validation';
import { buildEtsyHeaders, isEtsyApiConfigured } from '@/lib/etsy/server';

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
  let shopData: Record<string, unknown> | null = null;
  let shopId: number | null = /^\d+$/.test(id) ? Number(id) : null;

  if (shopId) {
    const res = await fetch(`https://openapi.etsy.com/v3/application/shops/${shopId}`, {
      headers,
      cache: 'no-store',
    });
    if (res.ok) {
      shopData = (await res.json()) as Record<string, unknown>;
    }
  } else {
    const res = await fetch(
      `https://openapi.etsy.com/v3/application/shops?shop_name=${encodeURIComponent(id)}&limit=1`,
      { headers, cache: 'no-store' }
    );
    if (res.ok) {
      const json = (await res.json()) as { results?: Array<Record<string, unknown>> };
      shopData = json.results?.[0] || null;
      if (shopData && typeof shopData.shop_id === 'number') {
        shopId = shopData.shop_id;
      }
    }
  }

  if (!shopData || !shopId) {
    return NextResponse.json({ error: 'Etsy shop not found' }, { status: 404 });
  }

  const listingsRes = await fetch(
    `https://openapi.etsy.com/v3/application/shops/${shopId}/listings/active?limit=24&includes=Images`,
    { headers, cache: 'no-store' }
  );

  let listings: unknown[] = [];
  if (listingsRes.ok) {
    const lJson = (await listingsRes.json()) as { results?: unknown[] };
    listings = lJson.results || [];
  }

  return NextResponse.json({ configured: true, shop: shopData, listings });
}
