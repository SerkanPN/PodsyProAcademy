import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { checkRateLimit } from '@/lib/security/validation';
import { syncEtsyShopForUser } from '@/lib/etsy/server';

export async function POST() {
  const supabase = await createClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
  }

  const rate = checkRateLimit(`etsy:sync:${user.id}`, 10, 60_000);
  if (!rate.allowed) {
    return NextResponse.json(
      { error: 'Too many sync requests. Please wait a minute.' },
      { status: 429, headers: { 'Retry-After': String(rate.retryAfterSeconds) } }
    );
  }

  const result = await syncEtsyShopForUser(user.id);
  if (!result.ok) {
    return NextResponse.json({ error: result.error || 'Sync failed' }, { status: 400 });
  }

  return NextResponse.json(result);
}
