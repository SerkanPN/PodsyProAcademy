import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import {
  type ImdbMovieResult,
  lookupMovieOnImdb,
  runInBatches,
} from '@/lib/tools/imdb.server';

export async function POST(req: NextRequest) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const body = (await req.json()) as {
      items?: { id: string; title: string; year?: string }[];
      customTokens?: string[];
    };

    if (Array.isArray(body?.customTokens) && body.customTokens.length > 0) {
      const tokens = body.customTokens
        .filter((t): t is string => typeof t === 'string')
        .map((t) => t.slice(0, 120))
        .slice(0, 100);
      const fetched = await runInBatches(tokens, 12, async (token) => {
        const ttMatch = token.match(/tt\d{5,10}/i);
        return lookupMovieOnImdb(ttMatch ? ttMatch[0] : token);
      });
      return NextResponse.json({
        items: fetched.filter((m): m is ImdbMovieResult => m !== null),
      });
    }

    const items = Array.isArray(body?.items)
      ? body.items
          .filter(
            (i): i is { id: string; title: string; year?: string } =>
              Boolean(i && typeof i.id === 'string' && typeof i.title === 'string')
          )
          .slice(0, 120)
      : [];

    if (items.length === 0) {
      return NextResponse.json(
        { error: 'Provide items array or customTokens' },
        { status: 400 }
      );
    }

    const synced = await runInBatches(items, 15, async (item) => {
      const hit = await lookupMovieOnImdb(
        item.title.slice(0, 160),
        typeof item.year === 'string' ? item.year.slice(0, 10) : undefined
      );
      return { slotId: item.id, imdb: hit };
    });

    return NextResponse.json({ synced });
  } catch {
    return NextResponse.json({ error: 'Invalid request body' }, { status: 400 });
  }
}
