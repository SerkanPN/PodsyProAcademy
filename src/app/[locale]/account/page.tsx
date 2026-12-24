import { setRequestLocale } from 'next-intl/server';
import { Lock } from 'lucide-react';
import { Link } from '@/i18n/navigation';
import { SignOutButton } from '@/components/SignOutButton';
import { requireAuth } from '@/lib/auth/guards';
import { createAdminClient } from '@/lib/supabase/admin';
import { getSubdomainUrl } from '@/lib/config/domains';
import { RetryPaymentProofForm } from '@/components/RetryPaymentProofForm';
import { EtsySuiteClient } from '@/components/etsy/EtsySuiteClient';
import type { EtsyViewKey } from '@/components/etsy/EtsyShellTypes';
import { loadUnifiedWorkspaceData } from '@/lib/workspace/hub.server';

export const dynamic = 'force-dynamic';

const VALID_VIEWS = new Set<EtsyViewKey>([
  'dashboard',
  'profile',
  'my-favs',
  'my-shop',
  'fulfillment',
  'keyword-analysis',
  'trend-analysis',
  'listing-analysis',
  'shop-analysis',
  'competitor-analysis',
  'market-analysis',
  'winner-radar',
  'chrome-extension',
  'tools-studio',
  'ai-mockup',
  'ai-listing',
  'ai-idea',
  'ai-clone',
  'ai-report',
  'academy-assistant',
  'academy-courses',
  'academy-templates',
  'academy-leaderboard',
  'academy-community',
  'academy-partners',
]);

export default async function AccountPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{
    view?: string;
    connected?: string;
    error?: string;
    clone_listing_id?: string;
    niche?: string;
  }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);

  const prefix = locale === 'en' ? '' : `/${locale}`;
  const { profile } = await requireAuth(getSubdomainUrl('root', `${prefix}/account`));

  // Paid-only enforcement: block unpaid/free/pending/suspended accounts from the cockpit
  const isSuspended = profile.account_status === 'suspended';
  const isUnpaid =
    profile.role !== 'admin' &&
    (profile.role === 'free' || profile.account_status === 'pending_payment');

  if (isSuspended || isUnpaid) {
    let latestRejected: {
      plan_id: string;
      currency: 'USD' | 'TRY' | 'IDR';
      admin_note: string | null;
    } | null = null;

    if (!isSuspended) {
      const admin = createAdminClient();
      const { data: latestReq } = await admin
        .from('payment_requests')
        .select('plan_id, currency, status, admin_note')
        .eq('user_id', profile.id)
        .order('created_at', { ascending: false })
        .limit(1)
        .maybeSingle();

      if (latestReq && latestReq.status === 'rejected' && latestReq.plan_id) {
        const cur =
          latestReq.currency === 'TRY' || latestReq.currency === 'IDR'
            ? latestReq.currency
            : 'USD';
        latestRejected = {
          plan_id: latestReq.plan_id,
          currency: cur,
          admin_note: latestReq.admin_note,
        };
      }
    }

    const copyByLocale = {
      tr: {
        title: isSuspended
          ? 'Hesabınız askıya alındı'
          : latestRejected
            ? 'Ödeme kanıtınız doğrulanamadı'
            : 'Ödeme doğrulaması bekleniyor',
        body: isSuspended
          ? 'Hesabınız geçici olarak durduruldu. Detaylar için support@podsy.pro adresinden bizimle iletişime geçin.'
          : latestRejected
            ? 'Gönderdiğiniz ödeme kanıtı onaylanamadı. Aşağıdaki formdan yeni ve net bir dekont yükleyerek incelemeyi tekrar başlatabilirsiniz.'
            : 'Bu sistemde ücretsiz üyelik yoktur. Öğrenci paneli, mağaza yönetimi ve uygulamalar yalnızca ödemesi onaylanan kayıtlı öğrencilere açılır.',
        cta: 'Ödeme ve Paketler',
        logout: 'Çıkış Yap',
      },
      id: {
        title: isSuspended
          ? 'Akun Anda ditangguhkan'
          : latestRejected
            ? 'Bukti pembayaran ditolak'
            : 'Menunggu verifikasi pembayaran',
        body: isSuspended
          ? 'Akun Anda dinonaktifkan sementara. Hubungi support@podsy.pro untuk bantuan.'
          : latestRejected
            ? 'Bukti pembayaran Anda belum dapat diverifikasi. Unggah bukti baru di bawah ini untuk ditinjau ulang.'
            : 'Tidak ada keanggotaan gratis di sistem ini. Dasbor siswa, manajemen toko, dan aplikasi hanya terbuka setelah pembayaran disetujui.',
        cta: 'Lihat Paket & Pembayaran',
        logout: 'Keluar',
      },
      en: {
        title: isSuspended
          ? 'Account suspended'
          : latestRejected
            ? 'Payment proof rejected'
            : 'Payment verification pending',
        body: isSuspended
          ? 'Your account has been suspended. Please contact support@podsy.pro for assistance.'
          : latestRejected
            ? 'We could not verify your submitted payment proof. Please upload a clearer receipt below to resubmit for review.'
            : 'There are no free memberships on Podsy Pro. The student dashboard, store management, and workspace apps unlock only after your payment is approved.',
        cta: 'View Plans & Payment',
        logout: 'Sign Out',
      },
    };
    const msg = copyByLocale[locale === 'tr' ? 'tr' : locale === 'id' ? 'id' : 'en'];

    return (
      <div className="flex min-h-screen items-center justify-center bg-[#F5F5F5] px-4 py-20 dark:bg-[#0E0E10]">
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

          {latestRejected && (
            <RetryPaymentProofForm
              planId={latestRejected.plan_id}
              currency={latestRejected.currency}
              locale={locale}
              rejectionReason={latestRejected.admin_note}
            />
          )}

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

  const sp = await searchParams;
  const requestedView = sp.view as EtsyViewKey | undefined;
  let initialView: EtsyViewKey = 'dashboard';
  if (requestedView && VALID_VIEWS.has(requestedView)) {
    initialView = requestedView;
  } else if (sp.connected === '1') {
    initialView = 'my-shop';
  }

  const cloneListingIdRaw = (sp.clone_listing_id || '').trim();
  const initialCloneListingId = /^\d{1,20}$/.test(cloneListingIdRaw)
    ? Number(cloneListingIdRaw)
    : null;
  const initialNiche = sp.niche ? sp.niche.trim().slice(0, 120) : null;

  const uiLocale = locale === 'tr' ? 'tr' : locale === 'id' ? 'id' : 'en';
  const unifiedData = await loadUnifiedWorkspaceData(profile, locale);

  return (
    <EtsySuiteClient
      initialWorkspace={unifiedData.etsyWorkspace}
      unifiedData={unifiedData}
      locale={uiLocale}
      geoPricing={unifiedData.geoPricing}
      academyUrl={getSubdomainUrl('root', `${prefix}/`)}
      homeUrl={getSubdomainUrl('root', `${prefix}/`)}
      returnRoute="account"
      initialView={initialView}
      connectedNotice={sp.connected === '1'}
      oauthError={sp.error || null}
      initialCloneListingId={initialCloneListingId}
      initialNiche={initialNiche}
    />
  );
}
