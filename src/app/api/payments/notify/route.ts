import { NextResponse, type NextRequest } from 'next/server';
import { computeReferenceHash } from '@/lib/security/anti-fraud';
import { z } from 'zod';
import { createClient } from '@/lib/supabase/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { checkRateLimit, normalizeSafeStoragePath } from '@/lib/security/validation';
import { validateAndPrepareReceipt } from '@/lib/security/receipt-upload';
import { sendAdminPaymentAlertEmail } from '@/lib/notifications/email';
import { getSubdomainUrl } from '@/lib/config/domains';
import { pickI18n } from '@/lib/types';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const NotifySchema = z.object({
  plan_id: z.string().uuid(),
  currency: z.enum(['USD', 'TRY', 'IDR']),
  payment_method: z.enum(['usdt', 'gopay', 'shopeepay', 'bank']).optional().default('usdt'),
  reference_note: z.string().trim().min(2).max(1000),
  receipt_path: z.string().max(500).nullable().optional(),
});

const METHOD_LABEL: Record<string, string> = {
  usdt: 'USDT',
  gopay: 'GoPay',
  shopeepay: 'ShopeePay',
  bank: 'Bank Transfer / Other',
};

const USER_BURST_MAX = 5;
const IP_BURST_MAX = 10;
const BURST_WINDOW_MS = 10 * 60 * 1000;
const MAX_PENDING_PER_USER = 3;
const COOLDOWN_MS = 60 * 1000;

export async function POST(request: NextRequest) {
  try {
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

  // Database-backed spam guard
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

  let rawBody: Record<string, unknown>;
  let proofFile: File | null = null;
  const contentType = request.headers.get('content-type') || '';

  if (contentType.includes('multipart/form-data')) {
    let form: FormData;
    try {
      form = await request.formData();
    } catch {
      return NextResponse.json({ error: 'Invalid form submission.' }, { status: 400 });
    }
    rawBody = {
      plan_id: String(form.get('plan_id') || ''),
      currency: String(form.get('currency') || 'USD'),
      payment_method: String(form.get('payment_method') || 'usdt'),
      reference_note: String(form.get('reference_note') || ''),
    };
    const uploaded = form.get('receipt');
    if (
      uploaded &&
      typeof uploaded === 'object' &&
      'arrayBuffer' in uploaded &&
      typeof uploaded.size === 'number' &&
      uploaded.size > 0
    ) {
      proofFile = uploaded as File;
    }
  } else {
    try {
      rawBody = (await request.json()) as Record<string, unknown>;
    } catch {
      return NextResponse.json({ error: 'Invalid JSON body' }, { status: 400 });
    }
  }

  const parsed = NotifySchema.safeParse(rawBody);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || 'Validation failed' },
      { status: 400 }
    );
  }

  const { plan_id, currency, payment_method, reference_note, receipt_path } = parsed.data;
  const admin = createAdminClient();

  let safeReceiptPath: string | null = null;
  if (proofFile) {
    const check = await validateAndPrepareReceipt(proofFile);
    if (!check.ok) {
      return NextResponse.json({ error: check.error }, { status: 400 });
    }
    const targetPath = `${user.id}/${check.safeFileName}`;
    const { error: uploadErr } = await admin.storage
      .from('payment-receipts')
      .upload(targetPath, check.buffer, {
        contentType: check.mime,
        upsert: false,
      });
    if (uploadErr) {
      return NextResponse.json(
        { error: 'Unable to upload payment proof right now. Please try again.' },
        { status: 500 }
      );
    }
    safeReceiptPath = targetPath;
  } else if (receipt_path) {
    safeReceiptPath = normalizeSafeStoragePath(receipt_path);
    if (!safeReceiptPath || safeReceiptPath.split('/')[0] !== user.id) {
      return NextResponse.json({ error: 'Invalid receipt path' }, { status: 403 });
    }
  }

  // Verify plan exists and compute authoritative amount server-side
  const { data: plan, error: planErr } = await supabase
    .from('plans')
    .select('id, slug, name_i18n, price_usd, price_try, price_idr, is_active')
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

  const methodLabel = METHOD_LABEL[payment_method] || payment_method;
  const formattedReference = `[${methodLabel}] ${reference_note}`.slice(0, 1000);
  const refHash = computeReferenceHash(reference_note);

  if (refHash) {
    const { data: dupReq, error: dupErr } = await admin
      .from('payment_requests')
      .select('id')
      .eq('reference_hash', refHash)
      .in('status', ['pending', 'approved'])
      .limit(1)
      .maybeSingle();

    if (!dupErr && dupReq?.id) {
      if (safeReceiptPath && proofFile) {
        await admin.storage.from('payment-receipts').remove([safeReceiptPath]);
      }
      return NextResponse.json(
        {
          error:
            'This payment reference / TXID has already been submitted. Please contact support@podsy.pro if you need help.',
        },
        { status: 409 }
      );
    }
  }

  let { data: inserted, error: insertErr } = await admin
    .from('payment_requests')
    .insert({
      user_id: user.id,
      plan_id: plan.id,
      provider: 'manual',
      amount: authoritativeAmount,
      currency,
      reference_note: formattedReference,
      reference_hash: refHash,
      receipt_path: safeReceiptPath,
      status: 'pending',
    })
    .select('id, plan_id, currency, amount, status, created_at')
    .single();

  if (insertErr && (insertErr.code === '42703' || insertErr.code === 'PGRST204')) {
    const retry = await supabase
      .from('payment_requests')
      .insert({
        user_id: user.id,
        plan_id: plan.id,
        provider: 'manual',
        amount: authoritativeAmount,
        currency,
        reference_note: formattedReference,
        receipt_path: safeReceiptPath,
        status: 'pending',
      })
      .select('id, plan_id, currency, amount, status, created_at')
      .single();
    inserted = retry.data;
    insertErr = retry.error;
  }

  if (insertErr) {
    if (safeReceiptPath && proofFile) {
      await admin.storage.from('payment-receipts').remove([safeReceiptPath]);
    }
    return NextResponse.json({ error: 'Unable to submit payment request' }, { status: 500 });
  }

  // Load caller profile for email alert & hold unpaid accounts in pending_payment
  const { data: prof } = await admin
    .from('profiles')
    .select('full_name, email, phone, role')
    .eq('id', user.id)
    .maybeSingle();

  if (prof && prof.role === 'free') {
    await admin
      .from('profiles')
      .update({ account_status: 'pending_payment' })
      .eq('id', user.id);
  }

  const planName = pickI18n(plan.name_i18n as Record<string, string>, 'en', plan.slug);
  await sendAdminPaymentAlertEmail({
    requestId: inserted?.id,
    studentName: prof?.full_name || user.email || 'Student',
    studentEmail: prof?.email || user.email || '',
    studentPhone: prof?.phone || undefined,
    planName,
    amount: Number(authoritativeAmount),
    currency,
    paymentMethod: methodLabel,
    referenceNote: reference_note,
    hasReceipt: Boolean(safeReceiptPath),
    receiptPath: safeReceiptPath,
    source: 'upgrade',
    adminReviewUrl: getSubdomainUrl('admin', '/payments'),
  });

  return NextResponse.json(
    {
      ok: true,
      request: inserted,
      planName,
      paymentMethod: methodLabel,
      email: prof?.email || user.email || '',
    },
    { status: 201 }
  );
  } catch (err) {
    const detail = err instanceof Error ? err.message : 'Unexpected server error';
    console.error('[payments/notify] unhandled error:', detail);
    return NextResponse.json(
      { error: `Payment server error: ${detail}` },
      { status: 500 }
    );
  }
}
