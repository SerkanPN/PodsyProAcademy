import { createAdminClient } from '@/lib/supabase/admin';
import { isSupabaseConfigured } from '@/lib/config/domains';
import { sendFunnelTemplateEmail } from '@/lib/funnel/email-templates.server';

export interface FunnelAutomationSummary {
  ok: boolean;
  migrationRequired?: boolean;
  ranAt: string;
  expiredReservations: {
    checked: number;
    expiredAndNotified: number;
    rescuedWithProof: number;
    failed: number;
  };
  ebook24h: {
    checked: number;
    sent: number;
    cancelledConverted: number;
    failed: number;
  };
  ebook72h: {
    checked: number;
    sent: number;
    cancelledConverted: number;
    failed: number;
  };
  note?: string;
}

function isMissingColumnError(err: { code?: string; message?: string } | null): boolean {
  if (!err) return false;
  return (
    err.code === '42703' ||
    err.code === 'PGRST204' ||
    /does not exist|schema cache/i.test(err.message || '')
  );
}

/**
 * Executes one automated pass over the PodsyPro Academy funnel:
 * 1. Expires Student Level 2-hour seat reservations whose proof wasn't uploaded in time -> sends 05-join-expired-2h & releases quota seat.
 * 2. Sends T+24h e-book follow-up (02-ebook-reminder-24h) to e-book leads who haven't applied to join/waitlist (auto-cancels if already applied).
 * 3. Sends T+72h final e-book reminder (03-ebook-final-72h) to e-book leads who still haven't applied (auto-cancels if already applied).
 */
export async function runFunnelAutomationTick(): Promise<FunnelAutomationSummary> {
  const now = new Date();
  const nowIso = now.toISOString();

  const summary: FunnelAutomationSummary = {
    ok: true,
    ranAt: nowIso,
    expiredReservations: {
      checked: 0,
      expiredAndNotified: 0,
      rescuedWithProof: 0,
      failed: 0,
    },
    ebook24h: {
      checked: 0,
      sent: 0,
      cancelledConverted: 0,
      failed: 0,
    },
    ebook72h: {
      checked: 0,
      sent: 0,
      cancelledConverted: 0,
      failed: 0,
    },
  };

  if (!isSupabaseConfigured() || !process.env.SUPABASE_SERVICE_ROLE_KEY) {
    summary.note = 'Supabase admin client is not configured.';
    return summary;
  }

  const admin = createAdminClient();

  // =========================================================================
  // JOB A: 2-Hour Student Level Reservation Expiry -> 05-join-expired-2h
  // =========================================================================
  const { data: overdueLeads, error: overdueErr } = await admin
    .from('funnel_leads')
    .select('id, full_name, email, reservation_expires_at')
    .eq('funnel_kind', 'student_apply')
    .eq('status', 'approved')
    .is('payment_proof_submitted_at', null)
    .is('expired_notified_at', null)
    .lte('reservation_expires_at', nowIso)
    .order('reservation_expires_at', { ascending: true })
    .limit(50);

  if (isMissingColumnError(overdueErr)) {
    summary.migrationRequired = true;
    summary.note = 'Run supabase/migrations/0026_funnel_email_automation.sql in Supabase SQL Editor.';
    return summary;
  }

  if (overdueLeads && overdueLeads.length > 0) {
    summary.expiredReservations.checked = overdueLeads.length;

    for (const lead of overdueLeads) {
      const normalizedEmail = String(lead.email || '').trim().toLowerCase();
      if (!normalizedEmail) continue;

      try {
        // Safety check: confirm candidate did not already submit a payment proof before expiring
        let hasProof = false;
        const { data: prof } = await admin
          .from('profiles')
          .select('id')
          .ilike('email', normalizedEmail)
          .maybeSingle();

        if (prof?.id) {
          const { count } = await admin
            .from('payment_requests')
            .select('id', { count: 'exact', head: true })
            .eq('user_id', prof.id)
            .in('status', ['pending', 'approved']);
          if ((count ?? 0) > 0) {
            hasProof = true;
          }
        }

        if (hasProof) {
          await admin
            .from('funnel_leads')
            .update({
              status: 'proof_received',
              decision_code: 'proof_received',
              payment_proof_submitted_at: nowIso,
              updated_at: nowIso,
            })
            .eq('id', lead.id);
          summary.expiredReservations.rescuedWithProof += 1;
          continue;
        }

        // Release the seat immediately (status = 'expired') and record notification timestamp
        const { error: updateErr } = await admin
          .from('funnel_leads')
          .update({
            status: 'expired',
            decision_code: 'expired_2h',
            expired_notified_at: nowIso,
            last_email_template: '05-join-expired-2h',
            last_email_sent_at: nowIso,
            updated_at: nowIso,
          })
          .eq('id', lead.id)
          .eq('status', 'approved')
          .is('payment_proof_submitted_at', null);

        if (updateErr) {
          summary.expiredReservations.failed += 1;
          continue;
        }

        const emailRes = await sendFunnelTemplateEmail({
          to: normalizedEmail,
          templateId: '05-join-expired-2h',
          variables: {
            nama_lengkap: lead.full_name || 'Kandidat',
          },
        });

        if (emailRes.ok) {
          summary.expiredReservations.expiredAndNotified += 1;
        } else {
          summary.expiredReservations.failed += 1;
        }
      } catch (err) {
        console.warn(
          '[funnel-automation] 05-join-expired-2h error:',
          err instanceof Error ? err.message : 'unknown'
        );
        summary.expiredReservations.failed += 1;
      }
    }
  }

  // Helper to check whether an e-book lead already applied on join.podsy.pro or waitlist.podsy.pro
  async function hasAlreadyApplied(email: string): Promise<boolean> {
    const { count } = await admin
      .from('funnel_leads')
      .select('id', { count: 'exact', head: true })
      .ilike('email', email)
      .in('funnel_kind', ['student_apply', 'highclass_waitlist']);
    return (count ?? 0) > 0;
  }

  // =========================================================================
  // JOB B: E-Book 24-Hour Follow-up -> 02-ebook-reminder-24h
  // =========================================================================
  const cutoff24hIso = new Date(now.getTime() - 24 * 60 * 60 * 1000).toISOString();
  const { data: ebook24Leads } = await admin
    .from('funnel_leads')
    .select('id, full_name, email, created_at')
    .eq('funnel_kind', 'ebook')
    .is('followup_cancelled_at', null)
    .is('followup_24h_sent_at', null)
    .lte('created_at', cutoff24hIso)
    .order('created_at', { ascending: true })
    .limit(50);

  if (ebook24Leads && ebook24Leads.length > 0) {
    summary.ebook24h.checked = ebook24Leads.length;

    for (const lead of ebook24Leads) {
      const normalizedEmail = String(lead.email || '').trim().toLowerCase();
      if (!normalizedEmail) continue;

      try {
        if (await hasAlreadyApplied(normalizedEmail)) {
          await admin
            .from('funnel_leads')
            .update({
              followup_cancelled_at: nowIso,
              updated_at: nowIso,
            })
            .eq('id', lead.id);
          summary.ebook24h.cancelledConverted += 1;
          continue;
        }

        const emailRes = await sendFunnelTemplateEmail({
          to: normalizedEmail,
          templateId: '02-ebook-reminder-24h',
          variables: {
            nama_lengkap: lead.full_name || 'Sahabat PodsyPro',
          },
        });

        if (emailRes.ok) {
          await admin
            .from('funnel_leads')
            .update({
              followup_24h_sent_at: nowIso,
              last_email_template: '02-ebook-reminder-24h',
              last_email_sent_at: nowIso,
              updated_at: nowIso,
            })
            .eq('id', lead.id);
          summary.ebook24h.sent += 1;
        } else {
          summary.ebook24h.failed += 1;
        }
      } catch (err) {
        console.warn(
          '[funnel-automation] 02-ebook-reminder-24h error:',
          err instanceof Error ? err.message : 'unknown'
        );
        summary.ebook24h.failed += 1;
      }
    }
  }

  // =========================================================================
  // JOB C: E-Book 72-Hour Final Reminder -> 03-ebook-final-72h
  // =========================================================================
  const cutoff72hIso = new Date(now.getTime() - 72 * 60 * 60 * 1000).toISOString();
  const { data: ebook72Leads } = await admin
    .from('funnel_leads')
    .select('id, full_name, email, created_at')
    .eq('funnel_kind', 'ebook')
    .is('followup_cancelled_at', null)
    .not('followup_24h_sent_at', 'is', null)
    .is('followup_72h_sent_at', null)
    .lte('created_at', cutoff72hIso)
    .order('created_at', { ascending: true })
    .limit(50);

  if (ebook72Leads && ebook72Leads.length > 0) {
    summary.ebook72h.checked = ebook72Leads.length;

    for (const lead of ebook72Leads) {
      const normalizedEmail = String(lead.email || '').trim().toLowerCase();
      if (!normalizedEmail) continue;

      try {
        if (await hasAlreadyApplied(normalizedEmail)) {
          await admin
            .from('funnel_leads')
            .update({
              followup_cancelled_at: nowIso,
              updated_at: nowIso,
            })
            .eq('id', lead.id);
          summary.ebook72h.cancelledConverted += 1;
          continue;
        }

        const emailRes = await sendFunnelTemplateEmail({
          to: normalizedEmail,
          templateId: '03-ebook-final-72h',
          variables: {
            nama_lengkap: lead.full_name || 'Sahabat PodsyPro',
          },
        });

        if (emailRes.ok) {
          await admin
            .from('funnel_leads')
            .update({
              followup_72h_sent_at: nowIso,
              last_email_template: '03-ebook-final-72h',
              last_email_sent_at: nowIso,
              updated_at: nowIso,
            })
            .eq('id', lead.id);
          summary.ebook72h.sent += 1;
        } else {
          summary.ebook72h.failed += 1;
        }
      } catch (err) {
        console.warn(
          '[funnel-automation] 03-ebook-final-72h error:',
          err instanceof Error ? err.message : 'unknown'
        );
        summary.ebook72h.failed += 1;
      }
    }
  }

  return summary;
}
