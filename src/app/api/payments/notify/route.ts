import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { createClient } from '@/lib/supabase/server';

const NotifySchema = z.object({
  plan_id: z.string().uuid(),
  currency: z.enum(['USD', 'TRY', 'IDR']),
  amount: z.number().nonnegative(),
  reference_note: z.string().min(2).max(1000),
  receipt_path: z.string().max(500).nullable().optional(),
});

export async function POST(request: NextRequest) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body' }, { status: 400 });
  }

  const parsed = NotifySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: 'Validation failed', details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const { plan_id, currency, reference_note, receipt_path } = parsed.data;

  // Verify plan exists and compute authoritative amount server-side
  const { data: plan, error: planErr } = await supabase
    .from('plans')
    .select('id, price_usd, price_try, price_idr, is_active')
    .eq('id', plan_id)
    .single();

  if (planErr || !plan || !plan.is_active) {
    return NextResponse.json({ error: 'Plan not found or inactive' }, { status: 404 });
  }

  const authoritativeAmount =
    currency === 'TRY'
      ? plan.price_try
      : currency === 'IDR'
        ? plan.price_idr
        : plan.price_usd;

  // Ensure receipt path belongs to current user if provided
  if (receipt_path && !receipt_path.startsWith(`${user.id}/`)) {
    return NextResponse.json({ error: 'Invalid receipt path' }, { status: 403 });
  }

  const { data: inserted, error: insertErr } = await supabase
    .from('payment_requests')
    .insert({
      user_id: user.id,
      plan_id: plan.id,
      provider: 'manual',
      amount: authoritativeAmount,
      currency,
      reference_note,
      receipt_path: receipt_path || null,
      status: 'pending',
    })
    .select()
    .single();

  if (insertErr) {
    return NextResponse.json({ error: insertErr.message }, { status: 500 });
  }

  return NextResponse.json({ ok: true, request: inserted }, { status: 201 });
}
