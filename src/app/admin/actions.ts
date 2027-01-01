'use server';

import { revalidatePath } from 'next/cache';
import { createClient } from '@/lib/supabase/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { requireRole } from '@/lib/auth/guards';
import { isSafeExternalUrl } from '@/lib/security/validation';
import { getSubdomainUrl, ROOT_DOMAIN } from '@/lib/config/domains';
import {
  sendBulkAnnouncementEmail,
  sendStudentRejectionEmail,
} from '@/lib/notifications/email';
import { sendFunnelTemplateEmail } from '@/lib/funnel/email-templates.server';
import {
  pickI18n,
  type AnnouncementBanner,
  type Course,
  type Lesson,
  type PayoutMethod,
  type ReferralEventStatus,
  type UserRole,
} from '@/lib/types';
import {
  normalizeLandingPreset,
  type LandingPresetKey,
} from '@/lib/settings/landing';
import {
  OFFICIAL_CURRICULUM_COURSES,
  OFFICIAL_CURRICULUM_LESSONS,
} from '@/lib/academy/curriculum-2026';

export async function approvePaymentAction(formData: FormData) {
  await requireRole(['admin']);
  const requestId = String(formData.get('request_id') || '');
  const adminNote = String(formData.get('admin_note') || '').trim() || null;
  if (!requestId) return;

  const supabase = await createClient();
  const { error } = await supabase.rpc('approve_payment_request', {
    p_request_id: requestId,
    p_admin_note: adminNote,
  });
  if (error) throw new Error(error.message);

  // Send approval notification email (non-blocking if provider isn't configured yet)
  try {
    const admin = createAdminClient();
    const { data: reqRow } = await admin
      .from('payment_requests')
      .select('user_id, plans(slug, name_i18n)')
      .eq('id', requestId)
      .maybeSingle();

    const { data: profRel } = reqRow?.user_id
      ? await admin
          .from('profiles')
          .select('email, full_name')
          .eq('id', reqRow.user_id)
          .maybeSingle()
      : { data: null };

    if (profRel?.email) {
      const normalizedEmail = profRel.email.trim().toLowerCase();
      const nowIso = new Date().toISOString();

      await sendFunnelTemplateEmail({
        to: normalizedEmail,
        templateId: '07-payment-approved-welcome',
        variables: {
          nama_lengkap: profRel.full_name || 'Siswa PodsyPro',
          email_login: normalizedEmail,
          link_dashboard: `https://academy.${ROOT_DOMAIN}`,
          link_komunitas: `https://community.${ROOT_DOMAIN}`,
        },
      });

      // Mark corresponding student_apply funnel lead as enrolled (non-fatal if migration not yet applied)
      try {
        await admin
          .from('funnel_leads')
          .update({
            status: 'enrolled',
            decision_code: 'enrolled',
            last_email_template: '07-payment-approved-welcome',
            last_email_sent_at: nowIso,
            updated_at: nowIso,
          })
          .eq('funnel_kind', 'student_apply')
          .ilike('email', normalizedEmail);
      } catch {
        // Non-fatal
      }
    }
  } catch (err) {
    console.warn('[approvePaymentAction] Approval email failed:', err instanceof Error ? err.message : 'unknown');
  }

  revalidatePath('/admin/payments');
  revalidatePath('/admin/users');
  revalidatePath('/admin');
}

export async function rejectPaymentAction(formData: FormData) {
  await requireRole(['admin']);
  const requestId = String(formData.get('request_id') || '');
  const adminNote = String(formData.get('admin_note') || '').trim() || null;
  if (!requestId) return;

  const supabase = await createClient();
  const { error } = await supabase.rpc('reject_payment_request', {
    p_request_id: requestId,
    p_admin_note: adminNote,
  });
  if (error) throw new Error(error.message);

  try {
    const admin = createAdminClient();
    const { data: reqRow } = await admin
      .from('payment_requests')
      .select('user_id, plans(slug, name_i18n)')
      .eq('id', requestId)
      .maybeSingle();

    const planRel = Array.isArray(reqRow?.plans) ? reqRow?.plans[0] : reqRow?.plans;
    const { data: profRel } = reqRow?.user_id
      ? await admin
          .from('profiles')
          .select('email, full_name, preferred_locale')
          .eq('id', reqRow.user_id)
          .maybeSingle()
      : { data: null };

    if (profRel?.email) {
      const loc = profRel.preferred_locale === 'tr' || profRel.preferred_locale === 'id'
        ? profRel.preferred_locale
        : 'en';
      const prefix = loc === 'en' ? '' : `/${loc}`;
      await sendStudentRejectionEmail({
        studentEmail: profRel.email,
        studentName: profRel.full_name || 'Student',
        planName: pickI18n(
          planRel?.name_i18n as Record<string, string> | undefined,
          loc,
          planRel?.slug || 'Podsy Pro'
        ),
        reason: adminNote,
        retryUrl: getSubdomainUrl('root', `${prefix}/account`),
      });
    }
  } catch (err) {
    console.warn('[rejectPaymentAction] Rejection email failed:', err instanceof Error ? err.message : 'unknown');
  }

  revalidatePath('/admin/payments');
  revalidatePath('/admin/users');
  revalidatePath('/admin');
}

export async function reviewPaymentAction(input: {
  requestId: string;
  decision: 'approved' | 'rejected';
  adminNote?: string;
}): Promise<{ ok: boolean; error?: string; reviewedAt?: string }> {
  await requireRole(['admin']);
  const requestId = String(input.requestId || '').trim();
  const adminNote = String(input.adminNote || '').trim() || null;

  if (!requestId) {
    return { ok: false, error: 'Geçersiz ödeme talebi.' };
  }

  const supabase = await createClient();
  const rpcName =
    input.decision === 'approved' ? 'approve_payment_request' : 'reject_payment_request';

  const { error } = await supabase.rpc(rpcName, {
    p_request_id: requestId,
    p_admin_note: adminNote,
  });

  if (error) {
    return { ok: false, error: error.message || 'İşlem sırasında bir hata oluştu.' };
  }

  try {
    const admin = createAdminClient();
    const { data: reqRow } = await admin
      .from('payment_requests')
      .select('user_id, plans(slug, name_i18n)')
      .eq('id', requestId)
      .maybeSingle();

    const planRel = Array.isArray(reqRow?.plans) ? reqRow?.plans[0] : reqRow?.plans;
    const { data: profRel } = reqRow?.user_id
      ? await admin
          .from('profiles')
          .select('email, full_name, preferred_locale')
          .eq('id', reqRow.user_id)
          .maybeSingle()
      : { data: null };

    if (profRel?.email) {
      const loc =
        profRel.preferred_locale === 'tr' || profRel.preferred_locale === 'id'
          ? profRel.preferred_locale
          : 'en';
      const prefix = loc === 'en' ? '' : `/${loc}`;
      const planName = pickI18n(
        planRel?.name_i18n as Record<string, string> | undefined,
        loc,
        planRel?.slug || 'Podsy Pro'
      );

      if (input.decision === 'approved') {
        const normalizedEmail = profRel.email.trim().toLowerCase();
        const nowIso = new Date().toISOString();

        await sendFunnelTemplateEmail({
          to: normalizedEmail,
          templateId: '07-payment-approved-welcome',
          variables: {
            nama_lengkap: profRel.full_name || 'Siswa PodsyPro',
            email_login: normalizedEmail,
            link_dashboard: `https://academy.${ROOT_DOMAIN}`,
            link_komunitas: `https://community.${ROOT_DOMAIN}`,
          },
        });

        try {
          await admin
            .from('funnel_leads')
            .update({
              status: 'enrolled',
              decision_code: 'enrolled',
              last_email_template: '07-payment-approved-welcome',
              last_email_sent_at: nowIso,
              updated_at: nowIso,
            })
            .eq('funnel_kind', 'student_apply')
            .ilike('email', normalizedEmail);
        } catch {
          // Non-fatal if migration 0026 is not applied yet
        }
      } else {
        await sendStudentRejectionEmail({
          studentEmail: profRel.email,
          studentName: profRel.full_name || 'Öğrenci',
          planName,
          reason: adminNote,
          retryUrl: getSubdomainUrl('root', `${prefix}/account`),
        });
      }
    }
  } catch (err) {
    console.warn(
      '[reviewPaymentAction] Notification email failed:',
      err instanceof Error ? err.message : 'unknown'
    );
  }

  revalidatePath('/admin/payments');
  revalidatePath('/admin/users');
  revalidatePath('/admin/leads');
  revalidatePath('/admin');

  return { ok: true, reviewedAt: new Date().toISOString() };
}

export async function updateUserRoleAction(formData: FormData) {
  await requireRole(['admin']);
  const userId = String(formData.get('user_id') || '');
  const role = String(formData.get('role') || '') as UserRole;
  const allowed: UserRole[] = ['free', 'level_1', 'level_2', 'level_3', 'tools_only', 'admin'];
  if (!userId || !allowed.includes(role)) return;

  // Uses server-only admin client because column-level UPDATE on profiles.role is revoked from authenticated
  const admin = createAdminClient();
  const { error } = await admin
    .from('profiles')
    .update({ role })
    .eq('id', userId);
  if (error) throw new Error(error.message);

  revalidatePath('/admin/users');
}

export async function updateLessonVideoAction(formData: FormData) {
  await requireRole(['admin']);
  const lessonId = String(formData.get('lesson_id') || '');
  const videoPath = String(formData.get('video_path') || '').trim();
  const isFree = formData.get('is_free_preview') === 'on';
  const isPublished = formData.get('is_published') === 'on';
  if (!lessonId) return;

  if (/^https?:\/\//i.test(videoPath) && !isSafeExternalUrl(videoPath, true)) {
    throw new Error('Video URL must be a valid public HTTPS URL');
  }

  const admin = createAdminClient();
  const { error } = await admin
    .from('lessons')
    .update({
      video_path: videoPath,
      is_free_preview: isFree,
      is_published: isPublished,
    })
    .eq('id', lessonId);
  if (error) throw new Error(error.message);

  revalidatePath('/admin/academy');
}

export async function createToolAction(formData: FormData) {
  await requireRole(['admin']);
  const rawSlug = String(formData.get('slug') || '')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9-]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80);
  const nameTr = String(formData.get('name_tr') || '').trim();
  const nameEn = String(formData.get('name_en') || '').trim() || nameTr;
  const descTr = String(formData.get('desc_tr') || '').trim();
  const descEn = String(formData.get('desc_en') || '').trim() || descTr;
  const url = String(formData.get('url') || '').trim();
  const githubRepo = String(formData.get('github_repo') || '').trim() || null;
  const embedModeRaw = String(formData.get('embed_mode') || 'iframe').trim();
  const embedMode = embedModeRaw === 'external_sso' ? 'external_sso' : 'iframe';
  const sortOrder = Number(formData.get('sort_order') || 10);

  if (!rawSlug || !nameEn || !url) {
    throw new Error('Slug, araç adı ve URL zorunludur.');
  }

  const isInternal = url.startsWith('/') && !url.startsWith('//') && !url.includes('..');
  if (!isInternal && !isSafeExternalUrl(url, true)) {
    throw new Error('Araç URL geçerli bir HTTPS adresi veya "/tools/..." şeklinde dahili yol olmalıdır.');
  }
  if (githubRepo && !isSafeExternalUrl(githubRepo, true)) {
    throw new Error('GitHub Repo URL geçerli bir HTTPS adresi olmalıdır.');
  }

  const admin = createAdminClient();
  const { error } = await admin.from('tools_registry').upsert(
    {
      slug: rawSlug,
      name_i18n: { en: nameEn, tr: nameTr || nameEn, id: nameEn },
      description_i18n: { en: descEn, tr: descTr || descEn, id: descEn },
      url,
      github_repo: githubRepo,
      embed_mode: embedMode,
      sort_order: Number.isFinite(sortOrder) ? Math.round(sortOrder) : 10,
      required_role: ['level_1', 'level_2', 'level_3', 'tools_only', 'admin'],
      is_active: true,
      updated_at: new Date().toISOString(),
    },
    { onConflict: 'slug' }
  );
  if (error) throw new Error(error.message);

  revalidatePath('/admin/tools');
  revalidatePath('/tools');
  revalidatePath(`/tools/${rawSlug}`);
}

export async function toggleToolActiveAction(formData: FormData) {
  await requireRole(['admin']);
  const id = String(formData.get('id') || '').trim();
  const nextActive = String(formData.get('next_active') || '') === 'true';
  if (!id) return;

  const admin = createAdminClient();
  await admin
    .from('tools_registry')
    .update({ is_active: nextActive, updated_at: new Date().toISOString() })
    .eq('id', id);

  revalidatePath('/admin/tools');
  revalidatePath('/tools');
}

export async function deleteToolAction(formData: FormData) {
  await requireRole(['admin']);
  const id = String(formData.get('id') || '');
  if (!id) return;

  const admin = createAdminClient();
  await admin.from('tools_registry').delete().eq('id', id);
  revalidatePath('/admin/tools');
  revalidatePath('/tools');
}

export async function updateSiteSettingsAction(formData: FormData) {
  await requireRole(['admin']);
  const videoBaseUrl = String(formData.get('video_base_url') || '').trim();
  const instEn = String(formData.get('inst_en') || '').trim();
  const instTr = String(formData.get('inst_tr') || '').trim();
  const instId = String(formData.get('inst_id') || '').trim();
  const channelsText = String(formData.get('channels_text') || '').trim();
  const usdtNetwork = String(formData.get('usdt_network') || 'TRC20 / BEP20').trim();
  const usdtAddress = String(formData.get('usdt_address') || '').trim();
  const usdtNote = String(formData.get('usdt_note') || '').trim();
  const gopayNumber = String(formData.get('gopay_number') || '').trim();
  const gopayName = String(formData.get('gopay_name') || '').trim();
  const shopeepayNumber = String(formData.get('shopeepay_number') || '').trim();
  const shopeepayName = String(formData.get('shopeepay_name') || '').trim();

  if (videoBaseUrl && !isSafeExternalUrl(videoBaseUrl, true)) {
    throw new Error('Video base URL must be a valid public HTTPS URL');
  }

  const admin = createAdminClient();
  const results = await Promise.all([
    admin
      .from('site_settings')
      .upsert({ key: 'video_base_url', value: { url: videoBaseUrl } }),
    admin
      .from('site_settings')
      .upsert({
        key: 'manual_payment_instructions',
        value: { en: instEn, tr: instTr, id: instId },
      }),
    admin
      .from('site_settings')
      .upsert({
        key: 'payment_channels',
        value: { instructions_text: channelsText },
      }),
    admin
      .from('site_settings')
      .upsert({
        key: 'payment_channels_structured',
        value: {
          usdt_network: usdtNetwork,
          usdt_address: usdtAddress,
          usdt_note: usdtNote,
          gopay_number: gopayNumber,
          gopay_name: gopayName,
          shopeepay_number: shopeepayNumber,
          shopeepay_name: shopeepayName,
          bank_text: channelsText,
        },
      }),
  ]);

  const firstError = results.find((r) => r.error)?.error;
  if (firstError) {
    throw new Error(firstError.message);
  }

  revalidatePath('/admin/settings');
  revalidatePath('/en/register');
  revalidatePath('/tr/register');
  revalidatePath('/id/register');
  revalidatePath('/en/pricing');
  revalidatePath('/tr/pricing');
  revalidatePath('/id/pricing');
}

export async function updateAffiliateDefaultRateAction(
  ratePercent: number
): Promise<{ ok: boolean; error?: string; rate?: number }> {
  await requireRole(['admin']);
  const num = Number(ratePercent);
  if (!Number.isFinite(num) || num < 0 || num > 100) {
    return { ok: false, error: 'Komisyon oranı %0 ile %100 arasında olmalıdır.' };
  }
  const rounded = Math.round(num * 100) / 100;
  const admin = createAdminClient();
  const { error } = await admin
    .from('site_settings')
    .upsert({
      key: 'affiliate_settings',
      value: { default_commission_percent: rounded },
    });
  if (error) return { ok: false, error: error.message };
  revalidatePath('/admin/affiliate');
  return { ok: true, rate: rounded };
}

export async function updateAffiliatePayoutInfoAction(input: {
  userId: string;
  payoutMethod: PayoutMethod | '' | null;
  payoutAddress: string;
  payoutAccountName: string;
  affiliateRatePercent: string;
}): Promise<{ ok: boolean; error?: string }> {
  await requireRole(['admin']);
  if (!input.userId) return { ok: false, error: 'Geçersiz kullanıcı.' };

  const allowedMethods: PayoutMethod[] = [
    'usdt_trc20',
    'usdt_bep20',
    'gopay',
    'shopeepay',
    'bank',
    'payoneer',
    'other',
  ];
  const method =
    input.payoutMethod && allowedMethods.includes(input.payoutMethod as PayoutMethod)
      ? (input.payoutMethod as PayoutMethod)
      : null;

  let customRate: number | null = null;
  const rawRate = input.affiliateRatePercent.trim();
  if (rawRate !== '') {
    const parsed = Number(rawRate);
    if (!Number.isFinite(parsed) || parsed < 0 || parsed > 100) {
      return { ok: false, error: 'Özel komisyon oranı %0 ile %100 arasında olmalıdır.' };
    }
    customRate = Math.round(parsed * 100) / 100;
  }

  const admin = createAdminClient();
  const { error } = await admin
    .from('profiles')
    .update({
      payout_method: method,
      payout_address: input.payoutAddress.trim() || null,
      payout_account_name: input.payoutAccountName.trim() || null,
      affiliate_rate_percent: customRate,
      updated_at: new Date().toISOString(),
    })
    .eq('id', input.userId);

  if (error) {
    if (error.code === '42703' || error.code === 'PGRST204') {
      return {
        ok: false,
        error:
          'Ödeme bilgisi sütunları henüz oluşturulmamış. Önce Supabase SQL Editor üzerinden 0011_affiliate_payout_system.sql dosyasını çalıştırın.',
      };
    }
    return { ok: false, error: error.message };
  }

  revalidatePath('/admin/affiliate');
  revalidatePath('/admin/users');
  return { ok: true };
}

export async function updateReferralEventAction(input: {
  eventId: string;
  status: ReferralEventStatus;
  commissionAmount: number;
  currency?: string;
  payoutNote?: string;
}): Promise<{ ok: boolean; error?: string; paidAt?: string | null }> {
  await requireRole(['admin']);
  if (!input.eventId) return { ok: false, error: 'Geçersiz kayıt.' };
  const amount = Number(input.commissionAmount);
  if (!Number.isFinite(amount) || amount < 0) {
    return { ok: false, error: 'Geçerli bir hakediş tutarı girin.' };
  }

  const paidAt = input.status === 'paid' ? new Date().toISOString() : null;
  const admin = createAdminClient();

  const fullPatch: Record<string, unknown> = {
    status: input.status,
    commission_amount: Math.round(amount * 100) / 100,
    paid_at: paidAt,
    payout_note: (input.payoutNote || '').trim() || null,
  };
  if (input.currency) fullPatch.currency = input.currency;

  const { error } = await admin
    .from('referral_events')
    .update(fullPatch)
    .eq('id', input.eventId);

  if (error && (error.code === '42703' || error.code === 'PGRST204')) {
    const { error: fbErr } = await admin
      .from('referral_events')
      .update({
        status: input.status,
        commission_amount: Math.round(amount * 100) / 100,
      })
      .eq('id', input.eventId);
    if (fbErr) return { ok: false, error: fbErr.message };
    revalidatePath('/admin/affiliate');
    return { ok: true, paidAt };
  }

  if (error) return { ok: false, error: error.message };
  revalidatePath('/admin/affiliate');
  return { ok: true, paidAt };
}

export async function upsertReferralEventForPaymentAction(input: {
  referrerId: string;
  referredUserId: string;
  paymentRequestId?: string | null;
  planId?: string | null;
  orderAmount: number;
  currency: string;
  commissionRate: number;
  commissionAmount: number;
  status: ReferralEventStatus;
  payoutNote?: string;
}): Promise<{ ok: boolean; error?: string; id?: string }> {
  await requireRole(['admin']);
  const admin = createAdminClient();

  if (input.paymentRequestId) {
    const { data: existing } = await admin
      .from('referral_events')
      .select('id')
      .eq('payment_request_id', input.paymentRequestId)
      .maybeSingle();

    if (existing?.id) {
      const res = await updateReferralEventAction({
        eventId: existing.id,
        status: input.status,
        commissionAmount: input.commissionAmount,
        currency: input.currency,
        payoutNote: input.payoutNote,
      });
      return { ...res, id: existing.id };
    }
  }

  const paidAt = input.status === 'paid' ? new Date().toISOString() : null;
  const fullInsert: Record<string, unknown> = {
    referrer_id: input.referrerId,
    referred_user_id: input.referredUserId,
    plan_id: input.planId || null,
    payment_request_id: input.paymentRequestId || null,
    order_amount: input.orderAmount,
    currency: input.currency || 'USD',
    commission_rate: input.commissionRate,
    commission_amount: Math.round(input.commissionAmount * 100) / 100,
    status: input.status,
    paid_at: paidAt,
    payout_note: (input.payoutNote || '').trim() || null,
  };

  let { data, error } = await admin
    .from('referral_events')
    .insert(fullInsert)
    .select('id')
    .single();

  if (error && (error.code === '42703' || error.code === 'PGRST204')) {
    const retry = await admin
      .from('referral_events')
      .insert({
        referrer_id: input.referrerId,
        referred_user_id: input.referredUserId,
        plan_id: input.planId || null,
        payment_request_id: input.paymentRequestId || null,
        commission_amount: Math.round(input.commissionAmount * 100) / 100,
        status: input.status,
      })
      .select('id')
      .single();
    data = retry.data;
    error = retry.error;
  }

  if (error || !data) {
    return { ok: false, error: error?.message || 'Hakediş kaydı oluşturulamadı.' };
  }

  revalidatePath('/admin/affiliate');
  return { ok: true, id: data.id };
}

export async function markReferrerEventsPaidAction(input: {
  eventIds: string[];
  payoutNote?: string;
}): Promise<{ ok: boolean; error?: string; count?: number; paidAt?: string }> {
  await requireRole(['admin']);
  if (!input.eventIds || input.eventIds.length === 0) {
    return { ok: false, error: 'Ödenecek kayıt seçilmedi.' };
  }

  const paidAt = new Date().toISOString();
  const admin = createAdminClient();
  const { error } = await admin
    .from('referral_events')
    .update({
      status: 'paid',
      paid_at: paidAt,
      payout_note: (input.payoutNote || '').trim() || null,
    })
    .in('id', input.eventIds);

  if (error && (error.code === '42703' || error.code === 'PGRST204')) {
    const { error: fbErr } = await admin
      .from('referral_events')
      .update({ status: 'paid' })
      .in('id', input.eventIds);
    if (fbErr) return { ok: false, error: fbErr.message };
    revalidatePath('/admin/affiliate');
    return { ok: true, count: input.eventIds.length, paidAt };
  }

  if (error) return { ok: false, error: error.message };
  revalidatePath('/admin/affiliate');
  return { ok: true, count: input.eventIds.length, paidAt };
}

// ======================================================
// CERTIFICATES (Admin Issuance & Revocation)
// ======================================================
function generateCertCode(): string {
  const year = new Date().getFullYear();
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const bytes = new Uint8Array(6);
  crypto.getRandomValues(bytes);
  let suffix = '';
  for (let i = 0; i < bytes.length; i += 1) {
    suffix += alphabet[bytes[i] % alphabet.length];
  }
  return `PODSY-${year}-${suffix}`;
}

export async function issueCertificateAction(input: {
  userId: string;
  recipientName: string;
  programTitle?: string;
  notes?: string;
}): Promise<{ ok: boolean; error?: string; certificateCode?: string }> {
  const { userId: adminId } = await requireRole(['admin']);
  if (!input.userId || !input.recipientName.trim()) {
    return { ok: false, error: 'Öğrenci ve alıcı adı zorunludur.' };
  }

  const admin = createAdminClient();
  const programTitle =
    (input.programTitle || '').trim() || 'Podsy Pro 365-Day Digital Store Program';

  const { data: existing, error: existErr } = await admin
    .from('certificates')
    .select('id, certificate_code')
    .eq('user_id', input.userId)
    .order('issued_at', { ascending: false })
    .limit(1)
    .maybeSingle();

  if (existErr && (existErr.code === '42P01' || existErr.code === 'PGRST205')) {
    return {
      ok: false,
      error:
        'certificates tablosu henüz oluşturulmamış. Supabase SQL Editor üzerinden 0012_certificates_and_announcements.sql dosyasını çalıştırın.',
    };
  }

  if (existing?.id) {
    const { error } = await admin
      .from('certificates')
      .update({
        recipient_name: input.recipientName.trim().slice(0, 160),
        program_title: programTitle.slice(0, 200),
        status: 'valid',
        notes: (input.notes || '').trim() || null,
        issued_by: adminId,
      })
      .eq('id', existing.id);
    if (error) return { ok: false, error: error.message };
    revalidatePath('/admin/progress');
    revalidatePath(`/verify/${existing.certificate_code}`);
    return { ok: true, certificateCode: existing.certificate_code };
  }

  const code = generateCertCode();
  const { error } = await admin.from('certificates').insert({
    user_id: input.userId,
    certificate_code: code,
    recipient_name: input.recipientName.trim().slice(0, 160),
    program_title: programTitle.slice(0, 200),
    status: 'valid',
    issued_by: adminId,
    issued_at: new Date().toISOString(),
    notes: (input.notes || '').trim() || null,
  });

  if (error) return { ok: false, error: error.message };
  revalidatePath('/admin/progress');
  revalidatePath(`/verify/${code}`);
  return { ok: true, certificateCode: code };
}

export async function revokeCertificateAction(input: {
  certificateId: string;
  status: 'valid' | 'revoked';
}): Promise<{ ok: boolean; error?: string }> {
  await requireRole(['admin']);
  if (!input.certificateId) return { ok: false, error: 'Geçersiz sertifika ID.' };

  const admin = createAdminClient();
  const { data, error } = await admin
    .from('certificates')
    .update({ status: input.status })
    .eq('id', input.certificateId)
    .select('certificate_code')
    .maybeSingle();

  if (error) return { ok: false, error: error.message };
  revalidatePath('/admin/progress');
  if (data?.certificate_code) revalidatePath(`/verify/${data.certificate_code}`);
  return { ok: true };
}

// ======================================================
// ACADEMY LESSONS FULL CRUD
// ======================================================
export interface LessonInput {
  id?: string;
  course_id: string;
  lesson_number: number;
  slug: string;
  title_tr: string;
  title_en: string;
  title_id: string;
  summary_tr: string;
  summary_en: string;
  summary_id: string;
  video_path: string;
  duration_seconds: number | null;
  resource_pdf_path: string | null;
  is_free_preview: boolean;
  is_published: boolean;
  sort_order: number;
}

export async function createLessonAction(
  input: Omit<LessonInput, 'id'>
): Promise<{ ok: boolean; error?: string; id?: string }> {
  await requireRole(['admin']);
  const slug = input.slug.trim().toLowerCase().replace(/[^a-z0-9-_]/g, '-');
  if (!input.course_id || !slug || !(input.title_tr.trim() || input.title_en.trim())) {
    return { ok: false, error: 'Kurs, slug ve en az bir dilde ders başlığı zorunludur.' };
  }

  const videoPath = input.video_path.trim();
  if (/^https?:\/\//i.test(videoPath) && !isSafeExternalUrl(videoPath, true)) {
    return { ok: false, error: 'Video URL geçerli bir HTTPS adresi olmalıdır.' };
  }
  const pdfPath = (input.resource_pdf_path || '').trim() || null;
  if (pdfPath && /^https?:\/\//i.test(pdfPath) && !isSafeExternalUrl(pdfPath, true)) {
    return { ok: false, error: 'PDF URL geçerli bir HTTPS adresi olmalıdır.' };
  }

  const titleFallback = input.title_en.trim() || input.title_tr.trim() || slug;
  const admin = createAdminClient();
  const { data, error } = await admin
    .from('lessons')
    .insert({
      course_id: input.course_id,
      lesson_number: Number.isFinite(input.lesson_number) ? input.lesson_number : 1,
      slug,
      title_i18n: {
        tr: input.title_tr.trim() || titleFallback,
        en: input.title_en.trim() || titleFallback,
        id: input.title_id.trim() || titleFallback,
      },
      summary_i18n: {
        tr: input.summary_tr.trim(),
        en: input.summary_en.trim(),
        id: input.summary_id.trim(),
      },
      video_path: videoPath,
      duration_seconds:
        input.duration_seconds !== null && Number.isFinite(input.duration_seconds)
          ? Math.max(0, Math.round(input.duration_seconds))
          : null,
      resource_pdf_path: pdfPath,
      is_free_preview: Boolean(input.is_free_preview),
      is_published: Boolean(input.is_published),
      sort_order: Number.isFinite(input.sort_order) ? input.sort_order : 0,
    })
    .select('id')
    .single();

  if (error || !data) {
    return { ok: false, error: error?.message || 'Ders eklenemedi.' };
  }

  revalidatePath('/admin/academy');
  revalidatePath('/admin/progress');
  return { ok: true, id: data.id };
}

export async function updateLessonFullAction(
  input: LessonInput
): Promise<{ ok: boolean; error?: string }> {
  await requireRole(['admin']);
  if (!input.id) return { ok: false, error: 'Geçersiz ders ID.' };
  const slug = input.slug.trim().toLowerCase().replace(/[^a-z0-9-_]/g, '-');
  if (!input.course_id || !slug) {
    return { ok: false, error: 'Kurs ve slug zorunludur.' };
  }

  const videoPath = input.video_path.trim();
  if (/^https?:\/\//i.test(videoPath) && !isSafeExternalUrl(videoPath, true)) {
    return { ok: false, error: 'Video URL geçerli bir HTTPS adresi olmalıdır.' };
  }
  const pdfPath = (input.resource_pdf_path || '').trim() || null;
  if (pdfPath && /^https?:\/\//i.test(pdfPath) && !isSafeExternalUrl(pdfPath, true)) {
    return { ok: false, error: 'PDF URL geçerli bir HTTPS adresi olmalıdır.' };
  }

  const titleFallback = input.title_en.trim() || input.title_tr.trim() || slug;
  const admin = createAdminClient();
  const { error } = await admin
    .from('lessons')
    .update({
      course_id: input.course_id,
      lesson_number: Number.isFinite(input.lesson_number) ? input.lesson_number : 1,
      slug,
      title_i18n: {
        tr: input.title_tr.trim() || titleFallback,
        en: input.title_en.trim() || titleFallback,
        id: input.title_id.trim() || titleFallback,
      },
      summary_i18n: {
        tr: input.summary_tr.trim(),
        en: input.summary_en.trim(),
        id: input.summary_id.trim(),
      },
      video_path: videoPath,
      duration_seconds:
        input.duration_seconds !== null && Number.isFinite(input.duration_seconds)
          ? Math.max(0, Math.round(input.duration_seconds))
          : null,
      resource_pdf_path: pdfPath,
      is_free_preview: Boolean(input.is_free_preview),
      is_published: Boolean(input.is_published),
      sort_order: Number.isFinite(input.sort_order) ? input.sort_order : 0,
      updated_at: new Date().toISOString(),
    })
    .eq('id', input.id);

  if (error) return { ok: false, error: error.message };
  revalidatePath('/admin/academy');
  revalidatePath('/admin/progress');
  return { ok: true };
}

export async function deleteLessonAction(
  lessonId: string
): Promise<{ ok: boolean; error?: string }> {
  await requireRole(['admin']);
  if (!lessonId) return { ok: false, error: 'Geçersiz ders ID.' };
  const admin = createAdminClient();
  const { error } = await admin.from('lessons').delete().eq('id', lessonId);
  if (error) return { ok: false, error: error.message };
  revalidatePath('/admin/academy');
  revalidatePath('/admin/progress');
  return { ok: true };
}

export async function syncOfficialCurriculumAction(): Promise<{
  ok: boolean;
  error?: string;
  coursesCount?: number;
  lessonsCount?: number;
  courses?: Course[];
  lessons?: Lesson[];
}> {
  await requireRole(['admin']);

  try {
    const admin = createAdminClient();
    const nowIso = new Date().toISOString();

    const coursePayload = OFFICIAL_CURRICULUM_COURSES.map((c) => ({
      slug: c.slug,
      required_role: c.required_role,
      title_i18n: c.title_i18n,
      description_i18n: c.description_i18n,
      sort_order: c.sort_order,
      is_published: c.is_published,
      updated_at: nowIso,
    }));

    const { data: upsertedCourses, error: courseErr } = await admin
      .from('courses')
      .upsert(coursePayload, { onConflict: 'slug' })
      .select('id, slug');

    if (courseErr || !upsertedCourses) {
      return {
        ok: false,
        error: courseErr?.message || 'Fazlar (kurslar) senkronize edilemedi.',
      };
    }

    const courseIdBySlug = new Map<string, string>();
    for (const row of upsertedCourses) {
      courseIdBySlug.set(row.slug, row.id);
    }

    // Fetch existing lessons so we NEVER overwrite video_path or resource_pdf_path
    const { data: existingLessons, error: existingErr } = await admin
      .from('lessons')
      .select('id, slug, video_path, resource_pdf_path');

    if (existingErr) {
      return { ok: false, error: existingErr.message };
    }

    const existingBySlug = new Map<
      string,
      { id: string; video_path: string; resource_pdf_path: string | null }
    >();
    for (const row of existingLessons || []) {
      existingBySlug.set(row.slug, {
        id: row.id,
        video_path: row.video_path || '',
        resource_pdf_path: row.resource_pdf_path || null,
      });
    }

    const lessonPayload = OFFICIAL_CURRICULUM_LESSONS.map((lesson) => {
      const courseId = courseIdBySlug.get(lesson.course_slug);
      if (!courseId) {
        throw new Error(`Kurs bulunamadı: ${lesson.course_slug}`);
      }
      const existing = existingBySlug.get(lesson.slug);
      return {
        course_id: courseId,
        lesson_number: lesson.lesson_number,
        slug: lesson.slug,
        title_i18n: lesson.title_i18n,
        summary_i18n: lesson.summary_i18n,
        video_path: lesson.video_path || (existing ? existing.video_path : ''),
        duration_seconds: lesson.duration_seconds,
        resource_pdf_path: existing ? existing.resource_pdf_path : null,
        is_free_preview: lesson.is_free_preview,
        is_published: lesson.is_published,
        sort_order: lesson.sort_order,
        updated_at: nowIso,
      };
    });

    const { error: lessonErr } = await admin
      .from('lessons')
      .upsert(lessonPayload, { onConflict: 'slug' });

    if (lessonErr) {
      return { ok: false, error: lessonErr.message };
    }

    // Permanently remove all legacy courses & lessons not in the official 6-phase / 32-lesson curriculum
    const officialLessonSlugs = new Set(OFFICIAL_CURRICULUM_LESSONS.map((l) => l.slug));
    const legacyLessonIds = (existingLessons || [])
      .filter((l) => !officialLessonSlugs.has(l.slug))
      .map((l) => l.id);

    if (legacyLessonIds.length > 0) {
      const { error: delLessonsErr } = await admin
        .from('lessons')
        .delete()
        .in('id', legacyLessonIds);
      if (delLessonsErr) {
        return { ok: false, error: delLessonsErr.message };
      }
    }

    const officialCourseSlugs = new Set(OFFICIAL_CURRICULUM_COURSES.map((c) => c.slug));
    const { data: allCourses } = await admin.from('courses').select('id, slug');
    const legacyCourseIds = (allCourses || [])
      .filter((c) => !officialCourseSlugs.has(c.slug))
      .map((c) => c.id);

    if (legacyCourseIds.length > 0) {
      const { error: delCoursesErr } = await admin
        .from('courses')
        .delete()
        .in('id', legacyCourseIds);
      if (delCoursesErr) {
        return { ok: false, error: delCoursesErr.message };
      }
    }

    const [{ data: freshCourses }, { data: freshLessons }] = await Promise.all([
      admin.from('courses').select('*').order('sort_order', { ascending: true }),
      admin.from('lessons').select('*').order('sort_order', { ascending: true }),
    ]);

    revalidatePath('/admin/academy');
    revalidatePath('/admin/progress');
    revalidatePath('/academy');

    return {
      ok: true,
      coursesCount: OFFICIAL_CURRICULUM_COURSES.length,
      lessonsCount: OFFICIAL_CURRICULUM_LESSONS.length,
      courses: (freshCourses || []) as Course[],
      lessons: (freshLessons || []) as Lesson[],
    };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : 'Müfredat senkronizasyonu başarısız.',
    };
  }
}

// ======================================================
// TEMPLATES CATALOG CRUD
// ======================================================
export interface TemplateInput {
  id?: string;
  slug: string;
  title_tr: string;
  title_en: string;
  title_id: string;
  desc_tr: string;
  desc_en: string;
  desc_id: string;
  preview_image_path: string;
  storage_file_path: string;
  category: string;
  sort_order: number;
  is_published: boolean;
  required_role: UserRole[];
}

export async function saveTemplateAction(
  input: TemplateInput
): Promise<{ ok: boolean; error?: string; id?: string }> {
  await requireRole(['admin']);
  const slug = input.slug.trim().toLowerCase().replace(/[^a-z0-9-_]/g, '-');
  if (!slug || !input.storage_file_path.trim()) {
    return { ok: false, error: 'Slug ve dosya yolu zorunludur.' };
  }
  const preview = input.preview_image_path.trim() || null;
  if (preview && /^https?:\/\//i.test(preview) && !isSafeExternalUrl(preview, true)) {
    return { ok: false, error: 'Önizleme görsel URL geçerli bir HTTPS adresi olmalıdır.' };
  }

  const fallbackTitle = input.title_en.trim() || input.title_tr.trim() || slug;
  const roles: UserRole[] =
    input.required_role.length > 0 ? input.required_role : ['level_1', 'level_2', 'admin'];

  const payload = {
    slug,
    title_i18n: {
      tr: input.title_tr.trim() || fallbackTitle,
      en: input.title_en.trim() || fallbackTitle,
      id: input.title_id.trim() || fallbackTitle,
    },
    description_i18n: {
      tr: input.desc_tr.trim(),
      en: input.desc_en.trim(),
      id: input.desc_id.trim(),
    },
    preview_image_path: preview,
    storage_file_path: input.storage_file_path.trim(),
    category: input.category.trim() || 'general',
    sort_order: Number.isFinite(input.sort_order) ? input.sort_order : 0,
    is_published: Boolean(input.is_published),
    required_role: roles,
    updated_at: new Date().toISOString(),
  };

  const admin = createAdminClient();
  if (input.id) {
    const { error } = await admin.from('templates_catalog').update(payload).eq('id', input.id);
    if (error) return { ok: false, error: error.message };
    revalidatePath('/admin/content');
    return { ok: true, id: input.id };
  }

  const { data, error } = await admin
    .from('templates_catalog')
    .insert(payload)
    .select('id')
    .single();
  if (error || !data) return { ok: false, error: error?.message || 'Şablon eklenemedi.' };
  revalidatePath('/admin/content');
  return { ok: true, id: data.id };
}

export async function deleteTemplateAction(
  id: string
): Promise<{ ok: boolean; error?: string }> {
  await requireRole(['admin']);
  if (!id) return { ok: false, error: 'Geçersiz şablon ID.' };
  const admin = createAdminClient();
  const { error } = await admin.from('templates_catalog').delete().eq('id', id);
  if (error) return { ok: false, error: error.message };
  revalidatePath('/admin/content');
  return { ok: true };
}

// ======================================================
// AFFILIATE / PARTNER LINKS CRUD
// ======================================================
export interface AffiliateLinkInput {
  id?: string;
  slug: string;
  title: string;
  desc_tr: string;
  desc_en: string;
  desc_id: string;
  target_url: string;
  category: string;
  sort_order: number;
  is_active: boolean;
}

export async function saveAffiliateLinkAction(
  input: AffiliateLinkInput
): Promise<{ ok: boolean; error?: string; id?: string }> {
  await requireRole(['admin']);
  const slug = input.slug.trim().toLowerCase().replace(/[^a-z0-9-_]/g, '-');
  const targetUrl = input.target_url.trim();
  if (!slug || !input.title.trim() || !targetUrl) {
    return { ok: false, error: 'Slug, başlık ve hedef URL zorunludur.' };
  }
  if (!isSafeExternalUrl(targetUrl, true)) {
    return { ok: false, error: 'Partner bağlantısı geçerli bir HTTPS URL olmalıdır.' };
  }

  const payload = {
    slug,
    title: input.title.trim(),
    description_i18n: {
      tr: input.desc_tr.trim(),
      en: input.desc_en.trim(),
      id: input.desc_id.trim(),
    },
    target_url: targetUrl,
    category: input.category.trim() || 'partner',
    sort_order: Number.isFinite(input.sort_order) ? input.sort_order : 0,
    is_active: Boolean(input.is_active),
    updated_at: new Date().toISOString(),
  };

  const admin = createAdminClient();
  if (input.id) {
    const { error } = await admin.from('affiliate_links').update(payload).eq('id', input.id);
    if (error) return { ok: false, error: error.message };
    revalidatePath('/admin/content');
    return { ok: true, id: input.id };
  }

  const { data, error } = await admin
    .from('affiliate_links')
    .insert(payload)
    .select('id')
    .single();
  if (error || !data) return { ok: false, error: error?.message || 'Bağlantı eklenemedi.' };
  revalidatePath('/admin/content');
  return { ok: true, id: data.id };
}

export async function deleteAffiliateLinkAction(
  id: string
): Promise<{ ok: boolean; error?: string }> {
  await requireRole(['admin']);
  if (!id) return { ok: false, error: 'Geçersiz bağlantı ID.' };
  const admin = createAdminClient();
  const { error } = await admin.from('affiliate_links').delete().eq('id', id);
  if (error) return { ok: false, error: error.message };
  revalidatePath('/admin/content');
  return { ok: true };
}

// ======================================================
// PLANS & PRICING MANAGEMENT
// ======================================================
export interface PlanUpdateInput {
  id: string;
  price_usd: number;
  price_try: number;
  price_idr: number;
  normal_price_usd: number | null;
  normal_price_idr: number | null;
  seat_limit: number | null;
  is_active: boolean;
  name_tr: string;
  name_en: string;
  name_id: string;
  desc_tr: string;
  desc_en: string;
  desc_id: string;
  features_tr: string[];
  features_en: string[];
  features_id: string[];
}

export async function savePlanAction(
  input: PlanUpdateInput
): Promise<{ ok: boolean; error?: string }> {
  await requireRole(['admin']);
  if (!input.id) return { ok: false, error: 'Geçersiz paket ID.' };
  if (
    !Number.isFinite(input.price_usd) ||
    !Number.isFinite(input.price_try) ||
    !Number.isFinite(input.price_idr) ||
    input.price_usd < 0 ||
    input.price_try < 0 ||
    input.price_idr < 0
  ) {
    return { ok: false, error: 'Fiyatlar 0 veya daha büyük olmalıdır.' };
  }

  const admin = createAdminClient();
  const basePatch: Record<string, unknown> = {
    price_usd: input.price_usd,
    price_try: input.price_try,
    price_idr: Math.round(input.price_idr),
    is_active: Boolean(input.is_active),
    name_i18n: {
      tr: input.name_tr.trim(),
      en: input.name_en.trim(),
      id: input.name_id.trim(),
    },
    description_i18n: {
      tr: input.desc_tr.trim(),
      en: input.desc_en.trim(),
      id: input.desc_id.trim(),
    },
    features_i18n: {
      tr: input.features_tr.map((s) => s.trim()).filter(Boolean),
      en: input.features_en.map((s) => s.trim()).filter(Boolean),
      id: input.features_id.map((s) => s.trim()).filter(Boolean),
    },
    updated_at: new Date().toISOString(),
  };

  const fullPatch = {
    ...basePatch,
    normal_price_usd: input.normal_price_usd,
    normal_price_idr:
      input.normal_price_idr !== null ? Math.round(input.normal_price_idr) : null,
    seat_limit: input.seat_limit !== null ? Math.max(0, Math.round(input.seat_limit)) : null,
  };

  let { error } = await admin.from('plans').update(fullPatch).eq('id', input.id);
  if (error && (error.code === '42703' || error.code === 'PGRST204')) {
    const retry = await admin.from('plans').update(basePatch).eq('id', input.id);
    error = retry.error;
  }

  if (error) return { ok: false, error: error.message };

  revalidatePath('/admin/plans');
  revalidatePath('/en/pricing');
  revalidatePath('/tr/pricing');
  revalidatePath('/id/pricing');
  revalidatePath('/en');
  revalidatePath('/tr');
  revalidatePath('/id');
  return { ok: true };
}

// ======================================================
// ANNOUNCEMENT BANNER
// ======================================================
export async function saveAnnouncementBannerAction(
  banner: AnnouncementBanner
): Promise<{ ok: boolean; error?: string }> {
  await requireRole(['admin']);
  const linkUrl = (banner.link_url || '').trim();
  if (linkUrl && !linkUrl.startsWith('/') && !isSafeExternalUrl(linkUrl, true)) {
    return { ok: false, error: 'Duyuru bağlantısı "/" ile başlamalı veya geçerli bir HTTPS URL olmalıdır.' };
  }

  const allowedTones: AnnouncementBanner['tone'][] = ['orange', 'info', 'emerald', 'dark'];
  const clean: AnnouncementBanner = {
    enabled: Boolean(banner.enabled),
    text_tr: (banner.text_tr || '').trim().slice(0, 300),
    text_en: (banner.text_en || '').trim().slice(0, 300),
    text_id: (banner.text_id || '').trim().slice(0, 300),
    link_url: linkUrl,
    tone: allowedTones.includes(banner.tone) ? banner.tone : 'orange',
  };

  const admin = createAdminClient();
  const { error } = await admin.from('site_settings').upsert({
    key: 'announcement_banner',
    value: clean,
    updated_at: new Date().toISOString(),
  });
  if (error) return { ok: false, error: error.message };

  revalidatePath('/', 'layout');
  revalidatePath('/admin/settings');
  return { ok: true };
}

// ======================================================
// BULK EMAIL SENDER
// ======================================================
export type BulkEmailAudience = 'active_students' | 'pending_payment' | 'all_users' | 'referrers';

export async function sendBulkEmailAction(input: {
  audience: BulkEmailAudience;
  subject: string;
  body: string;
  ctaLabel?: string;
  ctaUrl?: string;
}): Promise<{
  ok: boolean;
  sent?: number;
  failed?: number;
  total?: number;
  error?: string;
}> {
  await requireRole(['admin']);
  const subject = (input.subject || '').trim();
  const body = (input.body || '').trim();
  if (subject.length < 2 || body.length < 5) {
    return { ok: false, error: 'Konu ve mesaj içeriği zorunludur.' };
  }
  const ctaUrl = (input.ctaUrl || '').trim();
  if (ctaUrl && !isSafeExternalUrl(ctaUrl, true)) {
    return { ok: false, error: 'Buton bağlantısı geçerli bir HTTPS adresi olmalıdır.' };
  }

  const admin = createAdminClient();
  const { data: profiles, error } = await admin
    .from('profiles')
    .select('id, email, role, account_status, referred_by');

  if (error) return { ok: false, error: error.message };

  const all = profiles || [];
  let targetEmails: string[] = [];

  if (input.audience === 'active_students') {
    targetEmails = all
      .filter((p) => p.role !== 'free' && p.account_status !== 'suspended')
      .map((p) => p.email);
  } else if (input.audience === 'pending_payment') {
    targetEmails = all
      .filter((p) => p.role === 'free' || p.account_status === 'pending_payment')
      .map((p) => p.email);
  } else if (input.audience === 'referrers') {
    const refIds = new Set(all.map((p) => p.referred_by).filter(Boolean) as string[]);
    targetEmails = all.filter((p) => refIds.has(p.id)).map((p) => p.email);
  } else {
    targetEmails = all.map((p) => p.email);
  }

  const uniqueEmails = Array.from(new Set(targetEmails.filter(Boolean)));
  if (uniqueEmails.length === 0) {
    return { ok: false, error: 'Seçilen kitlede e-posta adresi bulunamadı.', total: 0 };
  }

  const result = await sendBulkAnnouncementEmail({
    recipients: uniqueEmails,
    subject,
    body,
    ctaLabel: input.ctaLabel,
    ctaUrl: ctaUrl || undefined,
  });

  return {
    ok: result.ok,
    sent: result.sent,
    failed: result.failed,
    total: uniqueEmails.length,
    error: result.error,
  };
}

// ======================================================
// SEO BLOG CMS (TR / EN / ID)
// ======================================================
export interface BlogPostInput {
  id?: string;
  slug: string;
  category: string;
  cover_image_url: string;
  author_name: string;
  reading_minutes: number;
  tags: string[];
  is_published: boolean;
  published_at: string;
  title_tr: string;
  title_en: string;
  title_id: string;
  excerpt_tr: string;
  excerpt_en: string;
  excerpt_id: string;
  content_tr: string;
  content_en: string;
  content_id: string;
  meta_title_tr: string;
  meta_title_en: string;
  meta_title_id: string;
  meta_description_tr: string;
  meta_description_en: string;
  meta_description_id: string;
}

export async function saveBlogPostAction(
  input: BlogPostInput
): Promise<{ ok: boolean; error?: string; id?: string; slug?: string }> {
  await requireRole(['admin']);

  const cleanSlug = input.slug
    .trim()
    .toLowerCase()
    .replace(/ğ/g, 'g')
    .replace(/ü/g, 'u')
    .replace(/ş/g, 's')
    .replace(/ı/g, 'i')
    .replace(/ö/g, 'o')
    .replace(/ç/g, 'c')
    .replace(/[^a-z0-9-]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 120);

  if (!cleanSlug) {
    return { ok: false, error: 'Geçerli bir URL slug girin (örn: etsy-dijital-urun-rehberi).' };
  }

  const titleFallback = input.title_tr.trim() || input.title_en.trim() || input.title_id.trim();
  if (!titleFallback) {
    return { ok: false, error: 'En az bir dilde yazı başlığı zorunludur.' };
  }

  const contentFallback =
    input.content_tr.trim() || input.content_en.trim() || input.content_id.trim();
  if (!contentFallback) {
    return { ok: false, error: 'En az bir dilde yazı içeriği zorunludur.' };
  }

  const coverUrl = (input.cover_image_url || '').trim() || null;
  if (coverUrl && !isSafeExternalUrl(coverUrl, true)) {
    return { ok: false, error: 'Kapak görseli URL yalnızca geçerli bir HTTPS adresi olabilir.' };
  }

  const excerptFallback =
    input.excerpt_tr.trim() || input.excerpt_en.trim() || input.excerpt_id.trim();

  const readingMinutes = Number.isFinite(input.reading_minutes)
    ? Math.max(1, Math.min(60, Math.round(input.reading_minutes)))
    : 5;

  const parsedPublished = input.published_at ? new Date(input.published_at) : new Date();
  const publishedIso = Number.isNaN(parsedPublished.getTime())
    ? new Date().toISOString()
    : parsedPublished.toISOString();

  const cleanTags = Array.from(
    new Set(
      (input.tags || [])
        .map((t) => t.trim().toLowerCase())
        .filter(Boolean)
        .slice(0, 12)
    )
  );

  const payload = {
    slug: cleanSlug,
    category: (input.category || 'guide').trim().toLowerCase().slice(0, 40) || 'guide',
    cover_image_url: coverUrl,
    author_name: (input.author_name || 'Podsy Pro Editorial Team').trim().slice(0, 100),
    reading_minutes: readingMinutes,
    tags: cleanTags,
    status: input.is_published ? 'published' : 'draft',
    published_at: input.is_published ? publishedIso : null,
    title_i18n: {
      tr: input.title_tr.trim() || titleFallback,
      en: input.title_en.trim() || titleFallback,
      id: input.title_id.trim() || titleFallback,
    },
    excerpt_i18n: {
      tr: input.excerpt_tr.trim() || excerptFallback,
      en: input.excerpt_en.trim() || excerptFallback,
      id: input.excerpt_id.trim() || excerptFallback,
    },
    content_i18n: {
      tr: input.content_tr.trim() || contentFallback,
      en: input.content_en.trim() || contentFallback,
      id: input.content_id.trim() || contentFallback,
    },
    meta_title_i18n: {
      tr: input.meta_title_tr.trim(),
      en: input.meta_title_en.trim(),
      id: input.meta_title_id.trim(),
    },
    meta_desc_i18n: {
      tr: input.meta_description_tr.trim(),
      en: input.meta_description_en.trim(),
      id: input.meta_description_id.trim(),
    },
    updated_at: new Date().toISOString(),
  };

  const admin = createAdminClient();
  let savedId = input.id;

  if (input.id) {
    const { error } = await admin.from('blog_posts').update(payload).eq('id', input.id);
    if (error) {
      if (error.code === '42P01' || error.code === 'PGRST205') {
        return {
          ok: false,
          error:
            'blog_posts tablosu henüz kurulmamış. Supabase SQL Editor üzerinden 0013_blog_and_affiliate_terms.sql dosyasını çalıştırın.',
        };
      }
      return { ok: false, error: error.message };
    }
  } else {
    const { data, error } = await admin
      .from('blog_posts')
      .insert(payload)
      .select('id')
      .single();
    if (error || !data) {
      if (error?.code === '42P01' || error?.code === 'PGRST205') {
        return {
          ok: false,
          error:
            'blog_posts tablosu henüz kurulmamış. Supabase SQL Editor üzerinden 0013_blog_and_affiliate_terms.sql dosyasını çalıştırın.',
        };
      }
      return { ok: false, error: error?.message || 'Blog yazısı kaydedilemedi.' };
    }
    savedId = data.id;
  }

  revalidatePath('/admin/blog');
  revalidatePath('/en/blog');
  revalidatePath('/tr/blog');
  revalidatePath('/id/blog');
  revalidatePath(`/en/blog/${cleanSlug}`);
  revalidatePath(`/tr/blog/${cleanSlug}`);
  revalidatePath(`/id/blog/${cleanSlug}`);
  revalidatePath('/sitemap.xml');
  revalidatePath('/llms.txt');
  revalidatePath('/llms-full.txt');

  return { ok: true, id: savedId, slug: cleanSlug };
}

export async function deleteBlogPostAction(
  postId: string
): Promise<{ ok: boolean; error?: string }> {
  await requireRole(['admin']);
  if (!postId) return { ok: false, error: 'Geçersiz yazı ID.' };

  const admin = createAdminClient();
  const { data, error } = await admin
    .from('blog_posts')
    .delete()
    .eq('id', postId)
    .select('slug')
    .maybeSingle();

  if (error) return { ok: false, error: error.message };

  revalidatePath('/admin/blog');
  revalidatePath('/en/blog');
  revalidatePath('/tr/blog');
  revalidatePath('/id/blog');
  if (data?.slug) {
    revalidatePath(`/en/blog/${data.slug}`);
    revalidatePath(`/tr/blog/${data.slug}`);
    revalidatePath(`/id/blog/${data.slug}`);
  }
  revalidatePath('/sitemap.xml');
  revalidatePath('/llms.txt');
  revalidatePath('/llms-full.txt');
  return { ok: true };
}

export async function runAiSeoBlogAgentAction(input: {
  focusTopic?: string;
  category?: string;
  publishImmediately?: boolean;
}) {
  await requireRole(['admin']);
  const { generateSeoBlogPostWithGemini } = await import('@/lib/ai/seo-blog-agent.server');
  return generateSeoBlogPostWithGemini({
    focusTopic: input.focusTopic,
    category: input.category,
    publishImmediately: input.publishImmediately ?? true,
    skipIfAlreadyPublishedToday: false,
  });
}

// ======================================================
// ADMIN TOP 10 LEADERBOARD STORE METRICS MANAGEMENT
// ======================================================
export async function updateStoreLeaderboardMetricsAction(input: {
  storeId: string;
  totalSales: number;
  totalRevenueUsd: number;
  activeListings: number;
  showOnLeaderboard: boolean;
}): Promise<{ ok: boolean; error?: string }> {
  await requireRole(['admin']);

  const storeId = String(input.storeId || '').trim();
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(storeId)) {
    return { ok: false, error: 'Geçersiz mağaza ID.' };
  }

  const totalSales = Math.max(0, Math.min(10_000_000, Math.floor(Number(input.totalSales) || 0)));
  const totalRevenueUsd = Math.max(
    0,
    Math.min(100_000_000, Math.round((Number(input.totalRevenueUsd) || 0) * 100) / 100)
  );
  const activeListings = Math.max(
    0,
    Math.min(1_000_000, Math.floor(Number(input.activeListings) || 0))
  );
  const showOnLeaderboard = Boolean(input.showOnLeaderboard);

  const admin = createAdminClient();
  const { error } = await admin
    .from('user_stores')
    .update({
      total_sales: totalSales,
      total_revenue_usd: totalRevenueUsd,
      active_listings: activeListings,
      show_on_leaderboard: showOnLeaderboard,
      updated_at: new Date().toISOString(),
    })
    .eq('id', storeId);

  if (error) {
    if (error.code === '42703' || error.code === 'PGRST204') {
      return {
        ok: false,
        error:
          'Mağaza metrik sütunları henüz eklenmemiş. Önce Supabase SQL Editor üzerinden 0015_store_metrics_and_leaderboard.sql dosyasını çalıştırın.',
      };
    }
    return { ok: false, error: error.message };
  }

  revalidatePath('/admin/leaderboard');
  revalidatePath('/en/leaderboard');
  revalidatePath('/tr/leaderboard');
  revalidatePath('/id/leaderboard');
  return { ok: true };
}

// ======================================================
// LANDING PAGE PRESET SWITCHER (4 MODES)
// ======================================================
export async function saveLandingPresetAction(
  rawPreset: LandingPresetKey
): Promise<{ ok: boolean; preset?: LandingPresetKey; error?: string }> {
  await requireRole(['admin']);
  const preset = normalizeLandingPreset(rawPreset);
  const admin = createAdminClient();

  const { error } = await admin.from('site_settings').upsert({
    key: 'landing_page_preset',
    value: { preset },
    updated_at: new Date().toISOString(),
  });

  if (error) {
    return { ok: false, error: error.message };
  }

  revalidatePath('/', 'layout');
  revalidatePath('/en');
  revalidatePath('/tr');
  revalidatePath('/id');
  revalidatePath('/admin');
  revalidatePath('/admin/settings');
  return { ok: true, preset };
}
