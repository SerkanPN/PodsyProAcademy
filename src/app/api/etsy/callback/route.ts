import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { createClient } from '@/lib/supabase/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { getCookieDomain, isProductionRootHost } from '@/lib/config/domains';
import {
  buildEtsyHeaders,
  getEtsyCallbackUrl,
  isEtsyApiConfigured,
  syncEtsyShopForUser,
  verifyPkcePayload,
} from '@/lib/etsy/server';

export async function GET(request: Request) {
  const url = new URL(request.url);
  const code = url.searchParams.get('code');
  const state = url.searchParams.get('state');
  const oauthError = url.searchParams.get('error');

  const cookieStore = await cookies();
  const pkceRaw = cookieStore.get('podsy_etsy_pkce')?.value;
  const pkce = verifyPkcePayload(pkceRaw);
  const locale = pkce?.locale === 'tr' || pkce?.locale === 'id' ? pkce.locale : 'en';
  const returnTo = pkce?.returnTo === 'etsy' ? 'etsy' : 'account';
  const prefix = locale === 'en' ? '' : `/${locale}`;

  const cookieDomain = getCookieDomain(url.hostname);
  const useRootDomain =
    cookieDomain &&
    isProductionRootHost(url.hostname) &&
    url.hostname.toLowerCase().endsWith(cookieDomain.replace(/^\./, '').toLowerCase());

  let targetOrigin = url.origin;
  if (pkce?.origin) {
    try {
      const parsedOrigin = new URL(pkce.origin);
      if (isProductionRootHost(parsedOrigin.hostname) && isProductionRootHost(url.hostname)) {
        targetOrigin = parsedOrigin.origin;
      }
    } catch {
      targetOrigin = url.origin;
    }
  }

  const clearPkceCookie = (res: NextResponse) => {
    res.cookies.delete({
      name: 'podsy_etsy_pkce',
      path: '/api/etsy',
      ...(useRootDomain ? { domain: cookieDomain } : {}),
    });
  };

  const redirectWithError = (reason: string) => {
    const res = NextResponse.redirect(
      new URL(`${prefix}/${returnTo}?error=${encodeURIComponent(reason)}`, targetOrigin)
    );
    clearPkceCookie(res);
    return res;
  };

  if (oauthError) {
    return redirectWithError('etsy_oauth_denied');
  }

  if (!code || !state || !pkce || pkce.state !== state) {
    return redirectWithError('invalid_state');
  }

  const supabase = await createClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user || user.id !== pkce.userId) {
    return redirectWithError('auth_mismatch');
  }

  if (!isEtsyApiConfigured()) {
    return redirectWithError('etsy_api_missing');
  }

  try {
    const callbackUrl = getEtsyCallbackUrl(request.url);
    const tokenRes = await fetch('https://api.etsy.com/v3/public/oauth/token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        grant_type: 'authorization_code',
        client_id: (process.env.ETSY_API_KEY || '').trim(),
        redirect_uri: callbackUrl,
        code,
        code_verifier: pkce.codeVerifier,
      }),
    });

    if (!tokenRes.ok) {
      console.error('[etsy/callback] token exchange failed:', tokenRes.status);
      return redirectWithError('token_exchange_failed');
    }

    const tokenData = (await tokenRes.json()) as {
      access_token: string;
      refresh_token?: string;
      expires_in?: number;
    };

    const etsyUserId = tokenData.access_token.split('.')[0];
    if (!etsyUserId) {
      return redirectWithError('invalid_etsy_token');
    }

    const headers = buildEtsyHeaders(tokenData.access_token);
    const shopsRes = await fetch(
      `https://openapi.etsy.com/v3/application/users/${encodeURIComponent(etsyUserId)}/shops`,
      { headers, cache: 'no-store' }
    );

    if (!shopsRes.ok) {
      console.error('[etsy/callback] shop lookup failed:', shopsRes.status);
      return redirectWithError('shop_lookup_failed');
    }

    const shopJson = (await shopsRes.json()) as {
      shop_id?: number;
      shop_name?: string;
      url?: string;
      results?: Array<{ shop_id: number; shop_name: string; url?: string }>;
    };

    const firstShop = shopJson.results?.[0];
    const etsyShopId = shopJson.shop_id || firstShop?.shop_id;
    const shopName = shopJson.shop_name || firstShop?.shop_name || 'Etsy Shop';
    const shopUrl = shopJson.url || firstShop?.url || null;

    if (!etsyShopId) {
      return redirectWithError('no_etsy_shop');
    }

    const expiresAt = new Date(
      Date.now() + Math.max(60, Number(tokenData.expires_in || 3600)) * 1000
    ).toISOString();

    const admin = createAdminClient();
    const { data: connRow, error: upsertErr } = await admin
      .from('etsy_connections')
      .upsert(
        {
          user_id: user.id,
          etsy_user_id: etsyUserId,
          etsy_shop_id: etsyShopId,
          shop_name: shopName,
          shop_url: shopUrl,
          etsy_connection_status: 'CONNECTED',
          access_token: tokenData.access_token,
          refresh_token: tokenData.refresh_token || null,
          token_expires_at: expiresAt,
          updated_at: new Date().toISOString(),
        },
        { onConflict: 'user_id,etsy_shop_id' }
      )
      .select('id')
      .single();

    if (upsertErr || !connRow) {
      return redirectWithError('db_save_failed');
    }

    // Sync initial shop stats, receipts, and user_stores link
    await syncEtsyShopForUser(user.id, connRow.id);

    const res = NextResponse.redirect(
      new URL(`${prefix}/${returnTo}?connected=1`, targetOrigin)
    );
    clearPkceCookie(res);
    return res;
  } catch {
    return redirectWithError('oauth_unexpected_error');
  }
}
