import type { Metadata } from 'next';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { createClient } from '@/lib/supabase/server';
import { getSessionProfile } from '@/lib/auth/guards';
import { isSupabaseConfigured } from '@/lib/config/domains';
import { PricingClient } from '@/components/PricingClient';
import { type Plan } from '@/lib/types';
import { buildPublicMetadata } from '@/lib/seo';
import { getVisitorGeoPricing } from '@/lib/currency.server';
import { loadPaymentChannels } from '@/lib/payments/channels.server';

export const dynamic = 'force-dynamic';

const PRICING_META: Record<string, { title: string; description: string }> = {
  en: {
    title: 'Pricing & Founder Access – 100 Seats Only',
    description:
      'Claim founder pricing for lifetime Starter access with the 365-Day Guided App, 30+ product generator apps, and 100 winning niches.',
  },
  tr: {
    title: 'Fiyatlandırma ve Kurucu Erişim – 100 Kontenjan',
    description:
      '365 günlük rehber uygulama, 30+ ürün üretici uygulama ve 100 kazanan niş ile ömür boyu Başlangıç erişimine kurucu fiyatıyla katılın.',
  },
  id: {
    title: 'Harga & Akses Pendiri – Khusus 100 Kursi',
    description:
      'Amankan harga pendiri untuk akses seumur hidup dengan Aplikasi 365 Hari, 30+ aplikasi pembuat produk, dan 100 niche terbukti.',
  },
};

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const copy = PRICING_META[locale] || PRICING_META.en;
  return buildPublicMetadata({
    locale,
    subPath: '/pricing',
    title: copy.title,
    description: copy.description,
    type: 'website',
  });
}

export default async function PricingPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations('pricing');

  let plans: Plan[] = [];
  const [session, geoPricing] = await Promise.all([
    getSessionProfile(),
    getVisitorGeoPricing(locale),
  ]);
  const channelData = session ? await loadPaymentChannels(locale) : null;
  const instructions =
    channelData?.instructions ||
    'Complete your payment and submit the confirmation form below.';

  if (isSupabaseConfigured()) {
    try {
      const supabase = await createClient();
      const { data: planRows } = await supabase
        .from('plans')
        .select('*')
        .eq('is_active', true)
        .order('sort_order', { ascending: true });
      plans = (planRows || []) as Plan[];
    } catch {
      // Keep rendering cleanly if database is temporarily unreachable
    }
  }

  return (
    <div className="bg-[#F5F5F5] text-[#212121] dark:bg-[#0E0E10] dark:text-[#F5F5F5]">
      <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8 lg:py-24">
        <div className="mx-auto mb-14 max-w-2xl text-center">
          <p className="text-xs font-bold uppercase tracking-[0.14em] text-[#F1641E]">
            {t('kicker')}
          </p>
          <h1 className="mt-3 font-display text-3xl font-extrabold tracking-tight text-balance text-[#212121] sm:text-5xl dark:text-white">
            {t('title')}
          </h1>
          <p className="mt-4 text-base leading-relaxed text-neutral-600 dark:text-neutral-400">
            {t('subtitle')}
          </p>
        </div>

        <PricingClient
          plans={plans}
          locale={locale}
          geoPricing={geoPricing}
          isLoggedIn={Boolean(session)}
          userId={session?.userId || null}
          instructions={instructions}
          paymentChannels={channelData?.structured || null}
        />
      </div>
    </div>
  );
}
