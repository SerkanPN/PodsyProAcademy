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
  mockupImageBase64: z.string().max(4_500_000).optional().nullable(),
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
        error: 'ETSY_API_KEY is not configured on the server.',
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
          ? 'Your Etsy connection needs write permission (listings_w) to create listings. Click Re-authorize Etsy below.'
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

  return NextResponse.json({
    ok: true,
    listing_id: listingId,
    url: listingUrl,
    manager_url: `https://www.etsy.com/your/shops/${encodeURIComponent(
      conn.shop_name
    )}/listing-editor/edit/${listingId}`,
    state: created.state || 'draft',
    imageUploaded,
  });
}
