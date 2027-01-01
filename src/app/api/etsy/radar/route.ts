import { NextRequest, NextResponse } from 'next/server';
import { resolveWorkspaceUser } from '@/lib/etsy/extension-auth.server';
import { checkRateLimit } from '@/lib/security/validation';
import { loadMemberRadarInsights } from '@/lib/etsy/intel-insights.server';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  const auth = await resolveWorkspaceUser(request);
  if (!auth) {
    return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
  }

  const rate = checkRateLimit(`etsy:radar:${auth.userId}`, 30, 60_000);
  if (!rate.allowed) {
    return NextResponse.json(
      { error: 'Too many requests' },
      { status: 429, headers: { 'Retry-After': String(rate.retryAfterSeconds) } }
    );
  }

  const isUnpaid =
    !auth.isAdmin && (auth.role === 'free' || auth.accountStatus === 'pending_payment');

  if (isUnpaid) {
    return NextResponse.json({ error: 'Active membership required' }, { status: 403 });
  }

  const radar = await loadMemberRadarInsights();
  return NextResponse.json(radar);
}
