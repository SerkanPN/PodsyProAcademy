import type { Metadata } from 'next';
import { setRequestLocale } from 'next-intl/server';
import { ExtensionCockpitClient } from '@/components/extension-app/ExtensionCockpitClient';
import type { ExtensionLocale } from '@/components/extension-app/types';

export const metadata: Metadata = {
  title: 'Podsy Pro — Etsy Side Panel Cockpit',
  robots: { index: false, follow: false },
};

export default async function ExtensionAppPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const safeLocale: ExtensionLocale =
    locale === 'tr' || locale === 'id' ? locale : 'en';

  return <ExtensionCockpitClient initialLocale={safeLocale} />;
}
