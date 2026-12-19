import { NextResponse } from 'next/server';
import { getFoundingSeatStats } from '@/lib/seats';

export const dynamic = 'force-dynamic';

export async function GET() {
  const stats = await getFoundingSeatStats();
  return NextResponse.json(stats, {
    headers: {
      'Cache-Control': 'no-store, max-age=0',
    },
  });
}
