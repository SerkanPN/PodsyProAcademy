import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { createClient } from '@/lib/supabase/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { checkRateLimit } from '@/lib/security/validation';
import {
  buildEtsyHeaders,
  isEtsyApiConfigured,
  refreshEtsyTokenIfNeeded,
  type RawEtsyConnectionRow,
} from '@/lib/etsy/server';
import { pushToCpanelIngest } from '@/lib/etsy/cpanel-sync.server';
import {
  DESIGN_IMAGE_MAX_LEN,
  DESIGN_UUID_RE,
  sanitizeDesignExternalUrl,
  sanitizeDesignImageUrl,
} from '@/lib/etsy/designs';

const PublishListingSchema = z.object({
  title: z.string().trim().min(3, 'Title must be at least 3 characters').max(140, 'Etsy title max 140 chars'),
  description: z.string().trim().min(20, 'Description must be at least 20 characters').max(15000),
  price: z.number().min(0.2, 'Minimum Etsy price is 0.20').max(50000),
  quantity: z.number().int().min(1).max(999).default(999),
  tags: z
    .array(z.string().trim().min(1).max(20))
    .max(13, 'Etsy allows at most 13 tags')
    .default([]),
  listing_type: z.enum(['download', 'physical']).default('download'),
  who_made: z.enum(['i_did', 'someone_else', 'collective']).default('i_did'),
  when_made: z
    .enum([
      'made_to_order',
      '2020_2026',
      '2010_2019',
      '2007_2009',
      'before_2007',
      '2000_2006',
    ])
    .default('made_to_order'),
  taxonomy_id: z.number().int().positive().default(2078),
  is_supply: z.boolean().default(false),
  mockupImageBase64: z.string().max(DESIGN_IMAGE_MAX_LEN).optional().nullable(),
  designImageBase64: z.string().max(DESIGN_IMAGE_MAX_LEN).optional().nullable(),
  design_id: z.string().regex(DESIGN_UUID_RE).optional().nullable(),
  niche: z.string().trim().max(200).optional().nullable(),
  tool_slug: z.string().trim().max(120).optional().nullable(),
});

function parseBase64Image(dataUrl: string): { buffer: Buffer; mime: 'image/png' | 'image/jpeg' } | null {
  const match = dataUrl.match(/^data:(image\/(?:png|jpeg|jpg));base64,([A-Za-z0-9+/=]+)$/i);
  if (!match) return null;
  const rawMime = match[1].toLowerCase();
  const mime: 'image/png' | 'image/jpeg' = rawMime === 'image/png' ? 'image/png' : 'image/jpeg';
  const buffer = Buffer.from(match[2], 'base64');
  if (buffer.byteLength === 0 || buffer.byteLength > 3_200_000) {
    return null;
  }
  return { buffer, mime };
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

  const rate = checkRateLimit(`etsy:publish:${user.id}`, 15, 60_000);
  if (!rate.allowed) {
    return NextResponse.json(
      { error: 'Too many publish requests. Please wait a minute.' },
      { status: 429, headers: { 'Retry-After': String(rate.retryAfterSeconds) } }
    );
  }

  if (!isEtsyApiConfigured()) {
    return NextResponse.json(
      {
        ok: false,
        code: 'ETSY_API_KEY_MISSING',
        error: 'Etsy publishing is temporarily unavailable.',
      },
      { status: 503 }
    );
  }

  let bodyRaw: unknown;
  try {
    bodyRaw = await request.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON request body' }, { status: 400 });
  }

  const parsed = PublishListingSchema.safeParse(bodyRaw);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || 'Invalid listing payload' },
      { status: 400 }
    );
  }

  const payload = parsed.data;
  const admin = createAdminClient();
  const { data: connRow } = await admin
    .from('etsy_connections')
    .select('*')
    .eq('user_id', user.id)
    .neq('etsy_connection_status', 'DISCONNECTED')
    .order('updated_at', { ascending: false })
    .limit(1)
    .maybeSingle();

  if (!connRow) {
    return NextResponse.json(
      {
        ok: false,
        code: 'NOT_CONNECTED',
        error: 'Connect your Etsy shop first to publish listings automatically.',
      },
      { status: 400 }
    );
  }

  const conn = connRow as RawEtsyConnectionRow;
  const accessToken = await refreshEtsyTokenIfNeeded(conn);
  if (!accessToken) {
    return NextResponse.json(
      {
        ok: false,
        code: 'NEEDS_REAUTH',
        error: 'Etsy authorization expired. Please reconnect your Etsy shop.',
      },
      { status: 401 }
    );
  }

  const headers = buildEtsyHeaders(accessToken);

  // Clean tags strictly inside Etsy constraints (<= 20 chars, <= 13 items, unique)
  const cleanTags: string[] = [];
  const seen = new Set<string>();
  for (const tag of payload.tags) {
    const t = tag.replace(/[^\p{L}\p{N}\s-]/gu, '').trim().slice(0, 20);
    const lower = t.toLowerCase();
    if (t && !seen.has(lower)) {
      seen.add(lower);
      cleanTags.push(t);
    }
    if (cleanTags.length >= 13) break;
  }

  // Resolve default shipping profile if publishing physical/POD item
  let shippingProfileId: number | undefined;
  if (payload.listing_type === 'physical') {
    try {
      const shipRes = await fetch(
        `https://openapi.etsy.com/v3/application/shops/${conn.etsy_shop_id}/shipping-profiles`,
        { headers, cache: 'no-store' }
      );
      if (shipRes.ok) {
        const shipJson = (await shipRes.json()) as {
          results?: Array<{ shipping_profile_id: number }>;
        };
        shippingProfileId = shipJson.results?.[0]?.shipping_profile_id;
      }
    } catch {
      // Proceed without automatic shipping profile
    }
  }

  const etsyBody: Record<string, unknown> = {
    quantity: payload.quantity,
    title: payload.title,
    description: payload.description,
    price: payload.price,
    who_made: payload.who_made,
    when_made: payload.when_made,
    taxonomy_id: payload.taxonomy_id,
    type: payload.listing_type,
    is_supply: payload.is_supply,
    tags: cleanTags,
  };

  if (shippingProfileId) {
    etsyBody.shipping_profile_id = shippingProfileId;
  }

  const createRes = await fetch(
    `https://openapi.etsy.com/v3/application/shops/${conn.etsy_shop_id}/listings`,
    {
      method: 'POST',
      headers: {
        ...headers,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(etsyBody),
    }
  );

  if (createRes.status === 401 || createRes.status === 403) {
    const errText = await createRes.text().catch(() => '');
    const needsScope =
      createRes.status === 403 ||
      errText.toLowerCase().includes('scope') ||
      errText.toLowerCase().includes('listings_w');

    return NextResponse.json(
      {
        ok: false,
        code: needsScope ? 'NEEDS_WRITE_SCOPE' : 'NEEDS_REAUTH',
        error: needsScope
          ? 'Your Etsy connection needs publish permission to create listings. Please reconnect your Etsy shop below.'
          : 'Etsy authorization expired. Please reconnect your shop.',
      },
      { status: createRes.status }
    );
  }

  if (!createRes.ok) {
    const errJson = (await createRes.json().catch(() => ({}))) as { error?: string };
    return NextResponse.json(
      {
        ok: false,
        code: 'ETSY_PUBLISH_FAILED',
        error: errJson.error || `Etsy API returned status ${createRes.status}`,
      },
      { status: 502 }
    );
  }

  const created = (await createRes.json()) as {
    listing_id?: number;
    url?: string;
    state?: string;
  };

  const listingId = Number(created.listing_id || 0);
  const listingUrl =
    created.url || `https://www.etsy.com/your/shops/me/listing-editor/edit/${listingId}`;

  // Attach optional mockup image if valid base64 payload was passed
  let imageUploaded = false;
  if (listingId > 0 && payload.mockupImageBase64) {
    const parsedImg = parseBase64Image(payload.mockupImageBase64);
    if (parsedImg) {
      try {
        const form = new FormData();
        const blob = new Blob([new Uint8Array(parsedImg.buffer)], { type: parsedImg.mime });
        form.append(
          'image',
          blob,
          parsedImg.mime === 'image/png' ? 'podsy-mockup.png' : 'podsy-mockup.jpg'
        );
        form.append('rank', '1');

        const imgRes = await fetch(
          `https://openapi.etsy.com/v3/application/shops/${conn.etsy_shop_id}/listings/${listingId}/images`,
          {
            method: 'POST',
            headers: {
              'x-api-key': headers['x-api-key'],
              Authorization: headers.Authorization,
            },
            body: form,
          }
        );
        imageUploaded = imgRes.ok;
      } catch {
        // Keep listing created even if image upload fails transiently
      }
    }
  }

  const managerUrl = `https://www.etsy.com/your/shops/${encodeURIComponent(
    conn.shop_name
  )}/listing-editor/edit/${listingId}`;

  // Non-blocking persistent archive into user_designs (+ optional cPanel offload)
  let savedDesignId: string | null = payload.design_id || null;
  try {
    const safeMockup = payload.mockupImageBase64
      ? sanitizeDesignImageUrl(payload.mockupImageBase64)
      : null;
    const safeDesign = payload.designImageBase64
      ? sanitizeDesignImageUrl(payload.designImageBase64)
      : null;
    const safeUrl = sanitizeDesignExternalUrl(listingUrl);

    if (payload.design_id) {
      const { data: existing } = await admin
        .from('user_designs')
        .select('id, revision_count, status')
        .eq('id', payload.design_id)
        .eq('user_id', user.id)
        .maybeSingle();

      if (existing) {
        const updateData: Record<string, unknown> = {
          title: payload.title,
          niche: payload.niche?.trim() || null,
          tool_slug: payload.tool_slug?.trim() || null,
          source: 'publish',
          listing_type: payload.listing_type,
          description: payload.description,
          tags: cleanTags,
          price_usd: payload.price,
          quantity: payload.quantity,
          etsy_listing_id: listingId > 0 ? listingId : null,
          etsy_listing_url: safeUrl,
          revision_count: Number(existing.revision_count || 1) + 1,
        };
        if (existing.status !== 'flagged') updateData.status = 'published';
        if (safeMockup) updateData.mockup_image_url = safeMockup;
        if (safeDesign) updateData.design_image_url = safeDesign;

        const { data: updated } = await admin
          .from('user_designs')
          .update(updateData)
          .eq('id', existing.id)
          .eq('user_id', user.id)
          .select('*')
          .maybeSingle();

        if (updated) {
          savedDesignId = String(updated.id);
          void pushToCpanelIngest('user_design', updated);
        }
      } else {
        savedDesignId = null;
      }
    }

    if (!savedDesignId) {
      const { data: inserted } = await admin
        .from('user_designs')
        .insert({
          user_id: user.id,
          title: payload.title,
          niche: payload.niche?.trim() || null,
          tool_slug: payload.tool_slug?.trim() || null,
          source: 'publish',
          status: 'published',
          listing_type: payload.listing_type,
          description: payload.description,
          tags: cleanTags,
          price_usd: payload.price,
          quantity: payload.quantity,
          design_image_url: safeDesign,
          mockup_image_url: safeMockup,
          etsy_listing_id: listingId > 0 ? listingId : null,
          etsy_listing_url: safeUrl,
          revision_count: 1,
        })
        .select('*')
        .maybeSingle();

      if (inserted) {
        savedDesignId = String(inserted.id);
        void pushToCpanelIngest('user_design', inserted);
      }
    }
  } catch {
    // Do not block Etsy draft response if archive migration is not yet applied
  }

  return NextResponse.json({
    ok: true,
    listing_id: listingId,
    url: listingUrl,
    manager_url: managerUrl,
    etsy_edit_url: managerUrl,
    saved_design_id: savedDesignId,
    state: created.state || 'draft',
    imageUploaded,
  });
}
