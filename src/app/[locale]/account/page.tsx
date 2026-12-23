import { getTranslations, setRequestLocale } from 'next-intl/server';
import { Lock } from 'lucide-react';
import { Link } from '@/i18n/navigation';
import { SignOutButton } from '@/components/SignOutButton';
import { requireAuth } from '@/lib/auth/guards';
import { createClient } from '@/lib/supabase/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { getSubdomainUrl } from '@/lib/config/domains';
import type { CertificateRecord, PaymentRequest, UserStore } from '@/lib/types';
import { AccountDashboardClient, type AccountCopy } from '@/components/AccountDashboardClient';
import { RetryPaymentProofForm } from '@/components/RetryPaymentProofForm';
import { getVisitorGeoPricing } from '@/lib/currency.server';
import { replaceTemplateTokens } from '@/lib/geo';
import { loadAssistantProgress } from '@/lib/assistant/progress.server';
import type { AdvancedProfileCopy } from '@/components/AdvancedProfileSection';

const ADVANCED_PROFILE_COPY: Record<string, AdvancedProfileCopy> = {
  en: {
    identityTitle: 'Personal & Business Profile',
    identitySubtitle: 'Keep your identity, contact details, store brand, and preferences up to date.',
    firstNameLabel: 'First Name',
    lastNameLabel: 'Last Name',
    phoneLabel: 'Phone / WhatsApp',
    phonePlaceholder: '+1 555 000 0000',
    countryLabel: 'Country',
    cityLabel: 'City',
    businessLabel: 'Brand / Studio Name',
    websiteLabel: 'Website / Portfolio (HTTPS)',
    timezoneLabel: 'Timezone',
    bioLabel: 'Short Bio / Goals',
    bioPlaceholder: 'Share your main marketplace focus or 12-month store goals...',
    notifTitle: 'Email Notification Preferences',
    notifUpdates: 'Academy & platform updates',
    notifUpdatesDesc: 'Receive curriculum announcements, new tool releases, and important notices.',
    notifOrders: 'Payment & store status alerts',
    notifOrdersDesc: 'Receive email confirmations when payment requests or account settings change.',
    saveProfile: 'Save Profile Changes',
    saving: 'Saving...',
    profileSaved: 'Your profile has been updated.',
    emailTitle: 'Change Email Address',
    emailSubtitle: 'A confirmation link will be sent to verify the new email before it takes effect.',
    currentEmailLabel: 'Current Email',
    newEmailLabel: 'New Email Address',
    currentPasswordLabel: 'Current Password',
    updateEmailBtn: 'Request Email Change',
    emailSentMsg: 'Verification links were sent. Confirm the change from your email inbox.',
    passwordTitle: 'Change Password',
    passwordSubtitle: 'Use a strong password with at least 8 characters.',
    newPasswordLabel: 'New Password',
    confirmPasswordLabel: 'Confirm New Password',
    updatePasswordBtn: 'Update Password',
    passwordUpdatedMsg: 'Your password has been updated.',
    passwordMismatch: 'New password and confirmation do not match.',
    passwordTooShort: 'New password must be at least 8 characters.',
    securityTitle: 'Account & Compliance',
    accountStatusLabel: 'Account Status',
    tierLabel: 'Membership Tier',
    refCodeLabel: 'Referral Code',
    memberSinceLabel: 'Member Since',
    consentsLabel: 'Legal Consents',
    consentsVerified: 'Verified',
    consentsPending: 'Incomplete',
    statusActive: 'Active',
    statusPending: 'Pending Verification',
    statusSuspended: 'Suspended',
  },
  tr: {
    identityTitle: 'Kişisel ve İşletme Profili',
    identitySubtitle: 'Kimlik, iletişim, mağaza markası ve bildirim tercihlerinizi eksiksiz yönetin.',
    firstNameLabel: 'Ad',
    lastNameLabel: 'Soyad',
    phoneLabel: 'Telefon / WhatsApp',
    phonePlaceholder: '+90 5xx xxx xx xx',
    countryLabel: 'Ülke',
    cityLabel: 'Şehir',
    businessLabel: 'Marka / Stüdyo Adı',
    websiteLabel: 'Web Sitesi / Portföy (HTTPS)',
    timezoneLabel: 'Saat Dilimi',
    bioLabel: 'Kısa Biyografi / Hedefler',
    bioPlaceholder: 'Ana pazaryeri odağınızı veya 12 aylık mağaza hedeflerinizi yazın...',
    notifTitle: 'E-posta Bildirim Tercihleri',
    notifUpdates: 'Akademi ve platform güncellemeleri',
    notifUpdatesDesc: 'Yeni dersler, araç güncellemeleri ve önemli duyurulardan haberdar olun.',
    notifOrders: 'Ödeme ve hesap durumu bildirimleri',
    notifOrdersDesc: 'Ödeme talebiniz onaylandığında veya güvenlik değişikliği olduğunda bildirim alın.',
    saveProfile: 'Profil Değişikliklerini Kaydet',
    saving: 'Kaydediliyor...',
    profileSaved: 'Profil bilgileriniz güncellendi.',
    emailTitle: 'E-posta Adresini Değiştir',
    emailSubtitle: 'Değişikliğin aktif olması için onay bağlantısı e-posta adresinize gönderilir.',
    currentEmailLabel: 'Mevcut E-posta',
    newEmailLabel: 'Yeni E-posta Adresi',
    currentPasswordLabel: 'Mevcut Şifre',
    updateEmailBtn: 'E-posta Değişikliği Talep Et',
    emailSentMsg: 'Doğrulama bağlantıları gönderildi. Değişikliği gelen kutunuzdan onaylayın.',
    passwordTitle: 'Şifre Değiştir',
    passwordSubtitle: 'En az 8 karakterden oluşan güçlü bir şifre kullanın.',
    newPasswordLabel: 'Yeni Şifre',
    confirmPasswordLabel: 'Yeni Şifre (Tekrar)',
    updatePasswordBtn: 'Şifreyi Güncelle',
    passwordUpdatedMsg: 'Şifreniz başarıyla güncellendi.',
    passwordMismatch: 'Yeni şifre ile tekrarı eşleşmiyor.',
    passwordTooShort: 'Yeni şifre en az 8 karakter olmalıdır.',
    securityTitle: 'Hesap ve Yasal Durum',
    accountStatusLabel: 'Hesap Durumu',
    tierLabel: 'Üyelik Paketi',
    refCodeLabel: 'Referans Kodu',
    memberSinceLabel: 'Kayıt Tarihi',
    consentsLabel: 'Yasal Onaylar',
    consentsVerified: 'Onaylandı',
    consentsPending: 'Eksik',
    statusActive: 'Aktif',
    statusPending: 'Onay Bekliyor',
    statusSuspended: 'Askıya Alındı',
  },
  id: {
    identityTitle: 'Profil Pribadi & Bisnis',
    identitySubtitle: 'Kelola identitas, kontak, merek toko, zona waktu, dan preferensi notifikasi Anda.',
    firstNameLabel: 'Nama Depan',
    lastNameLabel: 'Nama Belakang',
    phoneLabel: 'Telepon / WhatsApp',
    phonePlaceholder: '+62 8xx xxxx xxxx',
    countryLabel: 'Negara',
    cityLabel: 'Kota',
    businessLabel: 'Nama Merek / Studio',
    websiteLabel: 'Situs Web / Portofolio (HTTPS)',
    timezoneLabel: 'Zona Waktu',
    bioLabel: 'Bio Singkat / Target',
    bioPlaceholder: 'Ceritakan fokus marketplace atau target toko 12 bulan Anda...',
    notifTitle: 'Preferensi Notifikasi Email',
    notifUpdates: 'Pembaruan akademi & platform',
    notifUpdatesDesc: 'Terima pengumuman kurikulum, rilis alat baru, dan info penting.',
    notifOrders: 'Notifikasi pembayaran & status akun',
    notifOrdersDesc: 'Terima konfirmasi saat pembayaran ditinjau atau pengaturan akun berubah.',
    saveProfile: 'Simpan Perubahan Profil',
    saving: 'Menyimpan...',
    profileSaved: 'Profil Anda telah diperbarui.',
    emailTitle: 'Ubah Alamat Email',
    emailSubtitle: 'Tautan verifikasi akan dikirim ke email Anda sebelum perubahan diterapkan.',
    currentEmailLabel: 'Email Saat Ini',
    newEmailLabel: 'Alamat Email Baru',
    currentPasswordLabel: 'Kata Sandi Saat Ini',
    updateEmailBtn: 'Ajukan Perubahan Email',
    emailSentMsg: 'Tautan verifikasi telah dikirim. Konfirmasi melalui kotak masuk email Anda.',
    passwordTitle: 'Ubah Kata Sandi',
    passwordSubtitle: 'Gunakan kata sandi kuat minimal 8 karakter.',
    newPasswordLabel: 'Kata Sandi Baru',
    confirmPasswordLabel: 'Konfirmasi Kata Sandi Baru',
    updatePasswordBtn: 'Perbarui Kata Sandi',
    passwordUpdatedMsg: 'Kata sandi Anda berhasil diperbarui.',
    passwordMismatch: 'Kata sandi baru dan konfirmasi tidak cocok.',
    passwordTooShort: 'Kata sandi baru minimal 8 karakter.',
    securityTitle: 'Keamanan & Status Akun',
    accountStatusLabel: 'Status Akun',
    tierLabel: 'Paket Keanggotaan',
    refCodeLabel: 'Kode Referensi',
    memberSinceLabel: 'Terdaftar Sejak',
    consentsLabel: 'Persetujuan Hukum',
    consentsVerified: 'Terverifikasi',
    consentsPending: 'Belum Lengkap',
    statusActive: 'Aktif',
    statusPending: 'Menunggu Verifikasi',
    statusSuspended: 'Ditangguhkan',
  },
};

const STORE_METRICS_COPY = {
  en: {
    totalSalesLabel: 'Total Orders / Sales',
    totalRevenueLabel: 'Total Store Revenue ({currency})',
    activeListingsLabel: 'Active Listings',
    showOnLeaderboardLabel: 'Appear anonymously on Member Leaderboard',
    showOnLeaderboardDesc:
      'Your name and store name are automatically masked (e.g. Se*** · My***) when shown on the leaderboard.',
    salesCol: 'Sales',
    revenueCol: 'Revenue',
  },
  tr: {
    totalSalesLabel: 'Toplam Satış Adedi',
    totalRevenueLabel: 'Toplam Mağaza Cirosu ({currency})',
    activeListingsLabel: 'Aktif Ürün Sayısı',
    showOnLeaderboardLabel: 'Liderlik Tablosunda maskeli olarak yer al',
    showOnLeaderboardDesc:
      'Adınız ve mağaza adınız liderlik tablosunda otomatik olarak gizlenir (ör. Se*** · My***).',
    salesCol: 'Satış',
    revenueCol: 'Ciro',
  },
  id: {
    totalSalesLabel: 'Total Pesanan / Penjualan',
    totalRevenueLabel: 'Total Omzet Toko ({currency})',
    activeListingsLabel: 'Listing Aktif',
    showOnLeaderboardLabel: 'Tampil anonim di Papan Peringkat Anggota',
    showOnLeaderboardDesc:
      'Nama Anda dan nama toko otomatis disamarkan (mis. Se*** · My***) pada papan peringkat.',
    salesCol: 'Penjualan',
    revenueCol: 'Omzet',
  },
};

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

  const supabase = await createClient();

  const admin = createAdminClient();
  const [
    { data: requests },
    storesRes,
    geoPricing,
    { count: totalLessons },
    { count: completedLessons },
    certRes,
    initialAssistantProgress,
  ] = await Promise.all([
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
    admin.from('lessons').select('id', { count: 'exact', head: true }).eq('is_published', true),
    admin
      .from('lesson_progress')
      .select('lesson_id', { count: 'exact', head: true })
      .eq('user_id', profile.id)
      .eq('is_completed', true),
    admin
      .from('certificates')
      .select('*')
      .eq('user_id', profile.id)
      .order('issued_at', { ascending: false })
      .limit(1)
      .maybeSingle(),
    loadAssistantProgress(profile.id, profile.created_at),
  ]);

  const missingStoresTable =
    storesRes.error?.code === '42P01' || storesRes.error?.code === 'PGRST205';
  const missingCertTable =
    certRes.error?.code === '42P01' || certRes.error?.code === 'PGRST205';
  const initialStores = (missingStoresTable ? [] : storesRes.data || []) as UserStore[];
  const initialCert = (missingCertTable ? null : certRes.data || null) as CertificateRecord | null;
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
    advancedProfile: ADVANCED_PROFILE_COPY[locale] || ADVANCED_PROFILE_COPY.en,
    storeMetrics: (() => {
      const m =
        STORE_METRICS_COPY[locale as keyof typeof STORE_METRICS_COPY] ||
        STORE_METRICS_COPY.en;
      return {
        ...m,
        totalRevenueLabel: replaceTemplateTokens(m.totalRevenueLabel, {
          currency: geoPricing.currency,
        }),
      };
    })(),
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
      certificateData={{
        initialCertificate: initialCert,
        completedLessons: completedLessons ?? 0,
        totalLessons: totalLessons ?? 0,
        verifyBaseUrl: getSubdomainUrl('root', ''),
        canSelfIssue: profile.role === 'admin',
        certificatesReady: !missingCertTable,
      }}
      workspaceLinks={{
        academy: getSubdomainUrl('academy'),
        tools: getSubdomainUrl('tools'),
        community: getSubdomainUrl('community'),
        templates: getSubdomainUrl('templates'),
        partners: getSubdomainUrl('partners'),
      }}
      assistantData={{
        initialProgress: initialAssistantProgress,
        assistantHref: getSubdomainUrl('root', `${prefix}/assistant`),
      }}
      copy={copy}
    />
  );
}
