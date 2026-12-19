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

  return (
    <NextIntlClientProvider messages={messages}>
      <div className="flex min-h-screen flex-col">
        <MarketingHeader />
        <main className="flex-1">{children}</main>
        <footer className="border-t border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
          <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 px-4 py-8 text-xs text-slate-500 dark:text-slate-400 sm:flex-row sm:px-6">
            <p>{tFooter('rights')}</p>
            <div className="flex flex-wrap items-center gap-4">
              <Link href="/legal/privacy" className="hover:text-indigo-600">{tLegal('privacy')}</Link>
              <Link href="/legal/terms" className="hover:text-indigo-600">{tLegal('terms')}</Link>
              <Link href="/legal/refund" className="hover:text-indigo-600">{tLegal('refund')}</Link>
              <Link href="/legal/affiliate" className="hover:text-indigo-600">{tLegal('affiliate')}</Link>
              <Link href="/legal/contact" className="hover:text-indigo-600">{tLegal('contact')}</Link>
            </div>
          </div>
        </footer>
      </div>
    </NextIntlClientProvider>
  );
}
