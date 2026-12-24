import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { checkRateLimit } from '@/lib/security/validation';
import { isMissingTableError } from '@/lib/etsy/server';
import { mintExtensionToken } from '@/lib/etsy/extension-auth.server';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

function verifySameOriginMutation(request: NextRequest): boolean {
  const origin = request.headers.get('origin');
  if (!origin) return true;
  const forwardedHost = request.headers.get('x-forwarded-host') || request.headers.get('host');
  if (!forwardedHost) return false;
  try {
    const originHost = new URL(origin).host.toLowerCase();
    return originHost === forwardedHost.toLowerCase();
  } catch {
    return false;
  }
}

async function requirePaidMember() {
  const supabase = await createClient();
  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();

  if (error || !user) {
    return { error: NextResponse.json({ error: 'Authentication required' }, { status: 401 }) };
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
    return { error: NextResponse.json({ error: 'Active membership required' }, { status: 403 }) };
  }

  return { admin, user, isAdmin: profile?.role === 'admin' };
}

export async function GET() {
  const gate = await requirePaidMember();
  if ('error' in gate && gate.error) return gate.error;
  const { admin, user } = gate;

  const [tokensRes, actionsRes, adsRes] = await Promise.all([
    admin
      .from('etsy_extension_tokens')
      .select('id, label, token_prefix, last_used_at, expires_at, revoked_at, created_at')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false })
      .limit(10),
    admin
      .from('etsy_extension_actions')
      .select('id, shop_name, etsy_shop_id, etsy_listing_id, action_type, status, payload, created_at')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false })
      .limit(20),
    admin
      .from('etsy_ads_snapshots')
      .select('id, shop_name, snapshot_date, spend, clicks, views, orders_from_ads, revenue_from_ads, roas, currency, captured_at')
      .eq('user_id', user.id)
      .order('snapshot_date', { ascending: false })
      .limit(14),
  ]);

  const tokens =
    tokensRes.error && isMissingTableError(tokensRes.error.code, tokensRes.error.message)
      ? []
      : tokensRes.data || [];
  const actions =
    actionsRes.error && isMissingTableError(actionsRes.error.code, actionsRes.error.message)
      ? []
      : actionsRes.data || [];
  const adsSnapshots =
    adsRes.error && isMissingTableError(adsRes.error.code, adsRes.error.message)
      ? []
      : adsRes.data || [];

  return NextResponse.json({
    ok: true,
    tokens,
    actions,
    adsSnapshots,
  });
}

export async function POST(request: NextRequest) {
  if (!verifySameOriginMutation(request)) {
    return NextResponse.json({ error: 'Invalid request origin' }, { status: 403 });
  }

  const gate = await requirePaidMember();
  if ('error' in gate && gate.error) return gate.error;
  const { user } = gate;

  const rate = checkRateLimit(`ext:token:${user.id}`, 10, 60_000);
  if (!rate.allowed) {
    return NextResponse.json(
      { error: 'Too many requests' },
      { status: 429, headers: { 'Retry-After': String(rate.retryAfterSeconds) } }
    );
  }

  let body: { label?: unknown } = {};
  try {
    body = (await request.json()) as { label?: unknown };
  } catch {
    body = {};
  }

  const label =
    typeof body.label === 'string' && body.label.trim().length > 0
      ? body.label.trim().slice(0, 80)
      : 'PodsyPro Chrome Extension';

  const minted = await mintExtensionToken(user.id, label);
  return NextResponse.json({
    ok: true,
    ...minted,
  });
}

export async function DELETE(request: NextRequest) {
  if (!verifySameOriginMutation(request)) {
    return NextResponse.json({ error: 'Invalid request origin' }, { status: 403 });
  }

  const gate = await requirePaidMember();
  if ('error' in gate && gate.error) return gate.error;
  const { admin, user } = gate;

  const { error } = await admin
    .from('etsy_extension_tokens')
    .update({ revoked_at: new Date().toISOString() })
    .eq('user_id', user.id)
    .is('revoked_at', null);

  if (error && !isMissingTableError(error.code, error.message)) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ ok: true });
}
