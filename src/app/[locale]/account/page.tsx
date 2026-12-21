import { getTranslations, setRequestLocale } from 'next-intl/server';
import { Lock } from 'lucide-react';
import { Link } from '@/i18n/navigation';
import { SignOutButton } from '@/components/SignOutButton';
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

  // Paid-only enforcement: block unpaid/free/pending/suspended accounts from the dashboard
  const isSuspended = profile.account_status === 'suspended';
  const isUnpaid =
    profile.role !== 'admin' &&
    (profile.role === 'free' || profile.account_status === 'pending_payment');

  if (isSuspended || isUnpaid) {
    const copyByLocale = {
      tr: {
        title: isSuspended ? 'Hesabınız askıya alındı' : 'Ödeme doğrulaması bekleniyor',
        body: isSuspended
          ? 'Hesabınız geçici olarak durduruldu. Detaylar için support@podsy.pro adresinden bizimle iletişime geçin.'
          : 'Bu sistemde ücretsiz üyelik yoktur. Öğrenci paneli, mağaza yönetimi ve uygulamalar yalnızca ödemesi onaylanan kayıtlı öğrencilere açılır.',
        cta: 'Ödeme ve Paketler',
        logout: 'Çıkış Yap',
      },
      id: {
        title: isSuspended ? 'Akun Anda ditangguhkan' : 'Menunggu verifikasi pembayaran',
        body: isSuspended
          ? 'Akun Anda dinonaktifkan sementara. Hubungi support@podsy.pro untuk bantuan.'
          : 'Tidak ada keanggotaan gratis di sistem ini. Dasbor siswa, manajemen toko, dan aplikasi hanya terbuka setelah pembayaran disetujui.',
        cta: 'Lihat Paket & Pembayaran',
        logout: 'Keluar',
      },
      en: {
        title: isSuspended ? 'Account suspended' : 'Payment verification pending',
        body: isSuspended
          ? 'Your account has been suspended. Please contact support@podsy.pro for assistance.'
          : 'There are no free memberships on Podsy Pro. The student dashboard, store management, and workspace apps unlock only after your payment is approved.',
        cta: 'View Plans & Payment',
        logout: 'Sign Out',
      },
    };
    const msg = copyByLocale[locale === 'tr' ? 'tr' : locale === 'id' ? 'id' : 'en'];

    return (
      <div className="bg-[#F5F5F5] px-4 py-24 dark:bg-[#0E0E10]">
        <div className="mx-auto max-w-lg rounded-2xl border border-neutral-200 bg-white p-8 text-center sm:p-10 dark:border-white/10 dark:bg-[#151518]">
          <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[#FFF1EB] text-[#F1641E] dark:bg-[#F1641E]/15">
            <Lock className="h-6 w-6" />
          </span>
          <h1 className="mt-5 font-display text-2xl font-extrabold tracking-tight text-[#212121] dark:text-white">
            {msg.title}
          </h1>
          <p className="mt-3 text-sm leading-relaxed text-neutral-600 dark:text-neutral-400">
            {msg.body}
          </p>
          <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
            {!isSuspended && (
              <Link
                href="/pricing"
                className="rounded-xl bg-[#F1641E] px-6 py-2.5 text-xs font-semibold text-white transition hover:bg-[#D95314]"
              >
                {msg.cta}
              </Link>
            )}
            <SignOutButton label={msg.logout} />
          </div>
        </div>
      </div>
    );
  }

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
