import { NextResponse } from 'next/server';
import { getSessionProfile } from '@/lib/auth/guards';
import { runFunnelAutomationTick } from '@/lib/funnel/automation.server';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const maxDuration = 60;

export async function POST() {
  const session = await getSessionProfile();
  if (!session) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  if (session.profile.role !== 'admin') {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  try {
    const summary = await runFunnelAutomationTick();
    return NextResponse.json(summary);
  } catch (err) {
    const detail = err instanceof Error ? err.message : 'Otomasyon çalıştırılamadı.';
    return NextResponse.json({ ok: false, error: detail }, { status: 500 });
  }
}
