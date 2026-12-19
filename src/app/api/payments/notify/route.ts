import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { createClient } from '@/lib/supabase/server';
import { checkRateLimit, normalizeSafeStoragePath } from '@/lib/security/validation';

const NotifySchema = z.object({
  plan_id: z.string().uuid(),
  currency: z.enum(['USD', 'TRY', 'IDR']),
  amount: z.number().nonnegative(),
  reference_note: z.string().trim().min(2).max(1000),
  receipt_path: z.string().max(500).nullable().optional(),
});

const USER_BURST_MAX = 5;
const IP_BURST_MAX = 10;
const BURST_WINDOW_MS = 10 * 60 * 1000;
const MAX_PENDING_PER_USER = 3;
const COOLDOWN_MS = 60 * 1000;

export async function POST(request: NextRequest) {
  const ip =
    request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ||
    request.headers.get('x-real-ip')?.trim() ||
    'unknown';

  const ipLimit = checkRateLimit(`payments:notify:ip:${ip}`, IP_BURST_MAX, BURST_WINDOW_MS);
  if (!ipLimit.allowed) {
    return NextResponse.json(
      { error: 'Too many payment requests. Please try again later.' },
      { status: 429, headers: { 'Retry-After': String(ipLimit.retryAfterSeconds) } }
    );
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
  }

  const userLimit = checkRateLimit(`payments:notify:user:${user.id}`, USER_BURST_MAX, BURST_WINDOW_MS);
  if (!userLimit.allowed) {
    return NextResponse.json(
      { error: 'Too many payment requests. Please wait before submitting again.' },
      { status: 429, headers: { 'Retry-After': String(userLimit.retryAfterSeconds) } }
    );
  }

  // Database-backed spam guard (persists across serverless instances)
  const [{ count: pendingCount }, { data: latestReq }] = await Promise.all([
    supabase
      .from('payment_requests')
      .select('id', { count: 'exact', head: true })
      .eq('user_id', user.id)
      .eq('status', 'pending'),
    supabase
      .from('payment_requests')
      .select('created_at')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false })
      .limit(1)
      .maybeSingle(),
  ]);

  if ((pendingCount ?? 0) >= MAX_PENDING_PER_USER) {
    return NextResponse.json(
      { error: 'You already have pending payment requests awaiting review.' },
      { status: 429, headers: { 'Retry-After': '300' } }
    );
  }

  if (latestReq?.created_at) {
    const elapsedMs = Date.now() - new Date(latestReq.created_at).getTime();
    if (elapsedMs >= 0 && elapsedMs < COOLDOWN_MS) {
      const waitSeconds = Math.ceil((COOLDOWN_MS - elapsedMs) / 1000);
      return NextResponse.json(
        { error: `Please wait ${waitSeconds} seconds before submitting another request.` },
        { status: 429, headers: { 'Retry-After': String(waitSeconds) } }
      );
    }
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body' }, { status: 400 });
  }

  const parsed = NotifySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: 'Validation failed', details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const { plan_id, currency, reference_note, receipt_path } = parsed.data;

  // Validate receipt path format and ownership strictly
  let safeReceiptPath: string | null = null;
  if (receipt_path) {
    safeReceiptPath = normalizeSafeStoragePath(receipt_path);
    if (!safeReceiptPath || safeReceiptPath.split('/')[0] !== user.id) {
      return NextResponse.json({ error: 'Invalid receipt path' }, { status: 403 });
    }
  }

  // Verify plan exists and compute authoritative amount server-side
  const { data: plan, error: planErr } = await supabase
    .from('plans')
    .select('id, price_usd, price_try, price_idr, is_active')
    .eq('id', plan_id)
    .single();

  if (planErr || !plan || !plan.is_active) {
    return NextResponse.json({ error: 'Plan not found or inactive' }, { status: 404 });
  }

  const authoritativeAmount =
    currency === 'TRY'
      ? plan.price_try
      : currency === 'IDR'
        ? plan.price_idr
        : plan.price_usd;

  const { data: inserted, error: insertErr } = await supabase
    .from('payment_requests')
    .insert({
      user_id: user.id,
      plan_id: plan.id,
      provider: 'manual',
      amount: authoritativeAmount,
      currency,
      reference_note,
      receipt_path: safeReceiptPath,
      status: 'pending',
    })
    .select('id, plan_id, currency, amount, status, created_at')
    .single();

  if (insertErr) {
    return NextResponse.json({ error: 'Unable to submit payment request' }, { status: 500 });
  }

  return NextResponse.json({ ok: true, request: inserted }, { status: 201 });
}
