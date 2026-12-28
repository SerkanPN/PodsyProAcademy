import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { getSessionProfile } from '@/lib/auth/guards';
import { createAdminClient } from '@/lib/supabase/admin';
import { isSupabaseConfigured } from '@/lib/config/domains';
import { sendFunnelTemplateEmail } from '@/lib/funnel/email-templates.server';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const maxDuration = 60;

const LaunchBroadcastSchema = z.object({
  linkHighClass: z
    .string()
    .trim()
    .url('Geçerli bir https:// bağlantısı girin.')
    .max(500)
    .refine((raw) => {
      try {
        const u = new URL(raw);
        if (u.protocol !== 'https:') return false;
        const host = u.hostname.toLowerCase();
        if (
          host === 'localhost' ||
          host === '127.0.0.1' ||
          host === '::1' ||
          host.startsWith('10.') ||
          host.startsWith('192.168.') ||
          host.startsWith('169.254.')
        ) {
          return false;
        }
        return true;
      } catch {
        return false;
      }
    }, 'Bağlantı güvenli bir https:// adresi olmalıdır.'),
  batasWaktu: z
    .string()
    .trim()
    .min(3, 'Son geçerlilik tarih/saat bilgisini girin.')
    .max(120),
  onlyUnsent: z.boolean().optional().default(true),
});

export async function POST(request: NextRequest) {
  const session = await getSessionProfile();
  if (!session) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  if (session.profile.role !== 'admin') {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body' }, { status: 400 });
  }

  const parsed = LaunchBroadcastSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || 'Geçersiz gönderim bilgileri.' },
      { status: 400 }
    );
  }

  if (!isSupabaseConfigured() || !process.env.SUPABASE_SERVICE_ROLE_KEY) {
    return NextResponse.json({ error: 'Database unavailable' }, { status: 503 });
  }

  const { linkHighClass, batasWaktu, onlyUnsent } = parsed.data;
  const admin = createAdminClient();
  const nowIso = new Date().toISOString();

  // Fetch all highclass_waitlist leads (graceful fallback if launch_email_sent_at column isn't migrated yet)
  let leads: Array<{
    id: string;
    full_name: string;
    email: string;
    launch_email_sent_at?: string | null;
  }> = [];

  const primaryQuery = await admin
    .from('funnel_leads')
    .select('id, full_name, email, launch_email_sent_at')
    .eq('funnel_kind', 'highclass_waitlist')
    .order('created_at', { ascending: true })
    .limit(500);

  if (primaryQuery.error && (primaryQuery.error.code === '42703' || primaryQuery.error.code === 'PGRST204')) {
    const fallbackQuery = await admin
      .from('funnel_leads')
      .select('id, full_name, email')
      .eq('funnel_kind', 'highclass_waitlist')
      .order('created_at', { ascending: true })
      .limit(500);

    if (fallbackQuery.error) {
      return NextResponse.json({ error: 'Waitlist kayıtları okunamadı.' }, { status: 500 });
    }
    leads = fallbackQuery.data || [];
  } else if (primaryQuery.error) {
    return NextResponse.json({ error: 'Waitlist kayıtları okunamadı.' }, { status: 500 });
  } else {
    leads = primaryQuery.data || [];
  }

  let sent = 0;
  let failed = 0;
  let skipped = 0;
  const seenEmails = new Set<string>();

  for (const lead of leads) {
    const email = String(lead.email || '').trim().toLowerCase();
    if (!email || seenEmails.has(email)) {
      skipped += 1;
      continue;
    }
    if (onlyUnsent && lead.launch_email_sent_at) {
      skipped += 1;
      continue;
    }
    seenEmails.add(email);

    try {
      const res = await sendFunnelTemplateEmail({
        to: email,
        templateId: '12-waitlist-launch',
        variables: {
          nama_lengkap: lead.full_name || 'Kandidat High-Class',
          link_high_class: linkHighClass,
          batas_waktu: batasWaktu,
        },
      });

      if (res.ok) {
        sent += 1;
        const { error: updErr } = await admin
          .from('funnel_leads')
          .update({
            status: 'contacted',
            launch_email_sent_at: nowIso,
            last_email_template: '12-waitlist-launch',
            last_email_sent_at: nowIso,
            updated_at: nowIso,
          })
          .eq('id', lead.id);

        if (updErr && (updErr.code === '42703' || updErr.code === 'PGRST204')) {
          await admin
            .from('funnel_leads')
            .update({ status: 'contacted', updated_at: nowIso })
            .eq('id', lead.id);
        }
      } else {
        failed += 1;
      }
    } catch {
      failed += 1;
    }
  }

  return NextResponse.json({
    ok: true,
    total: leads.length,
    sent,
    failed,
    skipped,
  });
}
