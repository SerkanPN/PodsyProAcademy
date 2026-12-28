import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { getSessionProfile } from '@/lib/auth/guards';
import { createAdminClient } from '@/lib/supabase/admin';
import { isSupabaseConfigured } from '@/lib/config/domains';
import { buildEnrollmentInviteUrl } from '@/lib/auth/enrollment-invite.server';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const CreateInviteSchema = z.object({
  email: z.string().trim().email('Geçerli bir e-posta adresi girin.').max(180),
  fullName: z.string().trim().max(100).optional().default(''),
  phone: z.string().trim().max(40).optional().default(''),
  planSlug: z
    .string()
    .trim()
    .regex(/^[a-z0-9_-]{2,40}$/i, 'Geçersiz paket kodu.')
    .optional()
    .default('level_1'),
  locale: z.enum(['id', 'tr', 'en']).optional().default('id'),
  leadId: z.string().uuid().optional(),
  expiresInDays: z.number().int().min(1).max(30).optional().default(7),
  markApproved: z.boolean().optional().default(true),
});

export async function POST(request: NextRequest) {
  const session = await getSessionProfile();
  if (!session) {
    return NextResponse.json({ error: 'Authentication required.' }, { status: 401 });
  }
  if (session.profile.role !== 'admin') {
    return NextResponse.json({ error: 'Admin access required.' }, { status: 403 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON payload.' }, { status: 400 });
  }

  const parsed = CreateInviteSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || 'Validation failed.' },
      { status: 400 }
    );
  }

  const input = parsed.data;
  const { inviteUrl, expiresAtIso } = buildEnrollmentInviteUrl({
    email: input.email,
    fullName: input.fullName,
    phone: input.phone,
    planSlug: input.planSlug,
    locale: input.locale,
    leadId: input.leadId,
    expiresInDays: input.expiresInDays,
  });

  if (
    input.leadId &&
    input.markApproved &&
    isSupabaseConfigured() &&
    process.env.SUPABASE_SERVICE_ROLE_KEY
  ) {
    try {
      const admin = createAdminClient();
      await admin
        .from('funnel_leads')
        .update({ status: 'approved' })
        .eq('id', input.leadId);
    } catch {
      // Non-fatal if funnel_leads table has not been migrated yet
    }
  }

  return NextResponse.json({
    ok: true,
    email: input.email.toLowerCase(),
    inviteUrl,
    expiresAtIso,
  });
}
