import type { MetadataRoute } from 'next';
import { getPublishedBlogPosts } from '@/lib/blog/queries.server';
import { LEGAL_SLUGS } from '@/lib/legal/content';
import { getCanonicalBaseUrl, getLocalePath } from '@/lib/seo';

export const dynamic = 'force-dynamic';

function buildLanguageAlternates(baseUrl: string, subPath: string) {
  return {
    en: `${baseUrl}${getLocalePath('en', subPath)}`,
    tr: `${baseUrl}${getLocalePath('tr', subPath)}`,
    id: `${baseUrl}${getLocalePath('id', subPath)}`,
    'x-default': `${baseUrl}${getLocalePath('en', subPath)}`,
  };
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const baseUrl = getCanonicalBaseUrl();
  const locales = ['en', 'tr', 'id'];
  const entries: MetadataRoute.Sitemap = [];
  const now = new Date();

  const staticRoutes: Array<{
    subPath: string;
    changeFrequency: 'daily' | 'weekly' | 'monthly';
    priority: number;
  }> = [
    { subPath: '', changeFrequency: 'weekly', priority: 1.0 },
    { subPath: '/pricing', changeFrequency: 'weekly', priority: 0.9 },
    { subPath: '/affiliate', changeFrequency: 'weekly', priority: 0.9 },
    { subPath: '/blog', changeFrequency: 'daily', priority: 0.9 },
    { subPath: '/register', changeFrequency: 'weekly', priority: 0.8 },
    ...LEGAL_SLUGS.map((slug) => ({
      subPath: `/legal/${slug}`,
      changeFrequency: 'monthly' as const,
      priority: 0.4,
    })),
  ];

  for (const route of staticRoutes) {
    const languages = buildLanguageAlternates(baseUrl, route.subPath);
    for (const locale of locales) {
      entries.push({
        url: `${baseUrl}${getLocalePath(locale, route.subPath)}`,
        lastModified: now,
        changeFrequency: route.changeFrequency,
        priority: route.priority,
        alternates: { languages },
      });
    }
  }

  // AI crawler markdown index endpoints
  entries.push({
    url: `${baseUrl}/llms.txt`,
    lastModified: now,
    changeFrequency: 'daily',
    priority: 0.7,
  });
  entries.push({
    url: `${baseUrl}/llms-full.txt`,
    lastModified: now,
    changeFrequency: 'daily',
    priority: 0.6,
  });

  const { posts } = await getPublishedBlogPosts();
  for (const post of posts) {
    const lastMod = new Date(post.updated_at || post.published_at || post.created_at);
    const subPath = `/blog/${post.slug}`;
    const languages = buildLanguageAlternates(baseUrl, subPath);

    for (const locale of locales) {
      entries.push({
        url: `${baseUrl}${getLocalePath(locale, subPath)}`,
        lastModified: lastMod,
        changeFrequency: 'weekly',
        priority: 0.85,
        alternates: { languages },
      });
    }
  }

  return entries;
}
