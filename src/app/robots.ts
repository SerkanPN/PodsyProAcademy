import type { MetadataRoute } from 'next';
import { getCanonicalBaseUrl } from '@/lib/seo';

const PUBLIC_ALLOW = [
  '/',
  '/en',
  '/tr',
  '/id',
  '/blog',
  '/en/blog',
  '/tr/blog',
  '/id/blog',
  '/pricing',
  '/en/pricing',
  '/tr/pricing',
  '/id/pricing',
  '/register',
  '/en/register',
  '/tr/register',
  '/id/register',
  '/legal',
  '/en/legal',
  '/tr/legal',
  '/id/legal',
  '/llms.txt',
  '/llms-full.txt',
  '/opengraph-image',
];

const PRIVATE_DISALLOW = [
  '/admin',
  '/api',
  '/account',
  '/en/account',
  '/tr/account',
  '/id/account',
  '/academy',
  '/en/academy',
  '/tr/academy',
  '/id/academy',
  '/tools',
  '/en/tools',
  '/tr/tools',
  '/id/tools',
  '/community',
  '/en/community',
  '/tr/community',
  '/id/community',
  '/templates',
  '/en/templates',
  '/tr/templates',
  '/id/templates',
  '/partners',
  '/en/partners',
  '/tr/partners',
  '/id/partners',
  '/unauthorized',
  '/verify',
];

const AI_AND_SEARCH_CRAWLERS = [
  'Googlebot',
  'Google-Extended',
  'Bingbot',
  'GPTBot',
  'OAI-SearchBot',
  'ChatGPT-User',
  'ClaudeBot',
  'Claude-Web',
  'anthropic-ai',
  'PerplexityBot',
  'Perplexity-User',
  'Applebot',
  'Applebot-Extended',
];

export default function robots(): MetadataRoute.Robots {
  const baseUrl = getCanonicalBaseUrl();

  return {
    rules: [
      ...AI_AND_SEARCH_CRAWLERS.map((userAgent) => ({
        userAgent,
        allow: PUBLIC_ALLOW,
        disallow: PRIVATE_DISALLOW,
      })),
      {
        userAgent: '*',
        allow: PUBLIC_ALLOW,
        disallow: PRIVATE_DISALLOW,
      },
    ],
    sitemap: `${baseUrl}/sitemap.xml`,
    host: baseUrl,
  };
}
