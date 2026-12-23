import { setRequestLocale } from 'next-intl/server';
import { Lock } from 'lucide-react';
import { Link } from '@/i18n/navigation';
import { SignOutButton } from '@/components/SignOutButton';
import { LeaderboardClient } from '@/components/LeaderboardClient';
import { requireAuth } from '@/lib/auth/guards';
import { getSubdomainUrl } from '@/lib/config/domains';
import { getVisitorGeoPricing } from '@/lib/currency.server';
import { loadLeaderboard } from '@/lib/leaderboard/server';

export const dynamic = 'force-dynamic';

export default async function LeaderboardPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);

  const prefix = locale === 'en' ? '' : `/${locale}`;
  const { profile } = await requireAuth(
    getSubdomainUrl('root', `${prefix}/leaderboard`)
  );

  const isSuspended = profile.account_status === 'suspended';
  const isUnpaid =
    profile.role !== 'admin' &&
    (profile.role === 'free' || profile.account_status === 'pending_payment');

  if (isSuspended || isUnpaid) {
    const blockedCopy = {
      tr: {
        title: isSuspended
          ? 'Hesabınız askıya alındı'
          : 'Liderlik Tablosu üyelik onayı gerektirir',
        body: isSuspended
          ? 'Hesabınız geçici olarak durduruldu. Detaylar için support@podsy.pro adresinden bizimle iletişime geçin.'
          : 'Üye Mağaza Sıralaması yalnızca ödemesi onaylanan aktif öğrencilere açıktır.',
        cta: 'Ödeme ve Paketler',
        logout: 'Çıkış Yap',
      },
      id: {
        title: isSuspended
          ? 'Akun Anda ditangguhkan'
          : 'Papan Peringkat memerlukan keanggotaan aktif',
        body: isSuspended
          ? 'Akun Anda dinonaktifkan sementara. Hubungi support@podsy.pro untuk bantuan.'
          : 'Papan Peringkat Toko Anggota hanya terbuka setelah pembayaran keanggotaan Anda disetujui.',
        cta: 'Lihat Paket & Pembayaran',
        logout: 'Keluar',
      },
      en: {
        title: isSuspended
          ? 'Account suspended'
          : 'Member Leaderboard requires active membership',
        body: isSuspended
          ? 'Your account has been suspended. Please contact support@podsy.pro for assistance.'
          : 'The Member Store Leaderboard unlocks as soon as your student enrollment payment is approved.',
        cta: 'View Plans & Payment',
        logout: 'Sign Out',
      },
    };
    const msg =
      blockedCopy[locale === 'tr' ? 'tr' : locale === 'id' ? 'id' : 'en'];

    return (
      <div className="bg-[#F5F5F5] px-4 py-20 dark:bg-[#0E0E10]">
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

  const [payload, geoPricing] = await Promise.all([
    loadLeaderboard({
      viewerUserId: profile.id,
      sort: 'revenue',
      platform: 'all',
    }),
    getVisitorGeoPricing(locale),
  ]);

  return (
    <LeaderboardClient
      initialEntries={payload.entries}
      initialSummary={payload.summary}
      locale={locale}
      geoPricing={geoPricing}
      accountHref={getSubdomainUrl('root', `${prefix}/account`)}
    />
  );
}
