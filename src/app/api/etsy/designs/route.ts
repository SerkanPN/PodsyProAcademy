import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { createClient } from '@/lib/supabase/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { checkRateLimit } from '@/lib/security/validation';
import { isMissingTableError } from '@/lib/etsy/server';
import { pushToCpanelIngest } from '@/lib/etsy/cpanel-sync.server';
import {
  cleanSearchTerm,
  DESIGN_IMAGE_MAX_LEN,
  sanitizeDesignExternalUrl,
  sanitizeDesignImageUrl,
} from '@/lib/etsy/designs';

const CreateDesignSchema = z.object({
  title: z.string().trim().max(240).default(''),
  niche: z.string().trim().max(200).optional().nullable(),
  tool_slug: z.string().trim().max(120).optional().nullable(),
  source: z.enum(['studio', 'mockup', 'ai', 'publish', 'manual']).default('studio'),
  status: z.enum(['draft', 'published', 'archived']).default('draft'),
  listing_type: z.enum(['download', 'physical']).default('download'),
  description: z.string().max(15_000).default(''),
  tags: z.array(z.string().trim().min(1).max(40)).max(20).default([]),
  price_usd: z.number().min(0).max(50_000).default(0),
  quantity: z.number().int().min(0).max(9999).default(999),
  design_image_url: z.string().max(DESIGN_IMAGE_MAX_LEN).optional().nullable(),
  mockup_image_url: z.string().max(DESIGN_IMAGE_MAX_LEN).optional().nullable(),
  design_state_json: z.record(z.string(), z.unknown()).optional(),
  ai_prompt: z.string().max(4000).optional().nullable(),
  ai_result_json: z.record(z.string(), z.unknown()).optional(),
  etsy_listing_id: z.number().int().positive().optional().nullable(),
  etsy_listing_url: z.string().max(512).optional().nullable(),
});

export async function GET(request: NextRequest) {
  const supabase = await createClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
  }

  const url = new URL(request.url);
  const q = cleanSearchTerm(url.searchParams.get('q') || '');
  const status = (url.searchParams.get('status') || 'all').trim();
  const toolSlug = (url.searchParams.get('tool_slug') || '').trim().slice(0, 120);
  const limitRaw = Number(url.searchParams.get('limit') || 60);
  const limit = Number.isFinite(limitRaw) ? Math.min(Math.max(Math.round(limitRaw), 1), 100) : 60;

  const admin = createAdminClient();
  let query = admin
    .from('user_designs')
    .select(
      'id, user_id, title, niche, tool_slug, source, status, listing_type, description, tags, price_usd, quantity, design_image_url, mockup_image_url, design_state_json, ai_prompt, ai_result_json, etsy_listing_id, etsy_listing_url, admin_note, revision_count, created_at, updated_at'
    )
    .eq('user_id', user.id)
    .order('updated_at', { ascending: false })
    .limit(limit);

  if (status && status !== 'all' && ['draft', 'published', 'flagged', 'archived'].includes(status)) {
    query = query.eq('status', status);
  }
  if (toolSlug) {
    query = query.eq('tool_slug', toolSlug);
  }
  if (q) {
    query = query.or(`title.ilike.%${q}%,niche.ilike.%${q}%,description.ilike.%${q}%`);
  }

  const { data, error } = await query;
  if (error) {
    if (isMissingTableError(error.code, error.message)) {
      return NextResponse.json({ ok: true, ready: false, designs: [] });
    }
    return NextResponse.json({ error: 'Could not load saved designs' }, { status: 500 });
  }

  return NextResponse.json({ ok: true, ready: true, designs: data || [] });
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

  const rate = checkRateLimit(`etsy:designs:create:${user.id}`, 40, 60_000);
  if (!rate.allowed) {
    return NextResponse.json(
      { error: 'Too many save requests. Please wait a moment.' },
      { status: 429, headers: { 'Retry-After': String(rate.retryAfterSeconds) } }
    );
  }

  let bodyRaw: unknown;
  try {
    bodyRaw = await request.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON request body' }, { status: 400 });
  }

  const parsed = CreateDesignSchema.safeParse(bodyRaw);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || 'Invalid design payload' },
      { status: 400 }
    );
  }

  const data = parsed.data;
  const designImg = data.design_image_url ? sanitizeDesignImageUrl(data.design_image_url) : null;
  const mockupImg = data.mockup_image_url ? sanitizeDesignImageUrl(data.mockup_image_url) : null;

  if (data.design_image_url && !designImg) {
    return NextResponse.json(
      { error: 'Unsupported or oversized design image (PNG/JPEG/WEBP or HTTPS URL, max ~3 MB).' },
      { status: 400 }
    );
  }
  if (data.mockup_image_url && !mockupImg) {
    return NextResponse.json(
      { error: 'Unsupported or oversized mockup image (PNG/JPEG/WEBP or HTTPS URL, max ~3 MB).' },
      { status: 400 }
    );
  }

  const cleanTags = Array.from(
    new Set(data.tags.map((t) => t.trim().slice(0, 40)).filter(Boolean))
  ).slice(0, 20);

  const safeListingUrl = data.etsy_listing_url
    ? sanitizeDesignExternalUrl(data.etsy_listing_url)
    : null;

  const title = data.title.trim() || data.niche?.trim() || 'Adsız Tasarım';

  const admin = createAdminClient();
  const { data: inserted, error } = await admin
    .from('user_designs')
    .insert({
      user_id: user.id,
      title,
      niche: data.niche?.trim() || null,
      tool_slug: data.tool_slug?.trim() || null,
      source: data.source,
      status: data.status,
      listing_type: data.listing_type,
      description: data.description,
      tags: cleanTags,
      price_usd: data.price_usd,
      quantity: data.quantity,
      design_image_url: designImg,
      mockup_image_url: mockupImg,
      design_state_json: data.design_state_json || {},
      ai_prompt: data.ai_prompt?.trim() || null,
      ai_result_json: data.ai_result_json || {},
      etsy_listing_id: data.etsy_listing_id ?? null,
      etsy_listing_url: safeListingUrl,
      revision_count: 1,
    })
    .select('*')
    .single();

  if (error) {
    if (isMissingTableError(error.code, error.message)) {
      return NextResponse.json(
        {
          ok: false,
          ready: false,
          error: 'Design archive table is not initialized yet. Run migration 0020_user_designs_archive.sql.',
        },
        { status: 503 }
      );
    }
    return NextResponse.json({ error: 'Could not save design' }, { status: 500 });
  }

  void pushToCpanelIngest('user_design', inserted);

  return NextResponse.json({ ok: true, ready: true, design: inserted }, { status: 201 });
}
