import crypto from 'node:crypto';
import { NextRequest, NextResponse } from 'next/server';
import { isEtsyApiConfigured } from '@/lib/etsy/server';
import { runAutomatedIntelBatch } from '@/lib/etsy/intel-automation.server';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const maxDuration = 60;

function isAuthorizedCron(req: NextRequest): { ok: boolean; misconfigured?: boolean } {
  const cronSecret = (process.env.CRON_SECRET || '').trim();
  if (!cronSecret) {
    return { ok: false, misconfigured: true };
  }

  const authHeader = req.headers.get('authorization') || '';
  const expected = `Bearer ${cronSecret}`;

  const givenDigest = crypto.createHash('sha256').update(authHeader).digest();
  const expectedDigest = crypto.createHash('sha256').update(expected).digest();

  return { ok: crypto.timingSafeEqual(givenDigest, expectedDigest) };
}

async function handleCron(req: NextRequest) {
  const auth = isAuthorizedCron(req);
  if (auth.misconfigured) {
    return NextResponse.json(
      { ok: false, error: 'CRON_SECRET environment variable is not configured.' },
      { status: 503 }
    );
  }
  if (!auth.ok) {
    return NextResponse.json({ ok: false, error: 'Unauthorized' }, { status: 401 });
  }

  if (!isEtsyApiConfigured()) {
    return NextResponse.json(
      { ok: false, error: 'ETSY_API_KEY is not configured.' },
      { status: 503 }
    );
  }

  const force = req.nextUrl.searchParams.get('force') === '1';
  const maxKeywords = Number(req.nextUrl.searchParams.get('max_keywords') || 10);
  const maxShops = Number(req.nextUrl.searchParams.get('max_shops') || 10);
  const maxListingBatches = Number(req.nextUrl.searchParams.get('max_listing_batches') || 5);

  const result = await runAutomatedIntelBatch({
    triggerType: 'cron',
    maxKeywords: Number.isFinite(maxKeywords) ? maxKeywords : 10,
    maxShops: Number.isFinite(maxShops) ? maxShops : 10,
    maxListingBatches: Number.isFinite(maxListingBatches) ? maxListingBatches : 5,
    timeBudgetMs: 48_000,
    force,
  });

  return NextResponse.json(result, { status: result.ok ? 200 : 500 });
}

export async function GET(req: NextRequest) {
  return handleCron(req);
}

export async function POST(req: NextRequest) {
  return handleCron(req);
}
