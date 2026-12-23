import { requireAuth } from '@/lib/auth/guards';
import { createAdminClient } from '@/lib/supabase/admin';
import { AppHeader } from '@/components/AppHeader';
import { getSubdomainUrl } from '@/lib/config/domains';
import { resolveAppLocale } from '@/lib/i18n/server-locale';
import { SiteAnnouncementBanner } from '@/components/SiteAnnouncementBanner';
import {
  PartnersDashboardClient,
  type PartnerInvitedRow,
} from '@/components/PartnersDashboardClient';
import type { AffiliateLink } from '@/lib/types';

export const dynamic = 'force-dynamic';

const PAYOUT_LABELS: Record<string, string> = {
  usdt_trc20: 'USDT (TRC20)',
  usdt_bep20: 'USDT (BEP20)',
  gopay: 'GoPay',
  shopeepay: 'ShopeePay',
  bank: 'Bank Transfer',
  payoneer: 'Payoneer',
  other: 'Other',
};

function maskDisplayName(fullName: string | null | undefined, email: string | null | undefined): string {
  const clean = (fullName || '').trim();
  if (clean) {
    const parts = clean.split(/\s+/);
    if (parts.length > 1) {
      return `${parts[0]} ${parts[parts.length - 1][0]?.toUpperCase() || ''}.`;
    }
    return parts[0];
  }
  const local = (email || 'student').split('@')[0] || 'student';
  return `${local.slice(0, 3)}***`;
}

export default async function PartnersPage() {
  const { userId, profile } = await requireAuth(getSubdomainUrl('partners', '/'));
  const locale = await resolveAppLocale(profile.preferred_locale);
  const admin = createAdminClient();

  const [linksRes, eventsRes, invitedRes, settingsRes] = await Promise.all([
    admin
      .from('affiliate_links')
      .select('*')
      .eq('is_active', true)
      .order('sort_order', { ascending: true }),
    admin
      .from('referral_events')
      .select('*')
      .eq('referrer_id', userId)
      .order('created_at', { ascending: false }),
    // STRICTLY scoped to referred_by = current user; never exposes email/phone to referrer UI
    admin
      .from('profiles')
      .select('id, full_name, email, role, account_status, created_at')
      .eq('referred_by', userId)
      .order('created_at', { ascending: false }),
    admin
      .from('site_settings')
      .select('value')
      .eq('key', 'affiliate_settings')
      .maybeSingle(),
  ]);

  const events = eventsRes.data || [];
  const defaultRate =
    Number(
      (settingsRes.data?.value as { default_commission_percent?: number } | null)
        ?.default_commission_percent
    ) || 20;
  const effectiveRate =
    profile.affiliate_rate_percent !== null && profile.affiliate_rate_percent !== undefined
      ? Number(profile.affiliate_rate_percent)
      : defaultRate;

  const eventByUser = new Map<string, (typeof events)[number]>();
  const totalsByCurrency: Record<string, { pending: number; approved: number; paid: number }> = {};

  for (const ev of events) {
    if (!eventByUser.has(ev.referred_user_id)) {
      eventByUser.set(ev.referred_user_id, ev);
    }
    const cur = (ev.currency as string) || 'USD';
    if (!totalsByCurrency[cur]) {
      totalsByCurrency[cur] = { pending: 0, approved: 0, paid: 0 };
    }
    const amt = Number(ev.commission_amount) || 0;
    if (ev.status === 'pending') totalsByCurrency[cur].pending += amt;
    else if (ev.status === 'approved') totalsByCurrency[cur].approved += amt;
    else if (ev.status === 'paid') totalsByCurrency[cur].paid += amt;
  }

  const invitedRows: PartnerInvitedRow[] = (invitedRes.data || []).map((u) => {
    const ev = eventByUser.get(u.id);
    const paymentState: PartnerInvitedRow['paymentState'] =
      u.role !== 'free' && u.account_status !== 'suspended'
        ? 'approved'
        : u.account_status === 'pending_payment'
          ? 'pending'
          : 'unpaid';

    return {
      id: u.id,
      displayName: maskDisplayName(u.full_name, u.email),
      joinedAt: u.created_at,
      paymentState,
      commissionAmount: ev ? Number(ev.commission_amount) || 0 : null,
      currency: (ev?.currency as string) || 'USD',
      commissionStatus: ev
        ? (ev.status as PartnerInvitedRow['commissionStatus'])
        : 'none',
    };
  });

  const prefix = locale === 'en' ? '' : `/${locale}`;
  const refUrl = getSubdomainUrl('root', `/register?ref=${profile.referral_code}`);
  const payoutConfigured = Boolean(profile.payout_method && profile.payout_address);
  const payoutMethodLabel = profile.payout_method
    ? PAYOUT_LABELS[profile.payout_method] || profile.payout_method
    : '';

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950">
      <SiteAnnouncementBanner locale={locale} />
      <AppHeader active="partners" profile={profile} locale={locale} />
      <main className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
        <PartnersDashboardClient
          locale={locale}
          refUrl={refUrl}
          referralCode={profile.referral_code}
          payoutConfigured={payoutConfigured}
          payoutMethodLabel={payoutMethodLabel}
          accountPayoutUrl={getSubdomainUrl('root', `${prefix}/account`)}
          commissionRatePercent={effectiveRate}
          invited={invitedRows}
          totalsByCurrency={totalsByCurrency}
          links={(linksRes.data || []) as AffiliateLink[]}
        />
      </main>
    </div>
  );
}
