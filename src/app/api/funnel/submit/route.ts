import { NextRequest, NextResponse } from 'next/server';
import { FunnelSubmissionSchema, PRIORITY_READER_CODE } from '@/lib/funnel/types';
import { checkRateLimit } from '@/lib/security/validation';
import { createAdminClient } from '@/lib/supabase/admin';
import { isSupabaseConfigured, ROOT_DOMAIN } from '@/lib/config/domains';
import { sendBulkAnnouncementEmail } from '@/lib/notifications/email';

export const runtime = 'nodejs';

const ADMIN_NOTIFY_EMAILS = ['support@podsy.pro', 'serkan@podsy.pro'];

const EXPERIENCE_LABELS: Record<string, string> = {
  zero: 'Benar-benar dari nol (belum pernah jualan / desain)',
  tried_little: 'Pernah coba sedikit tapi belum jalan',
  active_seller_designer: 'Sudah aktif sebagai desainer / penjual marketplace',
};

const DEVICE_LABELS: Record<string, string> = {
  laptop_pc: 'Laptop / PC & internet stabil',
  phone_only: 'Hanya HP (Smartphone)',
};

const COMMITMENT_LABELS: Record<string, string> = {
  ready_daily: 'Siap disiplin 45-60 menit/hari',
  unsure: 'Belum yakin rutin setiap hari',
};

const SELLER_PROFILE_LABELS: Record<string, string> = {
  graphic_designer_pod: 'Desainer Grafis / Kreator POD',
  local_marketplace_seller: 'Penjual Marketplace Lokal (Shopee/Tokopedia/Lazada)',
  global_marketplace_seller: 'Penjual Marketplace Global (Etsy/Amazon/eBay/Walmart)',
  brand_owner_team: 'Pemilik Brand / Tim E-Commerce',
};

export async function POST(request: NextRequest) {
  const ip =
    request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ||
    request.headers.get('x-real-ip')?.trim() ||
    'unknown';

  const rate = checkRateLimit(`funnel:${ip}`, 8, 60_000);
  if (!rate.allowed) {
    return NextResponse.json(
      { error: 'Terlalu banyak permintaan. Mohon tunggu 1 menit lalu coba lagi.' },
      { status: 429, headers: { 'Retry-After': String(rate.retryAfterSeconds) } }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Format data tidak valid.' }, { status: 400 });
  }

  const parsed = FunnelSubmissionSchema.safeParse(body);
  if (!parsed.success) {
    const firstIssue = parsed.error.issues[0]?.message || 'Mohon lengkapi semua kolom wajib dengan benar.';
    return NextResponse.json({ error: firstIssue }, { status: 400 });
  }

  const data = parsed.data;

  // Honeypot spam trap: silently acknowledge without persisting or emailing
  if (data.website && data.website.trim().length > 0) {
    return NextResponse.json({ ok: true, downloadUrl: '/api/funnel/ebook' });
  }

  const sourceHost = (request.headers.get('host') || '').slice(0, 120);
  let leadId: string | null = null;
  let stored = false;

  const normalizedEmail = data.email.toLowerCase();

  let dbRecord: Record<string, unknown>;
  let adminSubject = '';
  let adminLines: string[] = [];

  if (data.kind === 'ebook') {
    const fullName = `${data.firstName} ${data.lastName}`.trim();
    dbRecord = {
      funnel_kind: 'ebook',
      status: 'new',
      full_name: fullName,
      first_name: data.firstName,
      last_name: data.lastName,
      email: normalizedEmail,
      whatsapp: data.whatsapp,
      city: data.city,
      profession: data.profession,
      priority_code: PRIORITY_READER_CODE,
      source_host: sourceHost,
      utm_source: data.utmSource || null,
      utm_medium: data.utmMedium || null,
      utm_campaign: data.utmCampaign || null,
    };
    adminSubject = `[PodsyPro Funnel · E-Book 2027] ${fullName} (${data.city})`;
    adminLines = [
      'Sumber: form.podsy.pro (Unduh Panduan Gratis Etsy 2027)',
      `Nama: ${fullName}`,
      `Email: ${normalizedEmail}`,
      `WhatsApp: ${data.whatsapp}`,
      `Kota Domisili: ${data.city}`,
      `Profesi / Kesibukan: ${data.profession}`,
    ];
  } else if (data.kind === 'student_apply') {
    const normalizedCode = data.priorityCode.toUpperCase();
    dbRecord = {
      funnel_kind: 'student_apply',
      status: 'new',
      full_name: data.fullName,
      email: normalizedEmail,
      whatsapp: data.whatsapp,
      city: data.city,
      priority_code: normalizedCode || null,
      experience_level: data.experienceLevel,
      device_type: data.deviceType,
      daily_commitment: data.dailyCommitment,
      motivation: data.motivation,
      source_host: sourceHost,
      utm_source: data.utmSource || null,
      utm_medium: data.utmMedium || null,
      utm_campaign: data.utmCampaign || null,
    };
    adminSubject = `[PodsyPro Student Level · Batch 1] ${data.fullName}${normalizedCode ? ` (${normalizedCode})` : ''}`;
    adminLines = [
      'Sumber: join.podsy.pro (Seleksi Student Level — Angkatan Pendiri)',
      `Nama Lengkap: ${data.fullName}`,
      `Email: ${normalizedEmail}`,
      `WhatsApp: ${data.whatsapp}`,
      `Kota Domisili: ${data.city}`,
      `Kode Prioritas: ${normalizedCode || 'Tidak diisi'}`,
      `Pengalaman: ${EXPERIENCE_LABELS[data.experienceLevel] || data.experienceLevel}`,
      `Perangkat: ${DEVICE_LABELS[data.deviceType] || data.deviceType}`,
      `Komitmen Harian: ${COMMITMENT_LABELS[data.dailyCommitment] || data.dailyCommitment}`,
      '',
      'Motivasi & Target:',
      data.motivation,
    ];
  } else {
    const normalizedCode = data.priorityCode.toUpperCase();
    dbRecord = {
      funnel_kind: 'highclass_waitlist',
      status: 'new',
      full_name: data.fullName,
      email: normalizedEmail,
      whatsapp: data.whatsapp,
      seller_profile: data.sellerProfile,
      marketplaces: data.marketplaces,
      priority_code: normalizedCode || null,
      biggest_challenge: data.biggestChallenge || null,
      source_host: sourceHost,
      utm_source: data.utmSource || null,
      utm_medium: data.utmMedium || null,
      utm_campaign: data.utmCampaign || null,
    };
    adminSubject = `[PodsyPro High-Class Waitlist] ${data.fullName} (${data.marketplaces.slice(0, 3).join(', ')})`;
    adminLines = [
      'Sumber: waitlist.podsy.pro (Waitlist High-Class Level)',
      `Nama Lengkap: ${data.fullName}`,
      `Email: ${normalizedEmail}`,
      `WhatsApp: ${data.whatsapp}`,
      `Profil: ${SELLER_PROFILE_LABELS[data.sellerProfile] || data.sellerProfile}`,
      `Marketplace: ${data.marketplaces.join(', ')}`,
      `Kode Prioritas: ${normalizedCode || 'Tidak diisi'}`,
      data.biggestChallenge ? `\nTantangan Terbesar:\n${data.biggestChallenge}` : '',
    ].filter(Boolean);
  }

  // Persist to Supabase when configured (non-fatal if migration hasn't been applied yet)
  if (isSupabaseConfigured() && process.env.SUPABASE_SERVICE_ROLE_KEY) {
    try {
      const admin = createAdminClient();
      const { data: inserted, error } = await admin
        .from('funnel_leads')
        .insert(dbRecord)
        .select('id')
        .single();
      if (!error && inserted?.id) {
        leadId = String(inserted.id);
        stored = true;
      } else if (error) {
        console.warn('[funnel] Supabase insert skipped:', error.message);
      }
    } catch (err) {
      console.warn('[funnel] Supabase unavailable:', err instanceof Error ? err.message : 'unknown');
    }
  }

  // Notify admin team via transactional email when configured
  try {
    await sendBulkAnnouncementEmail({
      recipients: ADMIN_NOTIFY_EMAILS,
      subject: adminSubject,
      body: adminLines.join('\n'),
      ctaLabel: 'Lihat Daftar Leads di Admin Panel',
      ctaUrl: `https://admin.${ROOT_DOMAIN}/leads`,
    });
  } catch {
    // Non-fatal in dev or when email provider is not configured
  }

  // For E-Book leads, also email a personal backup copy of the download link
  if (data.kind === 'ebook') {
    try {
      await sendBulkAnnouncementEmail({
        recipients: [normalizedEmail],
        subject: 'Panduan Gratis Etsy 2027 Anda Sudah Siap — PodsyPro Academy',
        body: [
          `Halo ${data.firstName},`,
          '',
          'Terima kasih telah mengunduh Panduan Visual Berjualan di Etsy Tahun 2027 (10 Halaman) dari Digital Art House × PodsyPro Academy.',
          '',
          'Pastikan Anda membaca sampai halaman terakhir (Halaman 9 & 10) untuk mendapatkan:',
          '1. Kalender Hari Spesial Etsy AS 2027 (dengan jadwal persiapan 45-60 hari sebelumnya)',
          `2. Kode Prioritas Pembaca (${PRIORITY_READER_CODE}) untuk pendaftaran Student Level atau Waitlist High-Class Level.`,
          '',
          `• Pemula dari nol (Student Level): https://join.${ROOT_DOMAIN}?code=${PRIORITY_READER_CODE}`,
          `• Desainer / Penjual aktif (High-Class Waitlist): https://waitlist.${ROOT_DOMAIN}?code=${PRIORITY_READER_CODE}`,
        ].join('\n'),
        ctaLabel: 'Unduh PDF Panduan Etsy 2027',
        ctaUrl: `https://form.${ROOT_DOMAIN}/api/funnel/ebook`,
      });
    } catch {
      // Non-fatal
    }
  }

  return NextResponse.json({
    ok: true,
    id: leadId,
    stored,
    ...(data.kind === 'ebook'
      ? {
          downloadUrl: '/api/funnel/ebook',
          viewUrl: '/api/funnel/ebook?view=1',
          priorityCode: PRIORITY_READER_CODE,
        }
      : {}),
  });
}
