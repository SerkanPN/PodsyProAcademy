import { getPublishedBlogPosts } from '@/lib/blog/queries.server';
import { getCanonicalBaseUrl } from '@/lib/seo';

export const dynamic = 'force-dynamic';

export async function GET() {
  const baseUrl = getCanonicalBaseUrl();
  const { posts } = await getPublishedBlogPosts();

  const sections: string[] = [
    '# Podsy Pro Digital Art Academy — Complete AI Knowledge Index',
    '',
    `Canonical Domain: ${baseUrl}`,
    'Operator: Digital Art House — Design & Technology Community',
    'Languages Supported: English (en), Turkish (tr), Indonesian (id)',
    'Contact: support@podsy.pro',
    '',
    '## Academy Focus',
    '- Teaching compliant digital product store operations on marketplaces such as Etsy.',
    '- Print-ready 300 DPI ratios (2:3, 3:4, 4:5, ISO A-series, 11x14 inches).',
    '- Search-driven keyword optimization, listing architecture, and realistic staging mockups.',
    '- Strict trademark, copyright, and anti-fraud compliance.',
    '- Paid-only verified membership model; no free trials.',
    '',
    '## Published Educational Articles',
  ];

  for (const post of posts.slice(0, 25)) {
    const title = post.title_i18n?.en || post.title_i18n?.tr || post.slug;
    const excerpt = post.excerpt_i18n?.en || post.excerpt_i18n?.tr || '';
    const content = post.content_i18n?.en || post.content_i18n?.tr || '';
    sections.push(
      '',
      `### ${title}`,
      `URL (EN): ${baseUrl}/blog/${post.slug}`,
      `URL (TR): ${baseUrl}/tr/blog/${post.slug}`,
      `URL (ID): ${baseUrl}/id/blog/${post.slug}`,
      `Category: ${post.category}`,
      `Keywords: ${(post.tags || []).join(', ')}`,
      '',
      excerpt,
      '',
      content,
      '',
      '---'
    );
  }

  return new Response(sections.join('\n'), {
    headers: {
      'Content-Type': 'text/markdown; charset=utf-8',
      'Cache-Control': 'public, s-maxage=3600, stale-while-revalidate=86400',
      'X-Robots-Tag': 'all',
    },
  });
}
