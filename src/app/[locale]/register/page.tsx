import type { Metadata } from 'next';
import { setRequestLocale } from 'next-intl/server';
import { ArrowRight, Layers, Lock, MailCheck, ShieldAlert } from 'lucide-react';
import { Link } from '@/i18n/navigation';
import { createClient } from '@/lib/supabase/server';
import { getSubdomainUrl, isSupabaseConfigured } from '@/lib/config/domains';
import { getVisitorGeoPricing } from '@/lib/currency.server';
import { buildPublicMetadata } from '@/lib/seo';
import { type Plan } from '@/lib/types';
import { loadPaymentChannels } from '@/lib/payments/channels.server';
import {
  verifyEnrollmentInviteToken,
  type VerifyInviteResult,
} from '@/lib/auth/enrollment-invite.server';
import {
  RegisterEnrollmentClient,
  type EnrollCopy,
} from '@/components/RegisterEnrollmentClient';

export const dynamic = 'force-dynamic';

const REGISTER_META: Record<string, { title: string; description: string }> = {
  en: {
    title: 'Student Enrollment — Podsy Pro Digital Art Academy',
    description:
      'Invitation-only student enrollment for approved Podsy Pro candidates.',
  },
  tr: {
    title: 'Öğrenci Kaydı (Yalnızca Davetiye ile) | Podsy Pro Akademi',
    description:
      'Podsy Pro öğrenci kaydı yalnızca ön elemeden geçen ve e-posta ile davet linki alan adaylara açıktır.',
  },
  id: {
    title: 'Pendaftaran Siswa (Khusus Undangan) — Podsy Pro Academy',
    description:
      'Halaman pembayaran dan pendaftaran khusus kandidat yang telah lolos seleksi Podsy Pro.',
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

const INVITE_GATE_COPY: Record<
  string,
  {
    kicker: string;
    titleMissing: string;
    titleExpired: string;
    titleInvalid: string;
    bodyMissing: string;
    bodyExpired: string;
    bodyInvalid: string;
    step1: string;
    step2: string;
    step3: string;
    applyCta: string;
    loginCta: string;
    homeCta: string;
  }
> = {
  tr: {
    kicker: 'Yalnızca Ön Onaylı Adaylar',
    titleMissing: 'Doğrudan ödeme ve kayıt kapalıdır',
    titleExpired: 'Davet bağlantınızın süresi dolmuş',
    titleInvalid: 'Geçersiz veya iptal edilmiş davet bağlantısı',
    bodyMissing:
      'Podsy Pro’da her aday önce ön elemeden geçer. Bu ödeme sayfasına yalnızca başvurusu onaylanan ve e-posta ile kişisel davet bağlantısı gönderilen adaylar erişebilir.',
    bodyExpired:
      'Size e-posta ile gönderilen kişisel ödeme bağlantısının geçerlilik süresi dolmuştur. Yeni davet talep etmek için başvuru formunu yeniden doldurabilir veya destek ekibimizle iletişime geçebilirsiniz.',
    bodyInvalid:
      'Bu davet bağlantısı doğrulanamadı veya iptal edildi. Lütfen e-postanızdaki eksiksiz bağlantıyı kullanın ya da başvuru sayfasından yeni başvuru oluşturun.',
    step1: 'join.podsy.pro üzerinden kısa aday değerlendirme formunu doldurun.',
    step2: 'Ekibimiz başvurunuzu inceleyip uygunluk durumunuzu kontrol eder.',
    step3: 'Onaylandığınızda size özel ödeme ve kayıt bağlantısı e-posta ile iletilir.',
    applyCta: 'Başvuru Formuna Git (join.podsy.pro)',
    loginCta: 'Mevcut Öğrenci Girişi',
    homeCta: 'Ana Sayfaya Dön',
  },
  id: {
    kicker: 'Khusus Kandidat Terpilih',
    titleMissing: 'Pembayaran langsung tidak tersedia',
    titleExpired: 'Tautan undangan Anda sudah kedaluwarsa',
    titleInvalid: 'Tautan undangan tidak valid atau dibatalkan',
    bodyMissing:
      'Pendaftaran Podsy Pro melalui proses seleksi terlebih dahulu. Halaman pembayaran ini hanya dapat diakses melalui tautan undangan pribadi yang kami kirimkan ke email kandidat yang lolos seleksi.',
    bodyExpired:
      'Masa berlaku tautan pembayaran pribadi Anda telah habis. Silakan ajukan kembali melalui formulir seleksi atau hubungi tim kami untuk meminta tautan baru.',
    bodyInvalid:
      'Tautan undangan ini tidak dapat diverifikasi. Pastikan Anda membuka tautan lengkap dari email resmi Podsy Pro atau daftar seleksi terlebih dahulu.',
    step1: 'Isi formulir seleksi singkat melalui join.podsy.pro.',
    step2: 'Tim kami meninjau profil dan kesiapan Anda.',
    step3: 'Jika lolos seleksi, tautan pembayaran khusus dikirim ke email Anda.',
    applyCta: 'Daftar Seleksi di join.podsy.pro',
    loginCta: 'Masuk Akun Siswa',
    homeCta: 'Kembali ke Beranda',
  },
  en: {
    kicker: 'Invitation-Only Enrollment',
    titleMissing: 'Direct registration & payment is closed',
    titleExpired: 'Your invitation link has expired',
    titleInvalid: 'Invalid or revoked invitation link',
    bodyMissing:
      'Every Podsy Pro candidate is reviewed before admission. This payment page is only accessible via the personal invitation link emailed to approved applicants.',
    bodyExpired:
      'Your personal enrollment link is no longer active. Please submit a new application or contact support@podsy.pro to request a fresh link.',
    bodyInvalid:
      'We could not verify this invitation link. Please use the exact link from your approval email or submit an application first.',
    step1: 'Complete the short candidate application at join.podsy.pro.',
    step2: 'Our team reviews every applicant before opening a seat.',
    step3: 'Approved candidates receive a personal payment link by email.',
    applyCta: 'Apply at join.podsy.pro',
    loginCta: 'Existing Student Sign In',
    homeCta: 'Return to Home',
  },
};

const ENROLL_COPY: Record<string, EnrollCopy> = {
  en: {
    kicker: 'Approved Candidate Enrollment',
    title: 'Complete your invited enrollment',
    subtitle:
      'Your application has been approved. Complete your account details, submit payment proof, and accept the required legal agreements below.',
    paidOnlyNotice: 'Personal invitation verified — access unlocks after payment check.',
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
    consentAffiliatePost: '(30-day maturity — paid on the same calendar day next month; $50 min threshold; self-referrals prohibited).',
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
    kicker: 'Ön Onaylı Aday Kaydı',
    title: 'Size özel davetle kaydınızı tamamlayın',
    subtitle:
      'Başvurunuz onaylandı. Aşağıdan öğrenci bilgilerinizi girin, ödeme kanıtınızı yükleyin ve zorunlu sözleşmeleri onaylayarak kaydınızı tamamlayın.',
    paidOnlyNotice: 'Kişisel davetiniz doğrulandı — erişim ödeme onayından sonra açılır.',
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
    consentAffiliatePost: '(30 gün vade — bugün onaylanan ödemenin komisyonu gelecek ayın aynı günü ödenir; $50 alt limit; self-referral yasaktır).',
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
    kicker: 'Pendaftaran Kandidat Terpilih',
    title: 'Selesaikan pendaftaran undangan Anda',
    subtitle:
      'Aplikasi seleksi Anda telah disetujui. Lengkapi data siswa, unggah bukti pembayaran, dan setujui dokumen hukum wajib di bawah ini.',
    paidOnlyNotice: 'Undangan pribadi terverifikasi — akses dibuka setelah verifikasi pembayaran.',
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
    consentAffiliatePost: '(masa tunggu 30 hari — cair pada tanggal sama bulan berikutnya; minimum $50; self-referral dilarang).',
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

function InviteOnlyGate({
  locale,
  reason,
}: {
  locale: string;
  reason: Extract<VerifyInviteResult, { ok: false }>['reason'];
}) {
  const c = INVITE_GATE_COPY[locale] || INVITE_GATE_COPY.en;
  const joinUrl = getSubdomainUrl('join');
  const isExpired = reason === 'expired';
  const isInvalid = reason === 'malformed' || reason === 'invalid_signature' || reason === 'revoked';

  const heading = isExpired
    ? c.titleExpired
    : isInvalid
      ? c.titleInvalid
      : c.titleMissing;
  const body = isExpired
    ? c.bodyExpired
    : isInvalid
      ? c.bodyInvalid
      : c.bodyMissing;

  return (
    <div className="bg-[#F5F5F5] px-4 py-16 sm:py-24 dark:bg-[#0E0E10]">
      <div className="mx-auto max-w-xl rounded-3xl border border-neutral-200 bg-white p-8 shadow-[0_24px_60px_-28px_rgba(33,33,33,0.18)] sm:p-11 dark:border-white/10 dark:bg-[#151518] dark:shadow-none">
        <div className="flex items-center justify-between gap-3">
          <div className="inline-flex items-center gap-2">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#F1641E] text-white">
              <Layers className="h-4 w-4" />
            </span>
            <span className="font-display text-sm font-bold text-[#212121] dark:text-white">
              Podsy <span className="text-[#F1641E]">Pro</span>
            </span>
          </div>
          <span className="inline-flex items-center gap-1.5 rounded-lg border border-[#F1641E]/30 bg-[#FFF1EB] px-2.5 py-1 text-[11px] font-bold uppercase tracking-wider text-[#C94B0F] dark:border-[#F1641E]/35 dark:bg-[#F1641E]/10 dark:text-[#FF9E6D]">
            {isExpired || isInvalid ? (
              <ShieldAlert className="h-3.5 w-3.5" />
            ) : (
              <Lock className="h-3.5 w-3.5" />
            )}
            <span>{c.kicker}</span>
          </span>
        </div>

        <h1 className="mt-6 font-display text-2xl font-extrabold tracking-tight text-[#212121] sm:text-3xl dark:text-white">
          {heading}
        </h1>
        <p className="mt-3 text-sm leading-relaxed text-neutral-600 dark:text-neutral-300">
          {body}
        </p>

        <ol className="mt-6 space-y-3 rounded-2xl border border-neutral-200 bg-[#F9F9F9] p-5 text-xs leading-relaxed text-neutral-700 dark:border-white/10 dark:bg-[#0E0E10] dark:text-neutral-300">
          <li className="flex items-start gap-3">
            <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-md bg-[#F1641E] font-mono text-[11px] font-bold text-white">
              1
            </span>
            <span>{c.step1}</span>
          </li>
          <li className="flex items-start gap-3">
            <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-md bg-[#212121] font-mono text-[11px] font-bold text-white dark:bg-white/15">
              2
            </span>
            <span>{c.step2}</span>
          </li>
          <li className="flex items-start gap-3">
            <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-md bg-emerald-600 font-mono text-[11px] font-bold text-white">
              <MailCheck className="h-3.5 w-3.5" />
            </span>
            <span>{c.step3}</span>
          </li>
        </ol>

        <div className="mt-8 flex flex-col gap-3">
          <a
            href={joinUrl}
            className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#F1641E] px-6 py-4 text-sm font-bold text-white shadow-[0_12px_28px_-8px_rgba(241,100,30,0.5)] transition hover:bg-[#D95314]"
          >
            <span>{c.applyCta}</span>
            <ArrowRight className="h-4 w-4" />
          </a>

          <div className="flex flex-wrap items-center justify-between gap-2 pt-2 text-xs">
            <Link
              href="/login"
              className="font-semibold text-[#F1641E] underline-offset-4 hover:underline"
            >
              {c.loginCta}
            </Link>
            <Link
              href="/"
              className="font-medium text-neutral-500 transition hover:text-[#212121] dark:text-neutral-400 dark:hover:text-white"
            >
              {c.homeCta}
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}

export default async function RegisterPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ plan?: string; ref?: string; invite?: string }>;
}) {
  const { locale } = await params;
  const sp = await searchParams;
  setRequestLocale(locale);

  const inviteCheck = await verifyEnrollmentInviteToken(sp.invite);
  if (!inviteCheck.ok) {
    return <InviteOnlyGate locale={locale} reason={inviteCheck.reason} />;
  }

  let plans: Plan[] = [];
  const [geoPricing, { instructions, structured }] = await Promise.all([
    getVisitorGeoPricing(locale),
    loadPaymentChannels(locale),
  ]);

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
      initialPlanSlug={inviteCheck.invite.planSlug || sp.plan}
      initialRef={sp.ref || ''}
      inviteToken={sp.invite!.trim()}
      invitedEmail={inviteCheck.invite.email}
      initialFullName={inviteCheck.invite.fullName}
      initialPhone={inviteCheck.invite.phone}
      inviteExpiresAt={inviteCheck.invite.expiresAtIso}
      instructions={instructions}
      paymentChannels={structured}
      copy={ENROLL_COPY[locale] || ENROLL_COPY.en}
    />
  );
}
