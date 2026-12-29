import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { setRequestLocale } from 'next-intl/server';
import { ArrowLeft, ArrowRight, Calendar, Clock, Tag, User } from 'lucide-react';
import { Link } from '@/i18n/navigation';
import {
  getPublishedBlogPostBySlug,
  getPublishedBlogPosts,
} from '@/lib/blog/queries.server';
import { buildPublicMetadata, getCanonicalBaseUrl, getLocalePath } from '@/lib/seo';
import { SafeArticleBody } from '@/components/SafeArticleBody';
import { pickI18n } from '@/lib/types';
import { getSubdomainUrl } from '@/lib/config/domains';

export const dynamic = 'force-dynamic';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>;
}): Promise<Metadata> {
  const { locale, slug } = await params;
  const post = await getPublishedBlogPostBySlug(slug);
  if (!post) return {};

  const title =
    pickI18n(post.meta_title_i18n, locale) ||
    `${pickI18n(post.title_i18n, locale, post.slug)} | Podsy Pro`;
  const description = (
    pickI18n(post.meta_desc_i18n, locale) ||
    pickI18n(post.excerpt_i18n, locale)
  ).slice(0, 158);

  return buildPublicMetadata({
    locale,
    subPath: `/blog/${post.slug}`,
    title,
    description,
    type: 'article',
  });
}

export default async function BlogArticlePage({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>;
}) {
  const { locale, slug } = await params;
  setRequestLocale(locale);

  const post = await getPublishedBlogPostBySlug(slug);
  if (!post) {
    notFound();
  }

  const { posts: allPosts } = await getPublishedBlogPosts();
  const related = allPosts.filter((p) => p.slug !== post.slug).slice(0, 3);

  const title = pickI18n(post.title_i18n, locale, post.slug);
  const excerpt = pickI18n(post.excerpt_i18n, locale);
  const body = pickI18n(post.content_i18n, locale);
  const pubIso = post.published_at || post.created_at;
  const pubDate = new Date(pubIso).toLocaleDateString(
    locale === 'tr' ? 'tr-TR' : locale === 'id' ? 'id-ID' : 'en-GB',
    { year: 'numeric', month: 'long', day: 'numeric' }
  );

  const baseUrl = getCanonicalBaseUrl();
  const articleUrl = `${baseUrl}${getLocalePath(locale, `/blog/${post.slug}`)}`;

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'BlogPosting',
    headline: title,
    description: excerpt,
    datePublished: pubIso,
    dateModified: post.updated_at || pubIso,
    author: { '@type': 'Organization', name: post.author_name || 'Podsy Pro Editorial' },
    publisher: {
      '@type': 'Organization',
      name: 'Podsy Pro Digital Art Academy',
      url: baseUrl,
    },
    mainEntityOfPage: articleUrl,
    keywords: (post.tags || []).join(', '),
    ...(post.cover_image_url && /^https:\/\//i.test(post.cover_image_url)
      ? { image: [post.cover_image_url] }
      : {}),
  };

  const c =
    locale === 'tr'
      ? {
          back: 'Tüm Blog Yazıları',
          minRead: 'dk okuma',
          related: 'İlgili Rehberler',
          ctaTitle: 'Öğrendiklerinizi hemen uygulayın',
          ctaDesc: '365 günlük rehber uygulama ve 30+ üretici araçla dijital mağazanızı kurun.',
          ctaBtn: 'Hemen Başla',
        }
      : locale === 'id'
        ? {
            back: 'Semua Artikel Blog',
            minRead: 'menit baca',
            related: 'Artikel Terkait',
            ctaTitle: 'Terapkan strategi ini sekarang',
            ctaDesc: 'Mulai toko digital Anda dengan Aplikasi 365 Hari & 30+ alat pembuat produk.',
            ctaBtn: 'Mulai Sekarang',
          }
        : {
            back: 'All Blog Articles',
            minRead: 'min read',
            related: 'Related Guides',
            ctaTitle: 'Put this strategy into action',
            ctaDesc: 'Launch your digital store with the 365-Day App & 30+ generator tools.',
            ctaBtn: 'Get Started',
          };

  return (
    <div className="bg-[#F5F5F5] text-[#212121] dark:bg-[#0E0E10] dark:text-[#F5F5F5]">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />

      <article className="mx-auto max-w-4xl px-4 py-12 sm:px-6 sm:py-16">
        <Link
          href="/blog"
          className="inline-flex items-center gap-2 rounded-lg border border-neutral-200 bg-white px-3 py-1.5 text-xs font-semibold text-[#212121] transition hover:border-[#F1641E] dark:border-white/10 dark:bg-[#151518] dark:text-neutral-200"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          {c.back}
        </Link>

        <header className="mt-7">
          <span className="inline-block rounded-md bg-[#FFF1EB] px-2.5 py-1 font-mono text-[11px] font-bold uppercase tracking-wider text-[#C94B0F] dark:bg-[#F1641E]/15 dark:text-orange-300">
            {post.category.replace(/-/g, ' ')}
          </span>
          <h1 className="mt-4 font-display text-3xl font-extrabold leading-tight tracking-tight text-[#212121] sm:text-4xl dark:text-white">
            {title}
          </h1>
          <p className="mt-4 text-base leading-relaxed text-neutral-600 dark:text-neutral-400">
            {excerpt}
          </p>

          <div className="mt-6 flex flex-wrap items-center gap-4 border-y border-neutral-200 py-3.5 text-xs text-neutral-500 dark:border-white/10 dark:text-neutral-400">
            <span className="inline-flex items-center gap-1.5 font-semibold text-[#212121] dark:text-neutral-200">
              <User className="h-3.5 w-3.5 text-[#F1641E]" />
              {post.author_name || 'Podsy Pro Editorial'}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Calendar className="h-3.5 w-3.5" />
              {pubDate}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Clock className="h-3.5 w-3.5" />
              {post.reading_minutes} {c.minRead}
            </span>
          </div>
        </header>

        {post.cover_image_url && /^https:\/\//i.test(post.cover_image_url) && (
          <img
            src={post.cover_image_url}
            alt={title}
            className="mt-8 w-full rounded-2xl border border-neutral-200 object-cover max-h-[420px] dark:border-white/10"
          />
        )}

        <div className="mt-8 rounded-2xl border border-neutral-200 bg-white p-6 sm:p-10 dark:border-white/10 dark:bg-[#151518]">
          <SafeArticleBody content={body} />

          {post.tags && post.tags.length > 0 && (
            <div className="mt-8 flex flex-wrap items-center gap-2 border-t border-neutral-200 pt-5 dark:border-white/10">
              <Tag className="h-3.5 w-3.5 text-neutral-400" />
              {post.tags.map((tag) => (
                <span
                  key={tag}
                  className="rounded-md bg-neutral-100 px-2.5 py-1 text-[11px] font-medium text-neutral-600 dark:bg-white/[0.06] dark:text-neutral-300"
                >
                  #{tag}
                </span>
              ))}
            </div>
          )}
        </div>

        {/* Inline CTA */}
        <div className="mt-10 rounded-2xl border border-[#F1641E]/30 bg-gradient-to-r from-[#18181b] to-[#2a1a12] p-6 text-white sm:flex sm:items-center sm:justify-between sm:p-8">
          <div>
            <h2 className="font-display text-xl font-extrabold">{c.ctaTitle}</h2>
            <p className="mt-1 text-xs text-neutral-300">{c.ctaDesc}</p>
          </div>
          <a
            href={getSubdomainUrl('join')}
            className="mt-4 inline-flex items-center gap-2 rounded-xl bg-[#F1641E] px-5 py-2.5 text-xs font-bold text-white transition hover:bg-[#D95314] sm:mt-0 whitespace-nowrap shrink-0"
          >
            {c.ctaBtn}
            <ArrowRight className="h-3.5 w-3.5" />
          </a>
        </div>

        {related.length > 0 && (
          <section className="mt-12">
            <h2 className="font-display text-xl font-extrabold text-[#212121] dark:text-white">
              {c.related}
            </h2>
            <div className="mt-4 grid gap-4 sm:grid-cols-3">
              {related.map((item) => (
                <Link
                  key={item.id}
                  href={`/blog/${item.slug}`}
                  className="rounded-xl border border-neutral-200 bg-white p-4 transition hover:border-[#F1641E] dark:border-white/10 dark:bg-[#151518]"
                >
                  <p className="font-mono text-[10px] font-bold uppercase text-[#F1641E]">
                    {item.category.replace(/-/g, ' ')}
                  </p>
                  <p className="mt-1.5 text-sm font-bold leading-snug text-[#212121] dark:text-white">
                    {pickI18n(item.title_i18n, locale, item.slug)}
                  </p>
                </Link>
              ))}
            </div>
          </section>
        )}
      </article>
    </div>
  );
}
