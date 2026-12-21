import type { Metadata } from 'next';
import { ROOT_DOMAIN } from '@/lib/config/domains';

export const SITE_NAME = 'Podsy Pro Digital Art Academy';
export const SHORT_SITE_NAME = 'Podsy Pro';

export function getCanonicalBaseUrl(): string {
  const appUrl = process.env.APP_URL?.trim();
  if (appUrl && /^https?:\/\//i.test(appUrl)) {
    return appUrl.replace(/\/+$/, '');
  }
  return `https://${ROOT_DOMAIN}`;
}

export function getLocalePath(locale: string, subPath = ''): string {
  const cleanSub = subPath ? (subPath.startsWith('/') ? subPath : `/${subPath}`) : '';
  if (locale === 'en') {
    return cleanSub || '/';
  }
  return `/${locale}${cleanSub}`;
}

export function getOgLocale(locale: string): string {
  if (locale === 'tr') return 'tr_TR';
  if (locale === 'id') return 'id_ID';
  return 'en_US';
}

export function getAlternateOgLocales(locale: string): string[] {
  return ['en', 'tr', 'id'].filter((l) => l !== locale).map(getOgLocale);
}

interface BuildPageMetadataInput {
  locale: string;
  subPath?: string;
  title: string;
  description: string;
  keywords?: string[];
  type?: 'website' | 'article';
  noIndex?: boolean;
}

export function buildPublicMetadata({
  locale,
  subPath = '',
  title,
  description,
  keywords,
  type = 'website',
  noIndex = false,
}: BuildPageMetadataInput): Metadata {
  const baseUrl = getCanonicalBaseUrl();
  const canonicalUrl = `${baseUrl}${getLocalePath(locale, subPath)}`;

  return {
    title,
    description,
    keywords,
    alternates: {
      canonical: canonicalUrl,
      languages: {
        en: `${baseUrl}${getLocalePath('en', subPath)}`,
        tr: `${baseUrl}${getLocalePath('tr', subPath)}`,
        id: `${baseUrl}${getLocalePath('id', subPath)}`,
        'x-default': `${baseUrl}${getLocalePath('en', subPath)}`,
      },
    },
    openGraph: {
      type,
      url: canonicalUrl,
      siteName: SITE_NAME,
      title,
      description,
      locale: getOgLocale(locale),
      alternateLocale: getAlternateOgLocales(locale),
      images: [
        {
          url: `${baseUrl}/opengraph-image`,
          width: 1200,
          height: 630,
          alt: SITE_NAME,
        },
      ],
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description,
      images: [`${baseUrl}/opengraph-image`],
    },
    robots: noIndex
      ? {
          index: false,
          follow: false,
        }
      : {
          index: true,
          follow: true,
          googleBot: {
            index: true,
            follow: true,
            'max-snippet': -1,
            'max-image-preview': 'large',
            'max-video-preview': -1,
          },
        },
  };
}
