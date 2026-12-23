import { createAdminClient } from '@/lib/supabase/admin';
import { requireRole } from '@/lib/auth/guards';
import { getAdminPoolOverviewStats } from '@/lib/etsy/pool.server';
import {
  AdminAnalysesClient,
  type AdminAnalysisRow,
  type AdminPoolListingRow,
  type AdminPoolShopRow,
} from '@/components/AdminAnalysesClient';

export const dynamic = 'force-dynamic';

export default async function AdminAnalysesPage() {
  await requireRole(['admin']);
  const admin = createAdminClient();
  const stats = await getAdminPoolOverviewStats();

  let initialAnalyses: AdminAnalysisRow[] = [];
  let initialListings: AdminPoolListingRow[] = [];
  let initialShops: AdminPoolShopRow[] = [];

  if (stats.poolReady) {
    const [analysesRes, listingsRes, shopsRes] = await Promise.all([
      admin
        .from('etsy_analysis_pool')
        .select(
          'id, user_id, analysis_type, query, normalized_query, filters_json, total_count, results_count, summary_json, source, created_at'
        )
        .order('created_at', { ascending: false })
        .limit(100),
      admin
        .from('etsy_listings_pool')
        .select(
          'listing_id, shop_id, shop_name, title, price, currency_code, views, num_favorers, quantity, listing_type, is_digital, tags, image_url, url, seen_count, last_seen_at'
        )
        .order('last_seen_at', { ascending: false })
        .limit(100),
      admin
        .from('etsy_shops_pool')
        .select(
          'shop_id, shop_name, title, url, icon_url, currency_code, transaction_sold_count, listing_active_count, review_count, review_average, seen_count, last_seen_at'
        )
        .order('transaction_sold_count', { ascending: false })
        .limit(100),
    ]);

    const rawAnalyses = analysesRes.data || [];
    const userIds = Array.from(
      new Set(rawAnalyses.map((r) => String(r.user_id)).filter(Boolean))
    );
    const profilesById: Record<string, { full_name: string | null; email: string | null }> = {};
    if (userIds.length > 0) {
      const { data: profs } = await admin
        .from('profiles')
        .select('id, full_name, email')
        .in('id', userIds);
      for (const p of profs || []) {
        profilesById[String(p.id)] = {
          full_name: p.full_name || null,
          email: p.email || null,
        };
      }
    }

    initialAnalyses = rawAnalyses.map((row) => ({
      ...(row as Omit<AdminAnalysisRow, 'profile'>),
      profile: profilesById[String(row.user_id)] || null,
    }));
    initialListings = (listingsRes.data || []) as AdminPoolListingRow[];
    initialShops = (shopsRes.data || []) as AdminPoolShopRow[];
  }

  return (
    <AdminAnalysesClient
      initialStats={stats}
      initialAnalyses={initialAnalyses}
      initialListings={initialListings}
      initialShops={initialShops}
    />
  );
}
