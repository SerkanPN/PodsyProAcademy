import { NextIntlClientProvider, hasLocale } from 'next-intl';
import { getMessages, getTranslations, setRequestLocale } from 'next-intl/server';
import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import { Layers } from 'lucide-react';
import { routing } from '@/i18n/routing';
import { Link } from '@/i18n/navigation';
import { MarketingHeader } from '@/components/MarketingHeader';
import { SiteAnnouncementBanner } from '@/components/SiteAnnouncementBanner';
import { LocaleFrameShell } from '@/components/LocaleFrameShell';
import { getSubdomainUrl, ROOT_DOMAIN } from '@/lib/config/domains';
import { buildPublicMetadata, getCanonicalBaseUrl } from '@/lib/seo';

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }));
}

const LOCALE_META: Record<string, { title: string; description: string }> = {
  en: {
    title: 'Podsy Pro – Etsy Seller Operations, Personalization Studios & Free Training',
    description:
      'A focused workspace for independent Etsy sellers featuring the 365-Day Seller App, buyer personalization design studios, upcoming Print-on-Demand fulfillment, and complimentary training.',
  },
  tr: {
    title: 'Podsy Pro – Etsy Satıcı Uygulaması, Kişiselleştirme Araçları ve Ücretsiz Eğitim',
    description:
      'Bağımsız Etsy satıcıları için 365 Gün Satıcı Uygulaması, kişiselleştirme tasarım stüdyoları, yakında açılacak Print-on-Demand baskı hizmeti ve ücretsiz eğitim & danışmanlık.',
  },
  id: {
    title: 'Podsy Pro – Aplikasi Operasional Penjual Etsy, Studio Personalisasi & Edukasi Gratis',
    description:
      'Ruang kerja praktis untuk penjual Etsy: Aplikasi 365 Hari, 28+ studio personalisasi pembeli, layanan Print-on-Demand segera hadir, serta edukasi & konsultasi gratis.',
  },
};

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const copy = LOCALE_META[locale] || LOCALE_META.en;
  return buildPublicMetadata({
    locale,
    subPath: '',
    title: copy.title,
    description: copy.description,
    type: 'website',
  });
}

export default async function LocaleLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) {
    notFound();
  }
  setRequestLocale(locale);

  const messages = await getMessages();
  const tLegal = await getTranslations('legal');
  const tFooter = await getTranslations('footer');
  const tNav = await getTranslations('nav');
  const tBrand = await getTranslations('brand');
  const baseUrl = getCanonicalBaseUrl();

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Organization',
    name: 'Podsy Pro Digital Art Academy',
    legalName: 'Digital Art House LTD',
    url: baseUrl,
    email: 'support@podsy.pro',
    sameAs: [`https://${ROOT_DOMAIN}`],
  };

  return (
    <NextIntlClientProvider messages={messages}>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <LocaleFrameShell
        banner={<SiteAnnouncementBanner locale={locale} />}
        header={<MarketingHeader />}
        footer={
          <footer className="border-t border-neutral-800 bg-[#212121] text-neutral-300 dark:border-white/10 dark:bg-[#111114]">
          <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
            <div className="grid gap-10 md:grid-cols-12">
              {/* Brand & Legal Entity */}
              <div className="md:col-span-5">
                <div className="inline-flex items-center gap-2.5">
                  <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#F1641E] text-white">
                    <Layers className="h-4 w-4" strokeWidth={2.25} />
                  </span>
                  <span className="font-display text-lg font-bold tracking-tight text-white">
                    Podsy <span className="text-[#F1641E]">Pro</span>
                  </span>
                </div>
                <p className="mt-2.5 text-xs font-medium text-neutral-400">
                  {tBrand('division')}
                </p>
                <p className="mt-4 max-w-md text-sm leading-relaxed text-neutral-400">
                  {tFooter('description')}
                </p>
                <div className="mt-6 space-y-1.5 text-xs text-neutral-400">
                  <p>
                    <span className="text-neutral-200 font-medium">{tFooter('supportLabel')}:</span>{' '}
                    <a
                      href="mailto:support@podsy.pro"
                      className="text-white underline decoration-[#F1641E] underline-offset-4 transition-colors hover:text-[#F1641E]"
                    >
                      support@podsy.pro
                    </a>
                  </p>
                  <p>
                    <span className="text-neutral-200 font-medium">{tFooter('hoursLabel')}:</span>{' '}
                    {tFooter('hoursValue')}
                  </p>
                </div>
              </div>

              {/* Access Links (Strictly Pricing & Login + Contact) */}
              <div className="md:col-span-2">
                <h2 className="font-display text-xs font-semibold uppercase tracking-wider text-white">
                  {tFooter('colProgram')}
                </h2>
                <ul className="mt-4 space-y-2.5 text-xs text-neutral-400">
                  <li>
                    <a href={getSubdomainUrl('join')} className="transition-colors hover:text-white">
                      {tNav('pricing')}
                    </a>
                  </li>
                  <li>
                    <Link href="/blog" className="transition-colors hover:text-white">
                      Blog
                    </Link>
                  </li>
                  <li>
                    <Link href="/login" className="transition-colors hover:text-white">
                      {tNav('login')}
                    </Link>
                  </li>
                  <li>
                    <Link href="/legal/contact" className="transition-colors hover:text-white">
                      {tLegal('contact')}
                    </Link>
                  </li>
                </ul>
              </div>

              {/* Policies & Legal */}
              <div className="md:col-span-2">
                <h2 className="font-display text-xs font-semibold uppercase tracking-wider text-white">
                  {tFooter('colLegal')}
                </h2>
                <ul className="mt-4 space-y-2.5 text-xs text-neutral-400">
                  <li>
                    <Link href="/legal/terms" className="transition-colors hover:text-white">
                      {tLegal('terms')}
                    </Link>
                  </li>
                  <li>
                    <Link href="/legal/privacy" className="transition-colors hover:text-white">
                      {tLegal('privacy')}
                    </Link>
                  </li>
                  <li>
                    <Link href="/legal/refund" className="transition-colors hover:text-white">
                      {tLegal('refund')}
                    </Link>
                  </li>
                  <li>
                    <Link href="/legal/cookies" className="transition-colors hover:text-white">
                      {tLegal('cookies')}
                    </Link>
                  </li>
                  <li>
                    <Link href="/legal/delivery" className="transition-colors hover:text-white">
                      {tLegal('delivery')}
                    </Link>
                  </li>
                </ul>
              </div>

              {/* Compliance Disclosures */}
              <div className="md:col-span-3">
                <h2 className="font-display text-xs font-semibold uppercase tracking-wider text-white">
                  {tFooter('colCompliance')}
                </h2>
                <ul className="mt-4 space-y-2.5 text-xs text-neutral-400">
                  <li>
                    <Link href="/legal/acceptable-use" className="transition-colors hover:text-white">
                      {tLegal('acceptableUse')}
                    </Link>
                  </li>
                  <li>
                    <Link href="/legal/disclaimer" className="transition-colors hover:text-white">
                      {tLegal('disclaimer')}
                    </Link>
                  </li>
                  <li>
                    <Link href="/legal/ai-disclosure" className="transition-colors hover:text-white">
                      {tLegal('aiDisclosure')}
                    </Link>
                  </li>
                  <li>
                    <Link href="/legal/affiliate" className="transition-colors hover:text-white">
                      {tLegal('affiliate')}
                    </Link>
                  </li>
                </ul>
              </div>
            </div>

            {/* Mandatory Payment Processor & Independence Disclaimers */}
            <div className="mt-12 space-y-2.5 border-t border-neutral-800 pt-8 text-[11px] leading-relaxed text-neutral-400">
              <p>{tFooter('entityNotice')}</p>
              <p>{tFooter('certificateNotice')}</p>
              <div className="flex flex-col justify-between gap-3 pt-4 text-xs text-neutral-400 sm:flex-row sm:items-center">
                <p>{tFooter('rights')}</p>
                <p className="inline-flex items-center gap-2 rounded-md border border-neutral-700 bg-neutral-900/60 px-3 py-1 font-mono text-[11px] text-neutral-200">
                  <span className="h-1.5 w-1.5 rounded-full bg-[#F1641E]" aria-hidden="true" />
                  {tFooter('accepted')}
                </p>
              </div>
            </div>
          </div>
          </footer>
        }
      >
        {children}
      </LocaleFrameShell>
    </NextIntlClientProvider>
  );
}
