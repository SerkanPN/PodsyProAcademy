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

const BRAND_LOGO_LIGHT = '/brand/logo-light.svg';

/** Exact circular emblem path from /public/brand/logo-light.svg (95x96 viewBox). */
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

  // Outer royal navy architectural bracket
  ctx.strokeStyle = '#0F2038';
  ctx.lineWidth = 3.5;
  ctx.beginPath();
  ctx.moveTo(0, 114);
  ctx.lineTo(0, 0);
  ctx.lineTo(114, 0);
  ctx.stroke();

  // Inner burnished gold curve
  ctx.lineWidth = 2.2;
  ctx.strokeStyle = '#B8903D';
  ctx.beginPath();
  ctx.moveTo(16, 90);
  ctx.quadraticCurveTo(16, 16, 90, 16);
  ctx.stroke();

  // Burnished gold diamond accent
  ctx.fillStyle = '#B8903D';
  ctx.beginPath();
  ctx.moveTo(31, 17);
  ctx.lineTo(42, 28);
  ctx.lineTo(31, 39);
  ctx.lineTo(20, 28);
  ctx.closePath();
  ctx.fill();

  // Subtle copper dot accents
  ctx.fillStyle = '#D95A16';
  ctx.beginPath();
  ctx.arc(62, 28, 3.8, 0, Math.PI * 2);
  ctx.arc(28, 62, 3.8, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

function drawOfficialSeal(ctx: CanvasRenderingContext2D, cx: number, cy: number, radius: number) {
  ctx.save();

  // Twin royal navy & gold ribbon tails behind medallion
  const ribbonGrad = ctx.createLinearGradient(cx - 50, cy, cx + 50, cy + 160);
  ribbonGrad.addColorStop(0, '#1A345B');
  ribbonGrad.addColorStop(0.5, '#0F2038');
  ribbonGrad.addColorStop(1, '#091424');
  ctx.fillStyle = ribbonGrad;

  ctx.beginPath();
  ctx.moveTo(cx - 46, cy + 28);
  ctx.lineTo(cx - 64, cy + 148);
  ctx.lineTo(cx - 30, cy + 126);
  ctx.lineTo(cx - 6, cy + 150);
  ctx.lineTo(cx - 6, cy + 28);
  ctx.closePath();
  ctx.fill();

  ctx.beginPath();
  ctx.moveTo(cx + 6, cy + 28);
  ctx.lineTo(cx + 6, cy + 150);
  ctx.lineTo(cx + 30, cy + 126);
  ctx.lineTo(cx + 64, cy + 148);
  ctx.lineTo(cx + 46, cy + 28);
  ctx.closePath();
  ctx.fill();

  // Subtle gold trim on ribbons
  ctx.strokeStyle = 'rgba(214, 178, 96, 0.7)';
  ctx.lineWidth = 2;
  ctx.stroke();

  // Scalloped metallic antique gold outer seal
  const teeth = 30;
  const outerGrad = ctx.createRadialGradient(cx - 26, cy - 26, 8, cx, cy, radius + 14);
  outerGrad.addColorStop(0, '#F8E6B0');
  outerGrad.addColorStop(0.45, '#C9A14A');
  outerGrad.addColorStop(1, '#84601E');
  ctx.fillStyle = outerGrad;
  ctx.beginPath();
  for (let i = 0; i <= teeth * 2; i += 1) {
    const angle = (i * Math.PI) / teeth;
    const r = i % 2 === 0 ? radius + 10 : radius - 2;
    const px = cx + Math.cos(angle) * r;
    const py = cy + Math.sin(angle) * r;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();

  // Deep royal navy core
  ctx.fillStyle = '#0F2038';
  ctx.beginPath();
  ctx.arc(cx, cy, radius - 14, 0, Math.PI * 2);
  ctx.fill();

  // Fine gold inner ring
  ctx.strokeStyle = '#EBD08A';
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.arc(cx, cy, radius - 22, 0, Math.PI * 2);
  ctx.stroke();

  // Official Podsy Pro circular emblem centered in champagne gold
  if (typeof Path2D !== 'undefined') {
    ctx.save();
    const emblemSize = 62;
    const scale = emblemSize / 96;
    ctx.translate(cx - emblemSize / 2, cy - emblemSize / 2 - 10);
    ctx.scale(scale, scale);
    ctx.fillStyle = '#F5DC9B';
    ctx.fill(new Path2D(PODSY_EMBLEM_PATH));
    ctx.restore();
  }

  // Authority caption below emblem
  ctx.textAlign = 'center';
  ctx.fillStyle = '#F5DC9B';
  ctx.font = 'bold 12px Inter, Arial, sans-serif';
  ctx.fillText('DIGITAL ART HOUSE', cx, cy + 37);
  ctx.fillStyle = '#D6B260';
  ctx.font = 'bold 10px Inter, Arial, sans-serif';
  ctx.fillText('VERIFIED SEAL', cx, cy + 52);

  ctx.restore();
}

function CornerSvg({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 80 80" fill="none" aria-hidden="true" className={className}>
      <path d="M4 76V4H76" stroke="#0F2038" strokeWidth="2.4" />
      <path d="M12 62Q12 12 62 12" stroke="#B8903D" strokeWidth="1.5" />
      <path d="M22 12L29 19L22 26L15 19Z" fill="#B8903D" />
      <circle cx="43" cy="19" r="2.2" fill="#D95A16" />
      <circle cx="19" cy="43" r="2.2" fill="#D95A16" />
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
        dark: '#0F2038',
        light: '#FCF9F2',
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
            'Tüm yayınlanan akademi derslerini tamamladığınızda Digital Art House onaylı, QR doğrulamalı katılım sertifikanızı oluşturabilirsiniz.',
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
              'Setelah menyelesaikan semua pelajaran, buat sertifikat partisipasi resmi Digital Art House lengkap dengan kode QR verifikasi.',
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
              'Complete all published academy lessons to unlock your official Digital Art House QR-verified Certificate of Participation.',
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

    const brandLogoImg = await loadImage(BRAND_LOGO_LIGHT);

    // 1. Archival warm cotton-parchment ivory paper background
    const bgGrad = ctx.createRadialGradient(W / 2, H * 0.42, 120, W / 2, H / 2, W * 0.72);
    bgGrad.addColorStop(0, '#FDFBF6');
    bgGrad.addColorStop(0.6, '#F8F3E8');
    bgGrad.addColorStop(1, '#EDE5D4');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, W, H);

    // 2. Subtle fine archival security guilloche lines
    ctx.save();
    ctx.strokeStyle = 'rgba(15, 32, 56, 0.025)';
    ctx.lineWidth = 1.2;
    for (let x = -H; x < W + H; x += 96) {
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

    // 3. Full-canvas-fitted official brand logo watermark for authenticity
    if (brandLogoImg) {
      ctx.save();
      const wmW = W * 0.76;
      const aspect =
        brandLogoImg.naturalWidth > 0 && brandLogoImg.naturalHeight > 0
          ? brandLogoImg.naturalHeight / brandLogoImg.naturalWidth
          : 135 / 450;
      const wmH = wmW * aspect;
      ctx.globalAlpha = 0.065;
      ctx.drawImage(brandLogoImg, (W - wmW) / 2, (H - wmH) / 2 - 20, wmW, wmH);
      ctx.restore();
    }

    // 4. Imperial Royal Navy outer band + metallic burnished gold double rules
    ctx.strokeStyle = '#0F2038';
    ctx.lineWidth = 22;
    ctx.strokeRect(46, 46, W - 92, H - 92);

    const goldGrad = ctx.createLinearGradient(0, 0, W, H);
    goldGrad.addColorStop(0, '#9B7529');
    goldGrad.addColorStop(0.35, '#DFBC6B');
    goldGrad.addColorStop(0.7, '#B8903D');
    goldGrad.addColorStop(1, '#7D5B1C');

    ctx.strokeStyle = goldGrad;
    ctx.lineWidth = 4;
    ctx.strokeRect(76, 76, W - 152, H - 152);

    ctx.strokeStyle = 'rgba(15, 32, 56, 0.25)';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(92, 92, W - 184, H - 184);

    // 5. Corner ornaments
    drawCornerOrnament(ctx, 112, 112, 1, 1);
    drawCornerOrnament(ctx, W - 112, 112, -1, 1);
    drawCornerOrnament(ctx, 112, H - 112, 1, -1);
    drawCornerOrnament(ctx, W - 112, H - 112, -1, -1);

    // 6. Top Official Brand Logo
    if (brandLogoImg) {
      const topW = 420;
      const aspect =
        brandLogoImg.naturalWidth > 0 && brandLogoImg.naturalHeight > 0
          ? brandLogoImg.naturalHeight / brandLogoImg.naturalWidth
          : 135 / 450;
      const topH = topW * aspect;
      ctx.drawImage(brandLogoImg, (W - topW) / 2, 138, topW, topH);
    }

    // 7. Institutional Header — Digital Art House - Podsy Pro Academy
    ctx.textAlign = 'center';
    ctx.fillStyle = '#0F2038';
    ctx.font = '700 30px Inter, Arial, sans-serif';
    ctx.fillText('DIGITAL ART HOUSE  —  PODSY PRO ACADEMY', W / 2, 314);

    ctx.fillStyle = '#8F6A20';
    ctx.font = '600 19px Inter, Arial, sans-serif';
    ctx.fillText('OFFICIAL CREDENTIAL  •  CERTIFIED BY DIGITAL ART HOUSE', W / 2, 352);

    // Ornamental divider line
    const lineGrad = ctx.createLinearGradient(700, 0, 1700, 0);
    lineGrad.addColorStop(0, 'rgba(184, 144, 61, 0)');
    lineGrad.addColorStop(0.5, '#B8903D');
    lineGrad.addColorStop(1, 'rgba(184, 144, 61, 0)');
    ctx.strokeStyle = lineGrad;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(700, 386);
    ctx.lineTo(1700, 386);
    ctx.stroke();

    // 8. Calligraphic Title
    ctx.fillStyle = '#0F2038';
    ctx.font = 'bold 94px Georgia, serif';
    ctx.fillText('Certificate of Participation', W / 2, 506);

    ctx.fillStyle = '#9A7228';
    ctx.font = 'italic 30px Georgia, serif';
    ctx.fillText('This official record certifies that', W / 2, 588);

    // 9. Recipient Name in deep royal navy serif
    ctx.fillStyle = '#0F2038';
    ctx.font = 'bold 88px Georgia, serif';
    ctx.fillText(cert.recipient_name, W / 2, 712);

    // Signature gold + copper underline beneath name
    ctx.strokeStyle = lineGrad;
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.moveTo(640, 754);
    ctx.lineTo(1760, 754);
    ctx.stroke();

    ctx.fillStyle = '#D95A16';
    ctx.fillRect(W / 2 - 44, 751, 88, 6);

    // 10. Program Description
    ctx.fillStyle = '#475060';
    ctx.font = '400 28px Inter, Arial, sans-serif';
    ctx.fillText(
      'has successfully completed the curriculum requirements and practical modules of',
      W / 2,
      830
    );

    ctx.fillStyle = '#0F2038';
    ctx.font = 'bold 46px Inter, Arial, sans-serif';
    ctx.fillText(cert.program_title, W / 2, 902);

    // Clean editorial curriculum metadata line (hairline top & bottom)
    ctx.strokeStyle = 'rgba(184, 144, 61, 0.45)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(500, 948);
    ctx.lineTo(1900, 948);
    ctx.moveTo(500, 1004);
    ctx.lineTo(1900, 1004);
    ctx.stroke();

    ctx.fillStyle = '#6E521A';
    ctx.font = '600 20px Inter, Arial, sans-serif';
    ctx.fillText(
      '365-DAY GUIDED WORKFLOW   ·   DIGITAL STORE ARCHITECTURE   ·   SEO & LISTING MASTERY',
      W / 2,
      983
    );

    // 11. Signatures & Official Embossed Seal
    drawOfficialSeal(ctx, W / 2, 1196, 98);

    // Left signature — Certifying Authority: Digital Art House
    ctx.strokeStyle = '#0F2038';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(350, 1265);
    ctx.lineTo(840, 1265);
    ctx.stroke();
    ctx.fillStyle = '#0F2038';
    ctx.font = 'italic 44px Georgia, serif';
    ctx.fillText('Digital Art House', 595, 1240);
    ctx.fillStyle = '#9A7228';
    ctx.font = 'bold 18px Inter, Arial, sans-serif';
    ctx.fillText('OFFICIAL CERTIFYING AUTHORITY', 595, 1298);
    ctx.fillStyle = '#525C6C';
    ctx.font = '500 17px Inter, Arial, sans-serif';
    ctx.fillText('Digital Art House', 595, 1326);

    // Right signature — Program Governance
    ctx.strokeStyle = '#0F2038';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(1560, 1265);
    ctx.lineTo(2050, 1265);
    ctx.stroke();
    ctx.fillStyle = '#0F2038';
    ctx.font = 'italic 44px Georgia, serif';
    ctx.fillText('Program Director', 1805, 1240);
    ctx.fillStyle = '#9A7228';
    ctx.font = 'bold 18px Inter, Arial, sans-serif';
    ctx.fillText('PODSY PRO ACADEMY', 1805, 1298);
    ctx.fillStyle = '#525C6C';
    ctx.font = '500 17px Inter, Arial, sans-serif';
    ctx.fillText('Digital Art House', 1805, 1326);

    // 12. Footer divider + Metadata + Scannable QR Code
    ctx.strokeStyle = 'rgba(15, 32, 56, 0.16)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(160, 1390);
    ctx.lineTo(2240, 1390);
    ctx.stroke();

    const issuedStr = new Date(cert.issued_at).toLocaleDateString('en-GB', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    });

    ctx.textAlign = 'left';
    ctx.fillStyle = '#525C6C';
    ctx.font = 'bold 19px monospace';
    ctx.fillText(`SERIAL NO  :  ${cert.certificate_code}`, 170, 1450);
    ctx.fillText(`ISSUE DATE :  ${issuedStr}`, 170, 1486);
    ctx.fillStyle = '#0F2038';
    ctx.fillText('AUTHORITY  :  Digital Art House', 170, 1522);
    ctx.fillStyle = '#525C6C';
    ctx.font = '500 17px monospace';
    ctx.fillText(`VERIFY URL :  ${verifyUrl}`, 170, 1558);

    // Draw real scannable QR code on canvas right
    let qrImgSrc = qrDataUrl;
    if (!qrImgSrc) {
      qrImgSrc = await QRCode.toDataURL(verifyUrl, {
        width: 240,
        margin: 1,
        color: { dark: '#0F2038', light: '#FCF9F2' },
      });
    }
    if (qrImgSrc) {
      const qrImg = await loadImage(qrImgSrc);
      if (qrImg) {
        ctx.fillStyle = '#FCF9F2';
        ctx.fillRect(2052, 1406, 168, 168);
        ctx.strokeStyle = '#0F2038';
        ctx.lineWidth = 3;
        ctx.strokeRect(2052, 1406, 168, 168);
        ctx.strokeStyle = '#B8903D';
        ctx.lineWidth = 1.5;
        ctx.strokeRect(2058, 1412, 156, 156);
        ctx.drawImage(qrImg, 2064, 1418, 144, 144);
        ctx.textAlign = 'center';
        ctx.fillStyle = '#0F2038';
        ctx.font = 'bold 13px Inter, Arial, sans-serif';
        ctx.fillText('SCAN TO VERIFY', 2136, 1594);
      }
    }

    // Honest non-academic disclaimer
    ctx.textAlign = 'center';
    ctx.fillStyle = '#6B7280';
    ctx.font = '400 17px Inter, Arial, sans-serif';
    ctx.fillText(
      'Non-academic digital Certificate of Participation issued and certified by Digital Art House - Podsy Pro Academy.',
      W / 2,
      1626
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
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-100 text-amber-800 dark:bg-amber-500/15 dark:text-amber-300">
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
            className="h-full rounded-full bg-gradient-to-r from-[#0F2038] via-[#B8903D] to-[#F1641E] transition-all"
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
          {/* Archival Ivory, Royal Navy & Burnished Gold Certificate Preview */}
          <div className="relative overflow-hidden rounded-2xl border-[6px] border-[#0F2038] bg-gradient-to-br from-[#FDFBF6] via-[#F7F2E6] to-[#ECE4D3] p-2 shadow-2xl print:shadow-none">
            <div className="relative overflow-hidden rounded-xl border-2 border-[#B8903D]/80 px-5 py-8 text-center text-[#0F2038] sm:px-10 sm:py-10">
              {/* Subtle inner architectural hairline */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-1.5 rounded-lg border border-[#0F2038]/15"
              />

              {/* Subtle warm parchment radial highlight */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_50%_35%,rgba(255,255,255,0.65),transparent_70%)]"
              />

              {/* Full-canvas-fitted official brand logo watermark for authenticity */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 flex items-center justify-center p-6 sm:p-12"
              >
                <img
                  src={BRAND_LOGO_LIGHT}
                  alt=""
                  className="w-full max-w-[88%] select-none object-contain opacity-[0.065]"
                />
              </div>

              {/* Corner architectural filigree ornaments */}
              <CornerSvg className="pointer-events-none absolute left-3 top-3 h-9 w-9 sm:h-12 sm:w-12" />
              <CornerSvg className="pointer-events-none absolute right-3 top-3 h-9 w-9 -scale-x-100 sm:h-12 sm:w-12" />
              <CornerSvg className="pointer-events-none absolute bottom-3 left-3 h-9 w-9 -scale-y-100 sm:h-12 sm:w-12" />
              <CornerSvg className="pointer-events-none absolute bottom-3 right-3 h-9 w-9 -scale-x-100 -scale-y-100 sm:h-12 sm:w-12" />

              <div className="relative z-10">
                {/* Official Brand Logo */}
                <img
                  src={BRAND_LOGO_LIGHT}
                  alt="Digital Art House - Podsy Pro Academy"
                  className="mx-auto h-10 w-auto object-contain sm:h-13"
                />

                <p className="mt-3.5 text-[11px] font-extrabold uppercase tracking-[0.26em] text-[#0F2038] sm:text-xs">
                  Digital Art House — Podsy Pro Academy
                </p>
                <p className="mt-1 text-[9px] font-semibold uppercase tracking-[0.22em] text-[#8F6A20]">
                  Official Credential · Certified by Digital Art House
                </p>

                <div className="mx-auto mt-4 h-px w-52 bg-gradient-to-r from-transparent via-[#B8903D] to-transparent" />

                <h3 className="mt-5 font-serif text-2xl font-bold tracking-tight text-[#0F2038] sm:text-4xl">
                  Certificate of Participation
                </h3>
                <p className="mt-2 font-serif text-xs italic text-[#8F6A20]">
                  This official record certifies that
                </p>

                <p className="mt-3 font-serif text-2xl font-extrabold tracking-tight text-[#0F2038] sm:text-4xl">
                  {cert.recipient_name}
                </p>

                <div className="relative mx-auto mt-3 flex items-center justify-center">
                  <div className="h-px w-60 bg-gradient-to-r from-transparent via-[#B8903D] to-transparent" />
                  <span
                    aria-hidden="true"
                    className="absolute h-[3px] w-12 rounded-full bg-[#D95A16]"
                  />
                </div>

                <p className="mt-4 text-xs text-[#475060]">
                  has successfully completed the curriculum requirements and practical modules of
                </p>
                <p className="mt-1.5 text-sm font-extrabold text-[#0F2038] sm:text-lg">
                  {cert.program_title}
                </p>

                {/* Clean editorial curriculum highlights */}
                <div className="mx-auto mt-4 inline-flex flex-wrap items-center justify-center gap-x-3 gap-y-1 border-y border-[#B8903D]/45 px-5 py-1.5 text-[10px] font-semibold uppercase tracking-[0.14em] text-[#6E521A]">
                  <span>365-Day Guided Workflow</span>
                  <span aria-hidden="true">·</span>
                  <span>Digital Store Architecture</span>
                  <span aria-hidden="true">·</span>
                  <span>SEO &amp; Listing Mastery</span>
                </div>

                {/* Signatures & Official Embossed Seal */}
                <div className="mt-8 grid grid-cols-1 items-center gap-6 sm:grid-cols-3">
                  <div className="text-center">
                    <p className="font-serif text-lg italic text-[#0F2038]">Digital Art House</p>
                    <div className="mx-auto mt-1 h-px w-40 bg-[#0F2038]/55" />
                    <p className="mt-1.5 text-[9px] font-bold uppercase tracking-[0.14em] text-[#8F6A20]">
                      Official Certifying Authority
                    </p>
                    <p className="text-[10px] font-semibold text-[#475060]">Digital Art House</p>
                  </div>

                  {/* Royal Navy & Burnished Gold Authenticity Seal with Official Emblem */}
                  <div className="flex flex-col items-center justify-center">
                    <div className="relative flex h-24 w-24 items-center justify-center rounded-full border-4 border-double border-[#DFBC6B] bg-gradient-to-br from-[#F8E6B0] via-[#C9A14A] to-[#84601E] p-1 shadow-[0_10px_28px_rgba(15,32,56,0.28)]">
                      <div className="flex h-full w-full flex-col items-center justify-center rounded-full border border-[#EBD08A] bg-[#0F2038] px-1 text-center">
                        <PodsyEmblemSvg className="h-8 w-8 text-[#F5DC9B]" />
                        <span className="mt-1 text-[6px] font-bold tracking-[0.12em] text-[#F5DC9B]">
                          DIGITAL ART HOUSE
                        </span>
                        <span className="text-[5.5px] font-semibold tracking-[0.14em] text-[#D6B260]">
                          VERIFIED SEAL
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="text-center">
                    <p className="font-serif text-lg italic text-[#0F2038]">Program Director</p>
                    <div className="mx-auto mt-1 h-px w-40 bg-[#0F2038]/55" />
                    <p className="mt-1.5 text-[9px] font-bold uppercase tracking-[0.14em] text-[#8F6A20]">
                      Podsy Pro Academy
                    </p>
                    <p className="text-[10px] font-semibold text-[#475060]">Digital Art House</p>
                  </div>
                </div>

                {/* Metadata & Scannable QR Code */}
                <div className="mt-8 flex flex-col items-center justify-between gap-4 border-t border-[#0F2038]/15 pt-5 sm:flex-row">
                  <div className="space-y-1 text-center font-mono text-[10px] text-[#525C6C] sm:text-left">
                    <p>
                      {copy.codeLabel}:{' '}
                      <strong className="text-[#0F2038]">{cert.certificate_code}</strong>
                    </p>
                    <p>
                      {copy.dateLabel}:{' '}
                      <strong className="text-[#0F2038]">
                        {new Date(cert.issued_at).toLocaleDateString('en-GB', {
                          year: 'numeric',
                          month: 'long',
                          day: 'numeric',
                        })}
                      </strong>
                    </p>
                    <p>
                      {copy.authorityLabel}:{' '}
                      <strong className="text-[#0F2038]">Digital Art House</strong>
                    </p>
                    <p className="text-[9px] font-sans text-[#6B7280]">{copy.disclaimer}</p>
                  </div>

                  {qrDataUrl && (
                    <div className="flex shrink-0 flex-col items-center">
                      <div className="rounded-lg border-2 border-[#0F2038] bg-[#FCF9F2] p-1.5 shadow-sm ring-1 ring-[#B8903D]/60">
                        <img
                          src={qrDataUrl}
                          alt={`QR code verifying certificate ${cert.certificate_code}`}
                          className="h-16 w-16 sm:h-20 sm:w-20"
                        />
                      </div>
                      <span className="mt-1 text-[8px] font-bold tracking-[0.16em] text-[#0F2038]">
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
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#0F2038] px-4 py-2 text-xs font-bold text-[#F8E6B0] transition hover:bg-[#193256]"
            >
              <Download className="h-3.5 w-3.5" />
              {copy.downloadPng}
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 rounded-xl border border-neutral-300 bg-white px-4 py-2 text-xs font-semibold text-neutral-800 transition hover:border-[#B8903D] dark:border-white/15 dark:bg-white/[0.06] dark:text-white"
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
