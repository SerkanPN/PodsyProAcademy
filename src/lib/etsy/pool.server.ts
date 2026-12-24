import { createAdminClient } from '@/lib/supabase/admin';
import { isMissingTableError } from '@/lib/etsy/server';
import { pushToCpanelIngest } from '@/lib/etsy/cpanel-sync.server';
import {
  computeAnalysisSummary,
  isDigitalListingType,
  type EtsyAnalysisSummary,
} from '@/lib/etsy/normalize';
import type {
  EtsyAnalysisType,
  EtsyHistoryEntry,
  EtsySearchListing,
  EtsySearchShop,
} from '@/components/etsy/EtsyShellTypes';

export interface SavePoolAnalysisInput {
  userId: string;
  analysisType: EtsyAnalysisType;
  query: string;
  filters?: Record<string, unknown>;
  totalCount?: number;
  shop?: EtsySearchShop | null;
  listings?: EtsySearchListing[];
  summary?: EtsyAnalysisSummary | Record<string, unknown>;
  rawPayload?: Record<string, unknown>;
  source?: 'etsy_api' | 'cache' | 'ai';
}

function toIsoOrNull(ts?: number | null): string | null {
  if (!ts || !Number.isFinite(ts) || ts <= 0) return null;
  try {
    return new Date(ts * 1000).toISOString();
  } catch {
    return null;
  }
}

export async function upsertListingsIntoPool(
  userId: string,
  listings: EtsySearchListing[]
): Promise<void> {
  if (!listings.length) return;
  try {
    const admin = createAdminClient();
    const ids = Array.from(
      new Set(listings.map((l) => l.listing_id).filter((id) => Number.isFinite(id) && id > 0))
    );
    if (!ids.length) return;

    const { data: existingRows, error: exErr } = await admin
      .from('etsy_listings_pool')
      .select('listing_id, seen_count')
      .in('listing_id', ids);

    if (exErr) {
      if (isMissingTableError(exErr.code, exErr.message)) return;
      return;
    }

    const seenMap = new Map<number, number>();
    for (const row of existingRows || []) {
      seenMap.set(Number(row.listing_id), Number(row.seen_count || 0));
    }

    const nowIso = new Date().toISOString();
    const payload = listings
      .filter((l) => Number.isFinite(l.listing_id) && l.listing_id > 0)
      .map((l) => ({
        listing_id: l.listing_id,
        shop_id: l.shop_id ?? null,
        shop_name: l.shop_name ?? null,
        title: (l.title || '').slice(0, 500),
        description: (l.description || '').slice(0, 12000),
        price: Number.isFinite(l.price) ? l.price : 0,
        currency_code: l.currency_code || 'USD',
        views: Math.max(0, Math.round(l.views || 0)),
        num_favorers: Math.max(0, Math.round(l.num_favorers || 0)),
        quantity: Math.max(0, Math.round(l.quantity || 0)),
        listing_type: l.listing_type || 'physical',
        is_digital: Boolean(l.is_digital || isDigitalListingType(l.listing_type)),
        tags: l.tags || [],
        materials: l.materials || [],
        image_url: l.image_url || null,
        images_json: (l.images || []).slice(0, 12),
        url: l.url || null,
        taxonomy_id: l.taxonomy_id ?? null,
        creation_timestamp: toIsoOrNull(l.creation_timestamp),
        last_modified_timestamp: toIsoOrNull(l.last_modified_timestamp),
        raw_data: l,
        seen_count: (seenMap.get(l.listing_id) || 0) + 1,
        last_seen_at: nowIso,
        last_fetched_by: userId,
      }));

    if (payload.length > 0) {
      await admin.from('etsy_listings_pool').upsert(payload, { onConflict: 'listing_id' });
      void pushToCpanelIngest('listing', listings);
    }
  } catch {
    // Non-blocking intelligence pool persistence
  }
}

export async function upsertShopIntoPool(
  userId: string,
  shop: EtsySearchShop | null | undefined
): Promise<void> {
  if (!shop || !shop.shop_id || shop.shop_id <= 0) return;
  try {
    const admin = createAdminClient();
    const { data: existing, error: exErr } = await admin
      .from('etsy_shops_pool')
      .select('shop_id, seen_count')
      .eq('shop_id', shop.shop_id)
      .maybeSingle();

    if (exErr && isMissingTableError(exErr.code, exErr.message)) return;

    const nowIso = new Date().toISOString();
    await admin.from('etsy_shops_pool').upsert(
      {
        shop_id: shop.shop_id,
        shop_name: shop.shop_name,
        title: shop.title || null,
        url: shop.url || null,
        icon_url: shop.icon_url || null,
        currency_code: shop.currency_code || 'USD',
        transaction_sold_count: Math.max(0, Math.round(shop.transaction_sold_count || 0)),
        listing_active_count: Math.max(0, Math.round(shop.listing_active_count || 0)),
        review_count: Math.max(0, Math.round(shop.review_count || 0)),
        review_average: Number(shop.review_average || 0),
        raw_data: shop,
        seen_count: Number(existing?.seen_count || 0) + 1,
        last_seen_at: nowIso,
        last_fetched_by: userId,
      },
      { onConflict: 'shop_id' }
    );
    void pushToCpanelIngest('shop', shop);
  } catch {
    // Non-blocking intelligence pool persistence
  }
}

export async function saveAnalysisToPool(input: SavePoolAnalysisInput): Promise<string | null> {
  try {
    const admin = createAdminClient();
    const listings = input.listings || [];
    const summary = input.summary ?? computeAnalysisSummary(listings);
    const normalizedQuery = input.query.trim().toLowerCase().replace(/\s+/g, ' ').slice(0, 200);

    // Save the analysis snapshot
    const { data, error } = await admin
      .from('etsy_analysis_pool')
      .insert({
        user_id: input.userId,
        analysis_type: input.analysisType,
        query: input.query.trim().slice(0, 240),
        normalized_query: normalizedQuery,
        filters_json: input.filters || {},
        total_count: Math.max(listings.length, Number(input.totalCount || 0)),
        results_count: listings.length,
        summary_json: summary,
        shop_json: input.shop || null,
        results_json: listings,
        raw_payload: input.rawPayload || {},
        source: input.source || 'etsy_api',
      })
      .select('id')
      .maybeSingle();

    if (error) {
      if (isMissingTableError(error.code, error.message)) return null;
      return null;
    }

    // Populate living deduplicated pools in parallel
    await Promise.all([
      listings.length > 0 ? upsertListingsIntoPool(input.userId, listings) : Promise.resolve(),
      input.shop ? upsertShopIntoPool(input.userId, input.shop) : Promise.resolve(),
      pushToCpanelIngest('analysis', {
        id: data?.id || null,
        user_id: input.userId,
        analysis_type: input.analysisType,
        query: input.query.trim().slice(0, 240),
        normalized_query: normalizedQuery,
        filters: input.filters || {},
        total_count: Math.max(listings.length, Number(input.totalCount || 0)),
        results_count: listings.length,
        summary,
        shop: input.shop || null,
        listings,
        source: input.source || 'etsy_api',
      }),
    ]);

    return data?.id || null;
  } catch {
    return null;
  }
}

export async function getUserAnalysisHistory(
  userId: string,
  limit = 40
): Promise<{ ready: boolean; items: EtsyHistoryEntry[] }> {
  try {
    const admin = createAdminClient();
    const { data, error } = await admin
      .from('etsy_analysis_pool')
      .select('id, analysis_type, query, filters_json, total_count, results_count, summary_json, created_at')
      .eq('user_id', userId)
      .order('created_at', { ascending: false })
      .limit(Math.min(100, Math.max(1, limit)));

    if (error) {
      if (isMissingTableError(error.code, error.message)) {
        return { ready: false, items: [] };
      }
      return { ready: true, items: [] };
    }

    return { ready: true, items: (data || []) as EtsyHistoryEntry[] };
  } catch {
    return { ready: false, items: [] };
  }
}

export async function getUserAnalysisById(
  userId: string,
  analysisId: string
): Promise<{
  id: string;
  analysis_type: EtsyAnalysisType;
  query: string;
  filters_json: Record<string, unknown>;
  total_count: number;
  results_count: number;
  summary_json: Record<string, unknown>;
  shop_json: EtsySearchShop | null;
  results_json: EtsySearchListing[];
  created_at: string;
} | null> {
  try {
    const admin = createAdminClient();
    const { data, error } = await admin
      .from('etsy_analysis_pool')
      .select(
        'id, analysis_type, query, filters_json, total_count, results_count, summary_json, shop_json, results_json, created_at'
      )
      .eq('id', analysisId)
      .eq('user_id', userId)
      .maybeSingle();

    if (error || !data) return null;
    return data as {
      id: string;
      analysis_type: EtsyAnalysisType;
      query: string;
      filters_json: Record<string, unknown>;
      total_count: number;
      results_count: number;
      summary_json: Record<string, unknown>;
      shop_json: EtsySearchShop | null;
      results_json: EtsySearchListing[];
      created_at: string;
    };
  } catch {
    return null;
  }
}

export interface AdminPoolOverviewStats {
  poolReady: boolean;
  totalAnalyses: number;
  uniqueUsers: number;
  totalListingsCollected: number;
  totalShopsCollected: number;
  topQueries: Array<{ query: string; count: number; lastAt: string }>;
}

export async function getAdminPoolOverviewStats(): Promise<AdminPoolOverviewStats> {
  try {
    const admin = createAdminClient();
    const [analysesRes, listingsRes, shopsRes, recentRes] = await Promise.all([
      admin.from('etsy_analysis_pool').select('id', { count: 'exact', head: true }),
      admin.from('etsy_listings_pool').select('listing_id', { count: 'exact', head: true }),
      admin.from('etsy_shops_pool').select('shop_id', { count: 'exact', head: true }),
      admin
        .from('etsy_analysis_pool')
        .select('user_id, normalized_query, query, created_at')
        .order('created_at', { ascending: false })
        .limit(500),
    ]);

    if (analysesRes.error && isMissingTableError(analysesRes.error.code, analysesRes.error.message)) {
      return {
        poolReady: false,
        totalAnalyses: 0,
        uniqueUsers: 0,
        totalListingsCollected: 0,
        totalShopsCollected: 0,
        topQueries: [],
      };
    }

    const userSet = new Set<string>();
    const queryMap = new Map<string, { query: string; count: number; lastAt: string }>();
    for (const row of recentRes.data || []) {
      if (row.user_id) userSet.add(String(row.user_id));
      const key = String(row.normalized_query || '').trim();
      if (!key) continue;
      const existing = queryMap.get(key);
      if (!existing) {
        queryMap.set(key, {
          query: String(row.query || key),
          count: 1,
          lastAt: String(row.created_at || ''),
        });
      } else {
        existing.count += 1;
      }
    }

    const topQueries = Array.from(queryMap.values())
      .sort((a, b) => b.count - a.count)
      .slice(0, 12);

    return {
      poolReady: true,
      totalAnalyses: analysesRes.count || 0,
      uniqueUsers: userSet.size,
      totalListingsCollected: listingsRes.count || 0,
      totalShopsCollected: shopsRes.count || 0,
      topQueries,
    };
  } catch {
    return {
      poolReady: false,
      totalAnalyses: 0,
      uniqueUsers: 0,
      totalListingsCollected: 0,
      totalShopsCollected: 0,
      topQueries: [],
    };
  }
}
