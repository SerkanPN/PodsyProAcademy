import { sendTransactionalHtmlEmail } from '@/lib/notifications/email';
import { ROOT_DOMAIN } from '@/lib/config/domains';

export type FunnelEmailTemplateId =
  | '01-ebook-delivery'
  | '02-ebook-reminder-24h'
  | '03-ebook-final-72h'
  | '04-join-approved-2h'
  | '05-join-expired-2h'
  | '06-payment-proof-received'
  | '07-payment-approved-welcome'
  | '08-join-rejected-experienced'
  | '09-join-rejected-criteria'
  | '10-join-quota-full'
  | '11-waitlist-confirmed'
  | '12-waitlist-launch';

export interface FunnelEmailVariables {
  nama_depan?: string;
  nama_lengkap?: string;
  link_pdf?: string;
  batas_waktu?: string;
  email_login?: string;
  link_dashboard?: string;
  link_komunitas?: string;
  link_high_class?: string;
  /** Personal signed invite payment URL (defaults to https://podsy.pro/id/register?plan=level_1). */
  link_pembayaran?: string;
}

export interface RenderedFunnelEmail {
  templateId: FunnelEmailTemplateId;
  fileName: `${FunnelEmailTemplateId}.html`;
  subject: string;
  preheader: string;
  html: string;
  text: string;
}

const DEFAULT_FROM =
  process.env.FUNNEL_EMAIL_FROM?.trim() ||
  process.env.EMAIL_FROM?.trim() ||
  'PodsyPro Academy <support@podsy.pro>';

const DEFAULT_REPLY_TO = 'support@podsy.pro';

function escapeHtml(raw: string): string {
  return raw
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function safeHref(raw: string | undefined, fallback: string): string {
  const candidate = (raw || '').trim();
  if (/^https?:\/\//i.test(candidate)) {
    return candidate;
  }
  return fallback;
}

export function extractFirstName(fullName: string, fallback = 'Sahabat'): string {
  const clean = (fullName || '')
    .replace(/[\r\n<>]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  if (!clean) return fallback;
  return clean.split(/\s+/)[0] || fallback;
}

export function formatWibDeadline(date: Date): string {
  try {
    const formatted = new Intl.DateTimeFormat('id-ID', {
      timeZone: 'Asia/Jakarta',
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    }).format(date);
    return `${formatted} WIB`;
  } catch {
    return `${date.toISOString().replace('T', ' ').slice(0, 16)} UTC`;
  }
}

function renderPrimaryButton(label: string, href: string): string {
  const safeUrl = escapeHtml(href);
  const safeLabel = escapeHtml(label);
  return `
    <table role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin: 24px 0 24px 0;">
      <tr>
        <td align="center" bgcolor="#F1641E" style="border-radius: 8px; background-color: #F1641E;">
          <a href="${safeUrl}" target="_blank" rel="noopener noreferrer" style="display: inline-block; padding: 14px 26px; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; font-size: 14px; font-weight: 700; color: #FFFFFF; text-decoration: none; border-radius: 8px; mso-padding-alt: 0;">
            ${safeLabel}
          </a>
        </td>
      </tr>
    </table>
  `.trim();
}

function renderDarkButton(label: string, href: string): string {
  const safeUrl = escapeHtml(href);
  const safeLabel = escapeHtml(label);
  return `
    <table role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin: 18px 0 18px 0;">
      <tr>
        <td align="center" bgcolor="#212121" style="border-radius: 8px; background-color: #212121;">
          <a href="${safeUrl}" target="_blank" rel="noopener noreferrer" style="display: inline-block; padding: 13px 24px; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; font-size: 14px; font-weight: 700; color: #FFFFFF; text-decoration: none; border-radius: 8px;">
            ${safeLabel}
          </a>
        </td>
      </tr>
    </table>
  `.trim();
}

function wrapCorporateLayout(params: {
  preheader: string;
  kicker: string;
  heading: string;
  bodyHtml: string;
}): string {
  const safePreheader = escapeHtml(params.preheader);
  const safeKicker = escapeHtml(params.kicker);
  const safeHeading = escapeHtml(params.heading);

  return `<!DOCTYPE html>
<html lang="id" xmlns="http://www.w3.org/1999/xhtml">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <meta http-equiv="X-UA-Compatible" content="IE=edge" />
  <title>${safeHeading}</title>
</head>
<body style="margin: 0; padding: 0; background-color: #F5F5F5; -webkit-text-size-adjust: 100%; -ms-text-size-adjust: 100%; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; color: #212121;">
  <!-- Preheader text (hidden in email body, visible in inbox preview) -->
  <div style="display: none; max-height: 0; overflow: hidden; opacity: 0; mso-hide: all; font-size: 1px; line-height: 1px; color: #F5F5F5;">
    ${safePreheader}&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;
  </div>

  <table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%" style="background-color: #F5F5F5; width: 100%;">
    <tr>
      <td align="center" style="padding: 28px 16px 36px 16px;">
        <!--[if mso]>
        <table role="presentation" cellpadding="0" cellspacing="0" border="0" width="600"><tr><td>
        <![endif]-->
        <table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%" style="max-width: 600px; width: 100%; background-color: #FFFFFF; border-radius: 12px; overflow: hidden; border: 1px solid #E5E5E5;">
          <!-- Orange Accent Bar -->
          <tr>
            <td style="height: 4px; line-height: 4px; font-size: 4px; background-color: #F1641E;">&nbsp;</td>
          </tr>
          <!-- Dark Corporate Header (#212121) -->
          <tr>
            <td style="background-color: #212121; padding: 26px 32px 24px 32px;">
              <table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%">
                <tr>
                  <td style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; font-size: 16px; font-weight: 800; color: #FFFFFF; letter-spacing: -0.01em;">
                    Podsy<span style="color: #F1641E;">Pro</span> Academy
                  </td>
                  <td align="right" style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; font-size: 11px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.1em; color: #A3A3A3;">
                    Digital Art House
                  </td>
                </tr>
              </table>
              <p style="margin: 18px 0 6px 0; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; font-size: 11px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.12em; color: #F1641E;">
                ${safeKicker}
              </p>
              <h1 style="margin: 0; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; font-size: 22px; line-height: 1.3; font-weight: 800; color: #FFFFFF;">
                ${safeHeading}
              </h1>
            </td>
          </tr>

          <!-- Main White Content Card (#FFFFFF) -->
          <tr>
            <td style="background-color: #FFFFFF; padding: 30px 32px 30px 32px; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; font-size: 15px; line-height: 1.65; color: #262626;">
              ${params.bodyHtml}
            </td>
          </tr>

          <!-- Footer -->
          <tr>
            <td style="background-color: #FAFAFA; border-top: 1px solid #EAEAEA; padding: 20px 32px 22px 32px; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; font-size: 12px; line-height: 1.6; color: #737373;">
              <p style="margin: 0 0 6px 0; font-weight: 700; color: #212121;">
                PodsyPro Academy &bull; Digital Art House
              </p>
              <p style="margin: 0;">
                Email ini dikirim secara otomatis dari sistem resmi <a href="https://${escapeHtml(ROOT_DOMAIN)}" style="color: #F1641E; text-decoration: none; font-weight: 600;">${escapeHtml(ROOT_DOMAIN)}</a>. Jika ada pertanyaan, cukup balas email ini langsung ke <a href="mailto:support@podsy.pro" style="color: #525252; text-decoration: underline;">support@podsy.pro</a>.
              </p>
            </td>
          </tr>
        </table>
        <!--[if mso]>
        </td></tr></table>
        <![endif]-->
      </td>
    </tr>
  </table>
</body>
</html>`.trim();
}

export function renderFunnelEmailTemplate(
  templateId: FunnelEmailTemplateId,
  vars: FunnelEmailVariables
): RenderedFunnelEmail {
  const fullNameRaw = (vars.nama_lengkap || vars.nama_depan || 'Sahabat').trim();
  const firstNameRaw = (vars.nama_depan || extractFirstName(fullNameRaw)).trim();

  const namaDepan = escapeHtml(firstNameRaw);
  const namaLengkap = escapeHtml(fullNameRaw);

  const linkPdf = safeHref(vars.link_pdf, `https://form.${ROOT_DOMAIN}/api/funnel/ebook`);
  const linkJoin = `https://join.${ROOT_DOMAIN}`;
  const linkWaitlist = `https://waitlist.${ROOT_DOMAIN}`;
  const linkPembayaran = safeHref(
    vars.link_pembayaran,
    `https://${ROOT_DOMAIN}/id/register?plan=level_1`
  );
  const linkDashboard = safeHref(vars.link_dashboard, `https://academy.${ROOT_DOMAIN}`);
  const linkKomunitas = safeHref(vars.link_komunitas, `https://community.${ROOT_DOMAIN}`);
  const linkHighClass = safeHref(vars.link_high_class, linkWaitlist);
  const batasWaktuRaw = (vars.batas_waktu || '2 jam sejak email ini dikirim').trim();
  const batasWaktu = escapeHtml(batasWaktuRaw);
  const emailLoginRaw = (vars.email_login || '').trim();
  const emailLogin = escapeHtml(emailLoginRaw);

  const pStyle = 'margin: 0 0 16px 0; font-size: 15px; line-height: 1.65; color: #262626;';
  const boxStyle =
    'background-color: #FFF8F4; border: 1px solid #FBD3BE; border-left: 4px solid #F1641E; border-radius: 8px; padding: 16px 18px; margin: 18px 0;';
  const darkBoxStyle =
    'background-color: #F7F7F7; border: 1px solid #E5E5E5; border-left: 4px solid #212121; border-radius: 8px; padding: 16px 18px; margin: 18px 0;';

  switch (templateId) {
    case '01-ebook-delivery': {
      const subject = 'Panduan Etsy 2027 Anda Sudah Siap (PDF Gratis)';
      const preheader = 'Unduh panduan visual 10 halaman + cek hadiah kejutan di halaman terakhir.';
      const bodyHtml = `
        <p style="${pStyle}">Halo <strong>${namaDepan}</strong>,</p>
        <p style="${pStyle}">
          Terima kasih sudah mengunduh <strong>Panduan Berjualan di Etsy Tahun 2027 — Rahasia Menghasilkan Dolar</strong> dari Digital Art House &amp; PodsyPro Academy.
        </p>
        <p style="${pStyle}">
          Anda bisa langsung mengunduh file PDF visual (10 halaman) melalui tautan di bawah ini:
        </p>
        ${renderPrimaryButton('Unduh Panduan Etsy 2027 (PDF) →', linkPdf)}
        <div style="${boxStyle}">
          <p style="margin: 0 0 6px 0; font-size: 13px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.06em; color: #C94B0F;">
            Catatan penting sebelum membaca
          </p>
          <p style="margin: 0; font-size: 14px; line-height: 1.6; color: #262626;">
            Panduan ini sengaja dibuat ringkas agar selesai dibaca dalam 5–10 menit. Pastikan Anda membuka sampai <strong>halaman 9 dan 10</strong>, karena di sana terdapat <strong>Kalender Hari Spesial Etsy AS 2027</strong> dan <strong>Kode Prioritas Pembaca (BOOK2027)</strong> untuk pendaftaran angkatan pertama.
          </p>
        </div>
        <p style="margin: 22px 0 0 0; font-size: 14px; line-height: 1.6; color: #404040;">
          Selamat membaca,<br />
          <strong>Tim PodsyPro Academy</strong><br />
          Digital Art House | podsy.pro
        </p>
      `.trim();

      const text = [
        `Halo ${firstNameRaw},`,
        '',
        'Terima kasih sudah mengunduh Panduan Berjualan di Etsy Tahun 2027 — Rahasia Menghasilkan Dolar dari Digital Art House & PodsyPro Academy.',
        '',
        `Unduh Panduan Etsy 2027 (PDF): ${linkPdf}`,
        '',
        'Catatan penting sebelum membaca:',
        'Panduan ini sengaja dibuat ringkas agar selesai dibaca dalam 5–10 menit. Pastikan Anda membuka sampai halaman 9 dan 10, karena di sana terdapat Kalender Hari Spesial Etsy AS 2027 dan Kode Prioritas Pembaca (BOOK2027) untuk pendaftaran angkatan pertama.',
        '',
        'Selamat membaca,',
        'Tim PodsyPro Academy',
        'Digital Art House | podsy.pro',
      ].join('\n');

      return {
        templateId,
        fileName: `${templateId}.html`,
        subject,
        preheader,
        html: wrapCorporateLayout({
          preheader,
          kicker: 'E-Book Gratis • Panduan Visual 2027',
          heading: 'Panduan Etsy 2027 Anda Sudah Siap',
          bodyHtml,
        }),
        text,
      };
    }

    case '02-ebook-reminder-24h': {
      const subject = `Sudah cek halaman 10, ${firstNameRaw}?`;
      const preheader = '10 mitos Etsy, Kalender 2027, dan dua jalur berbeda untuk mulai.';
      const bodyHtml = `
        <p style="${pStyle}">Halo <strong>${namaDepan}</strong>,</p>
        <p style="${pStyle}">
          Kemarin kami mengirimkan <strong>Panduan Visual Etsy 2027</strong>. Kalau belum sempat membuka atau link-nya tertimbun, Anda masih bisa mengunduhnya di sini:
          <a href="${escapeHtml(linkPdf)}" style="color: #F1641E; font-weight: 700; text-decoration: underline;">Unduh PDF Panduan Etsy 2027</a>.
        </p>
        <p style="${pStyle}">
          Banyak pembaca baru sadar setelah membaca <strong>Bab 2</strong> bahwa selama ini mereka tertahan oleh mitos yang salah — mulai dari soal Payoneer/perusahaan AS, kewajiban upload ratusan produk, hingga langganan Canva Pro dan tool riset mahal.
        </p>
        <p style="${pStyle}">Di halaman terakhir panduan, kami memisahkan dua jalur yang sangat jelas:</p>
        <div style="${boxStyle}">
          <p style="margin: 0 0 6px 0; font-size: 14px; font-weight: 700; color: #212121;">
            1. Baru mulai dari nol (belum pernah jualan / desain):
          </p>
          <p style="margin: 0 0 12px 0; font-size: 14px; line-height: 1.6; color: #262626;">
            Jalur Anda adalah <strong>Student Level (Angkatan Pendiri — kuota 100 orang)</strong> dengan biaya sekali bayar <strong>Rp 1.000.000</strong> (normal Rp 3.000.000, akses seumur hidup). Gunakan kode <strong>BOOK2027</strong> saat mengisi formulir seleksi otomatis.
          </p>
          <a href="${escapeHtml(linkJoin)}" style="display: inline-block; background-color: #F1641E; color: #FFFFFF; font-size: 13px; font-weight: 700; text-decoration: none; padding: 10px 18px; border-radius: 6px;">Daftar Seleksi Student Level →</a>
        </div>
        <div style="${darkBoxStyle}">
          <p style="margin: 0 0 6px 0; font-size: 14px; font-weight: 700; color: #212121;">
            2. Sudah aktif sebagai desainer atau penjual e-commerce:
          </p>
          <p style="margin: 0 0 12px 0; font-size: 14px; line-height: 1.6; color: #262626;">
            Jalur Anda adalah <strong>High-Class Level (Multi-Marketplace Global &amp; Lokal)</strong>. Daftar gratis di waitlist prioritas kami.
          </p>
          <a href="${escapeHtml(linkWaitlist)}" style="display: inline-block; background-color: #212121; color: #FFFFFF; font-size: 13px; font-weight: 700; text-decoration: none; padding: 10px 18px; border-radius: 6px;">Daftar Waitlist High-Class →</a>
        </div>
        <p style="${pStyle}">Jika ada pertanyaan, cukup balas email ini langsung.</p>
        <p style="margin: 18px 0 0 0; font-size: 14px; line-height: 1.6; color: #404040;">
          Salam,<br />
          <strong>Tim PodsyPro Academy</strong>
        </p>
      `.trim();

      const text = [
        `Halo ${firstNameRaw},`,
        '',
        `Kemarin kami mengirimkan Panduan Visual Etsy 2027. Kalau belum sempat membuka atau link-nya tertimbun, Anda masih bisa mengunduhnya di sini: ${linkPdf}`,
        '',
        'Banyak pembaca baru sadar setelah membaca Bab 2 bahwa selama ini mereka tertahan oleh mitos yang salah — mulai dari soal Payoneer/perusahaan AS, kewajiban upload ratusan produk, hingga langganan Canva Pro dan tool riset mahal.',
        '',
        'Di halaman terakhir panduan, kami memisahkan dua jalur yang sangat jelas:',
        '',
        `Baru mulai dari nol (belum pernah jualan / desain): Student Level (Angkatan Pendiri — kuota 100 orang), sekali bayar Rp 1.000.000 (normal Rp 3.000.000, akses seumur hidup). Gunakan kode BOOK2027 di: ${linkJoin}`,
        '',
        `Sudah aktif sebagai desainer atau penjual e-commerce: High-Class Level (Multi-Marketplace Global & Lokal). Daftar gratis di waitlist prioritas: ${linkWaitlist}`,
        '',
        'Jika ada pertanyaan, cukup balas email ini langsung.',
        '',
        'Salam,',
        'Tim PodsyPro Academy',
      ].join('\n');

      return {
        templateId,
        fileName: `${templateId}.html`,
        subject,
        preheader,
        html: wrapCorporateLayout({
          preheader,
          kicker: 'Pengingat Panduan 2027 • 24 Jam',
          heading: `Sudah cek halaman 10, ${firstNameRaw}?`,
          bodyHtml,
        }),
        text,
      };
    }

    case '03-ebook-final-72h': {
      const subject = 'Kuota 100 orang Angkatan Pendiri — apakah jalur ini cocok untuk Anda?';
      const preheader = 'Tidak perlu terburu-buru, tapi pastikan Anda tahu batas kuotanya.';
      const bodyHtml = `
        <p style="${pStyle}">Halo <strong>${namaDepan}</strong>,</p>
        <p style="${pStyle}">Ini pengingat terakhir kami terkait panduan Etsy 2027.</p>
        <p style="${pStyle}">
          Kami tidak percaya pada taktik memaksa orang membeli kelas. Karena itu, di <strong>Student Level (Angkatan Pendiri)</strong> kami sengaja menerapkan seleksi otomatis dan kuota terbatas <strong>100 orang</strong> — khusus bagi pemula dari nol yang memiliki laptop/PC dan siap disiplin 45–60 menit per hari.
        </p>
        <div style="${boxStyle}">
          <p style="margin: 0 0 10px 0; font-size: 13px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.06em; color: #C94B0F;">
            Kenapa banyak yang mendaftar sekarang?
          </p>
          <ul style="margin: 0; padding-left: 18px; font-size: 14px; line-height: 1.7; color: #262626;">
            <li>Semua video pembelajaran dalam <strong>Bahasa Indonesia</strong></li>
            <li>Sudah termasuk <strong>30+ software produksi</strong>, <strong>365-Day Workflow App</strong>, komunitas 24/7, dan Live Zoom</li>
            <li>Sekali bayar <strong>Rp 1.000.000</strong> (normal Rp 3.000.000) tanpa biaya bulanan tersembunyi</li>
          </ul>
        </div>
        <p style="${pStyle}">
          Kalau Anda merasa siap memulai dengan sistem yang jelas, isi formulir seleksi dan dapatkan hasilnya langsung lewat email dengan kode <strong>BOOK2027</strong>:
        </p>
        ${renderPrimaryButton('Isi Formulir Seleksi (join.podsy.pro) →', linkJoin)}
        <p style="margin: 0 0 16px 0; font-size: 13px; line-height: 1.6; color: #525252;">
          (Sudah desainer atau seller aktif? Masuk waitlist High-Class Level di <a href="${escapeHtml(linkWaitlist)}" style="color: #F1641E; font-weight: 600;">waitlist.podsy.pro</a>)
        </p>
        <p style="margin: 18px 0 0 0; font-size: 14px; line-height: 1.6; color: #404040;">
          Sampai jumpa di dalam,<br />
          <strong>Tim PodsyPro Academy</strong>
        </p>
      `.trim();

      const text = [
        `Halo ${firstNameRaw},`,
        '',
        'Ini pengingat terakhir kami terkait panduan Etsy 2027.',
        '',
        'Kami tidak percaya pada taktik memaksa orang membeli kelas. Karena itu, di Student Level (Angkatan Pendiri) kami sengaja menerapkan seleksi otomatis dan kuota terbatas 100 orang — khusus bagi pemula dari nol yang memiliki laptop/PC dan siap disiplin 45–60 menit per hari.',
        '',
        'Kenapa banyak yang mendaftar sekarang?',
        '- Semua video pembelajaran dalam Bahasa Indonesia',
        '- Sudah termasuk 30+ software produksi, 365-Day Workflow App, komunitas 24/7, dan Live Zoom',
        '- Sekali bayar Rp 1.000.000 (normal Rp 3.000.000) tanpa biaya bulanan tersembunyi',
        '',
        `Isi formulir seleksi dengan kode BOOK2027: ${linkJoin}`,
        `(Sudah desainer atau seller aktif? Masuk waitlist High-Class Level di ${linkWaitlist})`,
        '',
        'Sampai jumpa di dalam,',
        'Tim PodsyPro Academy',
      ].join('\n');

      return {
        templateId,
        fileName: `${templateId}.html`,
        subject,
        preheader,
        html: wrapCorporateLayout({
          preheader,
          kicker: 'Pengingat Terakhir • Kuota 100 Orang',
          heading: 'Apakah Jalur Angkatan Pendiri Cocok untuk Anda?',
          bodyHtml,
        }),
        text,
      };
    }

    case '04-join-approved-2h': {
      const subject = 'Selamat! Anda Lolos Seleksi Student Level — Kursi Ditahan 2 Jam';
      const preheader =
        'Selesaikan pembayaran & unggah bukti transfer dalam 2 jam agar kursi Anda tidak dilepas.';
      const bodyHtml = `
        <p style="${pStyle}">Halo <strong>${namaLengkap}</strong>,</p>
        <p style="${pStyle}">
          Selamat — berdasarkan data pendaftaran Anda, Anda dinyatakan <strong style="color: #15803D;">LOLOS SELEKSI</strong> untuk bergabung di <strong>Student Level — Angkatan Pendiri (Batch 1)</strong> PodsyPro Academy.
        </p>
        <p style="${pStyle}">
          Untuk mengamankan kursi Anda dari kuota terbatas 100 orang pertama, silakan selesaikan pembayaran sekali bayar dan unggah bukti pembayaran / screenshot transfer melalui tautan pribadi Anda di bawah ini dalam waktu <strong>2 jam</strong>:
        </p>
        <div style="${boxStyle}">
          <table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%" style="font-size: 14px; line-height: 1.65; color: #262626;">
            <tr>
              <td style="padding: 4px 0; color: #525252; width: 155px; vertical-align: top;"><strong>Program</strong></td>
              <td style="padding: 4px 0;">Student Level — Angkatan Pendiri (Akses Seumur Hidup)</td>
            </tr>
            <tr>
              <td style="padding: 4px 0; color: #525252; vertical-align: top;"><strong>Biaya Batch 1</strong></td>
              <td style="padding: 4px 0;"><strong style="color: #F1641E;">Rp 1.000.000</strong> <span style="text-decoration: line-through; color: #737373;">Rp 3.000.000</span></td>
            </tr>
            <tr>
              <td style="padding: 4px 0; color: #525252; vertical-align: top;"><strong>Metode Pembayaran</strong></td>
              <td style="padding: 4px 0;"><strong>Transfer Bank, GoPay, ShopeePay, atau USDT</strong></td>
            </tr>
            <tr>
              <td style="padding: 4px 0; color: #525252; vertical-align: top;"><strong>Wajib</strong></td>
              <td style="padding: 4px 0;">Unggah bukti transfer / screenshot pembayaran di halaman pendaftaran setelah mengirim pembayaran</td>
            </tr>
            <tr>
              <td style="padding: 4px 0; color: #525252; vertical-align: top;"><strong>Batas Waktu</strong></td>
              <td style="padding: 4px 0;"><strong style="color: #B91C1C;">2 jam (hingga ${batasWaktu})</strong></td>
            </tr>
          </table>
        </div>
        ${renderPrimaryButton('Daftar, Bayar & Unggah Bukti Pembayaran →', linkPembayaran)}
        <div style="${darkBoxStyle}">
          <p style="margin: 0; font-size: 13px; line-height: 1.6; color: #262626;">
            <strong>Penting:</strong> Kami hanya menahan kursi Anda selama <strong>2 jam</strong>. Jika pembayaran dan bukti transfer tidak diunggah dalam batas waktu tersebut, reservasi kuota Anda akan otomatis dihapus dari sistem dan dialihkan ke pendaftar lain.
          </p>
        </div>
        <p style="${pStyle}">
          Setelah bukti pembayaran Anda kami verifikasi, akses penuh akun PodsyPro Anda langsung dikirim ke email ini.
        </p>
        <p style="margin: 18px 0 0 0; font-size: 14px; line-height: 1.6; color: #404040;">
          Selamat bergabung,<br />
          <strong>Tim PodsyPro Academy</strong>
        </p>
      `.trim();

      const text = [
        `Halo ${fullNameRaw},`,
        '',
        'Selamat — berdasarkan data pendaftaran Anda, Anda dinyatakan LOLOS SELEKSI untuk bergabung di Student Level — Angkatan Pendiri (Batch 1) PodsyPro Academy.',
        '',
        'Program: Student Level — Angkatan Pendiri (Akses Seumur Hidup)',
        'Biaya Khusus Batch 1: Rp 1.000.000 (Harga normal Rp 3.000.000)',
        'Metode Pembayaran: Transfer Bank, GoPay, ShopeePay, atau USDT',
        'Wajib: Unggah bukti transfer / screenshot pembayaran di halaman pendaftaran setelah mengirim pembayaran',
        `Batas Waktu: 2 jam (hingga ${batasWaktuRaw})`,
        '',
        `Daftar, Bayar & Unggah Bukti Pembayaran: ${linkPembayaran}`,
        '',
        'Penting: Kami hanya menahan kursi Anda selama 2 jam. Jika pembayaran dan bukti transfer tidak diunggah dalam batas waktu tersebut, reservasi kuota Anda akan otomatis dihapus dari sistem dan dialihkan ke pendaftar lain.',
        '',
        'Setelah bukti pembayaran Anda kami verifikasi, akses penuh akun PodsyPro Anda langsung dikirim ke email ini.',
        '',
        'Selamat bergabung,',
        'Tim PodsyPro Academy',
      ].join('\n');

      return {
        templateId,
        fileName: `${templateId}.html`,
        subject,
        preheader,
        html: wrapCorporateLayout({
          preheader,
          kicker: 'Lolos Seleksi • Reservasi 2 Jam',
          heading: 'Selamat! Kursi Batch 1 Anda Ditahan Selama 2 Jam',
          bodyHtml,
        }),
        text,
      };
    }

    case '05-join-expired-2h': {
      const subject = 'Batas Waktu 2 Jam Berakhir — Reservasi Kuota Student Level Anda Dibatalkan';
      const preheader =
        'Kursi Anda telah dilepas ke pendaftar lain. Anda bisa mendaftar ulang jika kuota masih tersedia.';
      const bodyHtml = `
        <p style="${pStyle}">Halo <strong>${namaLengkap}</strong>,</p>
        <p style="${pStyle}">
          Karena pembayaran dan bukti transfer tidak diterima dalam batas waktu <strong>2 jam</strong>, reservasi kuota Anda di <strong>Student Level — Angkatan Pendiri (Batch 1)</strong> telah otomatis dihapus dari sistem dan kursi tersebut telah dialihkan ke pendaftar lain.
        </p>
        <p style="${pStyle}">
          Jika Anda masih ingin bergabung, Anda dapat mencoba mendaftar ulang melalui tautan di bawah ini (selama kuota 100 orang masih tersedia):
        </p>
        ${renderPrimaryButton('Daftar Ulang di join.podsy.pro →', linkJoin)}
        <p style="${pStyle}">
          Jika tadi ada kendala teknis saat pembayaran atau unggah bukti transfer, cukup balas email ini agar tim kami bisa membantu.
        </p>
        <p style="margin: 18px 0 0 0; font-size: 14px; line-height: 1.6; color: #404040;">
          Salam,<br />
          <strong>Tim PodsyPro Academy</strong>
        </p>
      `.trim();

      const text = [
        `Halo ${fullNameRaw},`,
        '',
        'Karena pembayaran dan bukti transfer tidak diterima dalam batas waktu 2 jam, reservasi kuota Anda di Student Level — Angkatan Pendiri (Batch 1) telah otomatis dihapus dari sistem dan kursi tersebut telah dialihkan ke pendaftar lain.',
        '',
        `Daftar Ulang di join.podsy.pro: ${linkJoin}`,
        '',
        'Jika tadi ada kendala teknis saat pembayaran atau unggah bukti transfer, cukup balas email ini agar tim kami bisa membantu.',
        '',
        'Salam,',
        'Tim PodsyPro Academy',
      ].join('\n');

      return {
        templateId,
        fileName: `${templateId}.html`,
        subject,
        preheader,
        html: wrapCorporateLayout({
          preheader,
          kicker: 'Reservasi Dibatalkan Otomatis',
          heading: 'Batas Waktu Pembayaran 2 Jam Telah Berakhir',
          bodyHtml,
        }),
        text,
      };
    }

    case '06-payment-proof-received': {
      const subject = 'Bukti Pembayaran Anda Diterima — Sedang Diverifikasi';
      const preheader =
        'Kursi Anda sudah terkunci. Akun Anda akan segera diaktifkan setelah verifikasi selesai.';
      const bodyHtml = `
        <p style="${pStyle}">Halo <strong>${namaLengkap}</strong>,</p>
        <p style="${pStyle}">
          Terima kasih — bukti pembayaran / screenshot transfer Anda untuk <strong>Student Level — Angkatan Pendiri (Batch 1)</strong> telah berhasil kami terima.
        </p>
        <div style="${boxStyle}">
          <p style="margin: 0 0 10px 0; font-size: 13px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.06em; color: #C94B0F;">
            Status Anda saat ini
          </p>
          <ul style="margin: 0; padding-left: 18px; font-size: 14px; line-height: 1.7; color: #262626;">
            <li><strong>Kursi Anda di kuota 100 orang sudah terkunci</strong> (tidak akan terkena batas waktu 2 jam).</li>
            <li>Tim kami sedang memverifikasi bukti pembayaran Anda (Transfer Bank / GoPay / ShopeePay / USDT).</li>
            <li>Begitu verifikasi selesai, detail akses akun PodsyPro Academy Anda akan langsung dikirim ke email ini.</li>
          </ul>
        </div>
        <p style="${pStyle}">
          Anda tidak perlu melakukan tindakan apa pun saat ini. Jika ada pertanyaan, cukup balas email ini.
        </p>
        <p style="margin: 18px 0 0 0; font-size: 14px; line-height: 1.6; color: #404040;">
          Salam,<br />
          <strong>Tim PodsyPro Academy</strong>
        </p>
      `.trim();

      const text = [
        `Halo ${fullNameRaw},`,
        '',
        'Terima kasih — bukti pembayaran / screenshot transfer Anda untuk Student Level — Angkatan Pendiri (Batch 1) telah berhasil kami terima.',
        '',
        'Status Anda saat ini:',
        '- Kursi Anda di kuota 100 orang sudah terkunci (tidak akan terkena batas waktu 2 jam).',
        '- Tim kami sedang memverifikasi bukti pembayaran Anda (Transfer Bank / GoPay / ShopeePay / USDT).',
        '- Begitu verifikasi selesai, detail akses akun PodsyPro Academy Anda akan langsung dikirim ke email ini.',
        '',
        'Anda tidak perlu melakukan tindakan apa pun saat ini. Jika ada pertanyaan, cukup balas email ini.',
        '',
        'Salam,',
        'Tim PodsyPro Academy',
      ].join('\n');

      return {
        templateId,
        fileName: `${templateId}.html`,
        subject,
        preheader,
        html: wrapCorporateLayout({
          preheader,
          kicker: 'Kursi Terkunci • Verifikasi Pembayaran',
          heading: 'Bukti Pembayaran Anda Sudah Kami Terima',
          bodyHtml,
        }),
        text,
      };
    }

    case '07-payment-approved-welcome': {
      const subject = 'Resmi Bergabung! Ini Akses Akun PodsyPro Academy Anda';
      const preheader = 'Pembayaran Rp 1.000.000 terverifikasi — mulai langkah pertama Anda hari ini.';
      const bodyHtml = `
        <p style="${pStyle}">Halo <strong>${namaLengkap}</strong>,</p>
        <p style="${pStyle}">
          Bukti pembayaran Anda sebesar <strong>Rp 1.000.000</strong> telah terverifikasi. Selamat datang secara resmi di <strong>Student Level — Angkatan Pendiri (Batch 1)</strong> PodsyPro Academy!
        </p>
        <p style="${pStyle}">
          Seluruh ekosistem PodsyPro Anda (Academy, 30+ Software Produksi, Templates, dan Komunitas) terhubung dalam satu akun (<strong>Single Sign-On</strong>).
        </p>
        <div style="${boxStyle}">
          <p style="margin: 0 0 10px 0; font-size: 13px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.06em; color: #C94B0F;">
            Lakukan 3 langkah pertama ini sekarang
          </p>
          <ol style="margin: 0; padding-left: 18px; font-size: 14px; line-height: 1.75; color: #262626;">
            <li>
              <strong>Masuk ke Dashboard Academy:</strong>
              <a href="${escapeHtml(linkDashboard)}" style="color: #F1641E; font-weight: 700;">${escapeHtml(linkDashboard)}</a>
              ${emailLogin ? `(gunakan email pendaftaran Anda: <strong>${emailLogin}</strong>)` : ''}
            </li>
            <li>
              <strong>Tonton Pelajaran 0 (Orientasi):</strong> Pahami peta jalan 12 minggu dan aturan main sistem sebelum membuka toko.
            </li>
            <li>
              <strong>Gabung Komunitas 24/7:</strong>
              <a href="${escapeHtml(linkKomunitas)}" style="color: #F1641E; font-weight: 700;">${escapeHtml(linkKomunitas)}</a> — perkenalkan diri Anda dan cek jadwal Live Zoom terdekat.
            </li>
          </ol>
        </div>
        ${renderPrimaryButton('Masuk ke Dashboard Academy →', linkDashboard)}
        <p style="${pStyle}">
          Ingat komitmen kita: cukup <strong>45–60 menit setiap hari</strong> secara konsisten mengikuti alur <strong>365-Day Workflow App</strong>. Anda tidak berjalan sendiri lagi.
        </p>
        <p style="margin: 18px 0 0 0; font-size: 14px; line-height: 1.6; color: #404040;">
          Sampai jumpa di dalam kelas,<br />
          <strong>Digital Art House | PodsyPro Academy</strong>
        </p>
      `.trim();

      const text = [
        `Halo ${fullNameRaw},`,
        '',
        'Bukti pembayaran Anda sebesar Rp 1.000.000 telah terverifikasi. Selamat datang secara resmi di Student Level — Angkatan Pendiri (Batch 1) PodsyPro Academy!',
        '',
        'Seluruh ekosistem PodsyPro Anda (Academy, 30+ Software Produksi, Templates, dan Komunitas) terhubung dalam satu akun (Single Sign-On).',
        '',
        'Lakukan 3 langkah pertama ini sekarang:',
        `1. Masuk ke Dashboard Academy: ${linkDashboard}${emailLoginRaw ? ` (gunakan email pendaftaran Anda: ${emailLoginRaw})` : ''}`,
        '2. Tonton Pelajaran 0 (Orientasi): Pahami peta jalan 12 minggu dan aturan main sistem sebelum membuka toko.',
        `3. Gabung Komunitas 24/7: ${linkKomunitas} — perkenalkan diri Anda dan cek jadwal Live Zoom terdekat.`,
        '',
        'Ingat komitmen kita: cukup 45–60 menit setiap hari secara konsisten mengikuti alur 365-Day Workflow App. Anda tidak berjalan sendiri lagi.',
        '',
        'Sampai jumpa di dalam kelas,',
        'Digital Art House | PodsyPro Academy',
      ].join('\n');

      return {
        templateId,
        fileName: `${templateId}.html`,
        subject,
        preheader,
        html: wrapCorporateLayout({
          preheader,
          kicker: 'Akun Resmi Aktif • Single Sign-On',
          heading: 'Resmi Bergabung di PodsyPro Academy!',
          bodyHtml,
        }),
        text,
      };
    }

    case '08-join-rejected-experienced': {
      const subject = 'Hasil Seleksi Anda — Jalur yang Lebih Tepat untuk Profil Anda';
      const preheader = 'Profil Anda terlalu berpengalaman untuk Student Level.';
      const bodyHtml = `
        <p style="${pStyle}">Halo <strong>${namaLengkap}</strong>,</p>
        <p style="${pStyle}">
          Terima kasih sudah mendaftar di Student Level — PodsyPro Academy.
        </p>
        <p style="${pStyle}">
          Berdasarkan jawaban formulir Anda, Anda sudah memiliki pengalaman desain atau penjualan e-commerce aktif. Karena <strong>Student Level</strong> dikhususkan 100% untuk pemula murni dari nol, sistem kami tidak dapat memproses pendaftaran Anda di jalur ini — materi dasarnya akan terlalu mendasar bagi Anda.
        </p>
        <div style="${darkBoxStyle}">
          <p style="margin: 0 0 8px 0; font-size: 14px; font-weight: 700; color: #212121;">
            Jalur yang tepat untuk level Anda: High-Class Level
          </p>
          <p style="margin: 0; font-size: 14px; line-height: 1.6; color: #262626;">
            Program khusus praktisi &amp; desainer untuk ekspansi multi-marketplace (<strong>Amazon, Walmart, eBay, Etsy Scale, Shopee, Lazada, Tokopedia, AliExpress, Alibaba</strong>).
          </p>
        </div>
        <p style="${pStyle}">Silakan amankan posisi Anda di daftar tunggu prioritas (gratis):</p>
        ${renderDarkButton('Daftar Waitlist High-Class Level →', linkWaitlist)}
        <p style="${pStyle}">
          Begitu High-Class Level resmi dibuka, undangan akses awal akan langsung dikirim ke email Anda.
        </p>
        <p style="margin: 18px 0 0 0; font-size: 14px; line-height: 1.6; color: #404040;">
          Salam sukses,<br />
          <strong>Tim PodsyPro Academy</strong>
        </p>
      `.trim();

      const text = [
        `Halo ${fullNameRaw},`,
        '',
        'Terima kasih sudah mendaftar di Student Level — PodsyPro Academy.',
        '',
        'Berdasarkan jawaban formulir Anda, Anda sudah memiliki pengalaman desain atau penjualan e-commerce aktif. Karena Student Level dikhususkan 100% untuk pemula murni dari nol, sistem kami tidak dapat memproses pendaftaran Anda di jalur ini — materi dasarnya akan terlalu mendasar bagi Anda.',
        '',
        'Jalur yang tepat untuk level Anda adalah High-Class Level — program khusus praktisi & desainer untuk ekspansi multi-marketplace (Amazon, Walmart, eBay, Etsy Scale, Shopee, Lazada, Tokopedia, AliExpress, Alibaba).',
        '',
        `Silakan amankan posisi Anda di daftar tunggu prioritas (gratis): ${linkWaitlist}`,
        '',
        'Begitu High-Class Level resmi dibuka, undangan akses awal akan langsung dikirim ke email Anda.',
        '',
        'Salam sukses,',
        'Tim PodsyPro Academy',
      ].join('\n');

      return {
        templateId,
        fileName: `${templateId}.html`,
        subject,
        preheader,
        html: wrapCorporateLayout({
          preheader,
          kicker: 'Hasil Seleksi Otomatis',
          heading: 'Jalur High-Class Level Lebih Tepat untuk Profil Anda',
          bodyHtml,
        }),
        text,
      };
    }

    case '09-join-rejected-criteria': {
      const subject = 'Hasil Seleksi Student Level (Batch 1) — Belum Memenuhi Kriteria';
      const preheader = 'Terima kasih sudah mendaftar — ini alasan singkat dari sistem kami.';
      const bodyHtml = `
        <p style="${pStyle}">Halo <strong>${namaLengkap}</strong>,</p>
        <p style="${pStyle}">
          Terima kasih sudah mendaftar untuk <strong>Student Level — Angkatan Pendiri (Batch 1)</strong>.
        </p>
        <p style="${pStyle}">
          Berdasarkan jawaban formulir Anda, mohon maaf sistem kami belum dapat menyetujui pendaftaran Anda saat ini.
        </p>
        <div style="${darkBoxStyle}">
          <p style="margin: 0; font-size: 14px; line-height: 1.65; color: #262626;">
            Di PodsyPro Academy, memiliki <strong>laptop/PC dengan internet stabil</strong> dan kesiapan disiplin <strong>45–60 menit setiap hari</strong> adalah syarat wajib — bukan untuk mempersulit, melainkan karena tanpa dua hal tersebut Anda tidak dapat mempraktikkan software produksi dan alur kerja secara optimal.
          </p>
        </div>
        <p style="${pStyle}">
          Jika perangkat dan waktu Anda sudah siap, Anda dapat mendaftar kembali kapan saja melalui <a href="${escapeHtml(linkJoin)}" style="color: #F1641E; font-weight: 700;">join.podsy.pro</a> selama kuota masih tersedia.
        </p>
        <p style="margin: 18px 0 0 0; font-size: 14px; line-height: 1.6; color: #404040;">
          Terima kasih atas pengertiannya,<br />
          <strong>Tim PodsyPro Academy</strong>
        </p>
      `.trim();

      const text = [
        `Halo ${fullNameRaw},`,
        '',
        'Terima kasih sudah mendaftar untuk Student Level — Angkatan Pendiri (Batch 1).',
        '',
        'Berdasarkan jawaban formulir Anda, mohon maaf sistem kami belum dapat menyetujui pendaftaran Anda saat ini.',
        '',
        'Di PodsyPro Academy, memiliki laptop/PC dengan internet stabil dan kesiapan disiplin 45–60 menit setiap hari adalah syarat wajib — bukan untuk mempersulit, melainkan karena tanpa dua hal tersebut Anda tidak dapat mempraktikkan software produksi dan alur kerja secara optimal.',
        '',
        `Jika perangkat dan waktu Anda sudah siap, Anda dapat mendaftar kembali kapan saja melalui ${linkJoin} selama kuota masih tersedia.`,
        '',
        'Terima kasih atas pengertiannya,',
        'Tim PodsyPro Academy',
      ].join('\n');

      return {
        templateId,
        fileName: `${templateId}.html`,
        subject,
        preheader,
        html: wrapCorporateLayout({
          preheader,
          kicker: 'Hasil Seleksi Student Level',
          heading: 'Pendaftaran Anda Belum Memenuhi Kriteria Saat Ini',
          bodyHtml,
        }),
        text,
      };
    }

    case '10-join-quota-full': {
      const subject = 'Kuota 100 Orang Batch 1 Sudah Penuh — Anda Masuk Daftar Prioritas';
      const preheader = 'Terima kasih atas antusiasme Anda di Student Level PodsyPro Academy.';
      const bodyHtml = `
        <p style="${pStyle}">Halo <strong>${namaLengkap}</strong>,</p>
        <p style="${pStyle}">
          Terima kasih sudah mendaftar di <strong>Student Level — PodsyPro Academy</strong>.
        </p>
        <p style="${pStyle}">
          Saat ini <strong>kuota 100 orang untuk Angkatan Pendiri (Batch 1) sudah terisi penuh</strong>. Demi menjaga kualitas pendampingan dan komunitas, kami tidak menambah kursi di luar batas tersebut.
        </p>
        <div style="${boxStyle}">
          <p style="margin: 0; font-size: 14px; line-height: 1.65; color: #262626;">
            Email Anda sudah kami catat di <strong>Daftar Prioritas</strong>. Jika ada kursi Batch 1 yang batal dibayar dalam 2 jam atau saat <strong>Batch 2</strong> resmi dibuka, Anda akan menjadi orang pertama yang menerima kabar langsung melalui email ini.
          </p>
        </div>
        <p style="margin: 18px 0 0 0; font-size: 14px; line-height: 1.6; color: #404040;">
          Terima kasih,<br />
          <strong>Tim PodsyPro Academy</strong>
        </p>
      `.trim();

      const text = [
        `Halo ${fullNameRaw},`,
        '',
        'Terima kasih sudah mendaftar di Student Level — PodsyPro Academy.',
        '',
        'Saat ini kuota 100 orang untuk Angkatan Pendiri (Batch 1) sudah terisi penuh. Demi menjaga kualitas pendampingan dan komunitas, kami tidak menambah kursi di luar batas tersebut.',
        '',
        'Email Anda sudah kami catat di Daftar Prioritas. Jika ada kursi Batch 1 yang batal dibayar dalam 2 jam atau saat Batch 2 resmi dibuka, Anda akan menjadi orang pertama yang menerima kabar langsung melalui email ini.',
        '',
        'Terima kasih,',
        'Tim PodsyPro Academy',
      ].join('\n');

      return {
        templateId,
        fileName: `${templateId}.html`,
        subject,
        preheader,
        html: wrapCorporateLayout({
          preheader,
          kicker: 'Daftar Prioritas • Kuota Batch 1 Penuh',
          heading: 'Anda Sudah Masuk Daftar Prioritas Student Level',
          bodyHtml,
        }),
        text,
      };
    }

    case '11-waitlist-confirmed': {
      const subject = 'Posisi Anda di Waitlist High-Class Level Sudah Tercatat';
      const preheader = 'Anda masuk daftar undangan awal sebelum dibuka untuk umum.';
      const bodyHtml = `
        <p style="${pStyle}">Halo <strong>${namaLengkap}</strong>,</p>
        <p style="${pStyle}">
          Terima kasih sudah mendaftar di <strong>Waitlist High-Class Level — PodsyPro Academy</strong>.
        </p>
        <p style="${pStyle}">
          Data profil dan fokus marketplace Anda sudah kami catat. Program <strong>High-Class Level</strong> dirancang khusus untuk desainer dan pelaku e-commerce aktif yang ingin melakukan ekspansi lintas platform (<strong>Amazon, Walmart, eBay, Etsy Scale, Shopee, Lazada, Tokopedia, AliExpress, Alibaba</strong>) menggunakan sistem otomasi Digital Art House.
        </p>
        <div style="${darkBoxStyle}">
          <p style="margin: 0 0 8px 0; font-size: 13px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.06em; color: #212121;">
            Apa yang terjadi selanjutnya?
          </p>
          <ul style="margin: 0; padding-left: 18px; font-size: 14px; line-height: 1.7; color: #262626;">
            <li>Tidak ada biaya apa pun untuk berada di daftar tunggu ini.</li>
            <li>Anda akan menerima undangan akses awal dan penawaran khusus waitlist langsung ke email ini begitu pendaftaran resmi dibuka.</li>
          </ul>
        </div>
        <p style="margin: 18px 0 0 0; font-size: 14px; line-height: 1.6; color: #404040;">
          Sampai jumpa saat pintu High-Class Level dibuka,<br />
          <strong>Digital Art House | PodsyPro Academy</strong>
        </p>
      `.trim();

      const text = [
        `Halo ${fullNameRaw},`,
        '',
        'Terima kasih sudah mendaftar di Waitlist High-Class Level — PodsyPro Academy.',
        '',
        'Data profil dan fokus marketplace Anda sudah kami catat. Program High-Class Level dirancang khusus untuk desainer dan pelaku e-commerce aktif yang ingin melakukan ekspansi lintas platform (Amazon, Walmart, eBay, Etsy Scale, Shopee, Lazada, Tokopedia, AliExpress, Alibaba) menggunakan sistem otomasi Digital Art House.',
        '',
        'Apa yang terjadi selanjutnya?',
        '- Tidak ada biaya apa pun untuk berada di daftar tunggu ini.',
        '- Anda akan menerima undangan akses awal dan penawaran khusus waitlist langsung ke email ini begitu pendaftaran resmi dibuka.',
        '',
        'Sampai jumpa saat pintu High-Class Level dibuka,',
        'Digital Art House | PodsyPro Academy',
      ].join('\n');

      return {
        templateId,
        fileName: `${templateId}.html`,
        subject,
        preheader,
        html: wrapCorporateLayout({
          preheader,
          kicker: 'Waitlist Prioritas • High-Class Level',
          heading: 'Posisi Anda di Waitlist High-Class Tercatat',
          bodyHtml,
        }),
        text,
      };
    }

    case '12-waitlist-launch': {
      const subject = 'Akses Awal Dibuka: Undangan High-Class Level PodsyPro Academy';
      const preheader = 'Khusus anggota waitlist sebelum dibuka untuk umum.';
      const bodyHtml = `
        <p style="${pStyle}">Halo <strong>${namaLengkap}</strong>,</p>
        <p style="${pStyle}">
          Sesuai janji kami, karena Anda terdaftar di <strong>Waitlist High-Class Level</strong>, Anda mendapatkan akses undangan lebih awal sebelum program ini diumumkan ke publik.
        </p>
        <p style="${pStyle}">
          Detail lengkap kurikulum multi-marketplace, sistem otomasi produksi, dan penawaran khusus anggota waitlist sudah bisa Anda lihat melalui tautan pribadi di bawah ini:
        </p>
        ${renderPrimaryButton('Lihat Detail & Daftar High-Class Level →', linkHighClass)}
        <div style="${boxStyle}">
          <p style="margin: 0; font-size: 14px; line-height: 1.6; color: #262626;">
            Penawaran khusus waitlist ini berlaku hingga <strong>${batasWaktu}</strong>. Jika ada pertanyaan sebelum bergabung, cukup balas email ini.
          </p>
        </div>
        <p style="margin: 18px 0 0 0; font-size: 14px; line-height: 1.6; color: #404040;">
          Salam sukses,<br />
          <strong>Digital Art House | PodsyPro Academy</strong>
        </p>
      `.trim();

      const text = [
        `Halo ${fullNameRaw},`,
        '',
        'Sesuai janji kami, karena Anda terdaftar di Waitlist High-Class Level, Anda mendapatkan akses undangan lebih awal sebelum program ini diumumkan ke publik.',
        '',
        'Detail lengkap kurikulum multi-marketplace, sistem otomasi produksi, dan penawaran khusus anggota waitlist sudah bisa Anda lihat melalui tautan pribadi di bawah ini:',
        `Lihat Detail & Daftar High-Class Level: ${linkHighClass}`,
        '',
        `Penawaran khusus waitlist ini berlaku hingga ${batasWaktuRaw}. Jika ada pertanyaan sebelum bergabung, cukup balas email ini.`,
        '',
        'Salam sukses,',
        'Digital Art House | PodsyPro Academy',
      ].join('\n');

      return {
        templateId,
        fileName: `${templateId}.html`,
        subject,
        preheader,
        html: wrapCorporateLayout({
          preheader,
          kicker: 'Undangan Akses Awal • High-Class Level',
          heading: 'Akses Awal High-Class Level Resmi Dibuka',
          bodyHtml,
        }),
        text,
      };
    }
  }
}

export async function sendFunnelTemplateEmail(params: {
  to: string;
  templateId: FunnelEmailTemplateId;
  variables: FunnelEmailVariables;
}): Promise<{
  ok: boolean;
  skipped?: boolean;
  error?: string;
  rendered: RenderedFunnelEmail;
}> {
  const rendered = renderFunnelEmailTemplate(params.templateId, params.variables);
  const res = await sendTransactionalHtmlEmail({
    to: params.to,
    subject: rendered.subject,
    html: rendered.html,
    text: rendered.text,
    from: DEFAULT_FROM,
    replyTo: DEFAULT_REPLY_TO,
  });
  return { ...res, rendered };
}
