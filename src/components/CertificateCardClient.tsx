'use client';

import { useState } from 'react';
import { Award, CheckCircle2, Download, ExternalLink, Printer, ShieldAlert } from 'lucide-react';
import type { CertificateRecord } from '@/lib/types';

interface CertificateCardClientProps {
  initialCertificate: CertificateRecord | null;
  completedLessons: number;
  totalLessons: number;
  locale: string;
  verifyBaseUrl: string;
  canSelfIssue: boolean;
  certificatesReady: boolean;
}

export function CertificateCardClient({
  initialCertificate,
  completedLessons,
  totalLessons,
  locale,
  verifyBaseUrl,
  canSelfIssue,
  certificatesReady,
}: CertificateCardClientProps) {
  const [cert, setCert] = useState<CertificateRecord | null>(initialCertificate);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const pct = totalLessons > 0 ? Math.min(100, Math.round((completedLessons / totalLessons) * 100)) : 0;
  const eligible = canSelfIssue || (totalLessons > 0 && completedLessons >= totalLessons);

  const copy =
    locale === 'tr'
      ? {
          heading: 'Katılım Sertifikası',
          subheading: 'Tüm yayınlanan akademi derslerini tamamladığınızda doğrulanabilir katılım sertifikanızı oluşturabilirsiniz.',
          disclaimer: 'Resmi diploma değildir; Digital Art House LTD — United Kingdom tarafından düzenlenen dijital katılım belgesidir.',
          progressLabel: 'Ders Tamamlama İlerlemesi',
          lessonsUnit: 'ders',
          issueBtn: 'Sertifikamı Oluştur',
          issuing: 'Oluşturuluyor...',
          downloadPng: 'PNG İndir',
          printPdf: 'Yazdır / PDF Kaydet',
          verifyLink: 'Doğrulama Sayfası',
          codeLabel: 'Sertifika No',
          dateLabel: 'Düzenlenme Tarihi',
          revokedNotice: 'Bu sertifika iptal edilmiştir. Detaylar için support@podsy.pro ile iletişime geçin.',
          lockedHint: 'Sertifikanız, tüm yayınlanan dersleri tamamladığınızda aktif olacaktır.',
          notReady: 'Sertifika sistemi veritabanı kurulumu bekleniyor.',
        }
      : locale === 'id'
        ? {
            heading: 'Sertifikat Partisipasi',
            subheading: 'Setelah menyelesaikan semua pelajaran yang diterbitkan, Anda dapat membuat sertifikat partisipasi yang dapat diverifikasi.',
            disclaimer: 'Bukan ijazah akademik; sertifikat partisipasi digital oleh Digital Art House LTD — United Kingdom.',
            progressLabel: 'Progres Pelajaran',
            lessonsUnit: 'pelajaran',
            issueBtn: 'Terbitkan Sertifikat',
            issuing: 'Memproses...',
            downloadPng: 'Unduh PNG',
            printPdf: 'Cetak / Simpan PDF',
            verifyLink: 'Halaman Verifikasi',
            codeLabel: 'Nomor Sertifikat',
            dateLabel: 'Tanggal Terbit',
            revokedNotice: 'Sertifikat ini telah dicabut. Hubungi support@podsy.pro untuk informasi lebih lanjut.',
            lockedHint: 'Sertifikat akan terbuka setelah semua pelajaran selesai.',
            notReady: 'Sistem sertifikat sedang disiapkan.',
          }
        : {
            heading: 'Certificate of Participation',
            subheading: 'Complete all published academy lessons to generate your verifiable Certificate of Participation.',
            disclaimer: 'Non-academic digital Certificate of Participation issued by Digital Art House LTD — United Kingdom.',
            progressLabel: 'Lesson Completion Progress',
            lessonsUnit: 'lessons',
            issueBtn: 'Generate My Certificate',
            issuing: 'Generating...',
            downloadPng: 'Download PNG',
            printPdf: 'Print / Save PDF',
            verifyLink: 'Verification Page',
            codeLabel: 'Certificate No',
            dateLabel: 'Issued Date',
            revokedNotice: 'This certificate has been revoked. Contact support@podsy.pro for details.',
            lockedHint: 'Your certificate unlocks once all published lessons are completed.',
            notReady: 'Certificate system database setup is pending.',
          };

  async function handleIssue() {
    setBusy(true);
    setError(null);
    try {
      const res = await fetch('/api/certificates/issue', { method: 'POST' });
      const json = await res.json();
      if (!res.ok) {
        throw new Error(json.error || 'Failed to issue certificate');
      }
      setCert(json.certificate);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unexpected error');
    } finally {
      setBusy(false);
    }
  }

  function handleDownloadPng() {
    if (!cert) return;
    const canvas = document.createElement('canvas');
    canvas.width = 1600;
    canvas.height = 1130;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Background
    ctx.fillStyle = '#0f0f12';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Subtle warm radial glow
    const grad = ctx.createRadialGradient(800, 320, 80, 800, 565, 900);
    grad.addColorStop(0, 'rgba(241, 100, 30, 0.16)');
    grad.addColorStop(1, 'rgba(15, 15, 18, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Outer & inner frames
    ctx.strokeStyle = '#F1641E';
    ctx.lineWidth = 6;
    ctx.strokeRect(48, 48, canvas.width - 96, canvas.height - 96);
    ctx.strokeStyle = 'rgba(255,255,255,0.22)';
    ctx.lineWidth = 2;
    ctx.strokeRect(72, 72, canvas.width - 144, canvas.height - 144);

    // Brand header
    ctx.textAlign = 'center';
    ctx.fillStyle = '#F1641E';
    ctx.font = 'bold 24px Inter, Arial, sans-serif';
    ctx.fillText('PODSY PRO DIGITAL ART ACADEMY', 800, 190);

    ctx.fillStyle = '#a1a1aa';
    ctx.font = '500 20px Inter, Arial, sans-serif';
    ctx.fillText('DIGITAL ART HOUSE LTD — UNITED KINGDOM', 800, 228);

    // Title
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 64px Georgia, serif';
    ctx.fillText('Certificate of Participation', 800, 360);

    ctx.fillStyle = '#d4d4d8';
    ctx.font = '400 24px Inter, Arial, sans-serif';
    ctx.fillText('This certifies that', 800, 445);

    // Recipient
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 58px Georgia, serif';
    ctx.fillText(cert.recipient_name, 800, 540);

    // Divider line
    ctx.strokeStyle = '#F1641E';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(460, 578);
    ctx.lineTo(1140, 578);
    ctx.stroke();

    ctx.fillStyle = '#d4d4d8';
    ctx.font = '400 24px Inter, Arial, sans-serif';
    ctx.fillText('has actively participated in and completed the curriculum of', 800, 645);

    ctx.fillStyle = '#fb923c';
    ctx.font = 'bold 34px Inter, Arial, sans-serif';
    ctx.fillText(cert.program_title, 800, 705);

    // Footer metadata
    const issuedStr = new Date(cert.issued_at).toLocaleDateString('en-GB', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    });
    const verifyUrl = `${verifyBaseUrl.replace(/\/$/, '')}/verify/${cert.certificate_code}`;

    ctx.fillStyle = '#a1a1aa';
    ctx.font = '500 18px monospace';
    ctx.textAlign = 'left';
    ctx.fillText(`CERTIFICATE NO: ${cert.certificate_code}`, 130, 920);
    ctx.fillText(`ISSUED: ${issuedStr}`, 130, 956);

    ctx.textAlign = 'right';
    ctx.fillText('VERIFY AT:', 1470, 920);
    ctx.fillStyle = '#ffffff';
    ctx.fillText(verifyUrl, 1470, 956);

    ctx.textAlign = 'center';
    ctx.fillStyle = '#71717a';
    ctx.font = '400 16px Inter, Arial, sans-serif';
    ctx.fillText(
      'Non-academic digital Certificate of Participation. Not an accredited diploma or degree.',
      800,
      1030
    );

    const link = document.createElement('a');
    link.download = `${cert.certificate_code}.png`;
    link.href = canvas.toDataURL('image/png');
    link.click();
  }

  const verifyHref = cert ? `/verify/${cert.certificate_code}` : '';

  return (
    <div className="rounded-2xl border border-neutral-200 bg-white p-6 dark:border-white/10 dark:bg-[#151518]">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
        <div className="flex items-start gap-3">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#FFF1EB] text-[#F1641E] dark:bg-[#F1641E]/15">
            <Award className="h-5 w-5" />
          </span>
          <div>
            <h2 className="font-display text-lg font-bold text-[#212121] dark:text-white">
              {copy.heading}
            </h2>
            <p className="mt-1 text-xs text-neutral-500 dark:text-neutral-400">
              {copy.subheading}
            </p>
          </div>
        </div>
        <span className="font-mono text-xs font-bold tabular-nums text-[#F1641E] whitespace-nowrap">
          {completedLessons}/{totalLessons} {copy.lessonsUnit} ({pct}%)
        </span>
      </div>

      {/* Progress Bar */}
      <div className="mt-4">
        <div className="flex items-center justify-between text-[11px] font-medium text-neutral-500 dark:text-neutral-400">
          <span>{copy.progressLabel}</span>
          <span>{pct}%</span>
        </div>
        <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-neutral-200 dark:bg-white/10">
          <div
            className="h-full rounded-full bg-[#F1641E] transition-all"
            style={{ width: `${pct}%` }}
          />
        </div>
      </div>

      {!certificatesReady && (
        <p className="mt-4 rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs text-amber-800 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-200">
          {copy.notReady}
        </p>
      )}

      {cert && cert.status === 'revoked' && (
        <div className="mt-4 flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-800 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-200">
          <ShieldAlert className="h-4 w-4 shrink-0" />
          {copy.revokedNotice}
        </div>
      )}

      {cert && cert.status === 'valid' && (
        <div className="mt-5 space-y-4">
          {/* Printable Certificate Preview */}
          <div className="rounded-2xl border-2 border-[#F1641E]/70 bg-[#0F0F12] p-6 text-center text-white sm:p-8 print:border-4 print:bg-white print:text-black">
            <p className="text-[10px] font-bold uppercase tracking-[0.22em] text-[#F1641E]">
              Podsy Pro Digital Art Academy
            </p>
            <p className="mt-1 text-[10px] uppercase tracking-[0.14em] text-neutral-400">
              Digital Art House LTD — United Kingdom
            </p>
            <h3 className="mt-4 font-serif text-2xl font-bold sm:text-3xl">
              Certificate of Participation
            </h3>
            <p className="mt-3 text-xs text-neutral-400">This certifies that</p>
            <p className="mt-1 font-serif text-xl font-bold text-white sm:text-2xl print:text-black">
              {cert.recipient_name}
            </p>
            <div className="mx-auto mt-3 h-0.5 w-32 bg-[#F1641E]" />
            <p className="mt-3 text-xs font-semibold text-orange-300 print:text-orange-700">
              {cert.program_title}
            </p>
            <div className="mt-5 flex flex-wrap items-center justify-center gap-4 text-[11px] font-mono text-neutral-400">
              <span>
                {copy.codeLabel}:{' '}
                <strong className="text-white print:text-black">{cert.certificate_code}</strong>
              </span>
              <span>
                {copy.dateLabel}:{' '}
                <strong className="text-white print:text-black">
                  {new Date(cert.issued_at).toLocaleDateString()}
                </strong>
              </span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 print:hidden">
            <button
              type="button"
              onClick={handleDownloadPng}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#F1641E] px-4 py-2 text-xs font-semibold text-white transition hover:bg-[#D95314]"
            >
              <Download className="h-3.5 w-3.5" />
              {copy.downloadPng}
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 rounded-xl border border-neutral-300 bg-white px-4 py-2 text-xs font-semibold text-neutral-800 transition hover:border-[#F1641E] dark:border-white/15 dark:bg-white/[0.06] dark:text-white"
            >
              <Printer className="h-3.5 w-3.5" />
              {copy.printPdf}
            </button>
            <a
              href={verifyHref}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-300 bg-emerald-50 px-4 py-2 text-xs font-semibold text-emerald-800 transition hover:bg-emerald-100 dark:border-emerald-500/30 dark:bg-emerald-500/10 dark:text-emerald-300"
            >
              <CheckCircle2 className="h-3.5 w-3.5" />
              {copy.verifyLink}
              <ExternalLink className="h-3 w-3" />
            </a>
          </div>
        </div>
      )}

      {!cert && certificatesReady && (
        <div className="mt-4 flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <p className="text-xs text-neutral-500 dark:text-neutral-400">
            {eligible ? copy.disclaimer : copy.lockedHint}
          </p>
          <button
            type="button"
            disabled={!eligible || busy}
            onClick={handleIssue}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#F1641E] px-4 py-2 text-xs font-semibold text-white transition hover:bg-[#D95314] disabled:cursor-not-allowed disabled:opacity-40 whitespace-nowrap shrink-0"
          >
            <Award className="h-3.5 w-3.5" />
            {busy ? copy.issuing : copy.issueBtn}
          </button>
        </div>
      )}

      {error && (
        <p className="mt-3 text-xs font-medium text-rose-600 dark:text-rose-400">{error}</p>
      )}
    </div>
  );
}
