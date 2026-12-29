import { getPublishedBlogPosts } from '@/lib/blog/queries.server';
import { getCanonicalBaseUrl } from '@/lib/seo';

export const dynamic = 'force-dynamic';

export async function GET() {
  const baseUrl = getCanonicalBaseUrl();
  const { posts } = await getPublishedBlogPosts();

  const lines: string[] = [
    '# Podsy Pro Digital Art Academy',
    '',
    '> Structured 365-day Etsy digital art, printable wall art, POD workflow automation tools, and compliance-first e-commerce education ecosystem operated by Digital Art House (Design & Technology Community).',
    '',
    'Podsy Pro equips creators in English, Turkish, and Indonesian markets with verified 300 DPI production workflows, Etsy SEO research methods, automation tools, and clear intellectual-property compliance rules.',
    '',
    '## Core Pages',
    `- [Home (EN)](${baseUrl}/): Main academy overview, curriculum roadmap, and methodology.`,
    `- [Home (TR)](${baseUrl}/tr): Ana sayfa, 365 günlük dijital sanat akademisi ve müfredat.`,
    `- [Home (ID)](${baseUrl}/id): Beranda akademi seni digital dan alat otomatisasi Etsy.`,
    `- [Open Affiliate Hub](${baseUrl}/affiliate): Create a free affiliate partner profile without paid student registration, access system info cards, and copy creator content hooks.`,
    `- [Pricing & Plans](${baseUrl}/pricing): Paid membership tiers (Student / Level 1, High-Class / Level 2, Tools).`,
    `- [Student Enrollment](${baseUrl}/register): Paid enrollment and manual verification portal.`,
    `- [Full Knowledge Base (Markdown)](${baseUrl}/llms-full.txt): Extended AI-readable summary including full published articles.`,
    `- [XML Sitemap](${baseUrl}/sitemap.xml): Multilingual hreflang sitemap.`,
    '',
    '## Legal & Compliance',
    `- [Terms of Service](${baseUrl}/legal/terms): Community participation terms, digital access waiver, and strict anti-fraud rules.`,
    `- [Refund & Chargeback Policy](${baseUrl}/legal/refund): Final-sale policy for immediate digital access and zero-tolerance chargeback protection.`,
    `- [Privacy Policy](${baseUrl}/legal/privacy): Data processing and security audit retention policies.`,
    `- [Affiliate Rules](${baseUrl}/legal/affiliate): Open creator signup, 30-day same-day-next-month payout maturity, $50 minimum threshold, strict anti-fraud clawbacks.`,
    `- [Earnings Disclaimer](${baseUrl}/legal/disclaimer): Transparent non-guarantee disclosure.`,
    '',
    '## Latest Published SEO Blog Guides',
  ];

  if (posts.length === 0) {
    lines.push(`- [Blog Index](${baseUrl}/blog): Daily Etsy digital art & SEO guides.`);
  } else {
    for (const post of posts.slice(0, 30)) {
      const titleEn = post.title_i18n?.en || post.title_i18n?.tr || post.slug;
      const excerptEn = (post.excerpt_i18n?.en || post.excerpt_i18n?.tr || '').replace(/\s+/g, ' ').trim();
      lines.push(`- [${titleEn}](${baseUrl}/blog/${post.slug}): ${excerptEn}`);
    }
  }

  return new Response(lines.join('\n'), {
    headers: {
      'Content-Type': 'text/plain; charset=utf-8',
      'Cache-Control': 'public, s-maxage=3600, stale-while-revalidate=86400',
      'X-Robots-Tag': 'all',
    },
  });
}
