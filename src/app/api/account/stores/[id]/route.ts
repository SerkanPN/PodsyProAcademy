import { NextResponse } from 'next/server';
import { z } from 'zod';
import { createClient } from '@/lib/supabase/server';
import { checkRateLimit, isSafeExternalUrl } from '@/lib/security/validation';

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const updateStoreSchema = z.object({
  platform: z.enum(['etsy', 'shopify', 'amazon', 'shopee', 'tiktok_shop', 'other']).optional(),
  store_name: z.string().trim().min(2).max(120).optional(),
  store_url: z.string().trim().max(300).optional().nullable(),
  store_handle: z.string().trim().max(80).optional().nullable(),
  niche: z.string().trim().max(120).optional().nullable(),
  monthly_target_idr: z.number().finite().min(0).max(99_999_999_999).optional().nullable(),
  total_sales: z.number().int().min(0).max(10_000_000).optional(),
  total_revenue_usd: z.number().finite().min(0).max(100_000_000).optional(),
  active_listings: z.number().int().min(0).max(1_000_000).optional(),
  show_on_leaderboard: z.boolean().optional(),
  status: z.enum(['pending_setup', 'active', 'paused', 'disconnected']).optional(),
  notes: z.string().trim().max(500).optional().nullable(),
});

function isMissingColumnError(code?: string, message?: string): boolean {
  return (
    code === '42703' ||
    code === 'PGRST204' ||
    Boolean(message && message.includes('column') && message.includes('does not exist'))
  );
}

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  if (!UUID_REGEX.test(id)) {
    return NextResponse.json({ error: 'Invalid store ID' }, { status: 400 });
  }

  const supabase = await createClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
  }

  const rate = checkRateLimit(`stores:update:${user.id}`, 20, 60_000);
  if (!rate.allowed) {
    return NextResponse.json(
      { error: 'Too many requests. Please wait a moment.' },
      { status: 429, headers: { 'Retry-After': String(rate.retryAfterSeconds) } }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body' }, { status: 400 });
  }

  const parsed = updateStoreSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || 'Invalid store details' },
      { status: 400 }
    );
  }

  const updates: Record<string, unknown> = {};
  if (parsed.data.platform !== undefined) updates.platform = parsed.data.platform;
  if (parsed.data.store_name !== undefined) updates.store_name = parsed.data.store_name;
  if (parsed.data.store_handle !== undefined) updates.store_handle = parsed.data.store_handle || null;
  if (parsed.data.niche !== undefined) updates.niche = parsed.data.niche || null;
  if (parsed.data.monthly_target_idr !== undefined) {
    updates.monthly_target_idr = parsed.data.monthly_target_idr;
  }
  if (parsed.data.status !== undefined) updates.status = parsed.data.status;
  if (parsed.data.notes !== undefined) updates.notes = parsed.data.notes || null;

  if (parsed.data.store_url !== undefined) {
    const cleanUrl = parsed.data.store_url?.trim() || null;
    if (cleanUrl && !isSafeExternalUrl(cleanUrl, true)) {
      return NextResponse.json(
        { error: 'Store URL must be a valid public https:// address.' },
        { status: 400 }
      );
    }
    updates.store_url = cleanUrl;
  }

  const baseUpdates: Record<string, unknown> = { ...updates };

  if (parsed.data.total_sales !== undefined) updates.total_sales = parsed.data.total_sales;
  if (parsed.data.total_revenue_usd !== undefined) {
    updates.total_revenue_usd = parsed.data.total_revenue_usd;
  }
  if (parsed.data.active_listings !== undefined) {
    updates.active_listings = parsed.data.active_listings;
  }
  if (parsed.data.show_on_leaderboard !== undefined) {
    updates.show_on_leaderboard = parsed.data.show_on_leaderboard;
  }

  if (Object.keys(updates).length === 0) {
    return NextResponse.json({ error: 'No fields to update' }, { status: 400 });
  }

  let { data, error } = await supabase
    .from('user_stores')
    .update(updates)
    .eq('id', id)
    .eq('user_id', user.id)
    .select('*')
    .single();

  if (error && isMissingColumnError(error.code, error.message) && Object.keys(baseUpdates).length > 0) {
    const retry = await supabase
      .from('user_stores')
      .update(baseUpdates)
      .eq('id', id)
      .eq('user_id', user.id)
      .select('*')
      .single();
    data = retry.data;
    error = retry.error;
  }

  if (error || !data) {
    return NextResponse.json({ error: 'Store not found or unable to update.' }, { status: 404 });
  }

  return NextResponse.json({ store: data });
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  if (!UUID_REGEX.test(id)) {
    return NextResponse.json({ error: 'Invalid store ID' }, { status: 400 });
  }

  const supabase = await createClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
  }

  const rate = checkRateLimit(`stores:delete:${user.id}`, 15, 60_000);
  if (!rate.allowed) {
    return NextResponse.json(
      { error: 'Too many requests. Please wait a moment.' },
      { status: 429, headers: { 'Retry-After': String(rate.retryAfterSeconds) } }
    );
  }

  const { error, count } = await supabase
    .from('user_stores')
    .delete({ count: 'exact' })
    .eq('id', id)
    .eq('user_id', user.id);

  if (error) {
    return NextResponse.json({ error: 'Unable to delete store.' }, { status: 500 });
  }

  if (!count) {
    return NextResponse.json({ error: 'Store not found.' }, { status: 404 });
  }

  return NextResponse.json({ deleted: true });
}
