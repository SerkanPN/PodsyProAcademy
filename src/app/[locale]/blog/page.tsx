import type { Metadata } from 'next';
import { setRequestLocale } from 'next-intl/server';
import { ArrowRight, BookOpen, Calendar, Clock } from 'lucide-react';
import { Link } from '@/i18n/navigation';
import { getPublishedBlogPosts } from '@/lib/blog/queries.server';
import { buildPublicMetadata, getCanonicalBaseUrl, getLocalePath } from '@/lib/seo';
import { pickI18n } from '@/lib/types';
import { getSubdomainUrl } from '@/lib/config/domains';

export const dynamic = 'force-dynamic';

const COPY: Record<
  string,
  {
    kicker: string;
    title: string;
    subtitle: string;
    readMore: string;
    minRead: string;
    all: string;
    empty: string;
    ctaTitle: string;
    ctaBody: string;
    ctaBtn: string;
  }
> = {
  tr: {
    kicker: 'Podsy Pro Günlük SEO Blog',
    title: 'Dijital Ürün, Etsy SEO & Tasarım Rehberleri',
    subtitle:
      'Mağazanızı büyütmek, doğru nişi bulmak ve telif hatası yapmadan sürdürülebilir satış üretmek için her gün güncellenen pratik yazılar.',
    readMore: 'Yazıyı Oku',
    minRead: 'dk okuma',
    all: 'Tümü',
    empty: 'Bu kategoride henüz yayınlanmış yazı bulunmuyor.',
    ctaTitle: 'Sistemli bir başlangıç yapmaya hazır mısınız?',
    ctaBody: '365 günlük rehber uygulama, 30+ ürün üretici araç ve tüm şablonlara hemen katılın.',
    ctaBtn: 'Paketleri İncele',
  },
  id: {
    kicker: 'Blog Harian SEO Podsy Pro',
    title: 'Panduan Produk Digital, SEO Etsy & Desain',
    subtitle:
      'Artikel praktis yang diperbarui setiap hari seputar riset niche, standar 300 DPI, keamanan merek dagang, dan strategi toko digital.',
    readMore: 'Baca Artikel',
    minRead: 'menit baca',
    all: 'Semua',
    empty: 'Belum ada artikel yang diterbitkan pada kategori ini.',
    ctaTitle: 'Siap membangun toko digital secara terarah?',
    ctaBody: 'Akses Aplikasi 365 Hari, 30+ pembuat produk, dan seluruh templat siap pakai.',
    ctaBtn: 'Lihat Paket',
  },
  en: {
    kicker: 'Podsy Pro Daily SEO Blog',
    title: 'Digital Products, Etsy SEO & Design Guides',
    subtitle:
      'Actionable articles published daily on niche validation, 300 DPI printable standards, trademark safety, and store workflows.',
    readMore: 'Read Article',
    minRead: 'min read',
    all: 'All',
    empty: 'No published articles in this category yet.',
    ctaTitle: 'Ready to launch your digital store systematically?',
    ctaBody: 'Unlock the 365-Day Guided App, 30+ generator tools, and complete template vault.',
    ctaBtn: 'View Plans',
  },
};

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const c = COPY[locale] || COPY.en;
  return buildPublicMetadata({
    locale,
    subPath: '/blog',
    title: `${c.title} | Podsy Pro`,
    description: c.subtitle.slice(0, 158),
    type: 'website',
  });
}

export default async function BlogIndexPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ cat?: string }>;
}) {
  const { locale } = await params;
  const sp = await searchParams;
  setRequestLocale(locale);

  const c = COPY[locale] || COPY.en;
  const { posts } = await getPublishedBlogPosts();

  const categories = Array.from(new Set(posts.map((p) => p.category).filter(Boolean)));
  const activeCat = sp.cat && categories.includes(sp.cat) ? sp.cat : 'all';
  const filtered = activeCat === 'all' ? posts : posts.filter((p) => p.category === activeCat);

  const baseUrl = getCanonicalBaseUrl();
  const blogJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Blog',
    name: `Podsy Pro Blog`,
    description: c.subtitle,
    url: `${baseUrl}${getLocalePath(locale, '/blog')}`,
    blogPost: filtered.slice(0, 20).map((post) => ({
      '@type': 'BlogPosting',
      headline: pickI18n(post.title_i18n, locale, post.slug),
      description: pickI18n(post.excerpt_i18n, locale),
      datePublished: post.published_at || post.created_at,
      author: { '@type': 'Organization', name: post.author_name || 'Podsy Pro Editorial' },
      url: `${baseUrl}${getLocalePath(locale, `/blog/${post.slug}`)}`,
    })),
  };

  return (
    <div className="bg-[#F5F5F5] text-[#212121] dark:bg-[#0E0E10] dark:text-[#F5F5F5]">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(blogJsonLd) }}
      />

      {/* Hero */}
      <section className="border-b border-neutral-200 bg-white dark:border-white/10 dark:bg-[#141417]">
        <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 sm:py-20 lg:px-8">
          <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-[0.16em] text-[#F1641E]">
            <BookOpen className="h-4 w-4" />
            <span>{c.kicker}</span>
          </div>
          <h1 className="mt-3 max-w-3xl font-display text-3xl font-extrabold tracking-tight text-[#212121] sm:text-5xl dark:text-white">
            {c.title}
          </h1>
          <p className="mt-4 max-w-2xl text-sm leading-relaxed text-neutral-600 sm:text-base dark:text-neutral-400">
            {c.subtitle}
          </p>

          {categories.length > 0 && (
            <div className="mt-8 flex flex-wrap gap-2">
              <Link
                href="/blog"
                className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold transition ${
                  activeCat === 'all'
                    ? 'bg-[#212121] text-white dark:bg-[#F1641E]'
                    : 'border border-neutral-200 bg-[#F5F5F5] text-neutral-700 hover:border-[#F1641E] dark:border-white/10 dark:bg-white/[0.06] dark:text-neutral-300'
                }`}
              >
                {c.all}
              </Link>
              {categories.map((cat) => (
                <Link
                  key={cat}
                  href={`/blog?cat=${encodeURIComponent(cat)}`}
                  className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold uppercase tracking-wide transition ${
                    activeCat === cat
                      ? 'bg-[#212121] text-white dark:bg-[#F1641E]'
                      : 'border border-neutral-200 bg-[#F5F5F5] text-neutral-700 hover:border-[#F1641E] dark:border-white/10 dark:bg-white/[0.06] dark:text-neutral-300'
                  }`}
                >
                  {cat.replace(/-/g, ' ')}
                </Link>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Posts Grid */}
      <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 sm:py-16 lg:px-8">
        {filtered.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-neutral-300 bg-white p-12 text-center text-sm text-neutral-500 dark:border-white/15 dark:bg-[#151518]">
            {c.empty}
          </div>
        ) : (
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {filtered.map((post) => {
              const title = pickI18n(post.title_i18n, locale, post.slug);
              const excerpt = pickI18n(post.excerpt_i18n, locale);
              const pubDate = new Date(post.published_at || post.created_at).toLocaleDateString(
                locale === 'tr' ? 'tr-TR' : locale === 'id' ? 'id-ID' : 'en-GB',
                { year: 'numeric', month: 'short', day: 'numeric' }
              );

              return (
                <article
                  key={post.id}
                  className="flex flex-col overflow-hidden rounded-2xl border border-neutral-200 bg-white transition hover:border-[#F1641E]/60 dark:border-white/10 dark:bg-[#151518]"
                >
                  {post.cover_image_url && /^https:\/\//i.test(post.cover_image_url) ? (
                    <img
                      src={post.cover_image_url}
                      alt={title}
                      className="h-44 w-full object-cover"
                    />
                  ) : (
                    <div className="flex h-36 items-end bg-gradient-to-br from-[#18181b] via-[#27201c] to-[#F1641E]/40 p-5">
                      <span className="rounded-md bg-black/40 px-2.5 py-1 font-mono text-[10px] font-bold uppercase tracking-wider text-orange-300 backdrop-blur">
                        {post.category.replace(/-/g, ' ')}
                      </span>
                    </div>
                  )}

                  <div className="flex flex-1 flex-col p-6">
                    <div className="flex items-center gap-3 text-[11px] font-medium text-neutral-500 dark:text-neutral-400">
                      <span className="inline-flex items-center gap-1">
                        <Calendar className="h-3.5 w-3.5" />
                        {pubDate}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <Clock className="h-3.5 w-3.5" />
                        {post.reading_minutes} {c.minRead}
                      </span>
                    </div>

                    <h2 className="mt-3 font-display text-lg font-bold leading-snug text-[#212121] dark:text-white">
                      <Link href={`/blog/${post.slug}`} className="hover:text-[#F1641E] transition">
                        {title}
                      </Link>
                    </h2>

                    <p className="mt-2.5 flex-1 text-xs leading-relaxed text-neutral-600 dark:text-neutral-400">
                      {excerpt}
                    </p>

                    <div className="mt-5 border-t border-neutral-100 pt-4 dark:border-white/10">
                      <Link
                        href={`/blog/${post.slug}`}
                        className="inline-flex items-center gap-1.5 text-xs font-bold text-[#F1641E] hover:underline"
                      >
                        {c.readMore}
                        <ArrowRight className="h-3.5 w-3.5" />
                      </Link>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}

        {/* Conversion CTA */}
        <div className="mt-14 rounded-3xl border border-[#F1641E]/30 bg-gradient-to-r from-[#18181b] to-[#2a1a12] p-8 text-white sm:flex sm:items-center sm:justify-between sm:p-10">
          <div className="max-w-xl">
            <h2 className="font-display text-2xl font-extrabold">{c.ctaTitle}</h2>
            <p className="mt-2 text-sm text-neutral-300">{c.ctaBody}</p>
          </div>
          <a
            href={getSubdomainUrl('join')}
            className="mt-6 inline-flex items-center gap-2 rounded-xl bg-[#F1641E] px-6 py-3 text-sm font-bold text-white transition hover:bg-[#D95314] sm:mt-0 whitespace-nowrap shrink-0"
          >
            {c.ctaBtn}
            <ArrowRight className="h-4 w-4" />
          </a>
        </div>
      </section>
    </div>
  );
}
