'use server';

import { revalidatePath } from 'next/cache';
import { createClient } from '@/lib/supabase/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { requireRole } from '@/lib/auth/guards';
import { isSafeExternalUrl } from '@/lib/security/validation';
import { getSubdomainUrl } from '@/lib/config/domains';
import { sendStudentApprovalEmail } from '@/lib/notifications/email';
import { pickI18n, type PayoutMethod, type ReferralEventStatus, type UserRole } from '@/lib/types';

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

    const planRel = Array.isArray(reqRow?.plans) ? reqRow?.plans[0] : reqRow?.plans;
    const { data: profRel } = reqRow?.user_id
      ? await admin
          .from('profiles')
          .select('email, full_name')
          .eq('id', reqRow.user_id)
          .maybeSingle()
      : { data: null };

    if (profRel?.email) {
      await sendStudentApprovalEmail({
        studentEmail: profRel.email,
        studentName: profRel.full_name || 'Student',
        planName: pickI18n(
          planRel?.name_i18n as Record<string, string> | undefined,
          'en',
          planRel?.slug || 'Podsy Pro'
        ),
        loginUrl: getSubdomainUrl('root', '/login'),
      });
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

  if (input.decision === 'approved') {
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
            .select('email, full_name')
            .eq('id', reqRow.user_id)
            .maybeSingle()
        : { data: null };

      if (profRel?.email) {
        await sendStudentApprovalEmail({
          studentEmail: profRel.email,
          studentName: profRel.full_name || 'Öğrenci',
          planName: pickI18n(
            planRel?.name_i18n as Record<string, string> | undefined,
            'tr',
            planRel?.slug || 'Podsy Pro'
          ),
          loginUrl: getSubdomainUrl('root', '/login'),
        });
      }
    } catch (err) {
      console.warn(
        '[reviewPaymentAction] Approval email failed:',
        err instanceof Error ? err.message : 'unknown'
      );
    }
  }

  revalidatePath('/admin/payments');
  revalidatePath('/admin/users');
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
  const slug = String(formData.get('slug') || '').trim().toLowerCase();
  const nameEn = String(formData.get('name_en') || '').trim();
  const descEn = String(formData.get('desc_en') || '').trim();
  const url = String(formData.get('url') || '').trim();
  const githubRepo = String(formData.get('github_repo') || '').trim() || null;

  if (!slug || !nameEn || !url) return;
  if (!isSafeExternalUrl(url, true)) {
    throw new Error('Tool URL must be a valid public HTTPS URL');
  }

  const admin = createAdminClient();
  const { error } = await admin.from('tools_registry').insert({
    slug,
    name_i18n: { en: nameEn, tr: nameEn, id: nameEn },
    description_i18n: { en: descEn, tr: descEn, id: descEn },
    url,
    github_repo: githubRepo,
    required_role: ['level_1', 'level_2', 'tools_only', 'admin'],
    is_active: true,
  });
  if (error) throw new Error(error.message);

  revalidatePath('/admin/tools');
}

export async function deleteToolAction(formData: FormData) {
  await requireRole(['admin']);
  const id = String(formData.get('id') || '');
  if (!id) return;

  const admin = createAdminClient();
  await admin.from('tools_registry').delete().eq('id', id);
  revalidatePath('/admin/tools');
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
