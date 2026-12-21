import { NextResponse } from 'next/server';
import { z } from 'zod';
import { getSessionProfile } from '@/lib/auth/guards';
import { createAdminClient } from '@/lib/supabase/admin';

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const UpdateMemberSchema = z.object({
  email: z.string().trim().email('Geçerli bir e-posta adresi girin.').max(180).optional(),
  full_name: z.string().trim().min(1, 'Ad soyad zorunludur.').max(100).optional(),
  first_name: z.string().trim().max(80).nullable().optional(),
  last_name: z.string().trim().max(80).nullable().optional(),
  phone: z.string().trim().max(40).optional(),
  country: z.string().trim().max(80).nullable().optional(),
  city: z.string().trim().max(80).nullable().optional(),
  business_name: z.string().trim().max(120).nullable().optional(),
  website_url: z.string().trim().max(240).nullable().optional(),
  timezone: z.string().trim().max(80).nullable().optional(),
  bio: z.string().trim().max(600).nullable().optional(),
  payout_method: z
    .enum(['usdt_trc20', 'usdt_bep20', 'gopay', 'shopeepay', 'bank', 'payoneer', 'other'])
    .nullable()
    .optional(),
  payout_address: z.string().trim().max(200).nullable().optional(),
  payout_account_name: z.string().trim().max(120).nullable().optional(),
  affiliate_rate_percent: z.number().min(0).max(100).nullable().optional(),
  preferred_locale: z.enum(['en', 'tr', 'id']).optional(),
  role: z.enum(['free', 'level_1', 'level_2', 'level_3', 'admin']).optional(),
  account_status: z.enum(['pending_payment', 'active', 'suspended']).optional(),
  admin_notes: z.string().trim().max(1000).nullable().optional(),
  new_password: z
    .string()
    .min(8, 'Yeni şifre en az 8 karakter olmalıdır.')
    .max(128)
    .optional()
    .or(z.literal('')),
});

function isSafeWebsite(url: string): boolean {
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const session = await getSessionProfile();
  if (!session) {
    return NextResponse.json({ error: 'Oturum açmanız gerekiyor.' }, { status: 401 });
  }
  if (session.profile.role !== 'admin') {
    return NextResponse.json({ error: 'Yetkisiz erişim.' }, { status: 403 });
  }

  const { id } = await context.params;
  if (!UUID_RE.test(id)) {
    return NextResponse.json({ error: 'Geçersiz kullanıcı kimliği.' }, { status: 400 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Geçersiz istek gövdesi.' }, { status: 400 });
  }

  const parsed = UpdateMemberSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || 'Doğrulama hatası.' },
      { status: 400 }
    );
  }

  const input = parsed.data;
  if (input.website_url && input.website_url.length > 0 && !isSafeWebsite(input.website_url)) {
    return NextResponse.json(
      { error: 'Web sitesi adresi geçerli bir http/https bağlantısı olmalıdır.' },
      { status: 400 }
    );
  }

  const admin = createAdminClient();

  // Sync email and/or password inside Supabase Auth first
  const authUpdate: { email?: string; password?: string; email_confirm?: boolean } = {};
  if (input.email) {
    authUpdate.email = input.email.toLowerCase();
    authUpdate.email_confirm = true;
  }
  if (input.new_password) {
    authUpdate.password = input.new_password;
  }

  if (Object.keys(authUpdate).length > 0) {
    const { error: authErr } = await admin.auth.admin.updateUserById(id, authUpdate);
    if (authErr) {
      return NextResponse.json({ error: authErr.message }, { status: 400 });
    }
  }

  // Update public.profiles fields
  const profilePatch: Record<string, unknown> = {
    updated_at: new Date().toISOString(),
  };
  if (input.email !== undefined) profilePatch.email = input.email.toLowerCase();
  if (input.full_name !== undefined) profilePatch.full_name = input.full_name;
  if (input.first_name !== undefined) profilePatch.first_name = input.first_name || null;
  if (input.last_name !== undefined) profilePatch.last_name = input.last_name || null;
  if (input.phone !== undefined) profilePatch.phone = input.phone;
  if (input.country !== undefined) profilePatch.country = input.country || null;
  if (input.city !== undefined) profilePatch.city = input.city || null;
  if (input.business_name !== undefined) profilePatch.business_name = input.business_name || null;
  if (input.website_url !== undefined) profilePatch.website_url = input.website_url || null;
  if (input.timezone !== undefined) profilePatch.timezone = input.timezone || null;
  if (input.bio !== undefined) profilePatch.bio = input.bio || null;
  if (input.payout_method !== undefined) profilePatch.payout_method = input.payout_method || null;
  if (input.payout_address !== undefined) profilePatch.payout_address = input.payout_address || null;
  if (input.payout_account_name !== undefined) {
    profilePatch.payout_account_name = input.payout_account_name || null;
  }
  if (input.affiliate_rate_percent !== undefined) {
    profilePatch.affiliate_rate_percent = input.affiliate_rate_percent;
  }
  if (input.preferred_locale !== undefined) profilePatch.preferred_locale = input.preferred_locale;
  if (input.role !== undefined) profilePatch.role = input.role;
  if (input.account_status !== undefined) profilePatch.account_status = input.account_status;
  if (input.admin_notes !== undefined) profilePatch.admin_notes = input.admin_notes || null;

  const { data: updated, error: profErr } = await admin
    .from('profiles')
    .update(profilePatch)
    .eq('id', id)
    .select('*')
    .single();

  if (profErr && (profErr.code === '42703' || profErr.code === 'PGRST204')) {
    const safePatch: Record<string, unknown> = { updated_at: profilePatch.updated_at };
    if (input.email !== undefined) safePatch.email = input.email.toLowerCase();
    if (input.full_name !== undefined) safePatch.full_name = input.full_name;
    if (input.phone !== undefined) safePatch.phone = input.phone;
    if (input.preferred_locale !== undefined) safePatch.preferred_locale = input.preferred_locale;
    if (input.role !== undefined) safePatch.role = input.role;
    if (input.account_status !== undefined) safePatch.account_status = input.account_status;
    if (input.admin_notes !== undefined) safePatch.admin_notes = input.admin_notes || null;

    const { data: fallbackUpdated, error: fbErr } = await admin
      .from('profiles')
      .update(safePatch)
      .eq('id', id)
      .select('*')
      .single();

    if (fbErr && (fbErr.code === '42703' || fbErr.code === 'PGRST204')) {
      const basePatch: Record<string, unknown> = { updated_at: profilePatch.updated_at };
      if (input.email !== undefined) basePatch.email = input.email.toLowerCase();
      if (input.full_name !== undefined) basePatch.full_name = input.full_name;
      if (input.preferred_locale !== undefined) basePatch.preferred_locale = input.preferred_locale;
      if (input.role !== undefined) basePatch.role = input.role;
      const { data: baseUpdated, error: baseErr } = await admin
        .from('profiles')
        .update(basePatch)
        .eq('id', id)
        .select('*')
        .single();
      if (baseErr) {
        return NextResponse.json({ error: baseErr.message }, { status: 500 });
      }
      return NextResponse.json({ user: baseUpdated });
    }
    if (fbErr) {
      return NextResponse.json({ error: fbErr.message }, { status: 500 });
    }
    return NextResponse.json({ user: fallbackUpdated });
  }

  if (profErr) {
    return NextResponse.json({ error: profErr.message }, { status: 500 });
  }

  return NextResponse.json({ user: updated });
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const session = await getSessionProfile();
  if (!session) {
    return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
  }
  if (session.profile.role !== 'admin') {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  const { id } = await context.params;
  if (!UUID_RE.test(id)) {
    return NextResponse.json({ error: 'Invalid user ID' }, { status: 400 });
  }

  if (id === session.userId) {
    return NextResponse.json(
      { error: 'You cannot delete your own admin account.' },
      { status: 400 }
    );
  }

  const admin = createAdminClient();
  const { error } = await admin.auth.admin.deleteUser(id);
  if (error) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }

  return NextResponse.json({ ok: true });
}
