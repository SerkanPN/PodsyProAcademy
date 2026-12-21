'use client';

import { Clock, MailCheck, ShieldCheck, X } from 'lucide-react';
import { Link } from '@/i18n/navigation';

interface PaymentPendingModalProps {
  open: boolean;
  locale: string;
  email?: string;
  planName?: string;
  paymentMethod?: string;
  onClose: () => void;
}

const MODAL_COPY = {
  en: {
    badge: 'Manual Verification Pending',
    title: 'Proof received — account is on hold',
    body: 'Thank you for submitting your payment proof. Your account has been placed in pending status. Our team will manually verify your transfer within 24 hours and send an approval link directly to your email address.',
    etaLabel: 'Estimated review time',
    etaValue: 'Within 24 hours',
    emailLabel: 'Approval link will be sent to',
    methodLabel: 'Selected method',
    planLabel: 'Selected plan',
    supportNote: 'Need urgent help? Email support@podsy.pro.',
    homeBtn: 'Return to Home',
    closeBtn: 'Close',
  },
  tr: {
    badge: 'Manuel Kontrol Bekleniyor',
    title: 'Ödeme kanıtınız alındı — hesabınız beklemeye alındı',
    body: 'Ödeme kanıtınız başarıyla ekibimize ulaştı. Hesabınız geçici olarak bekleme (inceleme) durumuna alındı. Ödemeniz 24 saat içinde manuel olarak kontrol edilecek ve onaylandığında e-posta adresinize giriş/onay linki gönderilecektir.',
    etaLabel: 'Tahmini kontrol süresi',
    etaValue: '24 saat içinde',
    emailLabel: 'Onay linkinin gönderileceği adres',
    methodLabel: 'Ödeme yöntemi',
    planLabel: 'Seçilen paket',
    supportNote: 'Acil destek için support@podsy.pro adresine yazabilirsiniz.',
    homeBtn: 'Ana Sayfaya Dön',
    closeBtn: 'Kapat',
  },
  id: {
    badge: 'Menunggu Verifikasi Manual',
    title: 'Bukti diterima — akun Anda sedang ditinjau',
    body: 'Terima kasih telah mengirim bukti pembayaran. Akun Anda kini berstatus menunggu verifikasi. Tim kami akan memeriksa pembayaran secara manual dalam 24 jam dan mengirimkan tautan persetujuan ke alamat email Anda.',
    etaLabel: 'Estimasi waktu pemeriksaan',
    etaValue: 'Dalam 24 jam',
    emailLabel: 'Tautan persetujuan dikirim ke',
    methodLabel: 'Metode pembayaran',
    planLabel: 'Paket dipilih',
    supportNote: 'Butuh bantuan cepat? Hubungi support@podsy.pro.',
    homeBtn: 'Kembali ke Beranda',
    closeBtn: 'Tutup',
  },
};

export function PaymentPendingModal({
  open,
  locale,
  email,
  planName,
  paymentMethod,
  onClose,
}: PaymentPendingModalProps) {
  if (!open) return null;
  const copy = MODAL_COPY[locale === 'tr' ? 'tr' : locale === 'id' ? 'id' : 'en'];

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="payment-pending-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm"
    >
      <div className="relative w-full max-w-lg rounded-3xl border border-neutral-200 bg-white p-7 shadow-2xl sm:p-9 dark:border-white/15 dark:bg-[#151518]">
        <button
          type="button"
          onClick={onClose}
          aria-label={copy.closeBtn}
          className="absolute right-4 top-4 rounded-lg p-1.5 text-neutral-400 transition hover:bg-neutral-100 hover:text-[#212121] dark:hover:bg-white/10 dark:hover:text-white"
        >
          <X className="h-4 w-4" />
        </button>

        <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#FFF1EB] text-[#F1641E] dark:bg-[#F1641E]/15">
          <MailCheck className="h-6 w-6" aria-hidden="true" />
        </div>

        <p className="mt-4 inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.12em] text-[#F1641E]">
          <Clock className="h-3.5 w-3.5" aria-hidden="true" />
          {copy.badge}
        </p>

        <h2
          id="payment-pending-title"
          className="mt-2 font-display text-2xl font-extrabold tracking-tight text-[#212121] dark:text-white"
        >
          {copy.title}
        </h2>

        <p className="mt-3 text-sm leading-relaxed text-neutral-600 dark:text-neutral-300">
          {copy.body}
        </p>

        <dl className="mt-5 space-y-2 rounded-2xl border border-neutral-200 bg-[#F5F5F5] p-4 text-xs dark:border-white/10 dark:bg-[#0E0E10]">
          <div className="flex items-center justify-between gap-2">
            <dt className="text-neutral-500 dark:text-neutral-400">{copy.etaLabel}</dt>
            <dd className="font-bold text-[#F1641E]">{copy.etaValue}</dd>
          </div>
          {email && (
            <div className="flex items-center justify-between gap-2">
              <dt className="text-neutral-500 dark:text-neutral-400">{copy.emailLabel}</dt>
              <dd className="font-mono font-semibold text-[#212121] dark:text-white">{email}</dd>
            </div>
          )}
          {planName && (
            <div className="flex items-center justify-between gap-2">
              <dt className="text-neutral-500 dark:text-neutral-400">{copy.planLabel}</dt>
              <dd className="font-semibold text-[#212121] dark:text-white">{planName}</dd>
            </div>
          )}
          {paymentMethod && (
            <div className="flex items-center justify-between gap-2">
              <dt className="text-neutral-500 dark:text-neutral-400">{copy.methodLabel}</dt>
              <dd className="font-semibold uppercase text-[#212121] dark:text-white">
                {paymentMethod}
              </dd>
            </div>
          )}
        </dl>

        <p className="mt-4 flex items-center gap-1.5 text-[11px] text-neutral-500 dark:text-neutral-400">
          <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-emerald-500" aria-hidden="true" />
          <span>{copy.supportNote}</span>
        </p>

        <div className="mt-6 flex flex-wrap gap-3">
          <Link
            href="/"
            className="flex-1 rounded-xl bg-[#F1641E] px-5 py-3 text-center text-xs font-bold text-white transition hover:bg-[#D95314]"
          >
            {copy.homeBtn}
          </Link>
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl border border-neutral-300 px-5 py-3 text-xs font-semibold text-[#212121] transition hover:border-[#212121] dark:border-white/15 dark:text-white dark:hover:border-white/40"
          >
            {copy.closeBtn}
          </button>
        </div>
      </div>
    </div>
  );
}
