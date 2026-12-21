import { NextResponse } from 'next/server';
import { z } from 'zod';
import { getSessionProfile } from '@/lib/auth/guards';
import { createAdminClient } from '@/lib/supabase/admin';

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const UpdateMemberSchema = z.object({
  email: z.string().trim().email('Valid email is required.').max(180).optional(),
  full_name: z.string().trim().min(1, 'Full name is required.').max(100).optional(),
  phone: z.string().trim().max(40).optional(),
  preferred_locale: z.enum(['en', 'tr', 'id']).optional(),
  role: z.enum(['free', 'level_1', 'level_2', 'level_3', 'admin']).optional(),
  account_status: z.enum(['pending_payment', 'active', 'suspended']).optional(),
  admin_notes: z.string().trim().max(1000).nullable().optional(),
  new_password: z.string().min(8, 'New password must be at least 8 characters.').max(128).optional().or(z.literal('')),
});

export async function PATCH(
  request: Request,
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

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body' }, { status: 400 });
  }

  const parsed = UpdateMemberSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || 'Validation failed' },
      { status: 400 }
    );
  }

  const input = parsed.data;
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
  if (input.phone !== undefined) profilePatch.phone = input.phone;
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
    if (input.preferred_locale !== undefined) safePatch.preferred_locale = input.preferred_locale;
    if (input.role !== undefined) safePatch.role = input.role;
    const { data: fallbackUpdated, error: fbErr } = await admin
      .from('profiles')
      .update(safePatch)
      .eq('id', id)
      .select('*')
      .single();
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
