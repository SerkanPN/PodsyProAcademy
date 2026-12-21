import type { Metadata } from 'next';
import { setRequestLocale } from 'next-intl/server';
import { createClient } from '@/lib/supabase/server';
import { isSupabaseConfigured } from '@/lib/config/domains';
import { getVisitorGeoPricing } from '@/lib/currency.server';
import { buildPublicMetadata } from '@/lib/seo';
import { type Plan } from '@/lib/types';
import { loadPaymentChannels } from '@/lib/payments/channels.server';
import {
  RegisterEnrollmentClient,
  type EnrollCopy,
} from '@/components/RegisterEnrollmentClient';

export const dynamic = 'force-dynamic';

const REGISTER_META: Record<string, { title: string; description: string }> = {
  en: {
    title: 'Student Enrollment — Podsy Pro Digital Art Academy',
    description:
      'Enroll in a paid Podsy Pro membership plan, upload payment proof for verification, and unlock Etsy digital art academy courses and tools.',
  },
  tr: {
    title: 'Öğrenci Kaydı ve Paket Seçimi | Podsy Pro Akademi',
    description:
      'Podsy Pro ücretli üyelik paketlerinden birini seçin, ödeme kanıtınızı iletin ve dijital ürün akademisi ile araçlarına erişin.',
  },
  id: {
    title: 'Pendaftaran Siswa — Podsy Pro Digital Art Academy',
    description:
      'Daftar keanggotaan berbayar Podsy Pro, unggah bukti pembayaran untuk verifikasi, dan akses kursus serta alat akademi.',
  },
};

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const m = REGISTER_META[locale] || REGISTER_META.en;
  return buildPublicMetadata({
    locale,
    subPath: '/register',
    title: m.title,
    description: m.description,
  });
}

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
    referenceLabel: 'Payment Reference / TXID / Sender Name',
    referencePlaceholder: 'Enter TXID / transfer reference and sender full name...',
    proofLabel: 'Upload Payment Proof (Screenshot or PDF)',
    proofHint: 'Click to upload receipt screenshot, JPEG, PNG, WEBP, or PDF',
    proofRequired: 'Please upload a screenshot or PDF proof of your payment before submitting.',
    instructionsLabel: 'Select USDT, GoPay, ShopeePay, or Bank Transfer and upload your payment proof below.',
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
    consentAffiliatePre: 'I accept the',
    consentAffiliateLink: 'Affiliate Program Rules & Anti-Fraud Policy',
    consentAffiliatePost: '(payouts every 60 days between the 1st–5th; $50 min threshold; self-referrals prohibited).',
    submitBtn: 'Submit Paid Enrollment & Payment Proof',
    submittingBtn: 'Uploading & Submitting...',
    noPlans: 'No active plans are currently available. Please contact support@podsy.pro.',
    hasAccount: 'Already an approved student?',
    signInBtn: 'Sign In',
    successTitle: 'Proof received — awaiting 24-hour review',
    successBody:
      'Your account is now on hold pending manual verification. Within 24 hours, our team will check your payment proof and send an approval link to your email address.',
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
    referenceLabel: 'Ödeme Referansı / TXID / Gönderen Adı',
    referencePlaceholder: 'İşlem no (TXID), havale referans kodu ve gönderen ad soyad...',
    proofLabel: 'Ödeme Kanıtı Yükle (Ekran Görüntüsü veya PDF)',
    proofHint: 'Dekont ekran görüntüsü, JPEG, PNG, WEBP veya PDF yüklemek için tıklayın',
    proofRequired: 'Devam etmek için lütfen ödeme dekontunuzu veya ekran görüntünüzü yükleyin.',
    instructionsLabel: 'USDT, GoPay, ShopeePay veya Banka seçerek ödemenizi yapın ve kanıt yükleyin.',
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
    consentAffiliatePre: 'Kabul ediyorum:',
    consentAffiliateLink: 'Affiliate Kuralları ve Kötüye Kullanım Önleme Politikası',
    consentAffiliatePost: '(60 günde bir, ayın 1–5’i arası toplu ödeme; $50 alt limit; sahte/kendi kendine referans yasaktır).',
    submitBtn: 'Kayıt ve Ödeme Kanıtını Gönder',
    submittingBtn: 'Yükleniyor ve Gönderiliyor...',
    noPlans: 'Şu an aktif paket bulunmuyor. Lütfen support@podsy.pro ile iletişime geçin.',
    hasAccount: 'Zaten onaylı öğrenci misiniz?',
    signInBtn: 'Giriş Yap',
    successTitle: 'Kanıtınız alındı — 24 saat içinde kontrol edilecek',
    successBody:
      'Hesabınız inceleme (bekleme) durumuna alındı. Ödemeniz 24 saat içinde manuel kontrol edilip onay linki e-posta adresinize gönderilecektir.',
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
    referenceLabel: 'Referensi Pembayaran / TXID / Nama Pengirim',
    referencePlaceholder: 'Masukkan TXID, ID transfer, dan nama pengirim...',
    proofLabel: 'Unggah Bukti Pembayaran (Screenshot atau PDF)',
    proofHint: 'Klik untuk mengunggah screenshot, JPEG, PNG, WEBP, atau PDF',
    proofRequired: 'Harap unggah screenshot atau dokumen PDF bukti pembayaran sebelum mengirim.',
    instructionsLabel: 'Pilih USDT, GoPay, ShopeePay, atau Bank lalu unggah bukti pembayaran di bawah.',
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
    consentAffiliatePre: 'Saya menyetujui',
    consentAffiliateLink: 'Aturan Program Afiliasi & Kebijakan Anti-Penipuan',
    consentAffiliatePost: '(pembayaran massal setiap 60 hari tanggal 1–5; minimum $50; self-referral dilarang).',
    submitBtn: 'Kirim Pendaftaran & Bukti Pembayaran',
    submittingBtn: 'Mengunggah & Mengirim...',
    noPlans: 'Belum ada paket aktif. Silakan hubungi support@podsy.pro.',
    hasAccount: 'Sudah menjadi siswa aktif?',
    signInBtn: 'Masuk',
    successTitle: 'Bukti diterima — verifikasi dalam 24 jam',
    successBody:
      'Akun Anda sementara ditahan untuk pemeriksaan manual. Dalam 24 jam tim kami akan memeriksa bukti pembayaran dan mengirim tautan persetujuan ke email Anda.',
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
  const geoPricing = await getVisitorGeoPricing(locale);
  const { instructions, structured } = await loadPaymentChannels(locale);

  if (isSupabaseConfigured()) {
    try {
      const supabase = await createClient();
      const { data: planRows } = await supabase
        .from('plans')
        .select('*')
        .eq('is_active', true)
        .order('sort_order', { ascending: true });
      plans = (planRows || []) as Plan[];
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
      paymentChannels={structured}
      copy={ENROLL_COPY[locale] || ENROLL_COPY.en}
    />
  );
}
