import crypto from 'crypto';
import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { createAdminClient } from '@/lib/supabase/admin';
import { checkRateLimit } from '@/lib/security/validation';
import { getSubdomainUrl } from '@/lib/config/domains';
import {
  AFFILIATE_TERMS_VERSION,
  isDisposableEmail,
} from '@/lib/security/anti-fraud';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const CUSTOM_CODE_REGEX = /^[A-Z0-9_-]{4,20}$/;

const AffiliateRegisterSchema = z.object({
  full_name: z.string().trim().min(2, 'Please enter your full name.').max(100),
  email: z.string().trim().email('Please enter a valid email address.').max(180),
  phone: z.string().trim().min(6, 'Please enter a valid phone / WhatsApp number.').max(40),
  channel_handle: z
    .string()
    .trim()
    .min(2, 'Please share your primary social channel, handle, or website.')
    .max(120),
  payout_method: z.enum([
    'bank',
    'payoneer',
    'gopay',
    'shopeepay',
    'usdt_trc20',
    'usdt_bep20',
    'other',
  ]),
  payout_address: z
    .string()
    .trim()
    .min(4, 'Please enter a valid payout destination address / IBAN / wallet.')
    .max(240),
  payout_account_name: z
    .string()
    .trim()
    .min(2, 'Please enter the payout account holder name.')
    .max(120),
  custom_code: z.string().trim().max(20).optional().default(''),
  password: z.string().max(128).optional().default(''),
  preferred_locale: z.enum(['en', 'tr', 'id']).default('tr'),
  accept_affiliate_terms: z.literal(true, {
    errorMap: () => ({
      message: 'You must accept the Affiliate Agreement & Anti-Fraud Policy.',
    }),
  }),
});

function generateFallbackCode(): string {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const bytes = crypto.randomBytes(6);
  let suffix = '';
  for (let i = 0; i < bytes.length; i += 1) {
    suffix += alphabet[bytes[i] % alphabet.length];
  }
  return `DAH${suffix}`;
}

export async function POST(request: NextRequest) {
  try {
    const ip =
      request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ||
      request.headers.get('x-real-ip')?.trim() ||
      'unknown';

    const rate = checkRateLimit(`affiliate-reg:${ip}`, 6, 15 * 60 * 1000);
    if (!rate.allowed) {
      return NextResponse.json(
        { error: 'Too many affiliate registration attempts. Please try again later.' },
        { status: 429, headers: { 'Retry-After': String(rate.retryAfterSeconds) } }
      );
    }

    let rawBody: unknown;
    try {
      rawBody = await request.json();
    } catch {
      return NextResponse.json({ error: 'Invalid JSON request body.' }, { status: 400 });
    }

    const parsed = AffiliateRegisterSchema.safeParse(rawBody);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || 'Validation failed.' },
        { status: 400 }
      );
    }

    const input = parsed.data;
    const cleanEmail = input.email.toLowerCase();

    if (isDisposableEmail(cleanEmail)) {
      return NextResponse.json(
        {
          error:
            'Temporary or disposable email addresses are not permitted for affiliate profiles.',
        },
        { status: 400 }
      );
    }

    const userPassword = input.password.trim();
    if (userPassword.length > 0 && userPassword.length < 8) {
      return NextResponse.json(
        { error: 'Optional dashboard password must be at least 8 characters long.' },
        { status: 400 }
      );
    }

    const normalizedCustomCode = input.custom_code.trim().toUpperCase();
    if (normalizedCustomCode && !CUSTOM_CODE_REGEX.test(normalizedCustomCode)) {
      return NextResponse.json(
        {
          error:
            'Custom referral code must be 4–20 characters using only letters, numbers, hyphens, or underscores.',
        },
        { status: 400 }
      );
    }

    const admin = createAdminClient();

    // Check custom code availability before creating user
    let finalCode = normalizedCustomCode;
    if (finalCode) {
      const { data: existingCode } = await admin
        .from('profiles')
        .select('id')
        .ilike('referral_code', finalCode)
        .limit(1)
        .maybeSingle();

      if (existingCode?.id) {
        return NextResponse.json(
          { error: 'That referral code is already taken. Please choose another code.' },
          { status: 409 }
        );
      }
    } else {
      for (let attempt = 0; attempt < 5; attempt += 1) {
        const candidate = generateFallbackCode();
        const { data: clash } = await admin
          .from('profiles')
          .select('id')
          .ilike('referral_code', candidate)
          .limit(1)
          .maybeSingle();
        if (!clash?.id) {
          finalCode = candidate;
          break;
        }
      }
      if (!finalCode) {
        finalCode = generateFallbackCode();
      }
    }

    const hasPasswordLogin = userPassword.length >= 8;
    const effectivePassword = hasPasswordLogin
      ? userPassword
      : crypto.randomBytes(24).toString('base64url');

    const nameParts = input.full_name.trim().split(/\s+/);
    const firstName = nameParts[0] || input.full_name;
    const lastName = nameParts.slice(1).join(' ') || null;

    const { data: created, error: createErr } = await admin.auth.admin.createUser({
      email: cleanEmail,
      password: effectivePassword,
      email_confirm: true,
      user_metadata: {
        full_name: input.full_name,
        first_name: firstName,
        last_name: lastName,
        phone: input.phone,
        preferred_locale: input.preferred_locale,
        account_type: 'affiliate_partner',
      },
    });

    if (createErr || !created.user) {
      const msg = createErr?.message || 'Unable to create affiliate profile.';
      const isDuplicate = /already|exists|registered/i.test(msg);
      return NextResponse.json(
        {
          error: isDuplicate
            ? 'An account with this email already exists. Please sign in to your Partners Dashboard to view your referral code.'
            : 'Unable to create affiliate profile right now. Please try again.',
        },
        { status: isDuplicate ? 409 : 400 }
      );
    }

    const userId = created.user.id;
    const nowIso = new Date().toISOString();
    const safeIp = ip.slice(0, 64);

    const fullProfilePatch = {
      full_name: input.full_name,
      email: cleanEmail,
      phone: input.phone,
      preferred_locale: input.preferred_locale,
      role: 'free',
      account_status: 'active',
      referral_code: finalCode,
      business_name: input.channel_handle,
      payout_method: input.payout_method,
      payout_address: input.payout_address,
      payout_account_name: input.payout_account_name,
      affiliate_accepted_at: nowIso,
      affiliate_terms_version: AFFILIATE_TERMS_VERSION,
      consent_ip: safeIp,
      last_signup_ip: safeIp,
    };

    const { error: updateErr } = await admin
      .from('profiles')
      .update(fullProfilePatch)
      .eq('id', userId);

    if (updateErr) {
      // Graceful fallback if optional migration columns aren't applied yet
      if (updateErr.code === '42703' || updateErr.code === 'PGRST204') {
        const { error: fallbackErr } = await admin
          .from('profiles')
          .update({
            full_name: input.full_name,
            email: cleanEmail,
            phone: input.phone,
            preferred_locale: input.preferred_locale,
            role: 'free',
            account_status: 'active',
            referral_code: finalCode,
            payout_method: input.payout_method,
            payout_address: input.payout_address,
            payout_account_name: input.payout_account_name,
          })
          .eq('id', userId);

        if (fallbackErr) {
          console.error('[affiliate/register] fallback profile update failed:', fallbackErr.message);
          await admin.auth.admin.deleteUser(userId);
          return NextResponse.json(
            { error: 'Unable to save affiliate profile details. Please contact support@podsy.pro.' },
            { status: 500 }
          );
        }
      } else if (updateErr.code === '23505') {
        await admin.auth.admin.deleteUser(userId);
        return NextResponse.json(
          { error: 'That referral code was just claimed. Please choose another code.' },
          { status: 409 }
        );
      } else {
        console.error('[affiliate/register] profile update failed:', updateErr.message);
        await admin.auth.admin.deleteUser(userId);
        return NextResponse.json(
          { error: 'Unable to finalize affiliate profile. Please try again.' },
          { status: 500 }
        );
      }
    }

    const { data: settingsRow } = await admin
      .from('site_settings')
      .select('value')
      .eq('key', 'affiliate_settings')
      .maybeSingle();

    const commissionRatePercent =
      Number(
        (settingsRow?.value as { default_commission_percent?: number } | null)
          ?.default_commission_percent
      ) || 20;

    const prefix = input.preferred_locale === 'en' ? '' : `/${input.preferred_locale}`;

    return NextResponse.json(
      {
        ok: true,
        referralCode: finalCode,
        commissionRatePercent,
        hasPasswordLogin,
        links: {
          home: getSubdomainUrl('root', `${prefix || '/'}?ref=${encodeURIComponent(finalCode)}`),
          join: getSubdomainUrl('join', `/?ref=${encodeURIComponent(finalCode)}`),
          register: getSubdomainUrl(
            'root',
            `${prefix}/register?ref=${encodeURIComponent(finalCode)}`
          ),
        },
        partnersUrl: getSubdomainUrl('partners', '/'),
      },
      { status: 201 }
    );
  } catch (err) {
    console.error(
      '[affiliate/register] unexpected error:',
      err instanceof Error ? err.message : 'unknown'
    );
    return NextResponse.json(
      { error: 'Unexpected server error. Please try again shortly.' },
      { status: 500 }
    );
  }
}
