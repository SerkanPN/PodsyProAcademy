import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { createAdminClient } from '@/lib/supabase/admin';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

function generateCertCode(): string {
  const year = new Date().getFullYear();
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const bytes = new Uint8Array(6);
  crypto.getRandomValues(bytes);
  let suffix = '';
  for (let i = 0; i < bytes.length; i += 1) {
    suffix += alphabet[bytes[i] % alphabet.length];
  }
  return `PODSY-${year}-${suffix}`;
}

export async function POST() {
  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
    }

    const admin = createAdminClient();
    const { data: profile } = await admin
      .from('profiles')
      .select('id, full_name, email, role, account_status')
      .eq('id', user.id)
      .maybeSingle();

    if (!profile) {
      return NextResponse.json({ error: 'Profile not found' }, { status: 404 });
    }

    if (
      profile.account_status === 'suspended' ||
      (profile.role !== 'admin' &&
        (profile.role === 'free' || profile.account_status === 'pending_payment'))
    ) {
      return NextResponse.json(
        { error: 'Only active enrolled students can issue a certificate.' },
        { status: 403 }
      );
    }

    // Check for existing certificate first
    const { data: existing, error: existErr } = await admin
      .from('certificates')
      .select('*')
      .eq('user_id', user.id)
      .order('issued_at', { ascending: false })
      .limit(1)
      .maybeSingle();

    if (existErr && (existErr.code === '42P01' || existErr.code === 'PGRST205')) {
      return NextResponse.json(
        { error: 'Certificates system is not yet initialized.' },
        { status: 503 }
      );
    }

    if (existing) {
      if (existing.status === 'revoked') {
        return NextResponse.json(
          { error: 'Your previous certificate was revoked. Please contact support@podsy.pro.' },
          { status: 403 }
        );
      }
      return NextResponse.json({ ok: true, certificate: existing });
    }

    // Verify lesson completion (admins may issue anytime for testing)
    const { count: totalPublished } = await admin
      .from('lessons')
      .select('id', { count: 'exact', head: true })
      .eq('is_published', true);

    const { count: completedCount } = await admin
      .from('lesson_progress')
      .select('lesson_id', { count: 'exact', head: true })
      .eq('user_id', user.id)
      .eq('is_completed', true);

    const required = totalPublished ?? 0;
    const done = completedCount ?? 0;

    if (profile.role !== 'admin') {
      if (required === 0) {
        return NextResponse.json(
          { error: 'No published lessons are available yet for certificate issuance.' },
          { status: 400 }
        );
      }
      if (done < required) {
        return NextResponse.json(
          {
            error: `Complete all published lessons first (${done}/${required}).`,
            completed: done,
            total: required,
          },
          { status: 400 }
        );
      }
    }

    const recipientName = (profile.full_name || profile.email || 'Student').trim().slice(0, 160);
    const code = generateCertCode();

    const { data: created, error: insertErr } = await admin
      .from('certificates')
      .insert({
        user_id: user.id,
        certificate_code: code,
        recipient_name: recipientName,
        program_title: 'Podsy Pro 365-Day Digital Store Program',
        status: 'valid',
        issued_by: user.id,
        issued_at: new Date().toISOString(),
      })
      .select('*')
      .single();

    if (insertErr || !created) {
      return NextResponse.json(
        { error: 'Could not issue certificate right now.' },
        { status: 500 }
      );
    }

    return NextResponse.json({ ok: true, certificate: created }, { status: 201 });
  } catch (err) {
    console.error('[api/certificates/issue]', err instanceof Error ? err.message : 'unknown');
    return NextResponse.json({ error: 'Unexpected server error' }, { status: 500 });
  }
}
