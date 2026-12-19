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

export function generateStaticParams() {
  return routing.locales.flatMap((locale) =>
    LEGAL_SLUGS.map((slug) => ({ locale, slug }))
  );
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
    <div className="bg-[#F7F6F2] text-stone-900">
      {/* Header Band */}
      <section className="border-b border-stone-200 bg-white">
        <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 sm:py-16">
          <Link
            href="/"
            className="inline-flex items-center gap-2 text-xs font-medium text-stone-500 transition-colors hover:text-stone-900"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            {ui.backToHome}
          </Link>

          <h1 className="mt-6 font-display text-3xl font-bold tracking-tight text-stone-950 sm:text-4xl">
            {doc.title}
          </h1>
          <p className="mt-3 max-w-2xl text-sm leading-relaxed text-stone-600 sm:text-base">
            {doc.subtitle}
          </p>

          <dl className="mt-8 grid gap-4 border-t border-stone-200 pt-6 text-xs sm:grid-cols-3">
            <div>
              <dt className="font-mono text-[11px] uppercase tracking-wider text-stone-400">
                {ui.effectiveLabel}
              </dt>
              <dd className="mt-1 font-mono font-medium text-stone-900 tabular-nums">
                {doc.effectiveDate}
              </dd>
            </div>
            <div>
              <dt className="font-mono text-[11px] uppercase tracking-wider text-stone-400">
                {ui.entityLabel}
              </dt>
              <dd className="mt-1 font-medium text-stone-900">{ui.entityValue}</dd>
            </div>
            <div>
              <dt className="font-mono text-[11px] uppercase tracking-wider text-stone-400">
                {ui.contactLabel}
              </dt>
              <dd className="mt-1">
                <a
                  href="mailto:serkan@podsy.pro"
                  className="font-medium text-amber-800 underline underline-offset-4 transition-colors hover:text-stone-950"
                >
                  serkan@podsy.pro
                </a>
              </dd>
            </div>
          </dl>
        </div>
      </section>

      {/* Main Content + Policy Sidebar */}
      <section className="mx-auto max-w-6xl px-4 py-12 sm:px-6 sm:py-16">
        <div className="grid gap-12 lg:grid-cols-12">
          <article className="space-y-8 lg:col-span-8">
            <div className="border border-stone-200 bg-white p-6 sm:p-10">
              <div className="divide-y divide-stone-200">
                {doc.sections.map((section) => (
                  <section
                    key={section.heading}
                    className="py-7 first:pt-0 last:pb-0"
                  >
                    <h2 className="font-display text-lg font-semibold tracking-tight text-stone-950">
                      {section.heading}
                    </h2>
                    <div className="mt-3 space-y-3 text-sm leading-relaxed text-stone-700">
                      {section.paragraphs.map((paragraph, index) => (
                        <p key={index}>{paragraph}</p>
                      ))}
                    </div>
                    {section.bullets && section.bullets.length > 0 && (
                      <ul className="mt-4 space-y-2 border-t border-stone-100 pt-4 text-sm leading-relaxed text-stone-700">
                        {section.bullets.map((bullet, index) => (
                          <li key={index} className="flex items-start gap-3">
                            <span
                              aria-hidden="true"
                              className="mt-2 h-1.5 w-1.5 shrink-0 bg-amber-700"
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
              className="border border-stone-200 bg-white p-6 lg:sticky lg:top-24"
            >
              <h2 className="font-mono text-[11px] uppercase tracking-wider text-stone-500">
                {ui.otherPolicies}
              </h2>
              <ul className="mt-4 divide-y divide-stone-100">
                {allLinks.map((item) => {
                  const isActive = item.slug === slug;
                  return (
                    <li key={item.slug}>
                      <Link
                        href={`/legal/${item.slug}`}
                        className={`block py-2.5 text-sm transition-colors ${
                          isActive
                            ? 'font-semibold text-amber-800'
                            : 'text-stone-600 hover:text-stone-950'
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
