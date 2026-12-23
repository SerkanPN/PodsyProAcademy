import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { checkRateLimit } from '@/lib/security/validation';
import { loadLeaderboard, type LeaderboardSortKey } from '@/lib/leaderboard/server';
import type { StorePlatform } from '@/lib/types';

const VALID_SORTS = new Set<LeaderboardSortKey>(['revenue', 'sales', 'listings', 'days']);
const VALID_PLATFORMS = new Set<StorePlatform | 'all'>([
  'all',
  'etsy',
  'shopify',
  'amazon',
  'shopee',
  'tiktok_shop',
  'other',
]);

export async function GET(request: Request) {
  const supabase = await createClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
  }

  const rate = checkRateLimit(`leaderboard:${user.id}`, 40, 60_000);
  if (!rate.allowed) {
    return NextResponse.json(
      { error: 'Too many requests. Please wait a moment.' },
      { status: 429, headers: { 'Retry-After': String(rate.retryAfterSeconds) } }
    );
  }

  const url = new URL(request.url);
  const sortParam = (url.searchParams.get('sort') || 'revenue') as LeaderboardSortKey;
  const platformParam = (url.searchParams.get('platform') || 'all') as StorePlatform | 'all';

  const sort: LeaderboardSortKey = VALID_SORTS.has(sortParam) ? sortParam : 'revenue';
  const platform: StorePlatform | 'all' = VALID_PLATFORMS.has(platformParam)
    ? platformParam
    : 'all';

  const payload = await loadLeaderboard({
    viewerUserId: user.id,
    sort,
    platform,
  });

  return NextResponse.json(payload);
}
