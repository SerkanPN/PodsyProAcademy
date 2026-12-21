import { NextResponse } from 'next/server';
import { z } from 'zod';
import { createClient } from '@/lib/supabase/server';
import { checkRateLimit, isSafeExternalUrl } from '@/lib/security/validation';

const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .optional()
    .nullable()
    .transform((v) => (v && v.length > 0 ? v : null));

const profileUpdateSchema = z.object({
  first_name: optionalText(60),
  last_name: optionalText(60),
  full_name: z.string().trim().min(2, 'Full name must be at least 2 characters.').max(120).optional(),
  phone: optionalText(40),
  country: optionalText(80),
  city: optionalText(80),
  business_name: optionalText(120),
  website_url: z
    .string()
    .trim()
    .max(300)
    .optional()
    .nullable()
    .transform((v) => (v && v.length > 0 ? v : null))
    .refine((v) => !v || isSafeExternalUrl(v, true), {
      message: 'Website URL must be a valid public HTTPS URL.',
    }),
  timezone: optionalText(64),
  bio: optionalText(500),
  payout_method: z
    .enum(['usdt_trc20', 'usdt_bep20', 'gopay', 'shopeepay', 'bank', 'payoneer', 'other'])
    .optional()
    .nullable(),
  payout_address: optionalText(200),
  payout_account_name: optionalText(120),
  notify_email_updates: z.boolean().optional(),
  notify_order_alerts: z.boolean().optional(),
  preferred_locale: z.enum(['en', 'tr', 'id']).optional(),
});

export async function PATCH(request: Request) {
  const supabase = await createClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
  }

  const rate = checkRateLimit(`profile:${user.id}`, 15, 60_000);
  if (!rate.allowed) {
    return NextResponse.json(
      { error: 'Too many requests. Please wait a moment.' },
      { status: 429, headers: { 'Retry-After': String(rate.retryAfterSeconds) } }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body' }, { status: 400 });
  }

  const parsed = profileUpdateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || 'Invalid profile data' },
      { status: 400 }
    );
  }

  const d = parsed.data;
  const combinedName = [d.first_name, d.last_name].filter(Boolean).join(' ').trim();
  const finalFullName = (combinedName || d.full_name || '').trim();

  if (finalFullName.length < 2) {
    return NextResponse.json(
      { error: 'Please enter your first and last name.' },
      { status: 400 }
    );
  }

  const nowIso = new Date().toISOString();

  // Explicitly allowlist mutable columns; never allow role, email, account_status, or referral tampering.
  const fullPayload: Record<string, unknown> = {
    full_name: finalFullName,
    updated_at: nowIso,
  };
  if (d.first_name !== undefined) fullPayload.first_name = d.first_name;
  if (d.last_name !== undefined) fullPayload.last_name = d.last_name;
  if (d.phone !== undefined) fullPayload.phone = d.phone;
  if (d.country !== undefined) fullPayload.country = d.country;
  if (d.city !== undefined) fullPayload.city = d.city;
  if (d.business_name !== undefined) fullPayload.business_name = d.business_name;
  if (d.website_url !== undefined) fullPayload.website_url = d.website_url;
  if (d.timezone !== undefined) fullPayload.timezone = d.timezone;
  if (d.bio !== undefined) fullPayload.bio = d.bio;
  if (d.payout_method !== undefined) fullPayload.payout_method = d.payout_method;
  if (d.payout_address !== undefined) fullPayload.payout_address = d.payout_address;
  if (d.payout_account_name !== undefined) fullPayload.payout_account_name = d.payout_account_name;
  if (d.notify_email_updates !== undefined) fullPayload.notify_email_updates = d.notify_email_updates;
  if (d.notify_order_alerts !== undefined) fullPayload.notify_order_alerts = d.notify_order_alerts;
  if (d.preferred_locale !== undefined) fullPayload.preferred_locale = d.preferred_locale;

  let { data, error } = await supabase
    .from('profiles')
    .update(fullPayload)
    .eq('id', user.id)
    .select('*')
    .single();

  if (error && (error.code === '42703' || error.code === 'PGRST204')) {
    // Graceful fallback if migration 0011 or 0010 hasn't been executed yet
    const withoutPayout = { ...fullPayload };
    delete withoutPayout.payout_method;
    delete withoutPayout.payout_address;
    delete withoutPayout.payout_account_name;

    const retryWithoutPayout = await supabase
      .from('profiles')
      .update(withoutPayout)
      .eq('id', user.id)
      .select('*')
      .single();

    if (!retryWithoutPayout.error) {
      data = retryWithoutPayout.data;
      error = null;
    } else if (retryWithoutPayout.error.code === '42703' || retryWithoutPayout.error.code === 'PGRST204') {
      const basePayload: Record<string, unknown> = {
        full_name: finalFullName,
        updated_at: nowIso,
      };
      if (d.preferred_locale !== undefined) basePayload.preferred_locale = d.preferred_locale;

      const retryWithPhone = await supabase
        .from('profiles')
        .update({ ...basePayload, ...(d.phone !== undefined ? { phone: d.phone } : {}) })
        .eq('id', user.id)
        .select('*')
        .single();

      if (retryWithPhone.error && (retryWithPhone.error.code === '42703' || retryWithPhone.error.code === 'PGRST204')) {
        const retryBase = await supabase
          .from('profiles')
          .update(basePayload)
          .eq('id', user.id)
          .select('*')
          .single();
        data = retryBase.data;
        error = retryBase.error;
      } else {
        data = retryWithPhone.data;
        error = retryWithPhone.error;
      }
    } else {
      data = retryWithoutPayout.data;
      error = retryWithoutPayout.error;
    }
  }

  if (error || !data) {
    return NextResponse.json({ error: 'Unable to update profile right now.' }, { status: 500 });
  }

  return NextResponse.json({ profile: data });
}
