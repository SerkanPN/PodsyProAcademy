import { getTranslations, setRequestLocale } from 'next-intl/server';
import { requireAuth } from '@/lib/auth/guards';
import { createClient } from '@/lib/supabase/server';
import { getSubdomainUrl } from '@/lib/config/domains';
import type { PaymentRequest, UserStore } from '@/lib/types';
import { AccountDashboardClient, type AccountCopy } from '@/components/AccountDashboardClient';
import { getVisitorGeoPricing } from '@/lib/currency.server';
import { replaceTemplateTokens } from '@/lib/geo';

export const dynamic = 'force-dynamic';

export default async function AccountPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations('account');

  const prefix = locale === 'en' ? '' : `/${locale}`;
  const { profile } = await requireAuth(getSubdomainUrl('root', `${prefix}/account`));
  const supabase = await createClient();

  const [{ data: requests }, storesRes, geoPricing] = await Promise.all([
    supabase
      .from('payment_requests')
      .select('*, plans(slug, grants_role, name_i18n)')
      .eq('user_id', profile.id)
      .order('created_at', { ascending: false }),
    supabase
      .from('user_stores')
      .select('*')
      .eq('user_id', profile.id)
      .order('created_at', { ascending: false }),
    getVisitorGeoPricing(locale),
  ]);

  const missingStoresTable =
    storesRes.error?.code === '42P01' || storesRes.error?.code === 'PGRST205';
  const initialStores = (missingStoresTable ? [] : storesRes.data || []) as UserStore[];
  const refLink = getSubdomainUrl('root', `/register?ref=${profile.referral_code}`);

  const copy: AccountCopy = {
    title: t('title'),
    subtitle: t('subtitle'),
    tabOverview: t('tabOverview'),
    tabStores: t('tabStores'),
    tabProfile: t('tabProfile'),
    tabPayments: t('tabPayments'),
    role: t('role'),
    memberSince: t('memberSince'),
    connectedStores: t('connectedStores'),
    activeStores: t('activeStores'),
    referralLink: t('referralLink'),
    copyLink: t('copyLink'),
    copied: t('copied'),
    quickAccessTitle: t('quickAccessTitle'),
    paymentsTitle: t('paymentsTitle'),
    noPayments: t('noPayments'),
    planLabels: {
      free: t('planLabels.free'),
      level_1: t('planLabels.level_1'),
      level_2: t('planLabels.level_2'),
      level_3: t('planLabels.level_3'),
      admin: t('planLabels.admin'),
    },
    status: {
      pending: t('status.pending'),
      approved: t('status.approved'),
      rejected: t('status.rejected'),
      refunded: t('status.refunded'),
    },
    storesTitle: t('storesTitle'),
    storesSubtitle: t('storesSubtitle'),
    addStoreBtn: t('addStoreBtn'),
    editStoreTitle: t('editStoreTitle'),
    connectFirstStore: t('connectFirstStore'),
    noStoresTitle: t('noStoresTitle'),
    noStoresDesc: t('noStoresDesc'),
    storesSetupNotice: t('storesSetupNotice'),
    storePlatform: t('storePlatform'),
    storeName: t('storeName'),
    storeNamePlaceholder: t('storeNamePlaceholder'),
    storeUrl: t('storeUrl'),
    storeHandle: t('storeHandle'),
    storeNiche: t('storeNiche'),
    storeTarget: replaceTemplateTokens(t('storeTarget'), {
      currency: geoPricing.currency,
    }),
    storeStatus: t('storeStatus'),
    storeNotes: t('storeNotes'),
    saveStore: t('saveStore'),
    cancel: t('cancel'),
    deleteConfirm: t('deleteConfirm'),
    deleteBtn: t('deleteBtn'),
    openStore: t('openStore'),
    storeSaved: t('storeSaved'),
    storeDeleted: t('storeDeleted'),
    storeStatusLabels: {
      pending_setup: t('storeStatusLabels.pending_setup'),
      active: t('storeStatusLabels.active'),
      paused: t('storeStatusLabels.paused'),
      disconnected: t('storeStatusLabels.disconnected'),
    },
    profileTitle: t('profileTitle'),
    profileSubtitle: t('profileSubtitle'),
    fullNameLabel: t('fullNameLabel'),
    emailLabel: t('emailLabel'),
    emailReadOnly: t('emailReadOnly'),
    languageLabel: t('languageLabel'),
    saveProfile: t('saveProfile'),
    profileSaved: t('profileSaved'),
  };

  return (
    <AccountDashboardClient
      initialProfile={profile}
      initialStores={initialStores}
      storesTableReady={!missingStoresTable}
      requests={(requests || []) as PaymentRequest[]}
      refLink={refLink}
      locale={locale}
      geoPricing={geoPricing}
      workspaceLinks={{
        academy: getSubdomainUrl('academy'),
        tools: getSubdomainUrl('tools'),
        community: getSubdomainUrl('community'),
        templates: getSubdomainUrl('templates'),
        partners: getSubdomainUrl('partners'),
      }}
      copy={copy}
    />
  );
}
