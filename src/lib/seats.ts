import { createAdminClient } from '@/lib/supabase/admin';

export interface FoundingSeatStats {
  total: number;
  filled: number;
  remaining: number;
  deadlineIso: string | null;
  source: 'database' | 'default';
}

const DEFAULT_TOTAL = 100;

export async function getFoundingSeatStats(): Promise<FoundingSeatStats> {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!url || !serviceKey) {
    return {
      total: DEFAULT_TOTAL,
      filled: 0,
      remaining: DEFAULT_TOTAL,
      deadlineIso: null,
      source: 'default',
    };
  }

  try {
    const admin = createAdminClient();
    const nowIso = new Date().toISOString();

    const [
      { count: approvedCount, error: countErr },
      { count: pendingProofCount, error: pendingErr },
      { count: activeReservationCount, error: reservationErr },
      { data: settingRow },
    ] = await Promise.all([
      admin
        .from('profiles')
        .select('id', { count: 'exact', head: true })
        .in('role', ['level_1', 'level_2']),
      admin
        .from('payment_requests')
        .select('id', { count: 'exact', head: true })
        .eq('status', 'pending'),
      admin
        .from('funnel_leads')
        .select('id', { count: 'exact', head: true })
        .eq('funnel_kind', 'student_apply')
        .eq('status', 'approved')
        .is('payment_proof_submitted_at', null)
        .gt('reservation_expires_at', nowIso),
      admin
        .from('site_settings')
        .select('value')
        .eq('key', 'founding_cohort')
        .maybeSingle(),
    ]);

    const cfg = (settingRow?.value || {}) as {
      total?: number;
      filled_offset?: number;
      deadline_iso?: string;
    };

    const total =
      typeof cfg.total === 'number' && cfg.total > 0
        ? Math.floor(cfg.total)
        : DEFAULT_TOTAL;
    const offset =
      typeof cfg.filled_offset === 'number' && cfg.filled_offset >= 0
        ? Math.floor(cfg.filled_offset)
        : 0;

    const approved = countErr ? 0 : Math.max(0, approvedCount ?? 0);
    const pendingProofs = pendingErr ? 0 : Math.max(0, pendingProofCount ?? 0);
    // Gracefully fall back to 0 if 0026_funnel_email_automation migration hasn't been applied yet
    const activeReservations = reservationErr ? 0 : Math.max(0, activeReservationCount ?? 0);

    const filled = Math.min(total, approved + pendingProofs + activeReservations + offset);
    const remaining = Math.max(0, total - filled);
    const deadlineIso =
      typeof cfg.deadline_iso === 'string' && cfg.deadline_iso.trim().length > 0
        ? cfg.deadline_iso.trim()
        : null;

    return {
      total,
      filled,
      remaining,
      deadlineIso,
      source: 'database',
    };
  } catch {
    return {
      total: DEFAULT_TOTAL,
      filled: 0,
      remaining: DEFAULT_TOTAL,
      deadlineIso: null,
      source: 'default',
    };
  }
}
