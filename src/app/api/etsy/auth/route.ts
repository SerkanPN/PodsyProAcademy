import crypto from 'node:crypto';
import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { normalizeLocale } from '@/lib/i18n/locale';
import {
  getEtsyCallbackUrl,
  isEtsyApiConfigured,
  signPkcePayload,
} from '@/lib/etsy/server';

const ETSY_SCOPES = [
  'listings_r',
  'shops_r',
  'transactions_r',
  'profile_r',
  'email_r',
].join(' ');

export async function GET(request: Request) {
  const supabase = await createClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
  }

  const url = new URL(request.url);
  const locale = normalizeLocale(url.searchParams.get('locale'));
  const prefix = locale === 'en' ? '' : `/${locale}`;

  if (!isEtsyApiConfigured()) {
    return NextResponse.redirect(
      new URL(`${prefix}/etsy?error=etsy_api_missing`, url.origin)
    );
  }

  const state = crypto.randomBytes(16).toString('hex');
  const codeVerifier = crypto.randomBytes(32).toString('base64url');
  const codeChallenge = crypto
    .createHash('sha256')
    .update(codeVerifier)
    .digest('base64url');

  const callbackUrl = getEtsyCallbackUrl(request.url);
  const signedCookie = signPkcePayload({
    state,
    codeVerifier,
    userId: user.id,
    locale,
    exp: Date.now() + 10 * 60 * 1000,
  });

  const authParams = new URLSearchParams({
    response_type: 'code',
    redirect_uri: callbackUrl,
    scope: ETSY_SCOPES,
    client_id: (process.env.ETSY_API_KEY || '').trim(),
    state,
    code_challenge: codeChallenge,
    code_challenge_method: 'S256',
  });

  const response = NextResponse.redirect(
    `https://www.etsy.com/oauth/connect?${authParams.toString()}`
  );

  response.cookies.set('podsy_etsy_pkce', signedCookie, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/api/etsy',
    maxAge: 600,
  });

  return response;
}
