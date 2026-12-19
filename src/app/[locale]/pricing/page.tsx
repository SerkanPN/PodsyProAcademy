import { getTranslations, setRequestLocale } from 'next-intl/server';
import { createClient } from '@/lib/supabase/server';
import { getSessionProfile } from '@/lib/auth/guards';
import { PricingClient } from '@/components/PricingClient';
import { pickI18n, type Plan } from '@/lib/types';

export const dynamic = 'force-dynamic';

export default async function PricingPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations('pricing');

  const supabase = await createClient();
  const session = await getSessionProfile();

  const [{ data: plans }, { data: settings }] = await Promise.all([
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

  const instRow = settings?.find((s) => s.key === 'manual_payment_instructions');
  const chRow = settings?.find((s) => s.key === 'payment_channels');

  const instructions = pickI18n(
    instRow?.value as Record<string, string> | undefined,
    locale,
    'Complete your payment and submit the confirmation form below.'
  );
  const channelsText =
    ((chRow?.value as Record<string, string> | undefined)?.instructions_text) || '';

  return (
    <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6">
      <div className="mb-10 text-center">
        <h1 className="text-3xl font-extrabold text-slate-900 dark:text-white sm:text-4xl">
          {t('title')}
        </h1>
        <p className="mx-auto mt-3 max-w-2xl text-sm text-slate-600 dark:text-slate-400">
          {t('subtitle')}
        </p>
      </div>

      <PricingClient
        plans={(plans || []) as Plan[]}
        locale={locale}
        isLoggedIn={Boolean(session)}
        userId={session?.userId || null}
        instructions={instructions}
        channelsText={channelsText}
      />
    </div>
  );
}
