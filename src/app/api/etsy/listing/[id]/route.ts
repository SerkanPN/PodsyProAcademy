import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { checkRateLimit } from '@/lib/security/validation';
import { buildEtsyHeaders, isEtsyApiConfigured } from '@/lib/etsy/server';
import {
  computeAnalysisSummary,
  normalizeListing,
  type RawEtsyListing,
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

  if (!isEtsyApiConfigured()) {
    return NextResponse.json(
      { configured: false, error: 'ETSY_API_KEY_MISSING' },
      { status: 503 }
    );
  }

  const { id } = await context.params;
  if (!/^\d{1,20}$/.test(id)) {
    return NextResponse.json({ error: 'Invalid Etsy listing ID' }, { status: 400 });
  }

  const res = await fetch(
    `https://openapi.etsy.com/v3/application/listings/${id}?includes=Images,Shop,Videos`,
    { headers: buildEtsyHeaders(), cache: 'no-store' }
  );

  if (!res.ok) {
    return NextResponse.json(
      { error: `Etsy lookup returned ${res.status}` },
      { status: res.status === 404 ? 404 : 502 }
    );
  }

  const raw = (await res.json()) as RawEtsyListing;
  const normalized = normalizeListing(raw);

  const analysisId = await saveAnalysisToPool({
    userId: user.id,
    analysisType: 'listing',
    query: String(normalized.listing_id || id),
    filters: { lookup: 'detail' },
    totalCount: 1,
    listings: [normalized],
    summary: computeAnalysisSummary([normalized]),
    source: 'etsy_api',
  });

  return NextResponse.json({
    configured: true,
    listing: normalized,
    analysisId,
  });
}
