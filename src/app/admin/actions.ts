'use server';

import { revalidatePath } from 'next/cache';
import { createClient } from '@/lib/supabase/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { requireRole } from '@/lib/auth/guards';
import { isSafeExternalUrl } from '@/lib/security/validation';
import type { UserRole } from '@/lib/types';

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

  revalidatePath('/admin/payments');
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
  revalidatePath('/admin');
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

  if (videoBaseUrl && !isSafeExternalUrl(videoBaseUrl, true)) {
    throw new Error('Video base URL must be a valid public HTTPS URL');
  }

  const admin = createAdminClient();
  await Promise.all([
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
  ]);

  revalidatePath('/admin/settings');
}
