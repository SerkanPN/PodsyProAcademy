import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { createClient } from '@/lib/supabase/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { checkRateLimit } from '@/lib/security/validation';
import { isMissingTableError } from '@/lib/etsy/server';

const FavoriteSchema = z.object({
  item_type: z.enum(['keyword', 'listing', 'shop']),
  item_key: z.string().trim().min(1).max(160),
  title: z.string().trim().min(1).max(240),
  metadata_json: z.record(z.unknown()).optional().default({}),
});

export async function GET() {
  const supabase = await createClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
  }

  const admin = createAdminClient();
  const { data, error } = await admin
    .from('etsy_favorites')
    .select('id, item_type, item_key, title, metadata_json, created_at')
    .eq('user_id', user.id)
    .order('created_at', { ascending: false })
    .limit(200);

  if (error) {
    if (isMissingTableError(error.code, error.message)) {
      return NextResponse.json({ ok: true, favorites: [] });
    }
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json(
    { ok: true, favorites: data || [] },
    { headers: { 'Cache-Control': 'no-store' } }
  );
}

export async function POST(request: NextRequest) {
  const supabase = await createClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
  }

  const rate = checkRateLimit(`etsy:fav:${user.id}`, 40, 60_000);
  if (!rate.allowed) {
    return NextResponse.json(
      { error: 'Too many requests' },
      { status: 429, headers: { 'Retry-After': String(rate.retryAfterSeconds) } }
    );
  }

  let raw: unknown;
  try {
    raw = await request.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body' }, { status: 400 });
  }

  const parsed = FavoriteSchema.safeParse(raw);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || 'Invalid favorite payload' },
      { status: 400 }
    );
  }

  const admin = createAdminClient();
  const { data, error } = await admin
    .from('etsy_favorites')
    .upsert(
      {
        user_id: user.id,
        item_type: parsed.data.item_type,
        item_key: parsed.data.item_key,
        title: parsed.data.title,
        metadata_json: parsed.data.metadata_json,
      },
      { onConflict: 'user_id,item_type,item_key' }
    )
    .select('id, item_type, item_key, title, metadata_json, created_at')
    .single();

  if (error) {
    if (isMissingTableError(error.code, error.message)) {
      return NextResponse.json(
        { error: 'Favorites are temporarily unavailable. Please try again later.' },
        { status: 503 }
      );
    }
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ ok: true, favorite: data });
}

export async function DELETE(request: NextRequest) {
  const supabase = await createClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
  }

  const url = new URL(request.url);
  const id = url.searchParams.get('id')?.trim();
  const itemType = url.searchParams.get('item_type')?.trim();
  const itemKey = url.searchParams.get('item_key')?.trim();

  const admin = createAdminClient();

  if (id) {
    const { error } = await admin
      .from('etsy_favorites')
      .delete()
      .eq('id', id)
      .eq('user_id', user.id);

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }
    return NextResponse.json({ ok: true });
  }

  if (itemType && itemKey) {
    const { error } = await admin
      .from('etsy_favorites')
      .delete()
      .eq('user_id', user.id)
      .eq('item_type', itemType)
      .eq('item_key', itemKey);

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }
    return NextResponse.json({ ok: true });
  }

  return NextResponse.json({ error: 'Provide id or item_type & item_key' }, { status: 400 });
}
