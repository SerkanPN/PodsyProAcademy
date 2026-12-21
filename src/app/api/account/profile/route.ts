import { NextResponse } from 'next/server';
import { z } from 'zod';
import { createClient } from '@/lib/supabase/server';
import { checkRateLimit } from '@/lib/security/validation';

const profileUpdateSchema = z.object({
  full_name: z
    .string()
    .trim()
    .min(2, 'Full name must be at least 2 characters.')
    .max(100, 'Full name is too long.'),
  preferred_locale: z.enum(['en', 'tr', 'id']).optional(),
});

export async function PATCH(request: Request) {
  const supabase = await createClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
  }

  const rate = checkRateLimit(`profile:${user.id}`, 15, 60_000);
  if (!rate.allowed) {
    return NextResponse.json(
      { error: 'Too many requests. Please wait a moment.' },
      { status: 429, headers: { 'Retry-After': String(rate.retryAfterSeconds) } }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body' }, { status: 400 });
  }

  const parsed = profileUpdateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || 'Invalid profile data' },
      { status: 400 }
    );
  }

  const updatePayload: {
    full_name: string;
    preferred_locale?: 'en' | 'tr' | 'id';
    updated_at: string;
  } = {
    full_name: parsed.data.full_name,
    updated_at: new Date().toISOString(),
  };
  if (parsed.data.preferred_locale) {
    updatePayload.preferred_locale = parsed.data.preferred_locale;
  }

  // Explicitly allowlist mutable columns; never allow role, email, or referral tampering.
  const { data, error } = await supabase
    .from('profiles')
    .update(updatePayload)
    .eq('id', user.id)
    .select('id, email, full_name, role, preferred_locale, referral_code, created_at, updated_at')
    .single();

  if (error) {
    return NextResponse.json({ error: 'Unable to update profile right now.' }, { status: 500 });
  }

  return NextResponse.json({ profile: data });
}
