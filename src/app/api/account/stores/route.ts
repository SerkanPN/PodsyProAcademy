import { NextResponse } from 'next/server';
import { z } from 'zod';
import { createClient } from '@/lib/supabase/server';
import { checkRateLimit, isSafeExternalUrl } from '@/lib/security/validation';

const MAX_STORES_PER_USER = 10;

const createStoreSchema = z.object({
  platform: z.enum(['etsy', 'shopify', 'amazon', 'shopee', 'tiktok_shop', 'other']),
  store_name: z
    .string()
    .trim()
    .min(2, 'Store name must be at least 2 characters.')
    .max(120, 'Store name is too long.'),
  store_url: z
    .string()
    .trim()
    .max(300)
    .optional()
    .or(z.literal('')),
  store_handle: z.string().trim().max(80).optional().or(z.literal('')),
  niche: z.string().trim().max(120).optional().or(z.literal('')),
  monthly_target_idr: z
    .number()
    .finite()
    .min(0)
    .max(99_999_999_999)
    .optional()
    .nullable(),
  total_sales: z.number().int().min(0).max(10_000_000).optional(),
  total_revenue_usd: z.number().finite().min(0).max(100_000_000).optional(),
  active_listings: z.number().int().min(0).max(1_000_000).optional(),
  show_on_leaderboard: z.boolean().optional(),
  status: z.enum(['pending_setup', 'active', 'paused', 'disconnected']).default('pending_setup'),
  notes: z.string().trim().max(500).optional().or(z.literal('')),
});

function isMissingColumnError(code?: string, message?: string): boolean {
  return (
    code === '42703' ||
    code === 'PGRST204' ||
    Boolean(message && message.includes('column') && message.includes('does not exist'))
  );
}

function isMissingTableError(code?: string): boolean {
  return code === '42P01' || code === 'PGRST205';
}

export async function GET() {
  const supabase = await createClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
  }

  const { data, error } = await supabase
    .from('user_stores')
    .select('*')
    .eq('user_id', user.id)
    .order('created_at', { ascending: false });

  if (error) {
    if (isMissingTableError(error.code)) {
      return NextResponse.json({ stores: [], tableReady: false });
    }
    return NextResponse.json({ error: 'Unable to load stores.' }, { status: 500 });
  }

  return NextResponse.json({ stores: data || [], tableReady: true });
}

export async function POST(request: Request) {
  const supabase = await createClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
  }

  const rate = checkRateLimit(`stores:create:${user.id}`, 10, 60_000);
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

  const parsed = createStoreSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || 'Invalid store details' },
      { status: 400 }
    );
  }

  const cleanUrl = parsed.data.store_url?.trim() || null;
  if (cleanUrl && !isSafeExternalUrl(cleanUrl, true)) {
    return NextResponse.json(
      { error: 'Store URL must be a valid public https:// address.' },
      { status: 400 }
    );
  }

  const { count, error: countError } = await supabase
    .from('user_stores')
    .select('id', { count: 'exact', head: true })
    .eq('user_id', user.id);

  if (countError) {
    if (isMissingTableError(countError.code)) {
      return NextResponse.json(
        { error: 'Store database table is not initialized yet. Run migration 0007_user_stores.sql.' },
        { status: 503 }
      );
    }
    return NextResponse.json({ error: 'Unable to check store limit.' }, { status: 500 });
  }

  if ((count || 0) >= MAX_STORES_PER_USER) {
    return NextResponse.json(
      { error: `Maximum of ${MAX_STORES_PER_USER} stores allowed per account.` },
      { status: 400 }
    );
  }

  const basePayload = {
    user_id: user.id,
    platform: parsed.data.platform,
    store_name: parsed.data.store_name,
    store_url: cleanUrl,
    store_handle: parsed.data.store_handle?.trim() || null,
    niche: parsed.data.niche?.trim() || null,
    monthly_target_idr:
      typeof parsed.data.monthly_target_idr === 'number'
        ? parsed.data.monthly_target_idr
        : 100000000,
    status: parsed.data.status,
    notes: parsed.data.notes?.trim() || null,
  };

  const extendedPayload = {
    ...basePayload,
    total_sales: parsed.data.total_sales ?? 0,
    total_revenue_usd: parsed.data.total_revenue_usd ?? 0,
    active_listings: parsed.data.active_listings ?? 0,
    show_on_leaderboard: parsed.data.show_on_leaderboard ?? true,
  };

  let { data, error } = await supabase
    .from('user_stores')
    .insert(extendedPayload)
    .select('*')
    .single();

  if (error && isMissingColumnError(error.code, error.message)) {
    const retry = await supabase
      .from('user_stores')
      .insert(basePayload)
      .select('*')
      .single();
    data = retry.data;
    error = retry.error;
  }

  if (error) {
    return NextResponse.json({ error: 'Unable to save store.' }, { status: 500 });
  }

  return NextResponse.json({ store: data }, { status: 201 });
}
