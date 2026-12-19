import { NextResponse, type NextRequest } from 'next/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { webhookAdapters } from '@/lib/payments/provider';
import type { PaymentProvider } from '@/lib/types';

const SUPPORTED_PROVIDERS: PaymentProvider[] = ['2checkout', 'payoneer', 'stripe', 'paypal'];

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ provider: string }> }
) {
  const { provider: rawProvider } = await context.params;
  const provider = rawProvider as PaymentProvider;

  if (!SUPPORTED_PROVIDERS.includes(provider)) {
    return NextResponse.json({ error: 'Unsupported payment provider' }, { status: 404 });
  }

  const adapter = webhookAdapters[provider];
  if (!adapter) {
    return NextResponse.json(
      { error: `Provider '${provider}' webhook adapter is not enabled yet.` },
      { status: 501 }
    );
  }

  const rawBody = await request.text();
  const valid = await adapter.verifySignature(rawBody, request.headers);
  if (!valid) {
    return NextResponse.json({ error: 'Invalid webhook signature' }, { status: 401 });
  }

  const parsed = await adapter.parseEvent(rawBody, request.headers);
  const admin = createAdminClient();

  // Idempotency log
  const { error: logErr } = await admin.from('webhook_events').insert({
    provider: parsed.provider,
    event_id: parsed.eventId,
    payload: parsed.raw,
    processed: false,
  });

  if (logErr) {
    // Duplicate event already processed
    if (logErr.code === '23505') {
      return NextResponse.json({ ok: true, duplicate: true });
    }
    return NextResponse.json({ error: logErr.message }, { status: 500 });
  }

  if (parsed.status === 'approved' && parsed.paymentRequestId) {
    const { error: rpcErr } = await admin.rpc('approve_payment_request', {
      p_request_id: parsed.paymentRequestId,
      p_admin_note: `Auto-approved via ${parsed.provider} webhook (${parsed.eventId})`,
    });

    if (rpcErr) {
      await admin
        .from('webhook_events')
        .update({ error: rpcErr.message })
        .eq('provider', parsed.provider)
        .eq('event_id', parsed.eventId);
      return NextResponse.json({ error: rpcErr.message }, { status: 500 });
    }
  }

  await admin
    .from('webhook_events')
    .update({ processed: true })
    .eq('provider', parsed.provider)
    .eq('event_id', parsed.eventId);

  return NextResponse.json({ ok: true });
}
