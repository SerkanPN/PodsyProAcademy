import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { checkRateLimit } from '@/lib/security/validation';
import { loadMemberRadarInsights } from '@/lib/etsy/intel-insights.server';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET() {
  const supabase = await createClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
  }

  const rate = checkRateLimit(`etsy:radar:${user.id}`, 30, 60_000);
  if (!rate.allowed) {
    return NextResponse.json(
      { error: 'Too many requests' },
      { status: 429, headers: { 'Retry-After': String(rate.retryAfterSeconds) } }
    );
  }

  const admin = createAdminClient();
  const { data: profile } = await admin
    .from('profiles')
    .select('role, account_status')
    .eq('id', user.id)
    .maybeSingle();

  const isSuspended = profile?.account_status === 'suspended';
  const isUnpaid =
    profile?.role !== 'admin' &&
    (profile?.role === 'free' || profile?.account_status === 'pending_payment');

  if (isSuspended || isUnpaid) {
    return NextResponse.json({ error: 'Active membership required' }, { status: 403 });
  }

  const radar = await loadMemberRadarInsights();
  return NextResponse.json(radar);
}
