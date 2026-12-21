import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { createAdminClient } from '@/lib/supabase/admin';
import { checkRateLimit } from '@/lib/security/validation';

const EnrollSchema = z.object({
  full_name: z.string().trim().min(2, 'Full name is required.').max(100),
  email: z.string().trim().email('Please enter a valid email address.').max(180),
  phone: z.string().trim().min(6, 'Phone number is required.').max(40),
  password: z.string().min(8, 'Password must be at least 8 characters.').max(128),
  referral_code: z.string().trim().max(32).optional().default(''),
  preferred_locale: z.enum(['en', 'tr', 'id']).default('en'),
  plan_id: z.string().uuid('Please select a membership plan.'),
  currency: z.enum(['USD', 'TRY', 'IDR']),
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

export async function POST(request: NextRequest) {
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

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body.' }, { status: 400 });
  }

  const parsed = EnrollSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || 'Validation failed.' },
      { status: 400 }
    );
  }

  const input = parsed.data;
  const admin = createAdminClient();

  // 1. Verify selected plan exists and is active (authoritative server-side amount)
  const { data: plan, error: planErr } = await admin
    .from('plans')
    .select('id, price_usd, price_try, price_idr, is_active')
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

  // 2. Create auth user (locked out as role=free / account_status=pending_payment until admin approves)
  const { data: created, error: createErr } = await admin.auth.admin.createUser({
    email: input.email.toLowerCase(),
    password: input.password,
    email_confirm: true,
    user_metadata: {
      full_name: input.full_name,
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

  // 3. Persist phone, pending_payment status, and legal consent audit trail on profile
  const fullUpdate = {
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
  };

  const { error: profErr } = await admin
    .from('profiles')
    .update(fullUpdate)
    .eq('id', userId);

  if (profErr && (profErr.code === '42703' || profErr.code === 'PGRST204')) {
    // Fallback if 0009 migration columns aren't added yet
    await admin
      .from('profiles')
      .update({
        full_name: input.full_name,
        preferred_locale: input.preferred_locale,
        updated_at: nowIso,
      })
      .eq('id', userId);
  }

  // 4. Create mandatory payment verification request
  const { error: payErr } = await admin.from('payment_requests').insert({
    user_id: userId,
    plan_id: plan.id,
    provider: 'manual',
    amount: authoritativeAmount,
    currency: input.currency,
    reference_note: `${input.reference_note} | Tel: ${input.phone}`.slice(0, 1000),
    status: 'pending',
  });

  if (payErr) {
    // Roll back auth user so no unpaid orphan account can exist
    await admin.auth.admin.deleteUser(userId);
    return NextResponse.json(
      { error: 'Unable to record your payment notification. Please try again.' },
      { status: 500 }
    );
  }

  return NextResponse.json(
    {
      ok: true,
      status: 'pending_payment',
      message: 'Enrollment and payment notification received.',
    },
    { status: 201 }
  );
}
