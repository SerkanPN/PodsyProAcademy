import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { loadAdminIntelInsights } from '@/lib/etsy/intel-insights.server';
import { normalizeKeywordText } from '@/lib/etsy/intel-automation.server';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const maxDuration = 30;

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

export async function GET() {
  const gate = await requireAdmin();
  if ('error' in gate && gate.error) return gate.error;

  try {
    const payload = await loadAdminIntelInsights();
    return NextResponse.json(payload);
  } catch {
    return NextResponse.json(
      { ok: false, error: 'İstihbarat verileri yüklenemedi.' },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  const gate = await requireAdmin();
  if ('error' in gate && gate.error) return gate.error;
  const { admin, user } = gate;

  let body: { tags?: unknown; category?: unknown; min_views?: unknown; min_favorers?: unknown };
  try {
    body = (await request.json()) as typeof body;
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body' }, { status: 400 });
  }

  const rawTags = Array.isArray(body.tags) ? body.tags : [];
  const cleaned = Array.from(
    new Map(
      rawTags
        .map((t) => normalizeKeywordText(String(t || '')))
        .filter((t) => t.length >= 2)
        .map((t) => [t.toLowerCase(), t])
    ).entries()
  ).slice(0, 100);

  if (cleaned.length === 0) {
    return NextResponse.json({ error: 'Eklenecek geçerli etiket bulunamadı.' }, { status: 400 });
  }

  const category = body.category ? String(body.category).trim().slice(0, 80) : 'auto-discovered';
  const minViews = Math.max(0, Math.min(100_000, Number(body.min_views ?? 20) || 20));
  const minFavorers = Math.max(0, Math.min(50_000, Number(body.min_favorers ?? 2) || 2));
  const nowIso = new Date().toISOString();

  const rows = cleaned.map(([norm, keyword]) => ({
    keyword,
    normalized_keyword: norm,
    category,
    source_batch: 'tag-mining',
    status: 'active' as const,
    priority: 12,
    min_views: minViews,
    min_favorers: minFavorers,
    min_shop_sales: 5,
    max_results: 100,
    created_by: user.id,
    updated_at: nowIso,
  }));

  const { data, error } = await admin
    .from('etsy_keyword_watchlist')
    .upsert(rows, { onConflict: 'normalized_keyword' })
    .select('id');

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({
    ok: true,
    added: (data || []).length,
  });
}
