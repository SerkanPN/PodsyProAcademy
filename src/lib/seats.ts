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

    const [{ count, error: countErr }, { data: settingRow }] = await Promise.all([
      admin
        .from('profiles')
        .select('id', { count: 'exact', head: true })
        .in('role', ['level_1', 'level_2']),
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

    const dbCount = countErr ? 0 : Math.max(0, count ?? 0);
    const filled = Math.min(total, dbCount + offset);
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
