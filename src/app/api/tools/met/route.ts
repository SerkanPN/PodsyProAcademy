import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';

const MET_API_BASE = 'https://collectionapi.metmuseum.org/public/collection/v1';

const MET_COLUMNS = [
  'Title',
  'Artist Display Name',
  'Object Date',
  'Department',
  'Medium',
  'Culture',
  'Classification',
  'Country',
  'Credit Line',
  'Repository',
  'Dimensions',
];

function isAllowedMetImageUrl(rawUrl: string): boolean {
  try {
    const parsed = new URL(rawUrl);
    if (parsed.protocol !== 'https:') return false;
    const host = parsed.hostname.toLowerCase();
    return host === 'images.metmuseum.org' || host.endsWith('.metmuseum.org');
  } catch {
    return false;
  }
}

export async function GET(req: NextRequest) {
  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { searchParams } = new URL(req.url);
    const action = searchParams.get('action') || 'columns';

    if (action === 'columns') {
      return NextResponse.json({
        columns: MET_COLUMNS,
        total: 480000,
      });
    }

    if (action === 'image') {
      const targetUrl = searchParams.get('url') || '';
      if (!isAllowedMetImageUrl(targetUrl)) {
        return NextResponse.json({ error: 'Invalid image host' }, { status: 400 });
      }
      const upstream = await fetch(targetUrl, { next: { revalidate: 86400 } });
      if (!upstream.ok) {
        return NextResponse.json({ error: 'Image unavailable' }, { status: 502 });
      }
      const contentType = upstream.headers.get('content-type') || 'image/jpeg';
      const bytes = await upstream.arrayBuffer();
      return new NextResponse(bytes, {
        status: 200,
        headers: {
          'Content-Type': contentType,
          'Cache-Control': 'public, max-age=86400',
        },
      });
    }

    if (action === 'search') {
      const filtersRaw = searchParams.get('filters') || '{}';
      const hasImage = searchParams.get('hasImage') !== '0';
      const limit = Math.min(24, Math.max(1, Number(searchParams.get('limit') || '18')));
      const offset = Math.max(0, Number(searchParams.get('offset') || '0'));

      let parsedFilters: Record<string, string> = {};
      try {
        parsedFilters = JSON.parse(filtersRaw);
      } catch {
        parsedFilters = {};
      }

      const terms = Object.values(parsedFilters)
        .map((v) => String(v || '').trim())
        .filter(Boolean);
      const query = terms.length > 0 ? terms.join(' ') : 'painting';

      const metSearchUrl = new URL(`${MET_API_BASE}/search`);
      metSearchUrl.searchParams.set('q', query);
      if (hasImage) {
        metSearchUrl.searchParams.set('hasImages', 'true');
      }

      const searchRes = await fetch(metSearchUrl.toString(), {
        next: { revalidate: 3600 },
      });
      if (!searchRes.ok) {
        return NextResponse.json({ error: 'MET API search failed' }, { status: 502 });
      }

      const searchJson = (await searchRes.json()) as {
        total?: number;
        objectIDs?: number[] | null;
      };

      const objectIDs = Array.isArray(searchJson.objectIDs)
        ? searchJson.objectIDs
        : [];
      const slice = objectIDs.slice(offset, offset + limit);

      const details = await Promise.allSettled(
        slice.map(async (id) => {
          const objRes = await fetch(`${MET_API_BASE}/objects/${id}`, {
            next: { revalidate: 86400 },
          });
          if (!objRes.ok) return null;
          return objRes.json();
        })
      );

      const results = details
        .map((r) => (r.status === 'fulfilled' ? r.value : null))
        .filter((obj): obj is Record<string, unknown> => Boolean(obj && obj.objectID))
        .filter((obj) => {
          if (!hasImage) return true;
          return Boolean(obj.primaryImageSmall || obj.primaryImage);
        })
        .map((obj) => {
          const rawImage = String(obj.primaryImageSmall || obj.primaryImage || '');
          const proxiedImage = rawImage
            ? `/api/tools/met?action=image&url=${encodeURIComponent(rawImage)}`
            : '';
          return {
            'Object ID': String(obj.objectID || ''),
            Title: String(obj.title || 'Untitled'),
            'Artist Display Name': String(obj.artistDisplayName || 'Unknown Artist'),
            'Object Date': String(obj.objectDate || ''),
            Department: String(obj.department || ''),
            Medium: String(obj.medium || ''),
            Culture: String(obj.culture || ''),
            Classification: String(obj.classification || ''),
            Country: String(obj.country || ''),
            'Credit Line': String(obj.creditLine || ''),
            Repository: String(obj.repository || 'Metropolitan Museum of Art, New York'),
            Dimensions: String(obj.dimensions || ''),
            'Image URL': proxiedImage,
            'Link Resource': proxiedImage,
          };
        });

      return NextResponse.json({
        results,
        total: Number(searchJson.total || results.length),
      });
    }

    return NextResponse.json({ error: 'Unsupported action' }, { status: 400 });
  } catch {
    return NextResponse.json(
      { error: 'Failed to process MET request' },
      { status: 500 }
    );
  }
}
