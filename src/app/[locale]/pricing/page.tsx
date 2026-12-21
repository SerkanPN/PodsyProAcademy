import type { Metadata } from 'next';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { createClient } from '@/lib/supabase/server';
import { getSessionProfile } from '@/lib/auth/guards';
import { isSupabaseConfigured } from '@/lib/config/domains';
import { PricingClient } from '@/components/PricingClient';
import { pickI18n, type Plan } from '@/lib/types';
import { buildPublicMetadata } from '@/lib/seo';
import { getVisitorGeoPricing } from '@/lib/currency.server';

export const dynamic = 'force-dynamic';

const PRICING_META: Record<string, { title: string; description: string }> = {
  en: {
    title: 'Pricing & Founder Access – 100 Seats Only',
    description:
      'Claim founder pricing for lifetime Starter access with the 365-Day Guided App, 10 product generator apps, and 100 winning niches.',
  },
  tr: {
    title: 'Fiyatlandırma ve Kurucu Erişim – 100 Kontenjan',
    description:
      '365 günlük rehber uygulama, 10 ürün üretici uygulama ve 100 kazanan niş ile ömür boyu Başlangıç erişimine kurucu fiyatıyla katılın.',
  },
  id: {
    title: 'Harga & Akses Pendiri – Khusus 100 Kursi',
    description:
      'Amankan harga pendiri untuk akses seumur hidup dengan Aplikasi 365 Hari, 10 aplikasi pembuat produk, dan 100 niche terbukti.',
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
  let instructions =
    'Complete your payment and submit the confirmation form below.';
  let channelsText = '';
  const [session, geoPricing] = await Promise.all([
    getSessionProfile(),
    getVisitorGeoPricing(locale),
  ]);

  if (isSupabaseConfigured()) {
    try {
      const supabase = await createClient();
      const [{ data: planRows }, { data: settings }] = await Promise.all([
        supabase
          .from('plans')
          .select('*')
          .eq('is_active', true)
          .order('sort_order', { ascending: true }),
        supabase
          .from('site_settings')
          .select('key, value')
          .in('key', ['manual_payment_instructions', 'payment_channels']),
      ]);

      plans = (planRows || []) as Plan[];
      const instRow = settings?.find((s) => s.key === 'manual_payment_instructions');
      const chRow = settings?.find((s) => s.key === 'payment_channels');

      instructions = pickI18n(
        instRow?.value as Record<string, string> | undefined,
        locale,
        instructions
      );
      channelsText =
        ((chRow?.value as Record<string, string> | undefined)?.instructions_text) ||
        '';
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
          channelsText={channelsText}
        />
      </div>
    </div>
  );
}
