import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { isMissingTableError } from '@/lib/etsy/server';

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function GET(request: NextRequest) {
  const supabase = await createClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
  }

  const admin = createAdminClient();
  const { data: profile } = await admin
    .from('profiles')
    .select('role')
    .eq('id', user.id)
    .maybeSingle();

  if (profile?.role !== 'admin') {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  const url = new URL(request.url);
  const analysisId = url.searchParams.get('id')?.trim();
  if (analysisId) {
    if (!UUID_RE.test(analysisId)) {
      return NextResponse.json({ error: 'Invalid ID' }, { status: 400 });
    }
    const { data, error } = await admin
      .from('etsy_analysis_pool')
      .select('*')
      .eq('id', analysisId)
      .maybeSingle();
    if (error || !data) {
      return NextResponse.json({ error: 'Not found' }, { status: 404 });
    }
    return NextResponse.json({ ok: true, analysis: data });
  }

  const tab = url.searchParams.get('tab') || 'analyses';
  const q = (url.searchParams.get('q') || '').trim().slice(0, 120);
  const typeFilter = (url.searchParams.get('type') || 'all').trim();

  if (tab === 'listings') {
    let query = admin
      .from('etsy_listings_pool')
      .select(
        'listing_id, shop_id, shop_name, title, price, currency_code, views, num_favorers, quantity, listing_type, is_digital, tags, image_url, url, seen_count, last_seen_at'
      )
      .order('last_seen_at', { ascending: false })
      .limit(100);

    if (q) {
      query = query.ilike('title', `%${q}%`);
    }
    if (typeFilter === 'digital') {
      query = query.eq('is_digital', true);
    } else if (typeFilter === 'physical') {
      query = query.eq('is_digital', false);
    }

    const { data, error } = await query;
    if (error && isMissingTableError(error.code, error.message)) {
      return NextResponse.json({ poolReady: false, listings: [] });
    }
    return NextResponse.json({ poolReady: true, listings: data || [] });
  }

  if (tab === 'shops') {
    let query = admin
      .from('etsy_shops_pool')
      .select(
        'shop_id, shop_name, title, url, icon_url, currency_code, transaction_sold_count, listing_active_count, review_count, review_average, seen_count, last_seen_at'
      )
      .order('transaction_sold_count', { ascending: false })
      .limit(100);

    if (q) {
      query = query.ilike('shop_name', `%${q}%`);
    }

    const { data, error } = await query;
    if (error && isMissingTableError(error.code, error.message)) {
      return NextResponse.json({ poolReady: false, shops: [] });
    }
    return NextResponse.json({ poolReady: true, shops: data || [] });
  }

  let query = admin
    .from('etsy_analysis_pool')
    .select(
      'id, user_id, analysis_type, query, normalized_query, filters_json, total_count, results_count, summary_json, source, created_at'
    )
    .order('created_at', { ascending: false })
    .limit(100);

  if (typeFilter && typeFilter !== 'all') {
    query = query.eq('analysis_type', typeFilter);
  }
  if (q) {
    query = query.ilike('query', `%${q}%`);
  }

  const { data: rows, error } = await query;
  if (error && isMissingTableError(error.code, error.message)) {
    return NextResponse.json({ poolReady: false, analyses: [] });
  }

  const userIds = Array.from(new Set((rows || []).map((r) => String(r.user_id)).filter(Boolean)));
  const profilesById: Record<string, { full_name: string | null; email: string | null }> = {};
  if (userIds.length > 0) {
    const { data: profs } = await admin
      .from('profiles')
      .select('id, full_name, email')
      .in('id', userIds);
    for (const p of profs || []) {
      profilesById[String(p.id)] = {
        full_name: p.full_name || null,
        email: p.email || null,
      };
    }
  }

  const analyses = (rows || []).map((row) => ({
    ...row,
    profile: profilesById[String(row.user_id)] || null,
  }));

  return NextResponse.json({ poolReady: true, analyses });
}
