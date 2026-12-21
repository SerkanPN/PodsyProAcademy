import { NextResponse } from 'next/server';
import { z } from 'zod';
import { getSessionProfile } from '@/lib/auth/guards';
import { createAdminClient } from '@/lib/supabase/admin';

const CreateMemberSchema = z.object({
  email: z.string().trim().email('Valid email is required.').max(180),
  password: z.string().min(8, 'Password must be at least 8 characters.').max(128),
  full_name: z.string().trim().min(2, 'Full name is required.').max(100),
  phone: z.string().trim().max(40).optional().default(''),
  preferred_locale: z.enum(['en', 'tr', 'id']).default('en'),
  role: z.enum(['free', 'level_1', 'level_2', 'level_3', 'admin']).default('level_1'),
  account_status: z.enum(['pending_payment', 'active', 'suspended']).default('active'),
  admin_notes: z.string().trim().max(1000).optional().nullable(),
});

export async function POST(request: Request) {
  const session = await getSessionProfile();
  if (!session) {
    return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
  }
  if (session.profile.role !== 'admin') {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body' }, { status: 400 });
  }

  const parsed = CreateMemberSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || 'Validation failed' },
      { status: 400 }
    );
  }

  const input = parsed.data;
  const admin = createAdminClient();

  const { data: created, error: createErr } = await admin.auth.admin.createUser({
    email: input.email.toLowerCase(),
    password: input.password,
    email_confirm: true,
    user_metadata: {
      full_name: input.full_name,
      phone: input.phone,
      preferred_locale: input.preferred_locale,
    },
  });

  if (createErr || !created.user) {
    return NextResponse.json(
      { error: createErr?.message || 'Unable to create member' },
      { status: 400 }
    );
  }

  const userId = created.user.id;
  const nowIso = new Date().toISOString();

  const { data: profile, error: profErr } = await admin
    .from('profiles')
    .update({
      full_name: input.full_name,
      phone: input.phone,
      preferred_locale: input.preferred_locale,
      role: input.role,
      account_status: input.account_status,
      admin_notes: input.admin_notes || null,
      updated_at: nowIso,
    })
    .eq('id', userId)
    .select('*')
    .single();

  if (profErr && (profErr.code === '42703' || profErr.code === 'PGRST204')) {
    const { data: fallbackProfile } = await admin
      .from('profiles')
      .update({
        full_name: input.full_name,
        preferred_locale: input.preferred_locale,
        role: input.role,
        updated_at: nowIso,
      })
      .eq('id', userId)
      .select('*')
      .single();
    return NextResponse.json({ user: fallbackProfile }, { status: 201 });
  }

  if (profErr) {
    return NextResponse.json({ error: profErr.message }, { status: 500 });
  }

  return NextResponse.json({ user: profile }, { status: 201 });
}
