import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { queryImdbSuggestion } from '@/lib/tools/imdb.server';

export async function GET(req: NextRequest) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const q = (req.nextUrl.searchParams.get('q') || '').slice(0, 120);
  if (!q.trim()) {
    return NextResponse.json({ error: 'Missing query parameter q' }, { status: 400 });
  }

  try {
    const results = await queryImdbSuggestion(q);
    return NextResponse.json({ results });
  } catch {
    return NextResponse.json(
      { error: 'Failed to reach IMDb suggestion service' },
      { status: 502 }
    );
  }
}
