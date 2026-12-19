import { NextIntlClientProvider, hasLocale } from 'next-intl';
import { getMessages, getTranslations, setRequestLocale } from 'next-intl/server';
import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import { routing } from '@/i18n/routing';
import { Link } from '@/i18n/navigation';
import { MarketingHeader } from '@/components/MarketingHeader';
import { ROOT_DOMAIN } from '@/lib/config/domains';

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  return {
    title: 'Podsy Pro Digital Art Academy',
    alternates: {
      canonical:
        locale === 'en'
          ? `https://${ROOT_DOMAIN}/`
          : `https://${ROOT_DOMAIN}/${locale}`,
      languages: {
        en: `https://${ROOT_DOMAIN}/`,
        tr: `https://${ROOT_DOMAIN}/tr`,
        id: `https://${ROOT_DOMAIN}/id`,
      },
    },
  };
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

  return (
    <NextIntlClientProvider messages={messages}>
      <div className="flex min-h-screen flex-col">
        <MarketingHeader />
        <main className="flex-1">{children}</main>

        <footer className="border-t border-stone-800 bg-[#0D0D0F] text-stone-300">
          <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
            <div className="grid gap-10 md:grid-cols-12">
              {/* Brand & Legal Entity */}
              <div className="md:col-span-5">
                <p className="font-display text-lg font-bold tracking-tight text-stone-50">
                  {tBrand('name')}
                </p>
                <p className="mt-1 text-xs font-medium text-amber-400">
                  {tBrand('division')}
                </p>
                <p className="mt-4 max-w-md text-sm leading-relaxed text-stone-400">
                  {tFooter('description')}
                </p>
                <div className="mt-6 space-y-1.5 text-xs text-stone-400">
                  <p>
                    <span className="text-stone-300">{tFooter('supportLabel')}:</span>{' '}
                    <a
                      href="mailto:serkan@podsy.pro"
                      className="text-stone-100 underline underline-offset-4 transition-colors hover:text-amber-400"
                    >
                      serkan@podsy.pro
                    </a>
                  </p>
                  <p>
                    <span className="text-stone-300">{tFooter('hoursLabel')}:</span>{' '}
                    {tFooter('hoursValue')}
                  </p>
                </div>
              </div>

              {/* Access Links (Strictly Login & Pricing only) */}
              <div className="md:col-span-2">
                <h2 className="font-display text-xs font-semibold tracking-[0.08em] text-stone-100">
                  {tFooter('colProgram')}
                </h2>
                <ul className="mt-4 space-y-2.5 text-xs text-stone-400">
                  <li>
                    <Link href="/pricing" className="transition-colors hover:text-stone-50">
                      {tNav('pricing')}
                    </Link>
                  </li>
                  <li>
                    <Link href="/login" className="transition-colors hover:text-stone-50">
                      {tNav('login')}
                    </Link>
                  </li>
                  <li>
                    <Link href="/legal/contact" className="transition-colors hover:text-stone-50">
                      {tLegal('contact')}
                    </Link>
                  </li>
                </ul>
              </div>

              {/* Policies & Legal */}
              <div className="md:col-span-2">
                <h2 className="font-display text-xs font-semibold tracking-[0.08em] text-stone-100">
                  {tFooter('colLegal')}
                </h2>
                <ul className="mt-4 space-y-2.5 text-xs text-stone-400">
                  <li>
                    <Link href="/legal/terms" className="transition-colors hover:text-stone-50">
                      {tLegal('terms')}
                    </Link>
                  </li>
                  <li>
                    <Link href="/legal/privacy" className="transition-colors hover:text-stone-50">
                      {tLegal('privacy')}
                    </Link>
                  </li>
                  <li>
                    <Link href="/legal/refund" className="transition-colors hover:text-stone-50">
                      {tLegal('refund')}
                    </Link>
                  </li>
                  <li>
                    <Link href="/legal/cookies" className="transition-colors hover:text-stone-50">
                      {tLegal('cookies')}
                    </Link>
                  </li>
                  <li>
                    <Link href="/legal/delivery" className="transition-colors hover:text-stone-50">
                      {tLegal('delivery')}
                    </Link>
                  </li>
                </ul>
              </div>

              {/* Compliance Disclosures */}
              <div className="md:col-span-3">
                <h2 className="font-display text-xs font-semibold tracking-[0.08em] text-stone-100">
                  {tFooter('colCompliance')}
                </h2>
                <ul className="mt-4 space-y-2.5 text-xs text-stone-400">
                  <li>
                    <Link href="/legal/acceptable-use" className="transition-colors hover:text-stone-50">
                      {tLegal('acceptableUse')}
                    </Link>
                  </li>
                  <li>
                    <Link href="/legal/disclaimer" className="transition-colors hover:text-stone-50">
                      {tLegal('disclaimer')}
                    </Link>
                  </li>
                  <li>
                    <Link href="/legal/ai-disclosure" className="transition-colors hover:text-stone-50">
                      {tLegal('aiDisclosure')}
                    </Link>
                  </li>
                  <li>
                    <Link href="/legal/affiliate" className="transition-colors hover:text-stone-50">
                      {tLegal('affiliate')}
                    </Link>
                  </li>
                </ul>
              </div>
            </div>

            {/* Mandatory Payment Processor & Independence Disclaimers */}
            <div className="mt-12 space-y-3 border-t border-stone-800 pt-8 text-[11px] leading-relaxed text-stone-500">
              <p>{tFooter('entityNotice')}</p>
              <p>{tFooter('certificateNotice')}</p>
              <div className="flex flex-col justify-between gap-3 pt-4 text-xs text-stone-400 sm:flex-row sm:items-center">
                <p>{tFooter('rights')}</p>
                <p className="font-mono text-[11px] text-stone-400">{tFooter('accepted')}</p>
              </div>
            </div>
          </div>
        </footer>
      </div>
    </NextIntlClientProvider>
  );
}
