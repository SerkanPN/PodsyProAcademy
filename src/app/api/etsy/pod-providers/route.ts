import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { createClient } from '@/lib/supabase/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { checkRateLimit } from '@/lib/security/validation';
import { isMissingTableError } from '@/lib/etsy/server';

const UpsertProviderSchema = z.object({
  provider: z.enum(['printify', 'printful', 'gelato', 'custom']),
  api_key: z.string().trim().min(6, 'API key is too short').max(512),
  shop_label: z.string().trim().max(120).optional().nullable(),
});

const PatchProviderSchema = z.object({
  id: z.string().uuid(),
  is_active: z.boolean(),
});

function maskSecret(raw: string): string {
  const trimmed = raw.trim();
  if (trimmed.length <= 8) return '***' + trimmed.slice(-2);
  return `${trimmed.slice(0, 4)}***${trimmed.slice(-4)}`;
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

  const rate = checkRateLimit(`etsy:pod:${user.id}`, 15, 60_000);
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

  const parsed = UpsertProviderSchema.safeParse(raw);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || 'Invalid provider payload' },
      { status: 400 }
    );
  }

  const masked = maskSecret(parsed.data.api_key);
  const nowIso = new Date().toISOString();
  const admin = createAdminClient();

  const { data, error } = await admin
    .from('etsy_pod_providers')
    .upsert(
      {
        user_id: user.id,
        provider: parsed.data.provider,
        api_key: parsed.data.api_key,
        api_key_masked: masked,
        shop_label: parsed.data.shop_label || null,
        is_active: true,
        updated_at: nowIso,
      },
      { onConflict: 'user_id,provider' }
    )
    .select('id, provider, api_key_masked, shop_label, is_active, connected_at')
    .single();

  if (error) {
    if (isMissingTableError(error.code, error.message)) {
      return NextResponse.json(
        { error: 'POD provider settings are temporarily unavailable. Please try again later.' },
        { status: 503 }
      );
    }
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ ok: true, provider: data });
}

export async function PATCH(request: NextRequest) {
  const supabase = await createClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
  }

  let raw: unknown;
  try {
    raw = await request.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body' }, { status: 400 });
  }

  const parsed = PatchProviderSchema.safeParse(raw);
  if (!parsed.success) {
    return NextResponse.json({ error: 'Invalid payload' }, { status: 400 });
  }

  const admin = createAdminClient();
  const { data, error } = await admin
    .from('etsy_pod_providers')
    .update({ is_active: parsed.data.is_active, updated_at: new Date().toISOString() })
    .eq('id', parsed.data.id)
    .eq('user_id', user.id)
    .select('id, provider, api_key_masked, shop_label, is_active, connected_at')
    .maybeSingle();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ ok: true, provider: data });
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
  if (!id) {
    return NextResponse.json({ error: 'Provider id is required' }, { status: 400 });
  }

  const admin = createAdminClient();
  const { error } = await admin
    .from('etsy_pod_providers')
    .delete()
    .eq('id', id)
    .eq('user_id', user.id);

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ ok: true });
}
