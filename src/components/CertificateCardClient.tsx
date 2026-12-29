'use client';

import { useEffect, useState } from 'react';
import QRCode from 'qrcode';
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

function drawCornerOrnament(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  scaleX: number,
  scaleY: number
) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scaleX, scaleY);
  ctx.strokeStyle = '#d4af37';
  ctx.lineWidth = 3.5;

  // Outer L filigree
  ctx.beginPath();
  ctx.moveTo(0, 120);
  ctx.lineTo(0, 0);
  ctx.lineTo(120, 0);
  ctx.stroke();

  // Inner curved flourish
  ctx.lineWidth = 2.2;
  ctx.strokeStyle = '#f5d78e';
  ctx.beginPath();
  ctx.moveTo(16, 95);
  ctx.quadraticCurveTo(16, 16, 95, 16);
  ctx.stroke();

  // Diamond jewel accent
  ctx.fillStyle = '#f5d78e';
  ctx.beginPath();
  ctx.moveTo(32, 16);
  ctx.lineTo(44, 28);
  ctx.lineTo(32, 40);
  ctx.lineTo(20, 28);
  ctx.closePath();
  ctx.fill();

  // Delicate spiral dots
  ctx.beginPath();
  ctx.arc(64, 28, 4.5, 0, Math.PI * 2);
  ctx.arc(28, 64, 4.5, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

function drawGoldSeal(ctx: CanvasRenderingContext2D, cx: number, cy: number, radius: number) {
  ctx.save();

  // Ribbon tails behind seal
  const ribbonGrad = ctx.createLinearGradient(cx - 50, cy, cx + 50, cy + 165);
  ribbonGrad.addColorStop(0, '#9b7225');
  ribbonGrad.addColorStop(0.5, '#d4af37');
  ribbonGrad.addColorStop(1, '#785414');
  ctx.fillStyle = ribbonGrad;

  ctx.beginPath();
  ctx.moveTo(cx - 48, cy + 25);
  ctx.lineTo(cx - 68, cy + 150);
  ctx.lineTo(cx - 32, cy + 128);
  ctx.lineTo(cx - 6, cy + 152);
  ctx.lineTo(cx - 6, cy + 25);
  ctx.closePath();
  ctx.fill();

  ctx.beginPath();
  ctx.moveTo(cx + 6, cy + 25);
  ctx.lineTo(cx + 6, cy + 152);
  ctx.lineTo(cx + 32, cy + 128);
  ctx.lineTo(cx + 68, cy + 150);
  ctx.lineTo(cx + 48, cy + 25);
  ctx.closePath();
  ctx.fill();

  // Scalloped outer medallion
  const teeth = 28;
  const outerGrad = ctx.createRadialGradient(cx - 25, cy - 25, 10, cx, cy, radius + 14);
  outerGrad.addColorStop(0, '#fff2c2');
  outerGrad.addColorStop(0.45, '#d4af37');
  outerGrad.addColorStop(1, '#785414');
  ctx.fillStyle = outerGrad;
  ctx.beginPath();
  for (let i = 0; i <= teeth * 2; i += 1) {
    const angle = (i * Math.PI) / teeth;
    const r = i % 2 === 0 ? radius + 11 : radius - 2;
    const px = cx + Math.cos(angle) * r;
    const py = cy + Math.sin(angle) * r;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();

  // Inner dark ring
  ctx.fillStyle = '#15120c';
  ctx.beginPath();
  ctx.arc(cx, cy, radius - 16, 0, Math.PI * 2);
  ctx.fill();

  // Gold bezel inside dark ring
  ctx.strokeStyle = '#f5d78e';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(cx, cy, radius - 24, 0, Math.PI * 2);
  ctx.stroke();

  // Center text
  ctx.fillStyle = '#f5d78e';
  ctx.textAlign = 'center';
  ctx.font = 'bold 16px Inter, Arial, sans-serif';
  ctx.fillText('VERIFIED', cx, cy - 22);
  ctx.font = 'bold 34px Georgia, serif';
  ctx.fillStyle = '#fff2c2';
  ctx.fillText('PRO', cx, cy + 12);
  ctx.font = 'bold 13px Inter, Arial, sans-serif';
  ctx.fillStyle = '#d4af37';
  ctx.fillText('PODSY ACADEMY', cx, cy + 36);

  ctx.restore();
}

function CornerSvg({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 80 80"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      <path d="M4 76V4H76" stroke="#d4af37" strokeWidth="2.5" />
      <path d="M12 62Q12 12 62 12" stroke="#f5d78e" strokeWidth="1.5" />
      <path d="M22 12L30 20L22 28L14 20Z" fill="#f5d78e" />
      <circle cx="44" cy="20" r="2.5" fill="#d4af37" />
      <circle cx="20" cy="44" r="2.5" fill="#d4af37" />
    </svg>
  );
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
  const [qrDataUrl, setQrDataUrl] = useState<string>('');

  const pct = totalLessons > 0 ? Math.min(100, Math.round((completedLessons / totalLessons) * 100)) : 0;
  const eligible = canSelfIssue || (totalLessons > 0 && completedLessons >= totalLessons);

  const verifyUrl = cert
    ? `${verifyBaseUrl.replace(/\/$/, '')}/verify/${cert.certificate_code}`
    : '';

  useEffect(() => {
    let active = true;
    if (!verifyUrl) {
      setQrDataUrl('');
      return;
    }
    QRCode.toDataURL(verifyUrl, {
      width: 240,
      margin: 1,
      errorCorrectionLevel: 'M',
      color: {
        dark: '#16120b',
        light: '#fdf6e3',
      },
    })
      .then((url) => {
        if (active) setQrDataUrl(url);
      })
      .catch(() => {
        if (active) setQrDataUrl('');
      });
    return () => {
      active = false;
    };
  }, [verifyUrl]);

  const copy =
    locale === 'tr'
      ? {
          heading: 'Katılım Sertifikası',
          subheading:
            'Tüm yayınlanan akademi derslerini tamamladığınızda QR doğrulamalı özel tasarım katılım sertifikanızı oluşturabilirsiniz.',
          disclaimer:
            'Resmi diploma değildir; Digital Art House (Tasarım ve Teknoloji Topluluğu) tarafından düzenlenen dijital katılım belgesidir.',
          progressLabel: 'Ders Tamamlama İlerlemesi',
          lessonsUnit: 'ders',
          issueBtn: 'Sertifikamı Oluştur',
          issuing: 'Oluşturuluyor...',
          downloadPng: 'Yüksek Çözünürlüklü PNG İndir',
          printPdf: 'Yazdır / PDF Kaydet',
          verifyLink: 'Doğrulama Sayfası',
          codeLabel: 'Sertifika No',
          dateLabel: 'Düzenlenme Tarihi',
          revokedNotice:
            'Bu sertifika iptal edilmiştir. Detaylar için support@podsy.pro ile iletişime geçin.',
          lockedHint: 'Sertifikanız, tüm yayınlanan dersleri tamamladığınızda aktif olacaktır.',
          notReady: 'Sertifikanız şu an hazırlanıyor.',
          scanLabel: 'DOĞRULAMAK İÇİN TARA',
        }
      : locale === 'id'
        ? {
            heading: 'Sertifikat Partisipasi',
            subheading:
              'Setelah menyelesaikan semua pelajaran, buat sertifikat partisipasi mewah lengkap dengan kode QR verifikasi.',
            disclaimer:
              'Bukan ijazah akademik; sertifikat partisipasi digital oleh Digital Art House (Komunitas Desain & Teknologi).',
            progressLabel: 'Progres Pelajaran',
            lessonsUnit: 'pelajaran',
            issueBtn: 'Terbitkan Sertifikat',
            issuing: 'Memproses...',
            downloadPng: 'Unduh PNG Resolusi Tinggi',
            printPdf: 'Cetak / Simpan PDF',
            verifyLink: 'Halaman Verifikasi',
            codeLabel: 'Nomor Sertifikat',
            dateLabel: 'Tanggal Terbit',
            revokedNotice:
              'Sertifikat ini telah dicabut. Hubungi support@podsy.pro untuk informasi lebih lanjut.',
            lockedHint: 'Sertifikat akan terbuka setelah semua pelajaran selesai.',
            notReady: 'Sistem sertifikat sedang disiapkan.',
            scanLabel: 'PINDAI UNTUK VERIFIKASI',
          }
        : {
            heading: 'Certificate of Participation',
            subheading:
              'Complete all published academy lessons to unlock your luxury QR-verified Certificate of Participation.',
            disclaimer:
              'Non-academic digital Certificate of Participation issued by Digital Art House (Design & Technology Community).',
            progressLabel: 'Lesson Completion Progress',
            lessonsUnit: 'lessons',
            issueBtn: 'Generate My Certificate',
            issuing: 'Generating...',
            downloadPng: 'Download High-Res PNG',
            printPdf: 'Print / Save PDF',
            verifyLink: 'Verification Page',
            codeLabel: 'Certificate No',
            dateLabel: 'Issued Date',
            revokedNotice:
              'This certificate has been revoked. Contact support@podsy.pro for details.',
            lockedHint: 'Your certificate unlocks once all published lessons are completed.',
            notReady: 'Certificate system database setup is pending.',
            scanLabel: 'SCAN TO VERIFY',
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

  async function handleDownloadPng() {
    if (!cert) return;
    const W = 2400;
    const H = 1700;
    const canvas = document.createElement('canvas');
    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // 1. Rich obsidian midnight background
    const bgGrad = ctx.createLinearGradient(0, 0, W, H);
    bgGrad.addColorStop(0, '#090a0e');
    bgGrad.addColorStop(0.5, '#111218');
    bgGrad.addColorStop(1, '#08090c');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, W, H);

    // 2. Subtle diamond lattice watermark
    ctx.save();
    ctx.strokeStyle = 'rgba(212, 175, 55, 0.045)';
    ctx.lineWidth = 1.5;
    for (let x = -H; x < W + H; x += 110) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x + H, H);
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(x, H);
      ctx.lineTo(x + H, 0);
      ctx.stroke();
    }
    ctx.restore();

    // 3. Warm champagne spotlight behind recipient
    const spot = ctx.createRadialGradient(W / 2, 540, 80, W / 2, 620, 1080);
    spot.addColorStop(0, 'rgba(212, 175, 55, 0.16)');
    spot.addColorStop(0.5, 'rgba(155, 114, 37, 0.06)');
    spot.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = spot;
    ctx.fillRect(0, 0, W, H);

    // 4. Triple metallic gold bevel borders
    const borderGrad = ctx.createLinearGradient(0, 0, W, H);
    borderGrad.addColorStop(0, '#9b7225');
    borderGrad.addColorStop(0.3, '#f5d78e');
    borderGrad.addColorStop(0.6, '#d4af37');
    borderGrad.addColorStop(1, '#785414');

    ctx.strokeStyle = borderGrad;
    ctx.lineWidth = 14;
    ctx.strokeRect(48, 48, W - 96, H - 96);

    ctx.strokeStyle = 'rgba(245, 215, 142, 0.5)';
    ctx.lineWidth = 3;
    ctx.strokeRect(78, 78, W - 156, H - 156);

    ctx.strokeStyle = '#d4af37';
    ctx.lineWidth = 2;
    ctx.strokeRect(94, 94, W - 188, H - 188);

    // 5. Filigree corner ornaments
    drawCornerOrnament(ctx, 112, 112, 1, 1);
    drawCornerOrnament(ctx, W - 112, 112, -1, 1);
    drawCornerOrnament(ctx, 112, H - 112, 1, -1);
    drawCornerOrnament(ctx, W - 112, H - 112, -1, -1);

    // 6. Top academy crest emblem
    ctx.save();
    ctx.translate(W / 2, 210);
    ctx.fillStyle = '#d4af37';
    ctx.beginPath();
    ctx.moveTo(0, -48);
    ctx.lineTo(42, -24);
    ctx.lineTo(36, 28);
    ctx.lineTo(0, 50);
    ctx.lineTo(-36, 28);
    ctx.lineTo(-42, -24);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#0e0f14';
    ctx.beginPath();
    ctx.moveTo(0, -34);
    ctx.lineTo(30, -16);
    ctx.lineTo(25, 20);
    ctx.lineTo(0, 36);
    ctx.lineTo(-25, 20);
    ctx.lineTo(-30, -16);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#f5d78e';
    ctx.font = 'bold 34px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText('P', 0, 12);
    ctx.restore();

    // 7. Institutional Header
    ctx.textAlign = 'center';
    ctx.fillStyle = '#f5d78e';
    ctx.font = 'bold 30px Inter, Arial, sans-serif';
    ctx.fillText('PODSY PRO  •  DIGITAL ART ACADEMY', W / 2, 318);

    ctx.fillStyle = '#a89a78';
    ctx.font = '500 22px Inter, Arial, sans-serif';
    ctx.fillText('DIGITAL ART HOUSE  —  DESIGN & TECHNOLOGY COMMUNITY', W / 2, 358);

    // Ornamental divider line
    const lineGrad = ctx.createLinearGradient(720, 0, 1680, 0);
    lineGrad.addColorStop(0, 'rgba(212,175,55,0)');
    lineGrad.addColorStop(0.5, '#f5d78e');
    lineGrad.addColorStop(1, 'rgba(212,175,55,0)');
    ctx.strokeStyle = lineGrad;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(720, 392);
    ctx.lineTo(1680, 392);
    ctx.stroke();

    // 8. Calligraphic Title
    ctx.fillStyle = '#fdf6e3';
    ctx.font = 'bold 92px Georgia, serif';
    ctx.fillText('Certificate of Participation', W / 2, 515);

    ctx.fillStyle = '#d4af37';
    ctx.font = 'italic 30px Georgia, serif';
    ctx.fillText('This prestigious record certifies that', W / 2, 600);

    // 9. Recipient Name in champagne gold gradient
    const nameGrad = ctx.createLinearGradient(700, 660, 1700, 740);
    nameGrad.addColorStop(0, '#f5d78e');
    nameGrad.addColorStop(0.5, '#fff4cf');
    nameGrad.addColorStop(1, '#d4af37');
    ctx.fillStyle = nameGrad;
    ctx.font = 'bold 88px Georgia, serif';
    ctx.fillText(cert.recipient_name, W / 2, 725);

    // Name underline
    ctx.strokeStyle = lineGrad;
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.moveTo(640, 768);
    ctx.lineTo(1760, 768);
    ctx.stroke();

    // 10. Program Description
    ctx.fillStyle = '#dcd4be';
    ctx.font = '400 28px Inter, Arial, sans-serif';
    ctx.fillText(
      'has actively completed the curriculum requirements and practical modules of',
      W / 2,
      845
    );

    ctx.fillStyle = '#f5d78e';
    ctx.font = 'bold 46px Inter, Arial, sans-serif';
    ctx.fillText(cert.program_title, W / 2, 918);

    // Program Highlights Ribbon
    ctx.fillStyle = 'rgba(212, 175, 55, 0.12)';
    ctx.strokeStyle = 'rgba(212, 175, 55, 0.45)';
    ctx.lineWidth = 2;
    ctx.fillRect(460, 962, 1480, 56);
    ctx.strokeRect(460, 962, 1480, 56);

    ctx.fillStyle = '#e5d3a3';
    ctx.font = '600 20px Inter, Arial, sans-serif';
    ctx.fillText(
      '365-DAY GUIDED WORKFLOW   •   DIGITAL STORE ARCHITECTURE   •   SEO & LISTING MASTERY',
      W / 2,
      998
    );

    // 11. Signatures (left & right) + Center Embossed Gold Seal
    drawGoldSeal(ctx, W / 2, 1210, 98);

    // Left signature
    ctx.strokeStyle = '#9b7225';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(360, 1275);
    ctx.lineTo(840, 1275);
    ctx.stroke();
    ctx.fillStyle = '#f5d78e';
    ctx.font = 'italic 44px Georgia, serif';
    ctx.fillText('Executive Director', 600, 1252);
    ctx.fillStyle = '#a89a78';
    ctx.font = 'bold 18px Inter, Arial, sans-serif';
    ctx.fillText('PODSY PRO ACADEMY', 600, 1308);
    ctx.font = '400 17px Inter, Arial, sans-serif';
    ctx.fillText('Digital Art House', 600, 1336);

    // Right signature
    ctx.beginPath();
    ctx.moveTo(1560, 1275);
    ctx.lineTo(2040, 1275);
    ctx.stroke();
    ctx.fillStyle = '#f5d78e';
    ctx.font = 'italic 44px Georgia, serif';
    ctx.fillText('Curriculum Board', 1800, 1252);
    ctx.fillStyle = '#a89a78';
    ctx.font = 'bold 18px Inter, Arial, sans-serif';
    ctx.fillText('COMMUNITY STANDARDS', 1800, 1308);
    ctx.font = '400 17px Inter, Arial, sans-serif';
    ctx.fillText('Design & Tech Community', 1800, 1336);

    // 12. Bottom Metadata Bar + Scannable QR Code
    const issuedStr = new Date(cert.issued_at).toLocaleDateString('en-GB', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    });

    ctx.textAlign = 'left';
    ctx.fillStyle = '#a89a78';
    ctx.font = 'bold 19px monospace';
    ctx.fillText(`SERIAL NO  :  ${cert.certificate_code}`, 170, 1465);
    ctx.fillText(`ISSUE DATE :  ${issuedStr}`, 170, 1502);
    ctx.fillStyle = '#dcd4be';
    ctx.font = '500 18px monospace';
    ctx.fillText(`VERIFY URL :  ${verifyUrl}`, 170, 1540);

    // Draw real scannable QR code on canvas right
    let qrImgSrc = qrDataUrl;
    if (!qrImgSrc) {
      qrImgSrc = await QRCode.toDataURL(verifyUrl, {
        width: 240,
        margin: 1,
        color: { dark: '#16120b', light: '#fdf6e3' },
      });
    }
    if (qrImgSrc) {
      await new Promise<void>((resolve) => {
        const img = new Image();
        img.onload = () => {
          ctx.fillStyle = '#fdf6e3';
          ctx.fillRect(2050, 1378, 178, 178);
          ctx.strokeStyle = '#d4af37';
          ctx.lineWidth = 4;
          ctx.strokeRect(2050, 1378, 178, 178);
          ctx.drawImage(img, 2060, 1388, 158, 158);
          ctx.textAlign = 'center';
          ctx.fillStyle = '#f5d78e';
          ctx.font = 'bold 14px Inter, Arial, sans-serif';
          ctx.fillText('SCAN TO VERIFY', 2139, 1579);
          resolve();
        };
        img.onerror = () => resolve();
        img.src = qrImgSrc;
      });
    }

    // Honest non-academic disclaimer
    ctx.textAlign = 'center';
    ctx.fillStyle = '#78716c';
    ctx.font = '400 18px Inter, Arial, sans-serif';
    ctx.fillText(
      'Non-academic digital Certificate of Participation issued by Digital Art House (Design & Technology Community). Not a government-accredited diploma or university degree.',
      W / 2,
      1618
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
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-100 text-amber-700 dark:bg-amber-500/15 dark:text-amber-300">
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
            className="h-full rounded-full bg-gradient-to-r from-[#d4af37] to-[#F1641E] transition-all"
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
        <div className="mt-6 space-y-5">
          {/* Ornate Luxury Certificate Preview */}
          <div className="relative overflow-hidden rounded-2xl border-[3px] border-[#d4af37] bg-gradient-to-br from-[#090a0e] via-[#12131a] to-[#08090c] p-2 shadow-2xl print:shadow-none">
            <div className="relative rounded-xl border border-[#f5d78e]/50 px-5 py-8 text-center text-[#fdf6e3] sm:px-10 sm:py-10">
              {/* Subtle radial champagne glow */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_50%_30%,rgba(212,175,55,0.16),transparent_65%)]"
              />

              {/* Corner filigree SVG ornaments */}
              <CornerSvg className="pointer-events-none absolute left-2 top-2 h-10 w-10 sm:h-12 sm:w-12" />
              <CornerSvg className="pointer-events-none absolute right-2 top-2 h-10 w-10 -scale-x-100 sm:h-12 sm:w-12" />
              <CornerSvg className="pointer-events-none absolute bottom-2 left-2 h-10 w-10 -scale-y-100 sm:h-12 sm:w-12" />
              <CornerSvg className="pointer-events-none absolute bottom-2 right-2 h-10 w-10 -scale-x-100 -scale-y-100 sm:h-12 sm:w-12" />

              <div className="relative z-10">
                {/* Academy Crest */}
                <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl border-2 border-[#f5d78e] bg-[#0e0f14] shadow-[0_0_24px_rgba(212,175,55,0.3)]">
                  <span className="font-serif text-xl font-bold text-[#f5d78e]">P</span>
                </div>

                <p className="mt-4 text-[10px] font-bold uppercase tracking-[0.28em] text-[#f5d78e] sm:text-xs">
                  Podsy Pro • Digital Art Academy
                </p>
                <p className="mt-1 text-[9px] uppercase tracking-[0.2em] text-[#a89a78]">
                  Digital Art House — Design &amp; Technology Community
                </p>

                <div className="mx-auto mt-4 h-px w-48 bg-gradient-to-r from-transparent via-[#f5d78e] to-transparent" />

                <h3 className="mt-5 font-serif text-2xl font-bold tracking-tight text-[#fdf6e3] sm:text-4xl">
                  Certificate of Participation
                </h3>
                <p className="mt-2 font-serif text-xs italic text-[#d4af37]">
                  This prestigious record certifies that
                </p>

                <p className="mt-3 bg-gradient-to-r from-[#f5d78e] via-[#fff5d1] to-[#d4af37] bg-clip-text font-serif text-2xl font-extrabold text-transparent sm:text-4xl">
                  {cert.recipient_name}
                </p>

                <div className="mx-auto mt-3 h-[2px] w-56 bg-gradient-to-r from-transparent via-[#d4af37] to-transparent" />

                <p className="mt-4 text-xs text-[#dcd4be]">
                  has actively completed the curriculum requirements and practical modules of
                </p>
                <p className="mt-1.5 text-sm font-bold text-[#f5d78e] sm:text-lg">
                  {cert.program_title}
                </p>

                {/* Program Highlights Ribbon */}
                <div className="mx-auto mt-4 inline-flex flex-wrap items-center justify-center gap-x-3 gap-y-1 border border-[#d4af37]/40 bg-[#d4af37]/10 px-4 py-1.5 text-[10px] font-semibold uppercase tracking-[0.14em] text-[#e8d5a4]">
                  <span>365-Day Guided Workflow</span>
                  <span aria-hidden="true">•</span>
                  <span>Digital Store Architecture</span>
                  <span aria-hidden="true">•</span>
                  <span>SEO &amp; Listing Mastery</span>
                </div>

                {/* Signatures & Gold Authenticity Seal */}
                <div className="mt-8 grid grid-cols-1 items-center gap-6 sm:grid-cols-3">
                  <div className="text-center">
                    <p className="font-serif text-lg italic text-[#f5d78e]">Executive Director</p>
                    <div className="mx-auto mt-1 h-px w-36 bg-[#9b7225]" />
                    <p className="mt-1 text-[9px] font-bold uppercase tracking-wider text-[#a89a78]">
                      Podsy Pro Academy
                    </p>
                    <p className="text-[9px] text-[#8a7d60]">Digital Art House</p>
                  </div>

                  {/* Gold Medallion Seal */}
                  <div className="flex flex-col items-center justify-center">
                    <div className="relative flex h-20 w-20 items-center justify-center rounded-full border-4 border-double border-[#f5d78e] bg-gradient-to-br from-[#fff2c2] via-[#d4af37] to-[#785414] p-1 shadow-[0_0_28px_rgba(212,175,55,0.45)]">
                      <div className="flex h-full w-full flex-col items-center justify-center rounded-full border border-[#f5d78e] bg-[#14110b] text-center">
                        <span className="text-[7px] font-bold tracking-[0.16em] text-[#d4af37]">
                          VERIFIED
                        </span>
                        <span className="font-serif text-sm font-extrabold leading-none text-[#fff2c2]">
                          PRO
                        </span>
                        <span className="text-[6px] font-bold tracking-[0.1em] text-[#d4af37]">
                          ACADEMY
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="text-center">
                    <p className="font-serif text-lg italic text-[#f5d78e]">Curriculum Board</p>
                    <div className="mx-auto mt-1 h-px w-36 bg-[#9b7225]" />
                    <p className="mt-1 text-[9px] font-bold uppercase tracking-wider text-[#a89a78]">
                      Community Standards
                    </p>
                    <p className="text-[9px] text-[#8a7d60]">Design &amp; Tech Community</p>
                  </div>
                </div>

                {/* Metadata & Scannable QR Code */}
                <div className="mt-8 flex flex-col items-center justify-between gap-4 border-t border-[#d4af37]/30 pt-5 sm:flex-row">
                  <div className="space-y-1 text-center font-mono text-[10px] text-[#a89a78] sm:text-left">
                    <p>
                      {copy.codeLabel}:{' '}
                      <strong className="text-[#fdf6e3]">{cert.certificate_code}</strong>
                    </p>
                    <p>
                      {copy.dateLabel}:{' '}
                      <strong className="text-[#fdf6e3]">
                        {new Date(cert.issued_at).toLocaleDateString('en-GB', {
                          year: 'numeric',
                          month: 'long',
                          day: 'numeric',
                        })}
                      </strong>
                    </p>
                    <p className="text-[9px] text-[#8a7d60]">{copy.disclaimer}</p>
                  </div>

                  {qrDataUrl && (
                    <div className="flex flex-col items-center shrink-0">
                      <div className="rounded-lg border-2 border-[#d4af37] bg-[#fdf6e3] p-1.5 shadow-md">
                        <img
                          src={qrDataUrl}
                          alt={`QR code verifying certificate ${cert.certificate_code}`}
                          className="h-16 w-16 sm:h-20 sm:w-20"
                        />
                      </div>
                      <span className="mt-1 text-[8px] font-bold tracking-[0.16em] text-[#f5d78e]">
                        {copy.scanLabel}
                      </span>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 print:hidden">
            <button
              type="button"
              onClick={handleDownloadPng}
              className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-[#b88926] to-[#d4af37] px-4 py-2 text-xs font-bold text-[#0e0f14] transition hover:brightness-110"
            >
              <Download className="h-3.5 w-3.5" />
              {copy.downloadPng}
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 rounded-xl border border-neutral-300 bg-white px-4 py-2 text-xs font-semibold text-neutral-800 transition hover:border-[#d4af37] dark:border-white/15 dark:bg-white/[0.06] dark:text-white"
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
