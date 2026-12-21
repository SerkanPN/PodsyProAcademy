import type { MetadataRoute } from 'next';
import { getPublishedBlogPosts } from '@/lib/blog/queries.server';
import { LEGAL_SLUGS } from '@/lib/legal/content';
import { getCanonicalBaseUrl, getLocalePath } from '@/lib/seo';

export const dynamic = 'force-dynamic';

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const baseUrl = getCanonicalBaseUrl();
  const locales = ['en', 'tr', 'id'];
  const entries: MetadataRoute.Sitemap = [];
  const now = new Date();

  for (const locale of locales) {
    entries.push({
      url: `${baseUrl}${getLocalePath(locale, '')}`,
      lastModified: now,
      changeFrequency: 'weekly',
      priority: 1,
    });
    entries.push({
      url: `${baseUrl}${getLocalePath(locale, '/pricing')}`,
      lastModified: now,
      changeFrequency: 'weekly',
      priority: 0.9,
    });
    entries.push({
      url: `${baseUrl}${getLocalePath(locale, '/blog')}`,
      lastModified: now,
      changeFrequency: 'daily',
      priority: 0.9,
    });
    for (const slug of LEGAL_SLUGS) {
      entries.push({
        url: `${baseUrl}${getLocalePath(locale, `/legal/${slug}`)}`,
        lastModified: now,
        changeFrequency: 'monthly',
        priority: 0.4,
      });
    }
  }

  const { posts } = await getPublishedBlogPosts();
  for (const post of posts) {
    const lastMod = new Date(post.updated_at || post.published_at || post.created_at);
    for (const locale of locales) {
      entries.push({
        url: `${baseUrl}${getLocalePath(locale, `/blog/${post.slug}`)}`,
        lastModified: lastMod,
        changeFrequency: 'weekly',
        priority: 0.8,
      });
    }
  }

  return entries;
}
