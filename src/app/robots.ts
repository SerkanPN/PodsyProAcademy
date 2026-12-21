import type { MetadataRoute } from 'next';
import { getCanonicalBaseUrl } from '@/lib/seo';

export default function robots(): MetadataRoute.Robots {
  const baseUrl = getCanonicalBaseUrl();
  return {
    rules: [
      {
        userAgent: '*',
        allow: ['/', '/en', '/tr', '/id', '/blog', '/pricing', '/legal', '/verify'],
        disallow: ['/admin', '/api', '/account', '/en/account', '/tr/account', '/id/account'],
      },
    ],
    sitemap: `${baseUrl}/sitemap.xml`,
  };
}
