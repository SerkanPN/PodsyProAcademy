import { setRequestLocale } from 'next-intl/server';
import { Lock } from 'lucide-react';
import { Link } from '@/i18n/navigation';
import { SignOutButton } from '@/components/SignOutButton';
import { EtsySuiteClient } from '@/components/etsy/EtsySuiteClient';
import type { EtsyViewKey } from '@/components/etsy/EtsyShellTypes';
import { requireAuth } from '@/lib/auth/guards';
import { getSubdomainUrl } from '@/lib/config/domains';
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

const LEGACY_TAB_TO_VIEW: Record<string, EtsyViewKey> = {
  shop: 'my-shop',
  research: 'keyword-analysis',
  ai: 'ai-mockup',
  calculator: 'listing-analysis',
  fulfillment: 'fulfillment',
  favorites: 'my-favs',
};

export default async function EtsySuitePage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{
    view?: string;
    tab?: string;
    connected?: string;
    error?: string;
    clone_listing_id?: string;
    niche?: string;
  }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);

  const prefix = locale === 'en' ? '' : `/${locale}`;
  const homeUrl = getSubdomainUrl('root', `${prefix}/`);
  const { profile } = await requireAuth(getSubdomainUrl('root', `${prefix}/etsy`));

  const isSuspended = profile.account_status === 'suspended';
  const isUnpaid =
    profile.role !== 'admin' &&
    (profile.role === 'free' || profile.account_status === 'pending_payment');

  if (isSuspended || isUnpaid) {
    const blockedCopy = {
      tr: {
        title: isSuspended
          ? 'Hesabınız askıya alındı'
          : 'Etsy Sistemi üyelik onayı gerektirir',
        body: isSuspended
          ? 'Hesabınız geçici olarak durduruldu. Detaylar için support@podsy.pro adresinden bizimle iletişime geçin.'
          : 'Etsy Araştırma, Mağaza Senkronizasyonu ve AI Stüdyo yalnızca ödemesi onaylanan aktif öğrencilere açıktır.',
        cta: 'Ödeme ve Paketler',
        logout: 'Çıkış Yap',
      },
      id: {
        title: isSuspended
          ? 'Akun Anda ditangguhkan'
          : 'Sistem Etsy memerlukan keanggotaan aktif',
        body: isSuspended
          ? 'Akun Anda dinonaktifkan sementara. Hubungi support@podsy.pro untuk bantuan.'
          : 'Riset Pasar Etsy, Sinkronisasi Toko, dan Studio AI terbuka setelah pembayaran keanggotaan Anda disetujui.',
        cta: 'Lihat Paket & Pembayaran',
        logout: 'Keluar',
      },
      en: {
        title: isSuspended
          ? 'Account suspended'
          : 'Etsy Suite requires active membership',
        body: isSuspended
          ? 'Your account has been suspended. Please contact support@podsy.pro for assistance.'
          : 'The Etsy Research, Shop Sync, and AI Studio workspace unlocks as soon as your student enrollment payment is approved.',
        cta: 'View Plans & Payment',
        logout: 'Sign Out',
      },
    };
    const msg =
      blockedCopy[locale === 'tr' ? 'tr' : locale === 'id' ? 'id' : 'en'];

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
  } else if (sp.tab && LEGACY_TAB_TO_VIEW[sp.tab]) {
    initialView = LEGACY_TAB_TO_VIEW[sp.tab];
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
      academyUrl={homeUrl}
      homeUrl={homeUrl}
      returnRoute="etsy"
      initialView={initialView}
      connectedNotice={sp.connected === '1'}
      oauthError={sp.error || null}
      initialCloneListingId={initialCloneListingId}
      initialNiche={initialNiche}
    />
  );
}
