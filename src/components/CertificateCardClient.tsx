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

const BRAND_LOGO_DARK = '/brand/logo-dark.svg';

/** Exact circular emblem path from /public/brand/logo-dark.svg (95x96 viewBox). */
const PODSY_EMBLEM_PATH =
  'M 47.464844 0.589844 C 73.660156 0.589844 94.886719 21.816406 94.886719 48 C 94.886719 74.195312 73.660156 95.421875 47.464844 95.421875 C 21.28125 95.421875 0.0546875 74.195312 0.0546875 48 C 0.0546875 21.816406 21.28125 0.589844 47.464844 0.589844 Z M 47.464844 5.121094 C 23.777344 5.121094 4.585938 24.3125 4.585938 48 C 4.585938 71.6875 23.777344 90.886719 47.464844 90.886719 C 71.152344 90.886719 90.355469 71.6875 90.355469 48 C 90.355469 24.3125 71.152344 5.121094 47.464844 5.121094 Z M 47.464844 9.910156 C 68.507812 9.910156 85.5625 26.96875 85.5625 48 C 85.5625 69.042969 68.507812 86.097656 47.464844 86.097656 C 26.433594 86.097656 9.378906 69.042969 9.378906 48 C 9.378906 26.96875 26.433594 9.910156 47.464844 9.910156 Z M 34.285156 27.496094 C 32.148438 27.496094 30.421875 29.222656 30.421875 31.351562 L 30.421875 64.390625 C 30.421875 66.515625 32.148438 68.246094 34.285156 68.246094 C 36.414062 68.246094 38.144531 66.515625 38.144531 64.390625 L 38.144531 31.351562 C 38.144531 29.222656 36.414062 27.496094 34.285156 27.496094 Z M 60.65625 27.496094 C 58.519531 27.496094 56.789062 29.222656 56.789062 31.351562 L 56.789062 64.390625 C 56.789062 66.515625 58.519531 68.246094 60.65625 68.246094 C 62.792969 68.246094 64.523438 66.515625 64.523438 64.390625 L 64.523438 31.351562 C 64.523438 29.222656 62.792969 27.496094 60.65625 27.496094 Z M 20.96875 40.8125 C 18.832031 40.8125 17.101562 42.542969 17.101562 44.671875 L 17.101562 51.597656 C 17.101562 53.734375 18.832031 55.464844 20.96875 55.464844 C 23.09375 55.464844 24.824219 53.734375 24.824219 51.597656 L 24.824219 44.671875 C 24.824219 42.542969 23.09375 40.8125 20.96875 40.8125 Z M 73.707031 40.8125 C 71.578125 40.8125 69.847656 42.542969 69.847656 44.671875 L 69.847656 51.597656 C 69.847656 53.734375 71.578125 55.464844 73.707031 55.464844 C 75.84375 55.464844 77.570312 53.734375 77.570312 51.597656 L 77.570312 44.671875 C 77.570312 42.542969 75.84375 40.8125 73.707031 40.8125 Z M 47.464844 13.90625 L 38.679688 22.960938 L 43.210938 27.226562 L 43.46875 76.503906 C 43.46875 78.714844 45.265625 80.5 47.464844 80.5 C 49.675781 80.5 51.460938 78.714844 51.460938 76.503906 L 51.730469 27.226562 L 56.261719 22.960938 Z';

function loadImage(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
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

  // Inner midnight ring
  ctx.fillStyle = '#0c1322';
  ctx.beginPath();
  ctx.arc(cx, cy, radius - 16, 0, Math.PI * 2);
  ctx.fill();

  // Gold bezel inside dark ring
  ctx.strokeStyle = '#f5d78e';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(cx, cy, radius - 24, 0, Math.PI * 2);
  ctx.stroke();

  // Official Podsy Pro circular emblem in champagne gold
  if (typeof Path2D !== 'undefined') {
    ctx.save();
    const emblemSize = 58;
    const scale = emblemSize / 96;
    ctx.translate(cx - emblemSize / 2, cy - emblemSize / 2 - 12);
    ctx.scale(scale, scale);
    ctx.fillStyle = '#fff2c2';
    ctx.fill(new Path2D(PODSY_EMBLEM_PATH));
    ctx.restore();
  }

  // Seal captions
  ctx.textAlign = 'center';
  ctx.fillStyle = '#f5d78e';
  ctx.font = 'bold 12px Inter, Arial, sans-serif';
  ctx.fillText('DIGITAL ART HOUSE', cx, cy + 34);
  ctx.font = 'bold 10px Inter, Arial, sans-serif';
  ctx.fillStyle = '#d4af37';
  ctx.fillText('VERIFIED', cx, cy + 50);

  ctx.restore();
}

function CornerSvg({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 80 80" fill="none" aria-hidden="true" className={className}>
      <path d="M4 76V4H76" stroke="#d4af37" strokeWidth="2.5" />
      <path d="M12 62Q12 12 62 12" stroke="#f5d78e" strokeWidth="1.5" />
      <path d="M22 12L30 20L22 28L14 20Z" fill="#f5d78e" />
      <circle cx="44" cy="20" r="2.5" fill="#d4af37" />
      <circle cx="20" cy="44" r="2.5" fill="#d4af37" />
    </svg>
  );
}

function PodsyEmblemSvg({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 95 96" fill="currentColor" aria-hidden="true" className={className}>
      <path d={PODSY_EMBLEM_PATH} />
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

  const pct =
    totalLessons > 0 ? Math.min(100, Math.round((completedLessons / totalLessons) * 100)) : 0;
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
        dark: '#0c1322',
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
            'Tüm yayınlanan akademi derslerini tamamladığınızda Digital Art House onaylı, QR doğrulamalı özel tasarım katılım sertifikanızı oluşturabilirsiniz.',
          disclaimer:
            'Resmi diploma değildir; Digital Art House - Podsy Pro Academy tarafından düzenlenen dijital katılım belgesidir.',
          progressLabel: 'Ders Tamamlama İlerlemesi',
          lessonsUnit: 'ders',
          issueBtn: 'Sertifikamı Oluştur',
          issuing: 'Oluşturuluyor...',
          downloadPng: 'Yüksek Çözünürlüklü PNG İndir',
          printPdf: 'Yazdır / PDF Kaydet',
          verifyLink: 'Doğrulama Sayfası',
          codeLabel: 'Sertifika No',
          dateLabel: 'Düzenlenme Tarihi',
          authorityLabel: 'Onay Mercii',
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
              'Setelah menyelesaikan semua pelajaran, buat sertifikat partisipasi mewah resmi Digital Art House lengkap dengan kode QR verifikasi.',
            disclaimer:
              'Bukan ijazah akademik; sertifikat partisipasi digital oleh Digital Art House - Podsy Pro Academy.',
            progressLabel: 'Progres Pelajaran',
            lessonsUnit: 'pelajaran',
            issueBtn: 'Terbitkan Sertifikat',
            issuing: 'Memproses...',
            downloadPng: 'Unduh PNG Resolusi Tinggi',
            printPdf: 'Cetak / Simpan PDF',
            verifyLink: 'Halaman Verifikasi',
            codeLabel: 'Nomor Sertifikat',
            dateLabel: 'Tanggal Terbit',
            authorityLabel: 'Otoritas Pengesah',
            revokedNotice:
              'Sertifikat ini telah dicabut. Hubungi support@podsy.pro untuk informasi lebih lanjut.',
            lockedHint: 'Sertifikat akan terbuka setelah semua pelajaran selesai.',
            notReady: 'Sistem sertifikat sedang disiapkan.',
            scanLabel: 'PINDAI UNTUK VERIFIKASI',
          }
        : {
            heading: 'Certificate of Participation',
            subheading:
              'Complete all published academy lessons to unlock your luxury Digital Art House QR-verified Certificate of Participation.',
            disclaimer:
              'Non-academic digital Certificate of Participation issued by Digital Art House - Podsy Pro Academy.',
            progressLabel: 'Lesson Completion Progress',
            lessonsUnit: 'lessons',
            issueBtn: 'Generate My Certificate',
            issuing: 'Generating...',
            downloadPng: 'Download High-Res PNG',
            printPdf: 'Print / Save PDF',
            verifyLink: 'Verification Page',
            codeLabel: 'Certificate No',
            dateLabel: 'Issued Date',
            authorityLabel: 'Certifying Authority',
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

    const brandLogoImg = await loadImage(BRAND_LOGO_DARK);

    // 1. Deep royal midnight sapphire background (richer & more prestigious than flat black)
    const bgGrad = ctx.createLinearGradient(0, 0, W, H);
    bgGrad.addColorStop(0, '#09101e');
    bgGrad.addColorStop(0.5, '#101a2e');
    bgGrad.addColorStop(1, '#080e1a');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, W, H);

    // 2. Subtle diamond lattice texture
    ctx.save();
    ctx.strokeStyle = 'rgba(212, 175, 55, 0.04)';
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

    // 4. Full-canvas-fitted official brand logo watermark (semi-transparent for authenticity)
    if (brandLogoImg) {
      ctx.save();
      const wmW = W * 0.78;
      const aspect =
        brandLogoImg.naturalWidth > 0 && brandLogoImg.naturalHeight > 0
          ? brandLogoImg.naturalHeight / brandLogoImg.naturalWidth
          : 135 / 450;
      const wmH = wmW * aspect;
      ctx.globalAlpha = 0.06;
      ctx.drawImage(brandLogoImg, (W - wmW) / 2, (H - wmH) / 2 - 20, wmW, wmH);
      ctx.restore();
    }

    // 5. Triple metallic gold bevel borders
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

    // 6. Filigree corner ornaments
    drawCornerOrnament(ctx, 112, 112, 1, 1);
    drawCornerOrnament(ctx, W - 112, 112, -1, 1);
    drawCornerOrnament(ctx, 112, H - 112, 1, -1);
    drawCornerOrnament(ctx, W - 112, H - 112, -1, -1);

    // 7. Top Official Brand Logo
    if (brandLogoImg) {
      const topW = 400;
      const aspect =
        brandLogoImg.naturalWidth > 0 && brandLogoImg.naturalHeight > 0
          ? brandLogoImg.naturalHeight / brandLogoImg.naturalWidth
          : 135 / 450;
      const topH = topW * aspect;
      ctx.drawImage(brandLogoImg, (W - topW) / 2, 142, topW, topH);
    }

    // 8. Institutional Header — Digital Art House - Podsy Pro Academy
    ctx.textAlign = 'center';
    ctx.fillStyle = '#f5d78e';
    ctx.font = 'bold 30px Inter, Arial, sans-serif';
    ctx.fillText('DIGITAL ART HOUSE  —  PODSY PRO ACADEMY', W / 2, 316);

    ctx.fillStyle = '#b9ad8c';
    ctx.font = '500 20px Inter, Arial, sans-serif';
    ctx.fillText('DIGITAL ART HOUSE', W / 2, 354);

    // Ornamental divider line
    const lineGrad = ctx.createLinearGradient(720, 0, 1680, 0);
    lineGrad.addColorStop(0, 'rgba(212,175,55,0)');
    lineGrad.addColorStop(0.5, '#f5d78e');
    lineGrad.addColorStop(1, 'rgba(212,175,55,0)');
    ctx.strokeStyle = lineGrad;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(720, 388);
    ctx.lineTo(1680, 388);
    ctx.stroke();

    // 9. Calligraphic Title
    ctx.fillStyle = '#fdf6e3';
    ctx.font = 'bold 92px Georgia, serif';
    ctx.fillText('Certificate of Participation', W / 2, 508);

    ctx.fillStyle = '#d4af37';
    ctx.font = 'italic 30px Georgia, serif';
    ctx.fillText('This prestigious record certifies that', W / 2, 592);

    // 10. Recipient Name in champagne gold gradient
    const nameGrad = ctx.createLinearGradient(700, 652, 1700, 732);
    nameGrad.addColorStop(0, '#f5d78e');
    nameGrad.addColorStop(0.5, '#fff4cf');
    nameGrad.addColorStop(1, '#d4af37');
    ctx.fillStyle = nameGrad;
    ctx.font = 'bold 88px Georgia, serif';
    ctx.fillText(cert.recipient_name, W / 2, 718);

    // Name underline
    ctx.strokeStyle = lineGrad;
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.moveTo(640, 762);
    ctx.lineTo(1760, 762);
    ctx.stroke();

    // 11. Program Description
    ctx.fillStyle = '#dcd4be';
    ctx.font = '400 28px Inter, Arial, sans-serif';
    ctx.fillText(
      'has actively completed the curriculum requirements and practical modules of',
      W / 2,
      838
    );

    ctx.fillStyle = '#f5d78e';
    ctx.font = 'bold 46px Inter, Arial, sans-serif';
    ctx.fillText(cert.program_title, W / 2, 910);

    // Program Highlights Ribbon
    ctx.fillStyle = 'rgba(212, 175, 55, 0.12)';
    ctx.strokeStyle = 'rgba(212, 175, 55, 0.45)';
    ctx.lineWidth = 2;
    ctx.fillRect(460, 954, 1480, 56);
    ctx.strokeRect(460, 954, 1480, 56);

    ctx.fillStyle = '#e5d3a3';
    ctx.font = '600 20px Inter, Arial, sans-serif';
    ctx.fillText(
      '365-DAY GUIDED WORKFLOW   •   DIGITAL STORE ARCHITECTURE   •   SEO & LISTING MASTERY',
      W / 2,
      990
    );

    // 12. Signatures (left & right) + Center Embossed Gold Seal
    drawGoldSeal(ctx, W / 2, 1200, 98);

    // Left signature — Certifying Authority: Digital Art House
    ctx.strokeStyle = '#9b7225';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(350, 1268);
    ctx.lineTo(840, 1268);
    ctx.stroke();
    ctx.fillStyle = '#f5d78e';
    ctx.font = 'italic 44px Georgia, serif';
    ctx.fillText('Digital Art House', 595, 1244);
    ctx.fillStyle = '#d4af37';
    ctx.font = 'bold 18px Inter, Arial, sans-serif';
    ctx.fillText('ONAY MERCİİ  •  CERTIFYING AUTHORITY', 595, 1302);
    ctx.fillStyle = '#a89a78';
    ctx.font = '400 17px Inter, Arial, sans-serif';
    ctx.fillText('Digital Art House', 595, 1330);

    // Right signature — Serkan Pişkin / E-Ticaret Uzmanı
    ctx.beginPath();
    ctx.moveTo(1560, 1268);
    ctx.lineTo(2050, 1268);
    ctx.stroke();
    ctx.fillStyle = '#f5d78e';
    ctx.font = 'italic 44px Georgia, serif';
    ctx.fillText('Serkan Pişkin', 1805, 1244);
    ctx.fillStyle = '#d4af37';
    ctx.font = 'bold 18px Inter, Arial, sans-serif';
    ctx.fillText('E-TİCARET UZMANI', 1805, 1302);
    ctx.fillStyle = '#a89a78';
    ctx.font = '400 17px Inter, Arial, sans-serif';
    ctx.fillText('Digital Art House - Podsy Pro Academy', 1805, 1330);

    // 13. Bottom Metadata Bar + Scannable QR Code
    const issuedStr = new Date(cert.issued_at).toLocaleDateString('en-GB', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    });

    ctx.textAlign = 'left';
    ctx.fillStyle = '#a89a78';
    ctx.font = 'bold 19px monospace';
    ctx.fillText(`SERIAL NO  :  ${cert.certificate_code}`, 170, 1454);
    ctx.fillText(`ISSUE DATE :  ${issuedStr}`, 170, 1490);
    ctx.fillStyle = '#f5d78e';
    ctx.fillText('AUTHORITY  :  Digital Art House', 170, 1526);
    ctx.fillStyle = '#dcd4be';
    ctx.font = '500 17px monospace';
    ctx.fillText(`VERIFY URL :  ${verifyUrl}`, 170, 1560);

    // Draw real scannable QR code on canvas right
    let qrImgSrc = qrDataUrl;
    if (!qrImgSrc) {
      qrImgSrc = await QRCode.toDataURL(verifyUrl, {
        width: 240,
        margin: 1,
        color: { dark: '#0c1322', light: '#fdf6e3' },
      });
    }
    if (qrImgSrc) {
      const qrImg = await loadImage(qrImgSrc);
      if (qrImg) {
        ctx.fillStyle = '#fdf6e3';
        ctx.fillRect(2050, 1384, 178, 178);
        ctx.strokeStyle = '#d4af37';
        ctx.lineWidth = 4;
        ctx.strokeRect(2050, 1384, 178, 178);
        ctx.drawImage(qrImg, 2060, 1394, 158, 158);
        ctx.textAlign = 'center';
        ctx.fillStyle = '#f5d78e';
        ctx.font = 'bold 14px Inter, Arial, sans-serif';
        ctx.fillText('SCAN TO VERIFY', 2139, 1585);
      }
    }

    // Honest non-academic disclaimer
    ctx.textAlign = 'center';
    ctx.fillStyle = '#8b8475';
    ctx.font = '400 17px Inter, Arial, sans-serif';
    ctx.fillText(
      'Non-academic digital Certificate of Participation issued by Digital Art House - Podsy Pro Academy. Not a government-accredited diploma or university degree.',
      W / 2,
      1624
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
          <span className="tabular-nums">{pct}%</span>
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
          {/* Ornate Deep Midnight Sapphire & Gold Certificate Preview */}
          <div className="relative overflow-hidden rounded-2xl border-[3px] border-[#d4af37] bg-gradient-to-br from-[#09101e] via-[#101a2e] to-[#080e1a] p-2 shadow-2xl print:shadow-none">
            <div className="relative overflow-hidden rounded-xl border border-[#f5d78e]/50 px-5 py-8 text-center text-[#fdf6e3] sm:px-10 sm:py-10">
              {/* Subtle radial champagne glow */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_50%_30%,rgba(212,175,55,0.16),transparent_65%)]"
              />

              {/* Full-canvas-fitted official brand logo watermark for authenticity */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 flex items-center justify-center p-6 sm:p-12"
              >
                <img
                  src={BRAND_LOGO_DARK}
                  alt=""
                  className="w-full max-w-[88%] select-none object-contain opacity-[0.06]"
                />
              </div>

              {/* Corner filigree SVG ornaments */}
              <CornerSvg className="pointer-events-none absolute left-2 top-2 h-10 w-10 sm:h-12 sm:w-12" />
              <CornerSvg className="pointer-events-none absolute right-2 top-2 h-10 w-10 -scale-x-100 sm:h-12 sm:w-12" />
              <CornerSvg className="pointer-events-none absolute bottom-2 left-2 h-10 w-10 -scale-y-100 sm:h-12 sm:w-12" />
              <CornerSvg className="pointer-events-none absolute bottom-2 right-2 h-10 w-10 -scale-x-100 -scale-y-100 sm:h-12 sm:w-12" />

              <div className="relative z-10">
                {/* Official Brand Logo */}
                <img
                  src={BRAND_LOGO_DARK}
                  alt="Digital Art House - Podsy Pro Academy"
                  className="mx-auto h-10 w-auto object-contain sm:h-12"
                />

                <p className="mt-4 text-[10px] font-bold uppercase tracking-[0.28em] text-[#f5d78e] sm:text-xs">
                  Digital Art House — Podsy Pro Academy
                </p>
                <p className="mt-1 text-[9px] uppercase tracking-[0.22em] text-[#b9ad8c]">
                  Digital Art House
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
                    <p className="font-serif text-lg italic text-[#f5d78e]">Digital Art House</p>
                    <div className="mx-auto mt-1 h-px w-40 bg-[#9b7225]" />
                    <p className="mt-1.5 text-[9px] font-bold uppercase tracking-wider text-[#d4af37]">
                      {copy.authorityLabel}
                    </p>
                    <p className="text-[9px] text-[#a89a78]">Digital Art House</p>
                  </div>

                  {/* Gold Medallion Seal with Official Emblem */}
                  <div className="flex flex-col items-center justify-center">
                    <div className="relative flex h-24 w-24 items-center justify-center rounded-full border-4 border-double border-[#f5d78e] bg-gradient-to-br from-[#fff2c2] via-[#d4af37] to-[#785414] p-1 shadow-[0_0_28px_rgba(212,175,55,0.45)]">
                      <div className="flex h-full w-full flex-col items-center justify-center rounded-full border border-[#f5d78e] bg-[#0c1322] px-1 text-center">
                        <PodsyEmblemSvg className="h-8 w-8 text-[#fff2c2]" />
                        <span className="mt-1 text-[6px] font-bold tracking-[0.12em] text-[#f5d78e]">
                          DIGITAL ART HOUSE
                        </span>
                        <span className="text-[5.5px] font-bold tracking-[0.16em] text-[#d4af37]">
                          VERIFIED
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="text-center">
                    <p className="font-serif text-lg italic text-[#f5d78e]">Serkan Pişkin</p>
                    <div className="mx-auto mt-1 h-px w-40 bg-[#9b7225]" />
                    <p className="mt-1.5 text-[9px] font-bold uppercase tracking-wider text-[#d4af37]">
                      E-Ticaret Uzmanı
                    </p>
                    <p className="text-[9px] text-[#a89a78]">
                      Digital Art House - Podsy Pro Academy
                    </p>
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
                    <p>
                      {copy.authorityLabel}:{' '}
                      <strong className="text-[#f5d78e]">Digital Art House</strong>
                    </p>
                    <p className="text-[9px] text-[#8a7d60]">{copy.disclaimer}</p>
                  </div>

                  {qrDataUrl && (
                    <div className="flex shrink-0 flex-col items-center">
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
            className="inline-flex shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-xl bg-[#F1641E] px-4 py-2 text-xs font-semibold text-white transition hover:bg-[#D95314] disabled:cursor-not-allowed disabled:opacity-40"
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
