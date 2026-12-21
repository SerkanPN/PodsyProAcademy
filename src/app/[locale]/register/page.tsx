import { setRequestLocale } from 'next-intl/server';
import { createClient } from '@/lib/supabase/server';
import { isSupabaseConfigured } from '@/lib/config/domains';
import { getVisitorGeoPricing } from '@/lib/currency.server';
import { pickI18n, type Plan } from '@/lib/types';
import {
  RegisterEnrollmentClient,
  type EnrollCopy,
} from '@/components/RegisterEnrollmentClient';

export const dynamic = 'force-dynamic';

const ENROLL_COPY: Record<string, EnrollCopy> = {
  en: {
    kicker: 'Student Enrollment Only',
    title: 'Enroll with a paid plan',
    subtitle:
      'There are no free accounts or trials. Select your plan, complete payment details, accept the required legal documents, and submit for verification.',
    paidOnlyNotice: 'Access is granted only after payment approval.',
    stepPlan: '1. Select Membership Plan',
    stepDetails: '2. Student Information',
    stepPayment: '3. Payment Notification',
    stepConsents: '4. Mandatory Agreements & Legal Consents',
    fullName: 'Full Name',
    email: 'Email Address',
    phone: 'Phone / WhatsApp Number',
    phonePlaceholder: '+1 555 000 0000',
    password: 'Password (min 8 characters)',
    referralCode: 'Referral Code (optional)',
    referenceLabel: 'Payment Reference / Sender Name',
    referencePlaceholder: 'Enter transfer ID, bank/channel name, and sender full name...',
    instructionsLabel: 'Complete your payment and enter your transfer reference below.',
    consentTermsPre: 'I have read and accept the',
    consentTermsLink: 'Terms of Service & Distance Sales Agreement',
    consentTermsPost: 'governing digital academy enrollment.',
    consentPrivacyPre: 'I acknowledge and accept the',
    consentPrivacyLink: 'Privacy Policy',
    consentCookiesLink: 'Cookie Policy',
    consentRefundPre: 'I have read and accept the',
    consentRefundLink: 'Refund & Cancellation Policy',
    consentDeliveryLink: 'Digital Delivery Policy',
    consentRulesPre: 'I agree to comply with the',
    consentRulesLink: 'Academy Rules & Acceptable Use Policy',
    consentDisclaimerLink: 'Earnings Disclaimer',
    submitBtn: 'Submit Paid Enrollment & Payment Notice',
    submittingBtn: 'Submitting...',
    noPlans: 'No active plans are currently available. Please contact support@podsy.pro.',
    hasAccount: 'Already an approved student?',
    signInBtn: 'Sign In',
    successTitle: 'Enrollment received — awaiting payment verification',
    successBody:
      'Your details, legal consents, and payment notice have been recorded. Your account remains locked until our team verifies your payment and activates your student tier.',
    backHome: 'Return to Home',
    mustAcceptAll: 'Please confirm all required legal agreements before submitting.',
  },
  tr: {
    kicker: 'Yalnızca Kayıtlı Öğrencilere Açık',
    title: 'Ücretli paket seçerek kayıt olun',
    subtitle:
      'Sistemde ücretsiz üyelik veya deneme hesabı yoktur. Paketinizi seçin, ödeme bilgilerinizi girin, zorunlu yasal sözleşmeleri onaylayın ve doğrulama için gönderin.',
    paidOnlyNotice: 'Erişim yalnızca ödeme onayından sonra açılır.',
    stepPlan: '1. Üyelik Paketini Seçin',
    stepDetails: '2. Öğrenci Bilgileri',
    stepPayment: '3. Ödeme Bildirimi',
    stepConsents: '4. Zorunlu Sözleşmeler ve Yasal Onaylar',
    fullName: 'Ad Soyad',
    email: 'E-posta Adresi',
    phone: 'Telefon / WhatsApp Numarası',
    phonePlaceholder: '+90 5xx xxx xx xx',
    password: 'Şifre (en az 8 karakter)',
    referralCode: 'Referans Kodu (isteğe bağlı)',
    referenceLabel: 'Ödeme Referansı / Gönderen Adı',
    referencePlaceholder: 'Havale referans no, banka/kanal adı ve gönderen ad soyad...',
    instructionsLabel: 'Ödemenizi tamamlayıp dekont/referans bilginizi aşağıya yazın.',
    consentTermsPre: 'Okudum ve kabul ediyorum:',
    consentTermsLink: 'Hizmet Şartları ve Uzaktan Satış Sözleşmesi',
    consentTermsPost: 'koşullarını onaylıyorum.',
    consentPrivacyPre: 'Okudum ve onaylıyorum:',
    consentPrivacyLink: 'Gizlilik Politikası',
    consentCookiesLink: 'Çerez Politikası',
    consentRefundPre: 'Okudum ve kabul ediyorum:',
    consentRefundLink: 'İade ve İptal Politikası',
    consentDeliveryLink: 'Dijital Teslimat Politikası',
    consentRulesPre: 'Uymayı kabul ediyorum:',
    consentRulesLink: 'Akademi Kuralları ve Kullanım Politikası',
    consentDisclaimerLink: 'Kazanç Sorumluluk Reddi',
    submitBtn: 'Ücretli Kayıt ve Ödeme Bildirimini Gönder',
    submittingBtn: 'Gönderiliyor...',
    noPlans: 'Şu an aktif paket bulunmuyor. Lütfen support@podsy.pro ile iletişime geçin.',
    hasAccount: 'Zaten onaylı öğrenci misiniz?',
    signInBtn: 'Giriş Yap',
    successTitle: 'Kaydınız alındı — ödeme doğrulaması bekleniyor',
    successBody:
      'Bilgileriniz, yasal onaylarınız ve ödeme bildiriminiz kaydedildi. Ödemeniz ekibimizce onaylanıp paketiniz aktif edilene kadar hesabınız kilitli kalır.',
    backHome: 'Ana Sayfaya Dön',
    mustAcceptAll: 'Devam etmek için tüm zorunlu yasal sözleşmeleri onaylamanız gerekir.',
  },
  id: {
    kicker: 'Khusus Siswa Terdaftar',
    title: 'Daftar dengan paket berbayar',
    subtitle:
      'Tidak ada akun gratis atau uji coba. Pilih paket Anda, lengkapi detail pembayaran, setujui dokumen hukum wajib, lalu kirim untuk verifikasi.',
    paidOnlyNotice: 'Akses hanya dibuka setelah pembayaran disetujui.',
    stepPlan: '1. Pilih Paket Keanggotaan',
    stepDetails: '2. Data Siswa',
    stepPayment: '3. Konfirmasi Pembayaran',
    stepConsents: '4. Persetujuan Hukum & Aturan Wajib',
    fullName: 'Nama Lengkap',
    email: 'Alamat Email',
    phone: 'Nomor Telepon / WhatsApp',
    phonePlaceholder: '+62 8xx xxxx xxxx',
    password: 'Kata Sandi (min 8 karakter)',
    referralCode: 'Kode Referensi (opsional)',
    referenceLabel: 'Referensi Pembayaran / Nama Pengirim',
    referencePlaceholder: 'Masukkan ID transfer, nama bank, dan nama pengirim...',
    instructionsLabel: 'Selesaikan pembayaran dan masukkan referensi transfer di bawah ini.',
    consentTermsPre: 'Saya telah membaca dan menyetujui',
    consentTermsLink: 'Syarat Layanan & Perjanjian Penjualan Jarak Jauh',
    consentTermsPost: 'untuk pendaftaran akademi digital.',
    consentPrivacyPre: 'Saya memahami dan menyetujui',
    consentPrivacyLink: 'Kebijakan Privasi',
    consentCookiesLink: 'Kebijakan Cookie',
    consentRefundPre: 'Saya telah membaca dan menyetujui',
    consentRefundLink: 'Kebijakan Pengembalian & Pembatalan',
    consentDeliveryLink: 'Kebijakan Pengiriman Digital',
    consentRulesPre: 'Saya setuju mematuhi',
    consentRulesLink: 'Aturan Akademi & Penggunaan',
    consentDisclaimerLink: 'Sanggahan Pendapatan',
    submitBtn: 'Kirim Pendaftaran & Konfirmasi Pembayaran',
    submittingBtn: 'Mengirim...',
    noPlans: 'Belum ada paket aktif. Silakan hubungi support@podsy.pro.',
    hasAccount: 'Sudah menjadi siswa aktif?',
    signInBtn: 'Masuk',
    successTitle: 'Pendaftaran diterima — menunggu verifikasi pembayaran',
    successBody:
      'Data, persetujuan hukum, dan bukti pembayaran Anda telah tercatat. Akun tetap terkunci hingga tim kami memverifikasi pembayaran dan mengaktifkan akses siswa Anda.',
    backHome: 'Kembali ke Beranda',
    mustAcceptAll: 'Harap centang semua persetujuan hukum wajib sebelum mengirim.',
  },
};

export default async function RegisterPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ plan?: string; ref?: string }>;
}) {
  const { locale } = await params;
  const sp = await searchParams;
  setRequestLocale(locale);

  let plans: Plan[] = [];
  let instructions = '';
  let channelsText = '';

  const geoPricing = await getVisitorGeoPricing(locale);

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
        ''
      );
      channelsText =
        ((chRow?.value as Record<string, string> | undefined)?.instructions_text) || '';
    } catch {
      // render cleanly if temporarily unreachable
    }
  }

  return (
    <RegisterEnrollmentClient
      plans={plans}
      locale={locale}
      geoPricing={geoPricing}
      initialPlanSlug={sp.plan}
      initialRef={sp.ref || ''}
      instructions={instructions}
      channelsText={channelsText}
      copy={ENROLL_COPY[locale] || ENROLL_COPY.en}
    />
  );
}
