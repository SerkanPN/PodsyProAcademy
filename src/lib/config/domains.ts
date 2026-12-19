export type SubdomainKey =
  | 'root'
  | 'academy'
  | 'tools'
  | 'community'
  | 'templates'
  | 'partners'
  | 'admin'
  | 'api';

export const ROOT_DOMAIN = process.env.NEXT_PUBLIC_ROOT_DOMAIN || 'podsy.pro';

export function getCookieDomain(): string | undefined {
  if (process.env.COOKIE_DOMAIN) return process.env.COOKIE_DOMAIN;
  if (process.env.NODE_ENV === 'production') return `.${ROOT_DOMAIN}`;
  return undefined;
}

export function getSubdomainUrl(sub: SubdomainKey, path = ''): string {
  const cleanPath = path.startsWith('/') ? path : path ? `/${path}` : '';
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
      sub === 'api'
    ) {
      return sub;
    }
  }
  // Support Vercel preview URLs without breaking marketing site
  return 'root';
}
