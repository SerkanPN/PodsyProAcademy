export type SubdomainKey =
  | 'root'
  | 'academy'
  | 'tools'
  | 'community'
  | 'templates'
  | 'partners'
  | 'admin'
  | 'api'
  | 'form'
  | 'join'
  | 'waitlist';

export const ROOT_DOMAIN = process.env.NEXT_PUBLIC_ROOT_DOMAIN || 'podsy.pro';

export function isSupabaseConfigured(): boolean {
  return Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL &&
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  );
}

export function isProductionRootHost(hostname?: string | null): boolean {
  const host = (
    hostname ??
    (typeof window !== 'undefined' ? window.location.hostname : '')
  )
    .split(':')[0]
    .toLowerCase();
  if (!host) return false;
  return host === ROOT_DOMAIN || host.endsWith(`.${ROOT_DOMAIN}`);
}

export function getCookieDomain(hostname?: string | null): string | undefined {
  if (process.env.COOKIE_DOMAIN) return process.env.COOKIE_DOMAIN;
  if (process.env.NODE_ENV === 'production' && isProductionRootHost(hostname)) {
    return `.${ROOT_DOMAIN}`;
  }
  return undefined;
}

export function getSubdomainUrl(sub: SubdomainKey, path = ''): string {
  const cleanPath = path.startsWith('/') ? path : path ? `/${path}` : '';

  // On client side outside podsy.pro (preview / localhost), return relative app paths
  if (typeof window !== 'undefined' && !isProductionRootHost(window.location.hostname)) {
    if (sub === 'root') return cleanPath || '/';
    return `/${sub}${cleanPath}`;
  }

  // On server side outside production domain (no explicit COOKIE_DOMAIN set)
  if (typeof window === 'undefined' && !process.env.COOKIE_DOMAIN && process.env.NODE_ENV !== 'production') {
    if (sub === 'root') return cleanPath || '/';
    return `/${sub}${cleanPath}`;
  }

  const host = sub === 'root' ? ROOT_DOMAIN : `${sub}.${ROOT_DOMAIN}`;
  return `https://${host}${cleanPath}`;
}

export function getLoginUrl(nextUrl?: string, locale = 'en'): string {
  const prefix = locale === 'en' ? '' : `/${locale}`;
  const base = getSubdomainUrl('root', `${prefix}/login`);
  if (!nextUrl) return base;
  return `${base}?next=${encodeURIComponent(nextUrl)}`;
}

export function parseSubdomain(host: string | null): SubdomainKey {
  if (!host) return 'root';
  const cleanHost = host.split(':')[0].toLowerCase();
  if (cleanHost === ROOT_DOMAIN || cleanHost === `www.${ROOT_DOMAIN}`) return 'root';
  if (cleanHost.endsWith(`.${ROOT_DOMAIN}`)) {
    const sub = cleanHost.replace(`.${ROOT_DOMAIN}`, '');
    if (
      sub === 'academy' ||
      sub === 'tools' ||
      sub === 'community' ||
      sub === 'templates' ||
      sub === 'partners' ||
      sub === 'admin' ||
      sub === 'api' ||
      sub === 'form' ||
      sub === 'join' ||
      sub === 'waitlist'
    ) {
      return sub;
    }
  }
  return 'root';
}
