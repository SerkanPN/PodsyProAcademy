import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { ALLOWED_POSTER_HOSTS, normalizePosterUrl } from '@/lib/tools/imdb.server';

export async function GET(req: NextRequest) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const rawUrl = req.nextUrl.searchParams.get('url') || '';
  if (!rawUrl) {
    return NextResponse.json({ error: 'Missing url' }, { status: 400 });
  }

  let parsed: URL;
  try {
    parsed = new URL(rawUrl);
  } catch {
    return NextResponse.json({ error: 'Invalid URL' }, { status: 400 });
  }

  if (parsed.protocol !== 'https:' || !ALLOWED_POSTER_HOSTS.has(parsed.hostname)) {
    return NextResponse.json({ error: 'Host not allowed' }, { status: 403 });
  }

  const normalized = normalizePosterUrl(parsed.toString());

  try {
    let upstream = await fetch(normalized, {
      headers: { 'User-Agent': 'Mozilla/5.0 (compatible; PodsyProTopMoviesPoster/1.0)' },
      next: { revalidate: 86400 },
    });
    if (!upstream.ok && normalized !== parsed.toString()) {
      upstream = await fetch(parsed.toString(), {
        headers: { 'User-Agent': 'Mozilla/5.0 (compatible; PodsyProTopMoviesPoster/1.0)' },
        next: { revalidate: 86400 },
      });
    }
    if (!upstream.ok) {
      return new NextResponse('Poster unavailable', { status: upstream.status });
    }
    const contentType = upstream.headers.get('content-type') || 'image/jpeg';
    if (!contentType.startsWith('image/')) {
      return new NextResponse('Unsupported content type', { status: 415 });
    }
    const buffer = await upstream.arrayBuffer();
    return new NextResponse(buffer, {
      status: 200,
      headers: {
        'Content-Type': contentType,
        'Cache-Control': 'public, max-age=86400',
      },
    });
  } catch {
    return new NextResponse('Failed to fetch poster', { status: 502 });
  }
}
