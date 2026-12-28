import { NextRequest, NextResponse } from 'next/server';
import {
  FunnelSubmissionSchema,
  PRIORITY_READER_CODE,
  type StudentAutoDecision,
} from '@/lib/funnel/types';
import { checkRateLimit } from '@/lib/security/validation';
import { createAdminClient } from '@/lib/supabase/admin';
import { isSupabaseConfigured, ROOT_DOMAIN } from '@/lib/config/domains';
import { sendBulkAnnouncementEmail } from '@/lib/notifications/email';
import { getFoundingSeatStats } from '@/lib/seats';
import { createEnrollmentInviteToken } from '@/lib/auth/enrollment-invite.server';
import {
  formatWibDeadline,
  sendFunnelTemplateEmail,
  type FunnelEmailTemplateId,
} from '@/lib/funnel/email-templates.server';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const ADMIN_NOTIFY_EMAILS = ['support@podsy.pro', 'serkan@podsy.pro'];
const TWO_HOURS_MINUTES = 120;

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

const DECISION_ADMIN_LABELS: Record<StudentAutoDecision, string> = {
  approved_2h: 'OTOMATİK ONAY — 2 Saatlik Rezervasyon + Ödeme Linki Gönderildi (04)',
  rejected_experienced: 'OTOMATİK RED — Deneyimli / High-Class Waitlist Yönlendirildi (08)',
  rejected_criteria: 'OTOMATİK RED — Cihaz/Zaman Kriteri Uygun Değil (09)',
  quota_full: 'KONTENJAN DOLU — Öncelik Listesine Alındı (10)',
};

async function cancelPendingEbookFollowups(email: string, nowIso: string) {
  if (!isSupabaseConfigured() || !process.env.SUPABASE_SERVICE_ROLE_KEY) return;
  try {
    const admin = createAdminClient();
    await admin
      .from('funnel_leads')
      .update({ followup_cancelled_at: nowIso })
      .eq('funnel_kind', 'ebook')
      .ilike('email', email)
      .is('followup_cancelled_at', null);
  } catch {
    // Non-fatal if migration 0026 is not yet applied
  }
}

async function insertFunnelLeadWithFallback(
  fullRecord: Record<string, unknown>,
  baseRecord: Record<string, unknown>
): Promise<{ id: string | null; stored: boolean }> {
  if (!isSupabaseConfigured() || !process.env.SUPABASE_SERVICE_ROLE_KEY) {
    return { id: null, stored: false };
  }

  try {
    const admin = createAdminClient();
    const { data: inserted, error } = await admin
      .from('funnel_leads')
      .insert(fullRecord)
      .select('id')
      .single();

    if (!error && inserted?.id) {
      return { id: String(inserted.id), stored: true };
    }

    // Fallback when migration 0026 columns/status values are not yet applied on DB
    if (error && (error.code === '42703' || error.code === 'PGRST204' || error.code === '23514')) {
      const { data: fallbackRow, error: fallbackErr } = await admin
        .from('funnel_leads')
        .insert(baseRecord)
        .select('id')
        .single();
      if (!fallbackErr && fallbackRow?.id) {
        return { id: String(fallbackRow.id), stored: true };
      }
      if (fallbackErr) {
        console.warn('[funnel] Supabase fallback insert failed:', fallbackErr.message);
      }
    } else if (error) {
      console.warn('[funnel] Supabase insert skipped:', error.message);
    }
  } catch (err) {
    console.warn('[funnel] Supabase unavailable:', err instanceof Error ? err.message : 'unknown');
  }

  return { id: null, stored: false };
}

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
    const firstIssue =
      parsed.error.issues[0]?.message || 'Mohon lengkapi semua kolom wajib dengan benar.';
    return NextResponse.json({ error: firstIssue }, { status: 400 });
  }

  const data = parsed.data;

  // Honeypot spam trap: silently acknowledge without persisting or emailing
  if (data.website && data.website.trim().length > 0) {
    return NextResponse.json({ ok: true, downloadUrl: '/api/funnel/ebook' });
  }

  const sourceHost = (request.headers.get('host') || '').slice(0, 120);
  const normalizedEmail = data.email.toLowerCase();
  const now = new Date();
  const nowIso = now.toISOString();

  // ---------------------------------------------------------------------------
  // 1. form.podsy.pro — Free 2027 E-Book Flow (Instant Email 01)
  // ---------------------------------------------------------------------------
  if (data.kind === 'ebook') {
    const fullName = `${data.firstName} ${data.lastName}`.trim();
    const baseRecord = {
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

    const fullRecord = {
      ...baseRecord,
      decision_code: 'ebook_delivered',
      last_email_template: '01-ebook-delivery',
      last_email_sent_at: nowIso,
    };

    const { id: leadId, stored } = await insertFunnelLeadWithFallback(fullRecord, baseRecord);

    const pdfPublicUrl = `https://form.${ROOT_DOMAIN}/api/funnel/ebook`;
    try {
      await sendFunnelTemplateEmail({
        to: normalizedEmail,
        templateId: '01-ebook-delivery',
        variables: {
          nama_depan: data.firstName,
          nama_lengkap: fullName,
          link_pdf: pdfPublicUrl,
        },
      });
    } catch {
      // Non-fatal when email provider is not configured in preview
    }

    try {
      await sendBulkAnnouncementEmail({
        recipients: ADMIN_NOTIFY_EMAILS,
        subject: `[PodsyPro Funnel · E-Book 2027] ${fullName} (${data.city})`,
        body: [
          'Sumber: form.podsy.pro (Unduh Panduan Gratis Etsy 2027)',
          'Otomatik Mail: 01-ebook-delivery.html gönderildi (24s & 72s takip aktif)',
          `Nama: ${fullName}`,
          `Email: ${normalizedEmail}`,
          `WhatsApp: ${data.whatsapp}`,
          `Kota Domisili: ${data.city}`,
          `Profesi / Kesibukan: ${data.profession}`,
        ].join('\n'),
        ctaLabel: 'Lihat Daftar Leads di Admin Panel',
        ctaUrl: `https://admin.${ROOT_DOMAIN}/leads`,
      });
    } catch {
      // Non-fatal
    }

    return NextResponse.json({
      ok: true,
      id: leadId,
      stored,
      emailTemplate: '01-ebook-delivery',
      downloadUrl: '/api/funnel/ebook',
      viewUrl: '/api/funnel/ebook?view=1',
      priorityCode: PRIORITY_READER_CODE,
    });
  }

  // ---------------------------------------------------------------------------
  // 2. join.podsy.pro — Instant Auto-Screening & 2-Hour Payment Hold (04/08/09/10)
  // ---------------------------------------------------------------------------
  if (data.kind === 'student_apply') {
    // Cancel pending 24h/72h e-book follow-up emails for this user
    await cancelPendingEbookFollowups(normalizedEmail, nowIso);

    const normalizedCode = data.priorityCode.toUpperCase();
    const seatStats = await getFoundingSeatStats();

    let decision: StudentAutoDecision;
    let templateId: FunnelEmailTemplateId;
    let dbStatus: string;
    let baseFallbackStatus: 'new' | 'approved' | 'rejected';
    let reservationExpiresAt: Date | null = null;

    // Priority 1: Batch 1 100-seat quota check (approved + pending proof + active 2h reservations)
    if (seatStats.remaining <= 0) {
      decision = 'quota_full';
      templateId = '10-join-quota-full';
      dbStatus = 'quota_full';
      baseFallbackStatus = 'new';
    }
    // Priority 2: Experience check -> reject experienced & route to High-Class waitlist
    else if (data.experienceLevel === 'active_seller_designer') {
      decision = 'rejected_experienced';
      templateId = '08-join-rejected-experienced';
      dbStatus = 'rejected';
      baseFallbackStatus = 'rejected';
    }
    // Priority 3: Device & Daily Commitment check -> reject criteria mismatch
    else if (data.deviceType === 'phone_only' || data.dailyCommitment === 'unsure') {
      decision = 'rejected_criteria';
      templateId = '09-join-rejected-criteria';
      dbStatus = 'rejected';
      baseFallbackStatus = 'rejected';
    }
    // Priority 4: Auto-Approve + Reserve 1 seat for exactly 2 hours
    else {
      decision = 'approved_2h';
      templateId = '04-join-approved-2h';
      dbStatus = 'approved';
      baseFallbackStatus = 'approved';
      reservationExpiresAt = new Date(now.getTime() + TWO_HOURS_MINUTES * 60 * 1000);
    }

    const baseRecord = {
      funnel_kind: 'student_apply',
      status: baseFallbackStatus,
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

    const fullRecord = {
      ...baseRecord,
      status: dbStatus,
      decision_code: decision,
      reservation_expires_at: reservationExpiresAt ? reservationExpiresAt.toISOString() : null,
      last_email_template: templateId,
      last_email_sent_at: nowIso,
    };

    const { id: leadId, stored } = await insertFunnelLeadWithFallback(fullRecord, baseRecord);

    const deadlineLabel = reservationExpiresAt ? formatWibDeadline(reservationExpiresAt) : undefined;
    let personalPaymentLink: string | undefined;

    if (decision === 'approved_2h') {
      const { token } = createEnrollmentInviteToken({
        email: normalizedEmail,
        fullName: data.fullName,
        phone: data.whatsapp,
        planSlug: 'level_1',
        leadId: leadId || undefined,
        expiresInMinutes: TWO_HOURS_MINUTES,
      });
      const qs = new URLSearchParams({ plan: 'level_1', invite: token });
      personalPaymentLink = `https://${ROOT_DOMAIN}/id/register?${qs.toString()}`;
    }

    // Send the single instant corporate HTML decision email to candidate
    try {
      await sendFunnelTemplateEmail({
        to: normalizedEmail,
        templateId,
        variables: {
          nama_lengkap: data.fullName,
          batas_waktu: deadlineLabel,
          link_pembayaran: personalPaymentLink,
        },
      });
    } catch {
      // Non-fatal in preview without RESEND_API_KEY
    }

    // Admin team notification
    try {
      await sendBulkAnnouncementEmail({
        recipients: ADMIN_NOTIFY_EMAILS,
        subject: `[PodsyPro Student Level · ${decision.toUpperCase()}] ${data.fullName}${normalizedCode ? ` (${normalizedCode})` : ''}`,
        body: [
          'Sumber: join.podsy.pro (Seleksi Otomatis Student Level — Batch 1)',
          `Otomatik Karar: ${DECISION_ADMIN_LABELS[decision]}`,
          deadlineLabel ? `2 Saatlik Son Ödeme: ${deadlineLabel}` : '',
          `Kalan Kontenjan (Başvuru Anı): ${seatStats.remaining}/${seatStats.total}`,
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
        ]
          .filter(Boolean)
          .join('\n'),
        ctaLabel: 'Lihat Daftar Leads di Admin Panel',
        ctaUrl: `https://admin.${ROOT_DOMAIN}/leads`,
      });
    } catch {
      // Non-fatal
    }

    // Never expose personalPaymentLink in API JSON response — candidate must open it from their email
    return NextResponse.json({
      ok: true,
      id: leadId,
      stored,
      decision,
      emailTemplate: templateId,
      reservationExpiresAt: reservationExpiresAt ? reservationExpiresAt.toISOString() : null,
      deadlineLabel: deadlineLabel || null,
    });
  }

  // ---------------------------------------------------------------------------
  // 3. waitlist.podsy.pro — High-Class Level Waitlist (Instant Email 11)
  // ---------------------------------------------------------------------------
  await cancelPendingEbookFollowups(normalizedEmail, nowIso);

  const normalizedCode = data.priorityCode.toUpperCase();
  const baseRecord = {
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

  const fullRecord = {
    ...baseRecord,
    decision_code: 'waitlist_confirmed',
    last_email_template: '11-waitlist-confirmed',
    last_email_sent_at: nowIso,
  };

  const { id: leadId, stored } = await insertFunnelLeadWithFallback(fullRecord, baseRecord);

  try {
    await sendFunnelTemplateEmail({
      to: normalizedEmail,
      templateId: '11-waitlist-confirmed',
      variables: {
        nama_lengkap: data.fullName,
      },
    });
  } catch {
    // Non-fatal
  }

  try {
    await sendBulkAnnouncementEmail({
      recipients: ADMIN_NOTIFY_EMAILS,
      subject: `[PodsyPro High-Class Waitlist] ${data.fullName} (${data.marketplaces.slice(0, 3).join(', ')})`,
      body: [
        'Sumber: waitlist.podsy.pro (Waitlist High-Class Level)',
        'Otomatik Mail: 11-waitlist-confirmed.html gönderildi',
        `Nama Lengkap: ${data.fullName}`,
        `Email: ${normalizedEmail}`,
        `WhatsApp: ${data.whatsapp}`,
        `Profil: ${SELLER_PROFILE_LABELS[data.sellerProfile] || data.sellerProfile}`,
        `Marketplace: ${data.marketplaces.join(', ')}`,
        `Kode Prioritas: ${normalizedCode || 'Tidak diisi'}`,
        data.biggestChallenge ? `\nTantangan Terbesar:\n${data.biggestChallenge}` : '',
      ]
        .filter(Boolean)
        .join('\n'),
      ctaLabel: 'Lihat Daftar Leads di Admin Panel',
      ctaUrl: `https://admin.${ROOT_DOMAIN}/leads`,
    });
  } catch {
    // Non-fatal
  }

  return NextResponse.json({
    ok: true,
    id: leadId,
    stored,
    emailTemplate: '11-waitlist-confirmed',
  });
}
