import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { createClient } from '@/lib/supabase/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { isMissingTableError } from '@/lib/etsy/server';
import { pushToCpanelIngest } from '@/lib/etsy/cpanel-sync.server';
import { cleanSearchTerm, DESIGN_UUID_RE } from '@/lib/etsy/designs';

async function requireAdmin() {
  const supabase = await createClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return { error: NextResponse.json({ error: 'Authentication required' }, { status: 401 }) };
  }

  const admin = createAdminClient();
  const { data: profile } = await admin
    .from('profiles')
    .select('role')
    .eq('id', user.id)
    .maybeSingle();

  if (profile?.role !== 'admin') {
    return { error: NextResponse.json({ error: 'Forbidden' }, { status: 403 }) };
  }

  return { admin, user };
}

export async function GET(request: NextRequest) {
  const auth = await requireAdmin();
  if ('error' in auth) return auth.error;
  const { admin } = auth;

  const url = new URL(request.url);
  const singleId = url.searchParams.get('id')?.trim();
  if (singleId) {
    if (!DESIGN_UUID_RE.test(singleId)) {
      return NextResponse.json({ error: 'Invalid design ID' }, { status: 400 });
    }
    const { data, error } = await admin
      .from('user_designs')
      .select('*')
      .eq('id', singleId)
      .maybeSingle();

    if (error) {
      if (isMissingTableError(error.code, error.message)) {
        return NextResponse.json({ ready: false, design: null }, { status: 503 });
      }
      return NextResponse.json({ error: 'Could not load design' }, { status: 500 });
    }
    if (!data) {
      return NextResponse.json({ error: 'Design not found' }, { status: 404 });
    }

    const { data: prof } = await admin
      .from('profiles')
      .select('full_name, email')
      .eq('id', data.user_id)
      .maybeSingle();

    return NextResponse.json({
      ok: true,
      ready: true,
      design: { ...data, profile: prof || null },
    });
  }

  const q = cleanSearchTerm(url.searchParams.get('q') || '');
  const status = (url.searchParams.get('status') || 'all').trim();
  const toolSlug = (url.searchParams.get('tool_slug') || '').trim().slice(0, 120);
  const userIdFilter = (url.searchParams.get('user_id') || '').trim();
  const limitRaw = Number(url.searchParams.get('limit') || 100);
  const limit = Number.isFinite(limitRaw) ? Math.min(Math.max(Math.round(limitRaw), 1), 150) : 100;

  let query = admin
    .from('user_designs')
    .select(
      'id, user_id, title, niche, tool_slug, source, status, listing_type, description, tags, price_usd, quantity, design_image_url, mockup_image_url, ai_prompt, etsy_listing_id, etsy_listing_url, admin_note, revision_count, created_at, updated_at'
    )
    .order('updated_at', { ascending: false })
    .limit(limit);

  if (status && status !== 'all' && ['draft', 'published', 'flagged', 'archived'].includes(status)) {
    query = query.eq('status', status);
  }
  if (toolSlug) {
    query = query.eq('tool_slug', toolSlug);
  }
  if (userIdFilter && DESIGN_UUID_RE.test(userIdFilter)) {
    query = query.eq('user_id', userIdFilter);
  }
  if (q) {
    query = query.or(
      `title.ilike.%${q}%,niche.ilike.%${q}%,description.ilike.%${q}%,ai_prompt.ilike.%${q}%`
    );
  }

  const { data: rows, error } = await query;
  if (error) {
    if (isMissingTableError(error.code, error.message)) {
      return NextResponse.json({ ready: false, designs: [], stats: { total: 0, flagged: 0, published: 0, users: 0 } });
    }
    return NextResponse.json({ error: 'Could not load designs' }, { status: 500 });
  }

  const userIds = Array.from(new Set((rows || []).map((r) => String(r.user_id)).filter(Boolean)));
  const profilesById: Record<string, { full_name: string | null; email: string | null }> = {};
  if (userIds.length > 0) {
    const { data: profs } = await admin
      .from('profiles')
      .select('id, full_name, email')
      .in('id', userIds);
    for (const p of profs || []) {
      profilesById[String(p.id)] = {
        full_name: p.full_name || null,
        email: p.email || null,
      };
    }
  }

  const enriched = (rows || []).map((r) => ({
    ...r,
    profile: profilesById[String(r.user_id)] || null,
  }));

  const stats = {
    total: enriched.length,
    flagged: enriched.filter((r) => r.status === 'flagged').length,
    published: enriched.filter((r) => r.status === 'published').length,
    users: userIds.length,
  };

  return NextResponse.json({ ok: true, ready: true, designs: enriched, stats });
}

const AdminModerateSchema = z.object({
  id: z.string().regex(DESIGN_UUID_RE, 'Invalid design ID'),
  status: z.enum(['draft', 'published', 'flagged', 'archived']).optional(),
  admin_note: z.string().max(2000).optional().nullable(),
});

export async function PATCH(request: NextRequest) {
  const auth = await requireAdmin();
  if ('error' in auth) return auth.error;
  const { admin } = auth;

  let bodyRaw: unknown;
  try {
    bodyRaw = await request.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON request body' }, { status: 400 });
  }

  const parsed = AdminModerateSchema.safeParse(bodyRaw);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || 'Invalid moderation payload' },
      { status: 400 }
    );
  }

  const patch: Record<string, unknown> = {};
  if (parsed.data.status !== undefined) patch.status = parsed.data.status;
  if (parsed.data.admin_note !== undefined) {
    patch.admin_note = parsed.data.admin_note?.trim() || null;
  }

  if (Object.keys(patch).length === 0) {
    return NextResponse.json({ error: 'Nothing to update' }, { status: 400 });
  }

  const { data: updated, error } = await admin
    .from('user_designs')
    .update(patch)
    .eq('id', parsed.data.id)
    .select('*')
    .single();

  if (error) {
    if (isMissingTableError(error.code, error.message)) {
      return NextResponse.json({ error: 'Design archive not initialized' }, { status: 503 });
    }
    return NextResponse.json({ error: 'Could not update design moderation status' }, { status: 500 });
  }

  void pushToCpanelIngest('user_design', updated);

  return NextResponse.json({ ok: true, design: updated });
}

export async function DELETE(request: NextRequest) {
  const auth = await requireAdmin();
  if ('error' in auth) return auth.error;
  const { admin } = auth;

  const url = new URL(request.url);
  const id = url.searchParams.get('id')?.trim() || '';
  if (!DESIGN_UUID_RE.test(id)) {
    return NextResponse.json({ error: 'Invalid design ID' }, { status: 400 });
  }

  const { error } = await admin.from('user_designs').delete().eq('id', id);
  if (error) {
    if (isMissingTableError(error.code, error.message)) {
      return NextResponse.json({ error: 'Design archive not initialized' }, { status: 503 });
    }
    return NextResponse.json({ error: 'Could not delete design' }, { status: 500 });
  }

  return NextResponse.json({ ok: true });
}
