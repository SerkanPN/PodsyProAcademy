import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { checkRateLimit } from '@/lib/security/validation';
import { buildEtsyHeaders, isEtsyApiConfigured } from '@/lib/etsy/server';

const CACHE_TTL_MS = 1000 * 60 * 60 * 24 * 7; // 7 days

export async function GET(request: NextRequest) {
  const supabase = await createClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
  }

  const rate = checkRateLimit(`etsy:carriers:${user.id}`, 20, 60_000);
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

  const rawIso = (request.nextUrl.searchParams.get('origin_country_iso') || 'US')
    .trim()
    .toUpperCase();
  if (!/^[A-Z]{2}$/.test(rawIso)) {
    return NextResponse.json({ error: 'Invalid ISO country code' }, { status: 400 });
  }

  const cacheKey = `carriers:${rawIso}`;
  const admin = createAdminClient();
  try {
    const { data: cached, error } = await admin
      .from('etsy_taxonomy_cache')
      .select('payload_json, updated_at')
      .eq('cache_key', cacheKey)
      .maybeSingle();
    if (!error && cached?.payload_json) {
      const ageMs = Date.now() - new Date(String(cached.updated_at)).getTime();
      if (ageMs < CACHE_TTL_MS) {
        return NextResponse.json({
          ok: true,
          cached: true,
          origin_country_iso: rawIso,
          data: cached.payload_json,
        });
      }
    }
  } catch {
    // Live fetch fallback
  }

  const res = await fetch(
    `https://openapi.etsy.com/v3/application/shipping-carriers?origin_country_iso=${encodeURIComponent(rawIso)}`,
    { headers: buildEtsyHeaders(), cache: 'no-store' }
  );

  if (!res.ok) {
    return NextResponse.json(
      { error: `Etsy shipping carriers lookup returned ${res.status}` },
      { status: res.status === 404 ? 404 : 502 }
    );
  }

  const data = (await res.json()) as Record<string, unknown>;

  try {
    await admin.from('etsy_taxonomy_cache').upsert(
      {
        cache_key: cacheKey,
        taxonomy_type: 'shipping_carriers',
        taxonomy_id: null,
        payload_json: data,
        updated_at: new Date().toISOString(),
      },
      { onConflict: 'cache_key' }
    );
  } catch {
    // Non-blocking cache write
  }

  return NextResponse.json({
    ok: true,
    cached: false,
    origin_country_iso: rawIso,
    data,
  });
}
