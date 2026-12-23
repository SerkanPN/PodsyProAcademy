import { createAdminClient } from '@/lib/supabase/admin';
import { requireRole } from '@/lib/auth/guards';
import {
  AdminLeaderboardClient,
  type AdminStoreRow,
} from '@/components/AdminLeaderboardClient';
import type { StorePlatform, StoreStatus } from '@/lib/types';

export const dynamic = 'force-dynamic';

export default async function AdminLeaderboardPage() {
  await requireRole(['admin']);
  const admin = createAdminClient();

  const [storesRes, profilesRes] = await Promise.all([
    admin.from('user_stores').select('*').order('created_at', { ascending: false }),
    admin.from('profiles').select('id, full_name, email'),
  ]);

  const profileMap = new Map<string, { full_name: string; email: string }>();
  for (const p of (profilesRes.data || []) as { id: string; full_name: string; email: string }[]) {
    profileMap.set(p.id, { full_name: p.full_name, email: p.email });
  }

  const rawStores = (storesRes.error ? [] : storesRes.data || []) as Array<{
    id: string;
    user_id: string;
    platform: StorePlatform;
    store_name: string;
    store_url: string | null;
    niche: string | null;
    status: StoreStatus;
    total_sales?: number | null;
    total_revenue_usd?: number | null;
    active_listings?: number | null;
    show_on_leaderboard?: boolean | null;
  }>;

  const sample = rawStores[0];
  const metricsReady =
    rawStores.length === 0 ||
    (sample !== undefined && 'total_sales' in sample && 'total_revenue_usd' in sample);

  const rows: AdminStoreRow[] = rawStores.map((s) => {
    const owner = profileMap.get(s.user_id);
    return {
      id: s.id,
      user_id: s.user_id,
      owner_name: owner?.full_name || owner?.email || 'Öğrenci',
      owner_email: owner?.email || '—',
      platform: s.platform,
      store_name: s.store_name,
      store_url: s.store_url,
      niche: s.niche,
      status: s.status,
      total_sales: Math.max(0, Number(s.total_sales ?? 0) || 0),
      total_revenue_usd: Math.max(0, Number(s.total_revenue_usd ?? 0) || 0),
      active_listings: Math.max(0, Number(s.active_listings ?? 0) || 0),
      show_on_leaderboard: s.show_on_leaderboard !== false,
    };
  });

  return <AdminLeaderboardClient initialStores={rows} metricsReady={metricsReady} />;
}
