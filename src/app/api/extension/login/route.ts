import { NextRequest, NextResponse } from 'next/server';
import { createClient as createSupabaseClient } from '@supabase/supabase-js';
import { z } from 'zod';
import { createAdminClient } from '@/lib/supabase/admin';
import { checkRateLimit } from '@/lib/security/validation';
import {
  buildExtensionCorsHeaders,
  mintExtensionToken,
} from '@/lib/etsy/extension-auth.server';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const LoginSchema = z.object({
  email: z.string().trim().email('Valid email required').max(180),
  password: z.string().min(4, 'Password required').max(200),
  label: z.string().trim().max(80).optional(),
});

export async function OPTIONS(request: NextRequest) {
  return new NextResponse(null, {
    status: 204,
    headers: buildExtensionCorsHeaders(request),
  });
}

export async function POST(request: NextRequest) {
  const corsHeaders = buildExtensionCorsHeaders(request);

  const ip =
    request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ||
    request.headers.get('x-real-ip') ||
    'unknown';
  const rate = checkRateLimit(`ext:login:${ip}`, 12, 60_000);
  if (!rate.allowed) {
    return NextResponse.json(
      { ok: false, error: 'Too many login attempts. Please wait a minute.' },
      {
        status: 429,
        headers: { ...corsHeaders, 'Retry-After': String(rate.retryAfterSeconds) },
      }
    );
  }

  let bodyRaw: unknown;
  try {
    bodyRaw = await request.json();
  } catch {
    return NextResponse.json(
      { ok: false, error: 'Invalid JSON request body' },
      { status: 400, headers: corsHeaders }
    );
  }

  const parsed = LoginSchema.safeParse(bodyRaw);
  if (!parsed.success) {
    return NextResponse.json(
      { ok: false, error: parsed.error.issues[0]?.message || 'Invalid credentials' },
      { status: 400, headers: corsHeaders }
    );
  }

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseAnon = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!supabaseUrl || !supabaseAnon) {
    return NextResponse.json(
      { ok: false, error: 'Authentication service is not configured.' },
      { status: 503, headers: corsHeaders }
    );
  }

  const authClient = createSupabaseClient(supabaseUrl, supabaseAnon, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  const { data: signInData, error: signInErr } = await authClient.auth.signInWithPassword({
    email: parsed.data.email,
    password: parsed.data.password,
  });

  if (signInErr || !signInData.user) {
    return NextResponse.json(
      { ok: false, error: 'Invalid email or password.' },
      { status: 401, headers: corsHeaders }
    );
  }

  const user = signInData.user;
  const admin = createAdminClient();
  const { data: profile } = await admin
    .from('profiles')
    .select('role, account_status, full_name, email')
    .eq('id', user.id)
    .maybeSingle();

  const isSuspended = profile?.account_status === 'suspended';
  const isUnpaid =
    profile?.role !== 'admin' &&
    (profile?.role === 'free' || profile?.account_status === 'pending_payment');

  if (isSuspended || isUnpaid) {
    return NextResponse.json(
      { ok: false, error: 'An active PodsyPro membership is required to use the Side Panel.' },
      { status: 403, headers: corsHeaders }
    );
  }

  const label = parsed.data.label || 'PodsyPro Side Panel v3';
  const minted = await mintExtensionToken(user.id, label);

  return NextResponse.json(
    {
      ok: true,
      token: minted.token,
      tokenPrefix: minted.prefix,
      expiresAt: minted.expiresAt,
      user: {
        id: user.id,
        email: profile?.email || user.email || '',
        fullName: profile?.full_name || '',
        role: profile?.role || 'member',
      },
    },
    { headers: corsHeaders }
  );
}
