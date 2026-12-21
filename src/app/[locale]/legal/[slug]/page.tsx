import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { setRequestLocale } from 'next-intl/server';
import { ArrowLeft } from 'lucide-react';
import { Link } from '@/i18n/navigation';
import {
  getAllLegalLinks,
  getLegalDocument,
  getLegalUiLabels,
  isLegalSlug,
  LEGAL_SLUGS,
} from '@/lib/legal/content';
import { routing } from '@/i18n/routing';
import { buildPublicMetadata } from '@/lib/seo';

export function generateStaticParams() {
  return routing.locales.flatMap((locale) =>
    LEGAL_SLUGS.map((slug) => ({ locale, slug }))
  );
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>;
}): Promise<Metadata> {
  const { locale, slug } = await params;
  if (!isLegalSlug(slug)) {
    return {};
  }
  const doc = getLegalDocument(locale, slug);
  const description = doc.subtitle.length > 158
    ? `${doc.subtitle.slice(0, 155).trimEnd()}...`
    : doc.subtitle;

  return buildPublicMetadata({
    locale,
    subPath: `/legal/${slug}`,
    title: doc.title,
    description,
    type: 'article',
  });
}

export default async function LegalPage({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>;
}) {
  const { locale, slug } = await params;
  setRequestLocale(locale);

  if (!isLegalSlug(slug)) {
    notFound();
  }

  const doc = getLegalDocument(locale, slug);
  const ui = getLegalUiLabels(locale);
  const allLinks = getAllLegalLinks(locale);

  return (
    <div className="bg-[#F5F5F5] text-[#212121] dark:bg-[#0E0E10] dark:text-[#F5F5F5]">
      {/* Header Band */}
      <section className="border-b border-neutral-200 bg-white dark:border-white/10 dark:bg-[#141417]">
        <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 sm:py-16 lg:px-8">
          <Link
            href="/"
            className="inline-flex items-center gap-2 rounded-lg border border-neutral-200 bg-[#F5F5F5] px-3 py-1.5 text-xs font-semibold text-[#212121] transition hover:border-[#212121] dark:border-white/10 dark:bg-white/[0.06] dark:text-neutral-200 dark:hover:border-white/30 dark:hover:text-white"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            {ui.backToHome}
          </Link>

          <h1 className="mt-6 font-display text-3xl font-extrabold tracking-tight text-[#212121] sm:text-4xl dark:text-white">
            {doc.title}
          </h1>
          <p className="mt-3 max-w-2xl text-sm leading-relaxed text-neutral-600 sm:text-base dark:text-neutral-400">
            {doc.subtitle}
          </p>

          <dl className="mt-8 grid gap-4 border-t border-neutral-200 pt-6 text-xs sm:grid-cols-3 dark:border-white/10">
            <div>
              <dt className="font-mono text-[11px] uppercase tracking-wider text-neutral-400">
                {ui.effectiveLabel}
              </dt>
              <dd className="mt-1 font-mono font-semibold text-[#212121] tabular-nums dark:text-white">
                {doc.effectiveDate}
              </dd>
            </div>
            <div>
              <dt className="font-mono text-[11px] uppercase tracking-wider text-neutral-400">
                {ui.entityLabel}
              </dt>
              <dd className="mt-1 font-semibold text-[#212121] dark:text-white">{ui.entityValue}</dd>
            </div>
            <div>
              <dt className="font-mono text-[11px] uppercase tracking-wider text-neutral-400">
                {ui.contactLabel}
              </dt>
              <dd className="mt-1">
                <a
                  href="mailto:support@podsy.pro"
                  className="font-semibold text-[#F1641E] underline underline-offset-4 transition-colors hover:text-[#212121] dark:hover:text-white"
                >
                  support@podsy.pro
                </a>
              </dd>
            </div>
          </dl>
        </div>
      </section>

      {/* Main Content + Policy Sidebar */}
      <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 sm:py-16 lg:px-8">
        <div className="grid gap-8 lg:grid-cols-12">
          <article className="lg:col-span-8">
            <div className="rounded-2xl border border-neutral-200 bg-white p-6 shadow-sm sm:p-10 dark:border-white/10 dark:bg-[#151518] dark:shadow-none">
              <div className="divide-y divide-neutral-200 dark:divide-white/10">
                {doc.sections.map((section) => (
                  <section
                    key={section.heading}
                    className="py-7 first:pt-0 last:pb-0"
                  >
                    <h2 className="font-display text-lg font-bold tracking-tight text-[#212121] dark:text-white">
                      {section.heading}
                    </h2>
                    <div className="mt-3 space-y-3 text-sm leading-relaxed text-neutral-700 dark:text-neutral-300">
                      {section.paragraphs.map((paragraph, index) => (
                        <p key={index}>{paragraph}</p>
                      ))}
                    </div>
                    {section.bullets && section.bullets.length > 0 && (
                      <ul className="mt-4 space-y-2.5 pt-2 text-sm leading-relaxed text-neutral-700 dark:text-neutral-300">
                        {section.bullets.map((bullet, index) => (
                          <li key={index} className="flex items-start gap-3">
                            <span
                              aria-hidden="true"
                              className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[#F1641E]"
                            />
                            <span>{bullet}</span>
                          </li>
                        ))}
                      </ul>
                    )}
                  </section>
                ))}
              </div>
            </div>
          </article>

          <aside className="lg:col-span-4">
            <nav
              aria-label={ui.otherPolicies}
              className="rounded-2xl border border-neutral-200 bg-white p-6 shadow-sm lg:sticky lg:top-24 dark:border-white/10 dark:bg-[#151518] dark:shadow-none"
            >
              <h2 className="font-mono text-[11px] font-semibold uppercase tracking-wider text-neutral-400">
                {ui.otherPolicies}
              </h2>
              <ul className="mt-4 space-y-1">
                {allLinks.map((item) => {
                  const isActive = item.slug === slug;
                  return (
                    <li key={item.slug}>
                      <Link
                        href={`/legal/${item.slug}`}
                        className={`block rounded-xl px-3.5 py-2.5 text-sm transition-colors ${
                          isActive
                            ? 'bg-[#FFF1EB] font-semibold text-[#C94B0F] dark:bg-[#F1641E]/15 dark:text-[#FF9B6B]'
                            : 'text-neutral-600 hover:bg-[#F5F5F5] hover:text-[#212121] dark:text-neutral-400 dark:hover:bg-white/[0.06] dark:hover:text-white'
                        }`}
                      >
                        {item.title}
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </nav>
          </aside>
        </div>
      </section>
    </div>
  );
}
