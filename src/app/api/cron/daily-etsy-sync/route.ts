import crypto from 'node:crypto';
import { NextRequest, NextResponse } from 'next/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { isEtsyApiConfigured, syncEtsyShopForUser } from '@/lib/etsy/server';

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
  const rawLimit = Number(req.nextUrl.searchParams.get('limit') || 10);
  const batchLimit = Math.min(25, Math.max(1, Number.isFinite(rawLimit) ? rawLimit : 10));
  const todayUtc = new Date().toISOString().slice(0, 10);
  const startMs = Date.now();

  const admin = createAdminClient();
  const { data: connections, error } = await admin
    .from('etsy_connections')
    .select('id, user_id, etsy_shop_id, shop_name, last_synced_at, etsy_connection_status')
    .eq('etsy_connection_status', 'CONNECTED')
    .order('last_synced_at', { ascending: true, nullsFirst: true })
    .limit(batchLimit);

  if (error) {
    return NextResponse.json(
      { ok: false, error: 'Failed to load connected Etsy shops.' },
      { status: 500 }
    );
  }

  const results: Array<{
    connectionId: string;
    shopId: number;
    shopName: string;
    ok: boolean;
    skipped?: boolean;
    syncedReceipts?: number;
    listingSnapshotsWritten?: number;
    error?: string;
  }> = [];

  for (const conn of connections || []) {
    // Stay safely within Vercel maxDuration=60s
    if (Date.now() - startMs > 48_000) break;

    if (!force && conn.last_synced_at && String(conn.last_synced_at).slice(0, 10) === todayUtc) {
      results.push({
        connectionId: String(conn.id),
        shopId: Number(conn.etsy_shop_id),
        shopName: String(conn.shop_name || ''),
        ok: true,
        skipped: true,
      });
      continue;
    }

    const syncRes = await syncEtsyShopForUser(String(conn.user_id), String(conn.id));
    results.push({
      connectionId: String(conn.id),
      shopId: Number(conn.etsy_shop_id),
      shopName: String(conn.shop_name || ''),
      ok: syncRes.ok,
      syncedReceipts: syncRes.syncedReceipts,
      listingSnapshotsWritten: syncRes.snapshot?.listingSnapshotsWritten ?? 0,
      error: syncRes.error,
    });
  }

  return NextResponse.json({
    ok: true,
    snapshotDate: todayUtc,
    processed: results.length,
    synced: results.filter((r) => r.ok && !r.skipped).length,
    skipped: results.filter((r) => r.skipped).length,
    failed: results.filter((r) => !r.ok).length,
    results,
  });
}

export async function GET(req: NextRequest) {
  return handleCron(req);
}

export async function POST(req: NextRequest) {
  return handleCron(req);
}
