import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { checkRateLimit } from '@/lib/security/validation';
import { buildEtsyHeaders, isEtsyApiConfigured, isMissingTableError } from '@/lib/etsy/server';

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

  const rate = checkRateLimit(`etsy:taxonomy:${user.id}`, 30, 60_000);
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

  const rawType = request.nextUrl.searchParams.get('type') === 'buyer' ? 'buyer' : 'seller';
  const rawTaxId = (request.nextUrl.searchParams.get('taxonomy_id') || '').trim();
  const taxId = /^\d{1,12}$/.test(rawTaxId) ? Number(rawTaxId) : null;
  const cacheKey = taxId ? `${rawType}:props:${taxId}` : `${rawType}:nodes`;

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
          type: rawType,
          taxonomy_id: taxId,
          data: cached.payload_json,
        });
      }
    }
  } catch {
    // Proceed to live fetch if cache unavailable
  }

  const endpointPath = taxId
    ? `/v3/application/${rawType}-taxonomy/nodes/${taxId}/properties`
    : `/v3/application/${rawType}-taxonomy/nodes`;

  const res = await fetch(`https://openapi.etsy.com${endpointPath}`, {
    headers: buildEtsyHeaders(),
    cache: 'no-store',
  });

  if (!res.ok) {
    return NextResponse.json(
      { error: `Etsy taxonomy lookup returned ${res.status}` },
      { status: res.status === 404 ? 404 : 502 }
    );
  }

  const data = (await res.json()) as Record<string, unknown>;

  try {
    const { error: upErr } = await admin.from('etsy_taxonomy_cache').upsert(
      {
        cache_key: cacheKey,
        taxonomy_type: rawType,
        taxonomy_id: taxId,
        payload_json: data,
        updated_at: new Date().toISOString(),
      },
      { onConflict: 'cache_key' }
    );
    if (upErr && isMissingTableError(upErr.code, upErr.message)) {
      // Migration 0018 not applied yet; still return fresh data
    }
  } catch {
    // Non-blocking cache write
  }

  return NextResponse.json({
    ok: true,
    cached: false,
    type: rawType,
    taxonomy_id: taxId,
    data,
  });
}
