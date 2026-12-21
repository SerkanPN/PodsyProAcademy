'use client';

import { useState } from 'react';
import { CheckCircle2, Upload } from 'lucide-react';

interface RetryPaymentProofFormProps {
  planId: string;
  currency: 'USD' | 'TRY' | 'IDR';
  locale: string;
  rejectionReason?: string | null;
}

const MAX_BYTES = 4 * 1024 * 1024;

export function RetryPaymentProofForm({
  planId,
  currency,
  locale,
  rejectionReason,
}: RetryPaymentProofFormProps) {
  const [reference, setReference] = useState('');
  const [file, setFile] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const copy =
    locale === 'tr'
      ? {
          title: 'Yeni Ödeme Kanıtı / Dekont Yükle',
          reasonLabel: 'Önceki inceleme notu:',
          refLabel: 'Ödeme Referansı / TXID / Gönderen Adı *',
          fileLabel: 'Dekont (PNG, JPG, WEBP veya PDF — maks. 4 MB) *',
          btn: 'Yeni Dekontu Gönder',
          tooLarge: 'Dosya boyutu en fazla 4 MB olabilir.',
          success: 'Yeni dekontunuz iletildi! Ekibimiz 24 saat içinde kontrol edip size e-posta gönderecektir.',
        }
      : locale === 'id'
        ? {
            title: 'Unggah Bukti Pembayaran Baru',
            reasonLabel: 'Catatan tinjauan sebelumnya:',
            refLabel: 'Referensi Pembayaran / TXID / Nama Pengirim *',
            fileLabel: 'Bukti (PNG, JPG, WEBP, atau PDF — maks. 4 MB) *',
            btn: 'Kirim Bukti Baru',
            tooLarge: 'Ukuran file maksimal 4 MB.',
            success: 'Bukti baru Anda telah dikirim! Tim kami akan meninjau dalam 24 jam.',
          }
        : {
            title: 'Upload a New Payment Proof',
            reasonLabel: 'Previous review note:',
            refLabel: 'Payment Reference / TXID / Sender Name *',
            fileLabel: 'Proof (PNG, JPG, WEBP, or PDF — max 4 MB) *',
            btn: 'Submit New Proof',
            tooLarge: 'File size must be 4 MB or less.',
            success: 'Your new proof has been submitted! Our team will review it within 24 hours.',
          };

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (!file) {
      setError(copy.fileLabel);
      return;
    }
    if (file.size > MAX_BYTES) {
      setError(copy.tooLarge);
      return;
    }

    setBusy(true);
    try {
      const fd = new FormData();
      fd.append('plan_id', planId);
      fd.append('currency', currency);
      fd.append('reference_note', reference.trim());
      fd.append('receipt', file);

      const res = await fetch('/api/payments/notify', {
        method: 'POST',
        body: fd,
      });

      const contentType = res.headers.get('content-type') || '';
      const json = contentType.includes('application/json') ? await res.json() : null;
      if (!res.ok) {
        throw new Error(json?.error || `Upload failed (${res.status})`);
      }

      setDone(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unexpected error');
    } finally {
      setBusy(false);
    }
  }

  if (done) {
    return (
      <div className="mt-5 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-left text-xs text-emerald-800 dark:border-emerald-500/30 dark:bg-emerald-500/10 dark:text-emerald-200">
        <p className="flex items-center gap-2 font-semibold">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          {copy.success}
        </p>
      </div>
    );
  }

  return (
    <form
      onSubmit={onSubmit}
      className="mt-6 space-y-3 rounded-xl border border-neutral-200 bg-neutral-50 p-4 text-left dark:border-white/10 dark:bg-[#0E0E10]"
    >
      <p className="text-xs font-bold text-[#212121] dark:text-white">{copy.title}</p>
      {rejectionReason && (
        <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-[11px] text-rose-800 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-200">
          <span className="font-semibold">{copy.reasonLabel} </span>
          {rejectionReason}
        </div>
      )}
      <div>
        <label className="mb-1 block text-[11px] font-semibold text-neutral-600 dark:text-neutral-300">
          {copy.refLabel}
        </label>
        <input
          type="text"
          required
          value={reference}
          onChange={(e) => setReference(e.target.value)}
          className="w-full rounded-lg border border-neutral-300 bg-white px-3 py-2 text-xs text-[#212121] outline-none focus:border-[#F1641E] dark:border-white/15 dark:bg-[#151518] dark:text-white"
        />
      </div>
      <div>
        <label className="mb-1 block text-[11px] font-semibold text-neutral-600 dark:text-neutral-300">
          {copy.fileLabel}
        </label>
        <input
          type="file"
          required
          accept="image/png,image/jpeg,image/webp,application/pdf"
          onChange={(e) => setFile(e.target.files?.[0] || null)}
          className="w-full rounded-lg border border-neutral-300 bg-white px-2.5 py-2 text-xs text-[#212121] dark:border-white/15 dark:bg-[#151518] dark:text-white"
        />
      </div>
      {error && (
        <p className="text-xs font-medium text-rose-600 dark:text-rose-400">{error}</p>
      )}
      <button
        type="submit"
        disabled={busy}
        className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-[#F1641E] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#D95314] disabled:opacity-50"
      >
        <Upload className="h-3.5 w-3.5" />
        {busy ? '...' : copy.btn}
      </button>
    </form>
  );
}
