import crypto from 'node:crypto';
import { NextRequest, NextResponse } from 'next/server';
import { generateSeoBlogPostWithGemini } from '@/lib/ai/seo-blog-agent.server';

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

  const force = req.nextUrl.searchParams.get('force') === '1';

  const result = await generateSeoBlogPostWithGemini({
    publishImmediately: true,
    skipIfAlreadyPublishedToday: !force,
  });

  if (!result.ok) {
    console.error('[cron/daily-seo-blog] generation failed:', result.error);
    return NextResponse.json(
      { ok: false, error: result.error || 'Daily SEO blog generation failed.' },
      { status: 500 }
    );
  }

  return NextResponse.json({
    ok: true,
    skipped: Boolean(result.skipped),
    reason: result.reason,
    slug: result.post?.slug,
    category: result.post?.category,
    keywords: result.keywords,
    sourcesCount: result.sources?.length ?? 0,
  });
}

export async function GET(req: NextRequest) {
  return handleCron(req);
}

export async function POST(req: NextRequest) {
  return handleCron(req);
}
