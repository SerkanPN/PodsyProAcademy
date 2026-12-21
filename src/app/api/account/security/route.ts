import { NextResponse } from 'next/server';
import { z } from 'zod';
import { createClient } from '@/lib/supabase/server';
import { checkRateLimit } from '@/lib/security/validation';
import { getSubdomainUrl } from '@/lib/config/domains';

const SecuritySchema = z.discriminatedUnion('action', [
  z.object({
    action: z.literal('change_password'),
    current_password: z.string().min(1, 'Current password is required.').max(128),
    new_password: z.string().min(8, 'New password must be at least 8 characters.').max(128),
  }),
  z.object({
    action: z.literal('change_email'),
    current_password: z.string().min(1, 'Current password is required.').max(128),
    new_email: z.string().trim().email('Please enter a valid email address.').max(180),
  }),
]);

export async function POST(request: Request) {
  const supabase = await createClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user || !user.email) {
    return NextResponse.json({ error: 'Authentication required.' }, { status: 401 });
  }

  const rate = checkRateLimit(`security:${user.id}`, 6, 10 * 60 * 1000);
  if (!rate.allowed) {
    return NextResponse.json(
      { error: 'Too many security attempts. Please wait a few minutes.' },
      { status: 429, headers: { 'Retry-After': String(rate.retryAfterSeconds) } }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body.' }, { status: 400 });
  }

  const parsed = SecuritySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || 'Invalid request.' },
      { status: 400 }
    );
  }

  const input = parsed.data;

  // Verify the caller knows their current password before allowing email or password changes.
  const { error: verifyErr } = await supabase.auth.signInWithPassword({
    email: user.email,
    password: input.current_password,
  });

  if (verifyErr) {
    return NextResponse.json(
      { error: 'Current password is incorrect.' },
      { status: 403 }
    );
  }

  if (input.action === 'change_password') {
    if (input.current_password === input.new_password) {
      return NextResponse.json(
        { error: 'New password must be different from your current password.' },
        { status: 400 }
      );
    }

    const { error: updateErr } = await supabase.auth.updateUser({
      password: input.new_password,
    });

    if (updateErr) {
      return NextResponse.json(
        { error: updateErr.message || 'Unable to update password.' },
        { status: 400 }
      );
    }

    return NextResponse.json({
      ok: true,
      message: 'Password updated successfully.',
    });
  }

  const normalizedEmail = input.new_email.toLowerCase();
  if (normalizedEmail === user.email.toLowerCase()) {
    return NextResponse.json(
      { error: 'Please enter a different email address.' },
      { status: 400 }
    );
  }

  const { error: emailErr } = await supabase.auth.updateUser(
    { email: normalizedEmail },
    { emailRedirectTo: getSubdomainUrl('root', '/auth/callback?next=/account') }
  );

  if (emailErr) {
    return NextResponse.json(
      { error: emailErr.message || 'Unable to request email change.' },
      { status: 400 }
    );
  }

  return NextResponse.json({
    ok: true,
    pendingEmail: normalizedEmail,
    message:
      'Verification links have been sent. Please confirm the change from your email inbox.',
  });
}
