import type { Metadata } from 'next';
import { setRequestLocale } from 'next-intl/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { getSubdomainUrl } from '@/lib/config/domains';
import { getVisitorGeoPricing } from '@/lib/currency.server';
import { buildPublicMetadata } from '@/lib/seo';
import { PublicAffiliateHubClient } from '@/components/affiliate/PublicAffiliateHubClient';

export const dynamic = 'force-dynamic';

const PAGE_META: Record<'en' | 'tr' | 'id', { title: string; description: string }> = {
  en: {
    title: 'Open Affiliate Program & Creator Kit | Podsy Pro — Digital Art House',
    description:
      'Create your free Podsy Pro affiliate profile without paid enrollment. Earn commissions with a 30-day same-day-next-month payout cycle and access creator info cards.',
  },
  tr: {
    title: 'Açık Affiliate Programı ve İçerik Üretici Kiti | Podsy Pro — Digital Art House',
    description:
      'Ücretli öğrenci kaydı olmadan ücretsiz affiliate profili oluşturun. 30 gün vade (gelecek ayın aynı günü ödeme) ile komisyon kazanın ve hazır içerik kitini kullanın.',
  },
  id: {
    title: 'Program Afiliasi Terbuka & Kit Kreator | Podsy Pro — Digital Art House',
    description:
      'Buat profil afiliasi gratis tanpa wajib daftar kelas berbayar. Siklus pencairan komisi 30 hari (tanggal sama bulan berikutnya) beserta kartu info sistem & skrip konten.',
  },
};

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const key: 'en' | 'tr' | 'id' = locale === 'tr' || locale === 'id' ? locale : 'en';
  const copy = PAGE_META[key];
  return buildPublicMetadata({
    locale: key,
    subPath: '/affiliate',
    title: copy.title,
    description: copy.description,
    type: 'website',
  });
}

export default async function AffiliatePublicPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  const safeLocale: 'en' | 'tr' | 'id' = locale === 'tr' || locale === 'id' ? locale : 'en';
  setRequestLocale(safeLocale);

  let defaultCommissionPercent = 20;
  try {
    const admin = createAdminClient();
    const { data } = await admin
      .from('site_settings')
      .select('value')
      .eq('key', 'affiliate_settings')
      .maybeSingle();
    const configured = Number(
      (data?.value as { default_commission_percent?: number } | null)
        ?.default_commission_percent
    );
    if (Number.isFinite(configured) && configured > 0 && configured <= 80) {
      defaultCommissionPercent = configured;
    }
  } catch {
    // Fallback to default 20%
  }

  let initialCurrency: 'IDR' | 'USD' = safeLocale === 'en' ? 'USD' : 'IDR';
  try {
    const geoPricing = await getVisitorGeoPricing(safeLocale);
    if (geoPricing.currency === 'IDR') {
      initialCurrency = 'IDR';
    }
  } catch {
    // Keep locale fallback
  }

  return (
    <PublicAffiliateHubClient
      locale={safeLocale}
      defaultCommissionPercent={defaultCommissionPercent}
      partnersUrl={getSubdomainUrl('partners', '/')}
      initialCurrency={initialCurrency}
    />
  );
}
