import { createAdminClient } from '@/lib/supabase/admin';
import { requireRole } from '@/lib/auth/guards';
import { pickI18n, type ReferralEvent } from '@/lib/types';
import {
  AdminAffiliateClient,
  type AffiliatePaymentLite,
  type AffiliateProfileLite,
} from '@/components/AdminAffiliateClient';

export const dynamic = 'force-dynamic';

export default async function AdminAffiliatePage() {
  await requireRole(['admin']);
  const admin = createAdminClient();

  const [profilesRes, paymentsRes, plansRes, eventsRes, settingsRes] = await Promise.all([
    admin.from('profiles').select('*').order('created_at', { ascending: false }),
    admin
      .from('payment_requests')
      .select('id, user_id, plan_id, amount, currency, status, created_at')
      .order('created_at', { ascending: false }),
    admin.from('plans').select('id, slug, name_i18n'),
    admin.from('referral_events').select('*').order('created_at', { ascending: false }),
    admin.from('site_settings').select('value').eq('key', 'affiliate_settings').maybeSingle(),
  ]);

  const planNameById: Record<string, string> = {};
  for (const pl of plansRes.data || []) {
    planNameById[pl.id] = pickI18n(pl.name_i18n as Record<string, string>, 'tr', pl.slug);
  }

  const rawProfiles = (profilesRes.data || []) as AffiliateProfileLite[];
  const migration0011Ready =
    rawProfiles.length === 0
      ? Boolean(settingsRes.data)
      : Object.prototype.hasOwnProperty.call(rawProfiles[0], 'payout_method');

  const payments: AffiliatePaymentLite[] = (paymentsRes.data || []).map((p) => ({
    id: p.id,
    user_id: p.user_id,
    plan_id: p.plan_id,
    amount: Number(p.amount || 0),
    currency: p.currency || 'USD',
    status: p.status,
    created_at: p.created_at,
    plan_name: planNameById[p.plan_id] || 'Paket',
  }));

  const defaultRateRaw = (settingsRes.data?.value as { default_commission_percent?: number } | null)
    ?.default_commission_percent;
  const initialDefaultRate =
    typeof defaultRateRaw === 'number' && Number.isFinite(defaultRateRaw) ? defaultRateRaw : 10;

  return (
    <AdminAffiliateClient
      profiles={rawProfiles}
      payments={payments}
      initialEvents={(eventsRes.error ? [] : eventsRes.data || []) as ReferralEvent[]}
      initialDefaultRate={initialDefaultRate}
      migration0011Ready={migration0011Ready}
    />
  );
}
