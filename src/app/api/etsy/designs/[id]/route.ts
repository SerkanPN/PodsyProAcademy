import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { createClient } from '@/lib/supabase/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { isMissingTableError } from '@/lib/etsy/server';
import { pushToCpanelIngest } from '@/lib/etsy/cpanel-sync.server';
import {
  DESIGN_IMAGE_MAX_LEN,
  DESIGN_UUID_RE,
  sanitizeDesignExternalUrl,
  sanitizeDesignImageUrl,
} from '@/lib/etsy/designs';

const UpdateDesignSchema = z.object({
  title: z.string().trim().max(240).optional(),
  niche: z.string().trim().max(200).optional().nullable(),
  tool_slug: z.string().trim().max(120).optional().nullable(),
  source: z.enum(['studio', 'mockup', 'ai', 'publish', 'manual']).optional(),
  status: z.enum(['draft', 'published', 'archived']).optional(),
  listing_type: z.enum(['download', 'physical']).optional(),
  description: z.string().max(15_000).optional(),
  tags: z.array(z.string().trim().min(1).max(40)).max(20).optional(),
  price_usd: z.number().min(0).max(50_000).optional(),
  quantity: z.number().int().min(0).max(9999).optional(),
  design_image_url: z.string().max(DESIGN_IMAGE_MAX_LEN).optional().nullable(),
  mockup_image_url: z.string().max(DESIGN_IMAGE_MAX_LEN).optional().nullable(),
  design_state_json: z.record(z.string(), z.unknown()).optional(),
  ai_prompt: z.string().max(4000).optional().nullable(),
  ai_result_json: z.record(z.string(), z.unknown()).optional(),
  etsy_listing_id: z.number().int().positive().optional().nullable(),
  etsy_listing_url: z.string().max(512).optional().nullable(),
});

interface RouteContext {
  params: Promise<{ id: string }>;
}

export async function GET(_request: NextRequest, context: RouteContext) {
  const { id } = await context.params;
  if (!DESIGN_UUID_RE.test(id)) {
    return NextResponse.json({ error: 'Invalid design ID' }, { status: 400 });
  }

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
    .from('user_designs')
    .select('*')
    .eq('id', id)
    .eq('user_id', user.id)
    .maybeSingle();

  if (error) {
    if (isMissingTableError(error.code, error.message)) {
      return NextResponse.json({ error: 'Design archive not initialized' }, { status: 503 });
    }
    return NextResponse.json({ error: 'Could not load design' }, { status: 500 });
  }

  if (!data) {
    return NextResponse.json({ error: 'Design not found' }, { status: 404 });
  }

  return NextResponse.json({ ok: true, design: data });
}

export async function PATCH(request: NextRequest, context: RouteContext) {
  const { id } = await context.params;
  if (!DESIGN_UUID_RE.test(id)) {
    return NextResponse.json({ error: 'Invalid design ID' }, { status: 400 });
  }

  const supabase = await createClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
  }

  let bodyRaw: unknown;
  try {
    bodyRaw = await request.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON request body' }, { status: 400 });
  }

  const parsed = UpdateDesignSchema.safeParse(bodyRaw);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || 'Invalid update payload' },
      { status: 400 }
    );
  }

  const admin = createAdminClient();
  const { data: existing, error: fetchErr } = await admin
    .from('user_designs')
    .select('id, user_id, revision_count, status')
    .eq('id', id)
    .eq('user_id', user.id)
    .maybeSingle();

  if (fetchErr) {
    if (isMissingTableError(fetchErr.code, fetchErr.message)) {
      return NextResponse.json({ error: 'Design archive not initialized' }, { status: 503 });
    }
    return NextResponse.json({ error: 'Could not load design' }, { status: 500 });
  }

  if (!existing) {
    return NextResponse.json({ error: 'Design not found' }, { status: 404 });
  }

  const data = parsed.data;
  const updatePayload: Record<string, unknown> = {
    revision_count: Number(existing.revision_count || 1) + 1,
  };

  if (data.title !== undefined) updatePayload.title = data.title || 'Adsız Tasarım';
  if (data.niche !== undefined) updatePayload.niche = data.niche?.trim() || null;
  if (data.tool_slug !== undefined) updatePayload.tool_slug = data.tool_slug?.trim() || null;
  if (data.source !== undefined) updatePayload.source = data.source;
  // Members cannot unflag a design that an admin flagged for moderation
  if (data.status !== undefined && existing.status !== 'flagged') {
    updatePayload.status = data.status;
  }
  if (data.listing_type !== undefined) updatePayload.listing_type = data.listing_type;
  if (data.description !== undefined) updatePayload.description = data.description;
  if (data.tags !== undefined) {
    updatePayload.tags = Array.from(
      new Set(data.tags.map((t) => t.trim().slice(0, 40)).filter(Boolean))
    ).slice(0, 20);
  }
  if (data.price_usd !== undefined) updatePayload.price_usd = data.price_usd;
  if (data.quantity !== undefined) updatePayload.quantity = data.quantity;
  if (data.design_state_json !== undefined) {
    updatePayload.design_state_json = data.design_state_json;
  }
  if (data.ai_prompt !== undefined) updatePayload.ai_prompt = data.ai_prompt?.trim() || null;
  if (data.ai_result_json !== undefined) updatePayload.ai_result_json = data.ai_result_json;
  if (data.etsy_listing_id !== undefined) updatePayload.etsy_listing_id = data.etsy_listing_id;
  if (data.etsy_listing_url !== undefined) {
    updatePayload.etsy_listing_url = data.etsy_listing_url
      ? sanitizeDesignExternalUrl(data.etsy_listing_url)
      : null;
  }

  if (data.design_image_url !== undefined) {
    if (data.design_image_url === null || data.design_image_url === '') {
      updatePayload.design_image_url = null;
    } else {
      const clean = sanitizeDesignImageUrl(data.design_image_url);
      if (!clean) {
        return NextResponse.json(
          { error: 'Unsupported or oversized design image.' },
          { status: 400 }
        );
      }
      updatePayload.design_image_url = clean;
    }
  }

  if (data.mockup_image_url !== undefined) {
    if (data.mockup_image_url === null || data.mockup_image_url === '') {
      updatePayload.mockup_image_url = null;
    } else {
      const clean = sanitizeDesignImageUrl(data.mockup_image_url);
      if (!clean) {
        return NextResponse.json(
          { error: 'Unsupported or oversized mockup image.' },
          { status: 400 }
        );
      }
      updatePayload.mockup_image_url = clean;
    }
  }

  const { data: updated, error: updateErr } = await admin
    .from('user_designs')
    .update(updatePayload)
    .eq('id', id)
    .eq('user_id', user.id)
    .select('*')
    .single();

  if (updateErr) {
    return NextResponse.json({ error: 'Could not update design' }, { status: 500 });
  }

  void pushToCpanelIngest('user_design', updated);

  return NextResponse.json({ ok: true, design: updated });
}

export async function DELETE(_request: NextRequest, context: RouteContext) {
  const { id } = await context.params;
  if (!DESIGN_UUID_RE.test(id)) {
    return NextResponse.json({ error: 'Invalid design ID' }, { status: 400 });
  }

  const supabase = await createClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
  }

  const admin = createAdminClient();
  const { error } = await admin
    .from('user_designs')
    .delete()
    .eq('id', id)
    .eq('user_id', user.id);

  if (error) {
    if (isMissingTableError(error.code, error.message)) {
      return NextResponse.json({ error: 'Design archive not initialized' }, { status: 503 });
    }
    return NextResponse.json({ error: 'Could not delete design' }, { status: 500 });
  }

  return NextResponse.json({ ok: true });
}
