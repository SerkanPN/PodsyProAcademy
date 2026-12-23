import { createAdminClient } from '@/lib/supabase/admin';
import { maskPublicName, maskStoreName } from '@/lib/leaderboard/mask';
import type {
  LeaderboardEntry,
  StorePlatform,
  StoreStatus,
  UserRole,
} from '@/lib/types';

export type LeaderboardSortKey = 'revenue' | 'sales' | 'listings' | 'days';

export interface LeaderboardSummary {
  totalStores: number;
  totalCombinedSales: number;
  totalCombinedRevenueUsd: number;
  totalActiveListings: number;
  metricsReady: boolean;
}

export interface LeaderboardPayload {
  entries: LeaderboardEntry[];
  summary: LeaderboardSummary;
}

interface RawStoreRow {
  id: string;
  user_id: string;
  platform: StorePlatform;
  store_name: string;
  niche: string | null;
  status: StoreStatus;
  total_sales?: number | null;
  total_revenue_usd?: number | null;
  active_listings?: number | null;
  show_on_leaderboard?: boolean | null;
  created_at: string;
}

interface RawProfileRow {
  id: string;
  full_name: string | null;
  email: string | null;
  role: UserRole;
  account_status?: string | null;
}

function isMissingTableError(code?: string): boolean {
  return code === '42P01' || code === 'PGRST205';
}

export async function loadLeaderboard(options: {
  viewerUserId?: string | null;
  sort?: LeaderboardSortKey;
  platform?: StorePlatform | 'all';
}): Promise<LeaderboardPayload> {
  const { viewerUserId = null, sort = 'revenue', platform = 'all' } = options;

  try {
    const admin = createAdminClient();
    const [storesRes, profilesRes, assistantRes] = await Promise.all([
      admin
        .from('user_stores')
        .select('*')
        .neq('status', 'disconnected')
        .order('created_at', { ascending: true })
        .limit(500),
      admin
        .from('profiles')
        .select('id, full_name, email, role, account_status')
        .limit(1000),
      admin
        .from('daily_assistant_progress')
        .select('user_id, completed_days')
        .limit(1000),
    ]);

    if (storesRes.error) {
      return {
        entries: [],
        summary: {
          totalStores: 0,
          totalCombinedSales: 0,
          totalCombinedRevenueUsd: 0,
          totalActiveListings: 0,
          metricsReady: !isMissingTableError(storesRes.error.code),
        },
      };
    }

    const stores = (storesRes.data || []) as RawStoreRow[];
    const sampleRow = stores[0];
    const metricsReady =
      stores.length === 0 ||
      (sampleRow !== undefined && 'total_sales' in sampleRow && 'total_revenue_usd' in sampleRow);

    const profileMap = new Map<string, RawProfileRow>();
    for (const p of (profilesRes.data || []) as RawProfileRow[]) {
      profileMap.set(p.id, p);
    }

    const assistantDaysMap = new Map<string, number>();
    if (!assistantRes.error && Array.isArray(assistantRes.data)) {
      for (const row of assistantRes.data as { user_id: string; completed_days: number[] | null }[]) {
        assistantDaysMap.set(
          row.user_id,
          Array.isArray(row.completed_days) ? row.completed_days.length : 0
        );
      }
    }

    const filtered: Omit<LeaderboardEntry, 'rank'>[] = [];
    let totalCombinedSales = 0;
    let totalCombinedRevenueUsd = 0;
    let totalActiveListings = 0;

    for (const store of stores) {
      if (store.show_on_leaderboard === false) continue;

      const owner = profileMap.get(store.user_id);
      if (owner?.account_status === 'suspended') continue;

      const sales = Math.max(0, Number(store.total_sales ?? 0) || 0);
      const revenueUsd = Math.max(0, Number(store.total_revenue_usd ?? 0) || 0);
      const listings = Math.max(0, Number(store.active_listings ?? 0) || 0);
      const daysCompleted = assistantDaysMap.get(store.user_id) ?? 0;

      totalCombinedSales += sales;
      totalCombinedRevenueUsd += revenueUsd;
      totalActiveListings += listings;

      if (platform !== 'all' && store.platform !== platform) {
        continue;
      }

      filtered.push({
        isCurrentUser: Boolean(viewerUserId && store.user_id === viewerUserId),
        maskedMemberName: maskPublicName(owner?.full_name, owner?.email),
        maskedStoreName: maskStoreName(store.store_name),
        platform: store.platform,
        niche: store.niche ? store.niche.slice(0, 60) : null,
        totalSales: sales,
        totalRevenueUsd: Math.round(revenueUsd * 100) / 100,
        activeListings: listings,
        assistantDaysCompleted: daysCompleted,
        storeStatus: store.status,
        memberRole: owner?.role || 'level_1',
      });
    }

    filtered.sort((a, b) => {
      if (sort === 'sales') {
        if (b.totalSales !== a.totalSales) return b.totalSales - a.totalSales;
        if (b.totalRevenueUsd !== a.totalRevenueUsd) return b.totalRevenueUsd - a.totalRevenueUsd;
      } else if (sort === 'listings') {
        if (b.activeListings !== a.activeListings) return b.activeListings - a.activeListings;
        if (b.totalRevenueUsd !== a.totalRevenueUsd) return b.totalRevenueUsd - a.totalRevenueUsd;
      } else if (sort === 'days') {
        if (b.assistantDaysCompleted !== a.assistantDaysCompleted) {
          return b.assistantDaysCompleted - a.assistantDaysCompleted;
        }
        if (b.totalRevenueUsd !== a.totalRevenueUsd) return b.totalRevenueUsd - a.totalRevenueUsd;
      } else {
        if (b.totalRevenueUsd !== a.totalRevenueUsd) return b.totalRevenueUsd - a.totalRevenueUsd;
        if (b.totalSales !== a.totalSales) return b.totalSales - a.totalSales;
      }
      return b.assistantDaysCompleted - a.assistantDaysCompleted;
    });

    const ranked: LeaderboardEntry[] = filtered.map((item, idx) => ({
      ...item,
      rank: idx + 1,
    }));

    return {
      entries: ranked,
      summary: {
        totalStores: filtered.length,
        totalCombinedSales,
        totalCombinedRevenueUsd: Math.round(totalCombinedRevenueUsd * 100) / 100,
        totalActiveListings,
        metricsReady,
      },
    };
  } catch {
    return {
      entries: [],
      summary: {
        totalStores: 0,
        totalCombinedSales: 0,
        totalCombinedRevenueUsd: 0,
        totalActiveListings: 0,
        metricsReady: false,
      },
    };
  }
}
