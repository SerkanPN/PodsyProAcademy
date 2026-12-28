import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { getSessionProfile } from '@/lib/auth/guards';
import { createAdminClient } from '@/lib/supabase/admin';
import { isSupabaseConfigured } from '@/lib/config/domains';

export const runtime = 'nodejs';

const PatchLeadSchema = z.object({
  id: z.string().uuid(),
  status: z
    .enum([
      'new',
      'contacted',
      'approved',
      'proof_received',
      'enrolled',
      'expired',
      'quota_full',
      'rejected',
      'archived',
    ])
    .optional(),
  adminNote: z.string().trim().max(1000).optional(),
});

export async function GET(request: NextRequest) {
  const session = await getSessionProfile();
  if (!session) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  if (session.profile.role !== 'admin') {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  if (!isSupabaseConfigured() || !process.env.SUPABASE_SERVICE_ROLE_KEY) {
    return NextResponse.json({ leads: [], migrationRequired: false });
  }

  const kind = request.nextUrl.searchParams.get('kind');
  try {
    const admin = createAdminClient();
    let query = admin
      .from('funnel_leads')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(300);

    if (kind === 'ebook' || kind === 'student_apply' || kind === 'highclass_waitlist') {
      query = query.eq('funnel_kind', kind);
    }

    const { data, error } = await query;
    if (error) {
      return NextResponse.json({
        leads: [],
        migrationRequired: /funnel_leads/i.test(error.message),
      });
    }
    return NextResponse.json({ leads: data || [], migrationRequired: false });
  } catch {
    return NextResponse.json({ leads: [], migrationRequired: false });
  }
}

export async function PATCH(request: NextRequest) {
  const session = await getSessionProfile();
  if (!session) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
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

  const parsed = PatchLeadSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: 'Invalid update payload' }, { status: 400 });
  }

  const updates: Record<string, unknown> = {
    updated_at: new Date().toISOString(),
  };
  if (parsed.data.status) updates.status = parsed.data.status;
  if (parsed.data.adminNote !== undefined) updates.admin_note = parsed.data.adminNote;

  try {
    const admin = createAdminClient();
    const { data, error } = await admin
      .from('funnel_leads')
      .update(updates)
      .eq('id', parsed.data.id)
      .select('*')
      .single();

    if (error) {
      return NextResponse.json({ error: 'Update failed' }, { status: 500 });
    }
    return NextResponse.json({ ok: true, lead: data });
  } catch {
    return NextResponse.json({ error: 'Database unavailable' }, { status: 500 });
  }
}
