import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { isMissingTableError } from '@/lib/etsy/server';

export async function GET(request: NextRequest) {
  const supabase = await createClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
  }

  const rawDays = Number(request.nextUrl.searchParams.get('days') || 30);
  const days = Math.min(365, Math.max(7, Number.isFinite(rawDays) ? rawDays : 30));

  const admin = createAdminClient();
  const { data, error } = await admin
    .from('etsy_shop_daily_snapshots')
    .select(
      'snapshot_date, transaction_sold_count, listing_active_count, digital_listing_count, inactive_listing_count, draft_listing_count, sold_out_listing_count, expired_listing_count, num_favorers, review_count, review_average, receipts_count_window, gross_revenue_usd, shipping_revenue_usd, discount_total_usd, tax_total_usd, ledger_entry_count, ledger_net_amount, ledger_fees_amount, delta_sales, delta_reviews, delta_favorers, delta_active_listings, delta_revenue_usd'
    )
    .eq('user_id', user.id)
    .order('snapshot_date', { ascending: false })
    .limit(days);

  if (error) {
    if (isMissingTableError(error.code, error.message)) {
      return NextResponse.json({ ok: true, ready: false, snapshots: [] });
    }
    return NextResponse.json({ error: 'Failed to load snapshots' }, { status: 500 });
  }

  return NextResponse.json({
    ok: true,
    ready: true,
    snapshots: data || [],
  });
}
