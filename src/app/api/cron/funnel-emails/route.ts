import crypto from 'node:crypto';
import { NextRequest, NextResponse } from 'next/server';
import { runFunnelAutomationTick } from '@/lib/funnel/automation.server';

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

  try {
    const summary = await runFunnelAutomationTick();
    return NextResponse.json(summary);
  } catch (err) {
    const detail = err instanceof Error ? err.message : 'Unexpected automation error';
    console.error('[cron/funnel-emails] error:', detail);
    return NextResponse.json({ ok: false, error: detail }, { status: 500 });
  }
}

export async function GET(req: NextRequest) {
  return handleCron(req);
}

export async function POST(req: NextRequest) {
  return handleCron(req);
}
