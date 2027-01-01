import { NextResponse, type NextRequest } from 'next/server';
import { createServerClient } from '@supabase/ssr';
import createIntlMiddleware from 'next-intl/middleware';
import { routing } from '@/i18n/routing';
import {
  getCookieDomain,
  isSupabaseConfigured,
  parseSubdomain,
  ROOT_DOMAIN,
  type SubdomainKey,
} from '@/lib/config/domains';
import {
  acceptLanguageToLocale,
  countryToLocale,
  detectCountryFromHeaders,
} from '@/lib/geo';

const intlMiddleware = createIntlMiddleware(routing);

const APP_SUBDOMAINS: SubdomainKey[] = [
  'academy',
  'tools',
  'community',
  'templates',
  'partners',
  'admin',
  'form',
  'join',
  'waitlist',
];

export async function middleware(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  const host = request.headers.get('host');
  const subdomain = parseSubdomain(host);
  const cookieDomain = getCookieDomain(host);

  // Always let Next internals, metadata images, and static assets pass
  if (
    pathname.startsWith('/_next') ||
    pathname.startsWith('/favicon') ||
    pathname.startsWith('/icon') ||
    pathname.startsWith('/brand/') ||
    pathname.startsWith('/images/') ||
    pathname.startsWith('/assets/') ||
    pathname.startsWith('/opengraph-image') ||
    pathname.startsWith('/twitter-image') ||
    /\.(svg|png|jpg|jpeg|gif|webp|ico|css|js|map|txt|xml|pdf)$/i.test(pathname)
  ) {
    return NextResponse.next();
  }

  // Handle api.podsy.pro -> /api/*
  if (subdomain === 'api' && !pathname.startsWith('/api')) {
    const url = request.nextUrl.clone();
    url.pathname = `/api${pathname === '/' ? '' : pathname}`;
    return NextResponse.rewrite(url);
  }

  // Handle /api/* on any host
  if (pathname.startsWith('/api')) {
    return NextResponse.next();
  }

  // Helper to apply Supabase SSO cookie refresh onto a response when configured
  let supabaseResponse = NextResponse.next({ request });

  if (isSupabaseConfigured()) {
    try {
      const supabase = createServerClient(
        process.env.NEXT_PUBLIC_SUPABASE_URL!,
        process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
        {
          cookies: {
            getAll() {
              return request.cookies.getAll();
            },
            setAll(
              cookiesToSet: {
                name: string;
                value: string;
                options?: Record<string, unknown>;
              }[]
            ) {
              cookiesToSet.forEach(({ name, value }) =>
                request.cookies.set(name, value)
              );
              supabaseResponse = NextResponse.next({ request });
              cookiesToSet.forEach(({ name, value, options }) =>
                supabaseResponse.cookies.set(name, value, {
                  ...options,
                  ...(cookieDomain
                    ? {
                        domain: cookieDomain,
                        path: '/',
                        sameSite: 'lax',
                        secure: true,
                      }
                    : {}),
                })
              );
            },
          },
        }
      );

      // Refresh auth session (important for SSO across subdomains)
      await supabase.auth.getUser();
    } catch {
      // Keep request flowing cleanly if auth refresh fails transiently
    }
  }

  // Subdomain rewrite for app modules (academy, tools, community, templates, partners, admin)
  const isExtensionAppPath =
    pathname === '/extension-app' ||
    pathname.startsWith('/extension-app/') ||
    /^\/(en|tr|id)\/extension-app(\/|$)/.test(pathname);
  if (APP_SUBDOMAINS.includes(subdomain) && !isExtensionAppPath) {
    const prefix = `/${subdomain}`;
    const targetPath =
      pathname === prefix || pathname.startsWith(`${prefix}/`)
        ? pathname
        : pathname === '/'
          ? prefix
          : `${prefix}${pathname}`;

    const rewriteUrl = request.nextUrl.clone();
    rewriteUrl.pathname = targetPath;
    rewriteUrl.search = search;

    const rewriteRes = NextResponse.rewrite(rewriteUrl);
    supabaseResponse.cookies.getAll().forEach((c) => {
      rewriteRes.cookies.set(c);
    });
    return rewriteRes;
  }

  // Root domain: if someone visits podsy.pro/academy etc., redirect to subdomain in prod
  const cleanHost = (host || '').split(':')[0].toLowerCase();
  const isProdRoot = cleanHost === ROOT_DOMAIN || cleanHost === `www.${ROOT_DOMAIN}`;
  if (isProdRoot) {
    for (const sub of APP_SUBDOMAINS) {
      if (pathname === `/${sub}` || pathname.startsWith(`/${sub}/`)) {
        const rest = pathname.slice(`/${sub}`.length) || '/';
        const redirectUrl = `https://${sub}.${ROOT_DOMAIN}${rest}${search}`;
        return NextResponse.redirect(redirectUrl, 307);
      }
    }
  }

  // In non-prod preview, let app module paths resolve directly without locale prefixing
  if (!isProdRoot) {
    for (const sub of APP_SUBDOMAINS) {
      if (pathname === `/${sub}` || pathname.startsWith(`/${sub}/`)) {
        return supabaseResponse;
      }
    }
    if (pathname === '/unauthorized' || pathname.startsWith('/unauthorized/')) {
      return supabaseResponse;
    }
  }

  // Root marketing site: explicit cookie override first, else auto-detect from IP country / Accept-Language
  const cookieLocale = request.cookies.get('podsy_locale')?.value;
  const hasExplicitLocale =
    cookieLocale === 'en' || cookieLocale === 'tr' || cookieLocale === 'id';
  const detectedCountry = detectCountryFromHeaders(request.headers);
  const autoLocale = hasExplicitLocale
    ? cookieLocale
    : detectedCountry
      ? countryToLocale(detectedCountry)
      : acceptLanguageToLocale(request.headers.get('accept-language'));
  const hasLocalePrefix = /^\/(tr|id)(\/|$)/.test(pathname);

  if (!hasLocalePrefix && autoLocale !== 'en') {
    const redirectTarget = request.nextUrl.clone();
    redirectTarget.pathname = `/${autoLocale}${pathname === '/' ? '' : pathname}`;
    redirectTarget.search = search;
    const redirectRes = NextResponse.redirect(redirectTarget, 307);
    supabaseResponse.cookies.getAll().forEach((c) => {
      redirectRes.cookies.set(c);
    });
    return redirectRes;
  }

  // Root marketing site with next-intl (/, /tr, /id)
  const intlRes = intlMiddleware(request);
  if (detectedCountry) {
    intlRes.headers.set('x-podsy-country', detectedCountry);
  }
  supabaseResponse.cookies.getAll().forEach((c) => {
    intlRes.cookies.set(c);
  });
  return intlRes;
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico).*)'],
};
