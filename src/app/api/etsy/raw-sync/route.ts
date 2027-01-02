import { NextRequest, NextResponse } from 'next/server';
import { resolveWorkspaceUser } from '@/lib/etsy/extension-auth.server';
import { createAdminClient } from '@/lib/supabase/admin';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/**
 * Returns the full archived raw JSON payload for a single sync capture owned by the user.
 * Supports both `etsy_raw_sync_payloads` (migration 0029) and `etsy_extension_actions` fallback.
 */
export async function GET(request: NextRequest) {
  const auth = await resolveWorkspaceUser(request);
  if (!auth) {
    return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
  }

  const id = request.nextUrl.searchParams.get('id')?.trim();
  const storage = request.nextUrl.searchParams.get('storage')?.trim() || 'archive';
  if (!id) {
    return NextResponse.json({ error: 'Missing id parameter' }, { status: 400 });
  }

  const admin = createAdminClient();

  if (storage !== 'action') {
    const { data, error } = await admin
      .from('etsy_raw_sync_payloads')
      .select('id, category, source_type, endpoint_path, byte_size, item_count, raw_json, captured_at')
      .eq('id', id)
      .eq('user_id', auth.userId)
      .maybeSingle();

    if (!error && data) {
      return NextResponse.json({ ok: true, record: data });
    }
  }

  const { data: actionRow } = await admin
    .from('etsy_extension_actions')
    .select('id, action_type, payload, created_at')
    .eq('id', id)
    .eq('user_id', auth.userId)
    .maybeSingle();

  if (!actionRow) {
    return NextResponse.json({ error: 'Archive payload not found' }, { status: 404 });
  }

  const payloadObj =
    actionRow.payload && typeof actionRow.payload === 'object'
      ? (actionRow.payload as Record<string, unknown>)
      : {};
  const rawJson = payloadObj.raw_json ?? payloadObj;

  return NextResponse.json({
    ok: true,
    record: {
      id: actionRow.id,
      category: String(payloadObj.category || actionRow.action_type || 'sync'),
      source_type: String(payloadObj.source_type || actionRow.action_type || 'extension'),
      endpoint_path:
        typeof payloadObj.endpoint_path === 'string'
          ? payloadObj.endpoint_path
          : typeof payloadObj.sourceUrl === 'string'
            ? payloadObj.sourceUrl
            : null,
      byte_size: Number(payloadObj.byte_size || JSON.stringify(rawJson).length),
      item_count: Number(payloadObj.item_count || 0),
      raw_json: rawJson,
      captured_at: actionRow.created_at,
    },
  });
}
