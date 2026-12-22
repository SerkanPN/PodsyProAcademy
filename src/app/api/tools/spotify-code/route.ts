import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';

const VALID_SPOTIFY_URI = /^spotify:(track|album|playlist|artist|episode):[A-Za-z0-9]{10,40}$/;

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
    const uri = (searchParams.get('uri') || '').trim();
    if (!VALID_SPOTIFY_URI.test(uri)) {
      return NextResponse.json({ error: 'Invalid Spotify URI' }, { status: 400 });
    }

    const scannableUrl = `https://scannables.scdn.co/uri/plain/svg/ffffff/black/640/${encodeURIComponent(uri)}`;
    const res = await fetch(scannableUrl, { next: { revalidate: 86400 } });
    if (!res.ok) {
      return NextResponse.json(
        { error: 'Spotify code service unavailable' },
        { status: 502 }
      );
    }

    const svgText = await res.text();
    return new NextResponse(svgText, {
      status: 200,
      headers: {
        'Content-Type': 'image/svg+xml; charset=utf-8',
        'Cache-Control': 'public, max-age=86400',
      },
    });
  } catch {
    return NextResponse.json(
      { error: 'Failed to fetch Spotify scannable code' },
      { status: 500 }
    );
  }
}
