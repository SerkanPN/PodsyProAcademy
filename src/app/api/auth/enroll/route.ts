import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { createAdminClient } from '@/lib/supabase/admin';
import { checkRateLimit } from '@/lib/security/validation';
import { validateAndPrepareReceipt } from '@/lib/security/receipt-upload';
import { sendAdminPaymentAlertEmail } from '@/lib/notifications/email';
import { getSubdomainUrl } from '@/lib/config/domains';
import { pickI18n } from '@/lib/types';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const EnrollSchema = z.object({
  full_name: z.string().trim().min(2, 'Full name is required.').max(100),
  email: z.string().trim().email('Please enter a valid email address.').max(180),
  phone: z.string().trim().min(6, 'Phone number is required.').max(40),
  password: z.string().min(8, 'Password must be at least 8 characters.').max(128),
  referral_code: z.string().trim().max(32).optional().default(''),
  preferred_locale: z.enum(['en', 'tr', 'id']).default('en'),
  plan_id: z.string().uuid('Please select a membership plan.'),
  currency: z.enum(['USD', 'TRY', 'IDR']),
  payment_method: z.enum(['usdt', 'gopay', 'shopeepay', 'bank']).default('usdt'),
  reference_note: z
    .string()
    .trim()
    .min(3, 'Please enter your payment reference or sender name.')
    .max(1000),
  accept_terms: z.literal(true, {
    errorMap: () => ({ message: 'You must accept the Terms of Service & Distance Sales Agreement.' }),
  }),
  accept_privacy: z.literal(true, {
    errorMap: () => ({ message: 'You must accept the Privacy & Cookie Policy.' }),
  }),
  accept_distance_sales: z.literal(true, {
    errorMap: () => ({ message: 'You must confirm the Refund, Cancellation & Digital Delivery terms.' }),
  }),
  accept_rules: z.literal(true, {
    errorMap: () => ({ message: 'You must accept the Academy Rules & Earnings Disclaimer.' }),
  }),
});

const CONSENT_VERSION = '2026-01';

const METHOD_LABEL: Record<string, string> = {
  usdt: 'USDT',
  gopay: 'GoPay',
  shopeepay: 'ShopeePay',
  bank: 'Bank Transfer / Other',
};

function parseBool(v: FormDataEntryValue | null): boolean {
  return v === 'true' || v === '1' || v === 'on';
}

export async function POST(request: NextRequest) {
  try {
  const ip =
    request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ||
    request.headers.get('x-real-ip')?.trim() ||
    'unknown';

  const rate = checkRateLimit(`enroll:${ip}`, 8, 10 * 60 * 1000);
  if (!rate.allowed) {
    return NextResponse.json(
      { error: 'Too many enrollment attempts. Please try again later.' },
      { status: 429, headers: { 'Retry-After': String(rate.retryAfterSeconds) } }
    );
  }

  let rawBody: Record<string, unknown>;
  let proofFile: File | null = null;
  const contentType = request.headers.get('content-type') || '';

  if (contentType.includes('multipart/form-data')) {
    let form: FormData;
    try {
      form = await request.formData();
    } catch {
      return NextResponse.json({ error: 'Invalid form submission or file too large (max 4 MB).' }, { status: 400 });
    }
    rawBody = {
      full_name: String(form.get('full_name') || ''),
      email: String(form.get('email') || ''),
      phone: String(form.get('phone') || ''),
      password: String(form.get('password') || ''),
      referral_code: String(form.get('referral_code') || ''),
      preferred_locale: String(form.get('preferred_locale') || 'en'),
      plan_id: String(form.get('plan_id') || ''),
      currency: String(form.get('currency') || 'USD'),
      payment_method: String(form.get('payment_method') || 'usdt'),
      reference_note: String(form.get('reference_note') || ''),
      accept_terms: parseBool(form.get('accept_terms')),
      accept_privacy: parseBool(form.get('accept_privacy')),
      accept_distance_sales: parseBool(form.get('accept_distance_sales')),
      accept_rules: parseBool(form.get('accept_rules')),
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
      return NextResponse.json({ error: 'Invalid JSON body.' }, { status: 400 });
    }
  }

  const parsed = EnrollSchema.safeParse(rawBody);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || 'Validation failed.' },
      { status: 400 }
    );
  }

  // Validate payment proof file (PNG/JPG/WEBP/PDF + magic bytes + <= 8 MB) BEFORE creating user
  let preparedReceipt: { buffer: Buffer; mime: string; safeFileName: string } | null = null;
  if (proofFile) {
    const check = await validateAndPrepareReceipt(proofFile);
    if (!check.ok) {
      return NextResponse.json({ error: check.error }, { status: 400 });
    }
    preparedReceipt = {
      buffer: check.buffer,
      mime: check.mime,
      safeFileName: check.safeFileName,
    };
  }

  const input = parsed.data;
  const admin = createAdminClient();

  // 1. Verify selected plan exists and is active (authoritative server-side amount)
  const { data: plan, error: planErr } = await admin
    .from('plans')
    .select('id, slug, name_i18n, price_usd, price_try, price_idr, is_active')
    .eq('id', input.plan_id)
    .single();

  if (planErr || !plan || !plan.is_active) {
    return NextResponse.json(
      { error: 'Selected plan is unavailable or inactive.' },
      { status: 404 }
    );
  }

  const authoritativeAmount =
    input.currency === 'TRY'
      ? plan.price_try
      : input.currency === 'IDR'
        ? plan.price_idr
        : plan.price_usd;

  const nameParts = input.full_name.trim().split(/\s+/);
  const firstName = nameParts[0] || input.full_name;
  const lastName = nameParts.slice(1).join(' ') || null;

  // 2. Create auth user (locked out as role=free / account_status=pending_payment until admin approves)
  const { data: created, error: createErr } = await admin.auth.admin.createUser({
    email: input.email.toLowerCase(),
    password: input.password,
    email_confirm: true,
    user_metadata: {
      full_name: input.full_name,
      first_name: firstName,
      last_name: lastName,
      phone: input.phone,
      preferred_locale: input.preferred_locale,
      referral_code: input.referral_code.toUpperCase(),
    },
  });

  if (createErr || !created.user) {
    const msg = createErr?.message || 'Unable to create enrollment.';
    const isDuplicate = /already|exists|registered/i.test(msg);
    return NextResponse.json(
      {
        error: isDuplicate
          ? 'An account with this email already exists. Please sign in or contact support@podsy.pro.'
          : msg,
      },
      { status: isDuplicate ? 409 : 400 }
    );
  }

  const userId = created.user.id;
  const nowIso = new Date().toISOString();

  // 3. Upload validated payment proof into private payment-receipts/<userId>/ folder
  let uploadedReceiptPath: string | null = null;
  if (preparedReceipt) {
    const targetPath = `${userId}/${preparedReceipt.safeFileName}`;
    const { error: uploadErr } = await admin.storage
      .from('payment-receipts')
      .upload(targetPath, preparedReceipt.buffer, {
        contentType: preparedReceipt.mime,
        upsert: false,
      });

    if (uploadErr) {
      console.error('[enroll] receipt upload error:', uploadErr.message);
      await admin.auth.admin.deleteUser(userId);
      return NextResponse.json(
        { error: `Payment proof upload failed: ${uploadErr.message}` },
        { status: 500 }
      );
    }
    uploadedReceiptPath = targetPath;
  }

  // 4. Resolve referral_code explicitly so referred_by is always persisted even if trigger misses metadata
  let resolvedReferrerId: string | null = null;
  const incomingRefCode = input.referral_code.trim().toUpperCase();
  if (incomingRefCode) {
    const { data: refProfile } = await admin
      .from('profiles')
      .select('id, referral_code')
      .ilike('referral_code', incomingRefCode)
      .neq('id', userId)
      .maybeSingle();
    if (refProfile?.id) {
      resolvedReferrerId = refProfile.id;
    }
  }

  // Persist phone, first/last name, pending_payment status, referred_by, and legal consent audit trail on profile
  const fullUpdate: Record<string, unknown> = {
    full_name: input.full_name,
    first_name: firstName,
    last_name: lastName,
    preferred_locale: input.preferred_locale,
    phone: input.phone,
    account_status: 'pending_payment',
    terms_accepted_at: nowIso,
    privacy_accepted_at: nowIso,
    distance_sales_accepted_at: nowIso,
    rules_accepted_at: nowIso,
    consent_version: CONSENT_VERSION,
    consent_ip: ip.slice(0, 64),
    updated_at: nowIso,
  };
  if (resolvedReferrerId) {
    fullUpdate.referred_by = resolvedReferrerId;
  }

  const { error: profErr } = await admin
    .from('profiles')
    .update(fullUpdate)
    .eq('id', userId);

  if (profErr && (profErr.code === '42703' || profErr.code === 'PGRST204')) {
    const { error: v0009Err } = await admin
      .from('profiles')
      .update({
        full_name: input.full_name,
        preferred_locale: input.preferred_locale,
        phone: input.phone,
        account_status: 'pending_payment',
        terms_accepted_at: nowIso,
        privacy_accepted_at: nowIso,
        distance_sales_accepted_at: nowIso,
        rules_accepted_at: nowIso,
        consent_version: CONSENT_VERSION,
        consent_ip: ip.slice(0, 64),
        updated_at: nowIso,
      })
      .eq('id', userId);

    if (v0009Err && (v0009Err.code === '42703' || v0009Err.code === 'PGRST204')) {
      await admin
        .from('profiles')
        .update({
          full_name: input.full_name,
          preferred_locale: input.preferred_locale,
          updated_at: nowIso,
        })
        .eq('id', userId);
    }
  }

  const methodLabel = METHOD_LABEL[input.payment_method] || input.payment_method;
  const fullReferenceNote = `[${methodLabel}] ${input.reference_note} | Tel: ${input.phone}`.slice(0, 1000);

  // 5. Create mandatory payment verification request
  const { data: payRow, error: payErr } = await admin
    .from('payment_requests')
    .insert({
      user_id: userId,
      plan_id: plan.id,
      provider: 'manual',
      amount: authoritativeAmount,
      currency: input.currency,
      reference_note: fullReferenceNote,
      receipt_path: uploadedReceiptPath,
      status: 'pending',
    })
    .select('id')
    .single();

  if (payErr) {
    console.error('[enroll] payment_requests insert error:', payErr.message);
    // Roll back auth user and uploaded proof so no orphan unpaid account exists
    if (uploadedReceiptPath) {
      await admin.storage.from('payment-receipts').remove([uploadedReceiptPath]);
    }
    await admin.auth.admin.deleteUser(userId);
    return NextResponse.json(
      { error: `Unable to record your payment notification: ${payErr.message}` },
      { status: 500 }
    );
  }

  // 6. Alert support@podsy.pro and serkan@podsy.pro immediately (non-blocking)
  const planName = pickI18n(plan.name_i18n as Record<string, string>, 'en', plan.slug);
  await sendAdminPaymentAlertEmail({
    requestId: payRow?.id,
    studentName: input.full_name,
    studentEmail: input.email.toLowerCase(),
    studentPhone: input.phone,
    planName,
    amount: Number(authoritativeAmount),
    currency: input.currency,
    paymentMethod: methodLabel,
    referenceNote: input.reference_note,
    hasReceipt: Boolean(uploadedReceiptPath),
    receiptPath: uploadedReceiptPath,
    source: 'enrollment',
    adminReviewUrl: getSubdomainUrl('admin', '/payments'),
  });

  return NextResponse.json(
    {
      ok: true,
      status: 'pending_payment',
      email: input.email.toLowerCase(),
      planName,
      paymentMethod: methodLabel,
      message: 'Enrollment and payment proof received. Review within 24 hours.',
    },
    { status: 201 }
  );
  } catch (err) {
    const detail = err instanceof Error ? err.message : 'Unexpected server error';
    console.error('[enroll] unhandled error:', detail);
    return NextResponse.json(
      { error: `Enrollment server error: ${detail}` },
      { status: 500 }
    );
  }
}
