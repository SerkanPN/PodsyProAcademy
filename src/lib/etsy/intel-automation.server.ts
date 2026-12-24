import { createAdminClient } from '@/lib/supabase/admin';
import { pushToCpanelIngest } from '@/lib/etsy/cpanel-sync.server';
import { saveAnalysisToPool, upsertListingsIntoPool, upsertShopIntoPool } from '@/lib/etsy/pool.server';
import { buildEtsyHeaders, isEtsyApiConfigured, isMissingTableError } from '@/lib/etsy/server';
import {
  computeAnalysisSummary,
  isDigitalListingType,
  normalizeListing,
  normalizeShop,
  type RawEtsyListing,
  type RawEtsyShop,
} from '@/lib/etsy/normalize';
import type { EtsySearchListing, EtsySearchShop } from '@/components/etsy/EtsyShellTypes';

export interface KeywordWatchlistItem {
  id: string;
  keyword: string;
  normalized_keyword: string;
  category: string | null;
  source_batch: string | null;
  status: 'active' | 'paused';
  priority: number;
  min_views: number;
  min_favorers: number;
  min_shop_sales: number;
  max_results: number;
  last_analyzed_date: string | null;
  last_analyzed_at: string | null;
  last_total_count: number;
  last_fetched_count: number;
  last_qualified_count: number;
  last_avg_price: number;
  run_count: number;
  last_error: string | null;
  created_by: string | null;
  created_at: string;
}

export interface AutomationBatchOptions {
  triggerType?: 'cron' | 'manual';
  maxKeywords?: number;
  maxShops?: number;
  maxListingBatches?: number;
  timeBudgetMs?: number;
  force?: boolean;
  actorUserId?: string | null;
}

export interface AutomationBatchResult {
  ok: boolean;
  tablesReady: boolean;
  snapshotDate: string;
  keywordsProcessed: number;
  shopsExpanded: number;
  listingsRefreshed: number;
  newQualifiedListings: number;
  skippedLowSignal: number;
  errorsCount: number;
  pendingKeywordsToday: number;
  pendingShopsToday: number;
  pendingListingsToday: number;
  durationMs: number;
  details: {
    keywords: Array<{
      keyword: string;
      totalCount: number;
      fetched: number;
      qualified: number;
      skipped: number;
      shopsPromoted: number;
      error?: string;
    }>;
    shops: Array<{
      shopId: number;
      shopName: string;
      activeListings: number;
      qualifiedSynced: number;
      deltaSales: number;
      error?: string;
    }>;
    errors: string[];
  };
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export function normalizeKeywordText(raw: string): string {
  return raw
    .trim()
    .replace(/\s+/g, ' ')
    .slice(0, 120);
}

export function isQualifyingListing(
  listing: EtsySearchListing,
  minViews: number,
  minFavorers: number
): boolean {
  if (listing.state && listing.state !== 'active') return false;
  const views = Number(listing.views || 0);
  const favs = Number(listing.num_favorers || 0);
  if (views <= 0 && favs <= 0) return false;
  return views >= Math.max(0, minViews) || favs >= Math.max(0, minFavorers);
}

function computeMedianPrice(listings: EtsySearchListing[]): number {
  const prices = listings
    .map((l) => l.price)
    .filter((p) => Number.isFinite(p) && p > 0)
    .sort((a, b) => a - b);
  if (prices.length === 0) return 0;
  const mid = Math.floor(prices.length / 2);
  const med = prices.length % 2 === 0 ? (prices[mid - 1] + prices[mid]) / 2 : prices[mid];
  return Math.round(med * 100) / 100;
}

function computeTaxonomyDistribution(
  listings: EtsySearchListing[]
): Array<{ taxonomy_id: number; count: number }> {
  const counts = new Map<number, number>();
  for (const l of listings) {
    if (l.taxonomy_id && l.taxonomy_id > 0) {
      counts.set(l.taxonomy_id, (counts.get(l.taxonomy_id) || 0) + 1);
    }
  }
  return Array.from(counts.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 12)
    .map(([taxonomy_id, count]) => ({ taxonomy_id, count }));
}

async function fetchListingBatchWithFallback(
  ids: number[],
  headers: Record<string, string>
): Promise<EtsySearchListing[]> {
  if (ids.length === 0) return [];
  const res = await fetch(
    `https://openapi.etsy.com/v3/application/listings/batch?listing_ids=${ids.join(',')}&includes=Images,Shop,Videos`,
    { headers, cache: 'no-store' }
  );
  if (!res.ok) {
    throw new Error(`Etsy batch returned ${res.status}`);
  }
  const json = (await res.json()) as { results?: RawEtsyListing[] };
  return (json.results || []).map((r) => normalizeListing(r));
}

async function resolveFallbackAdminUserId(): Promise<string | null> {
  const admin = createAdminClient();
  const { data } = await admin
    .from('profiles')
    .select('id')
    .eq('role', 'admin')
    .limit(1)
    .maybeSingle();
  return data?.id ? String(data.id) : null;
}

async function writeListingSnapshotsWithDeltas(
  listings: EtsySearchListing[],
  todayUtc: string,
  userIdForSnapshot: string | null
): Promise<void> {
  if (listings.length === 0) return;
  const admin = createAdminClient();
  const ids = Array.from(new Set(listings.map((l) => l.listing_id).filter((id) => id > 0)));
  if (ids.length === 0) return;

  const { data: prevSnaps } = await admin
    .from('etsy_listing_daily_snapshots')
    .select('listing_id, views, num_favorers, quantity, snapshot_date')
    .in('listing_id', ids)
    .lt('snapshot_date', todayUtc)
    .order('snapshot_date', { ascending: false });

  const prevMap = new Map<
    number,
    { views: number; num_favorers: number; quantity: number }
  >();
  for (const row of prevSnaps || []) {
    const lid = Number(row.listing_id);
    if (!prevMap.has(lid)) {
      prevMap.set(lid, {
        views: Number(row.views || 0),
        num_favorers: Number(row.num_favorers || 0),
        quantity: Number(row.quantity || 0),
      });
    }
  }

  const snapshotRows = listings
    .filter((l) => l.listing_id > 0)
    .map((l) => {
      const prev = prevMap.get(l.listing_id);
      const views = Math.max(0, Math.round(l.views || 0));
      const favs = Math.max(0, Math.round(l.num_favorers || 0));
      const qty = Math.max(0, Math.round(l.quantity || 0));
      return {
        listing_id: l.listing_id,
        shop_id: l.shop_id ?? null,
        user_id: userIdForSnapshot,
        snapshot_date: todayUtc,
        state: l.state || 'active',
        price: Number.isFinite(l.price) ? l.price : 0,
        currency_code: l.currency_code || 'USD',
        views,
        num_favorers: favs,
        quantity: qty,
        is_digital: Boolean(l.is_digital || isDigitalListingType(l.listing_type)),
        has_variations: Boolean(l.has_variations),
        has_video: Boolean(l.videos && l.videos.length > 0),
        delta_views: prev ? views - prev.views : 0,
        delta_favs: prev ? favs - prev.num_favorers : 0,
        delta_quantity: prev ? qty - prev.quantity : 0,
        inventory_summary_json: {},
        files_count: 0,
      };
    });

  if (snapshotRows.length > 0) {
    await admin
      .from('etsy_listing_daily_snapshots')
      .upsert(snapshotRows, { onConflict: 'listing_id,snapshot_date' });
    const cpanelRows = snapshotRows.map((row) => {
      const fullListing = listings.find((item) => item.listing_id === row.listing_id);
      return fullListing ? { ...row, raw_listing_json: fullListing } : row;
    });
    void pushToCpanelIngest('listing_snapshots', cpanelRows);
  }
}

function extractShopsFromListings(listings: EtsySearchListing[]): EtsySearchShop[] {
  const map = new Map<number, EtsySearchShop>();
  for (const l of listings) {
    if (!l.shop_id || l.shop_id <= 0 || !l.shop_name) continue;
    if (map.has(l.shop_id)) continue;
    map.set(l.shop_id, {
      shop_id: l.shop_id,
      shop_name: l.shop_name,
      title: null,
      url: l.shop_url || `https://www.etsy.com/shop/${encodeURIComponent(l.shop_name)}`,
      icon_url: l.shop_icon_url || null,
      transaction_sold_count: Number(l.shop_sales || 0),
      listing_active_count: Number(l.shop_active_listings || 0),
      review_count: Number(l.shop_review_count || 0),
      review_average: Number(l.shop_review_average || 0),
      currency_code: l.currency_code || 'USD',
    });
  }
  return Array.from(map.values());
}

export async function runAutomatedIntelBatch(
  options: AutomationBatchOptions = {}
): Promise<AutomationBatchResult> {
  const startMs = Date.now();
  const todayUtc = new Date().toISOString().slice(0, 10);
  const nowIso = new Date().toISOString();
  const triggerType = options.triggerType || 'cron';
  const maxKeywords = Math.min(25, Math.max(1, options.maxKeywords ?? 8));
  const maxShops = Math.min(25, Math.max(0, options.maxShops ?? 8));
  const maxListingBatches = Math.min(10, Math.max(1, options.maxListingBatches ?? 5));
  const timeBudgetMs = Math.min(52_000, Math.max(10_000, options.timeBudgetMs ?? 45_000));
  const force = Boolean(options.force);

  const emptyResult: AutomationBatchResult = {
    ok: false,
    tablesReady: true,
    snapshotDate: todayUtc,
    keywordsProcessed: 0,
    shopsExpanded: 0,
    listingsRefreshed: 0,
    newQualifiedListings: 0,
    skippedLowSignal: 0,
    errorsCount: 0,
    pendingKeywordsToday: 0,
    pendingShopsToday: 0,
    pendingListingsToday: 0,
    durationMs: 0,
    details: { keywords: [], shops: [], errors: [] },
  };

  if (!isEtsyApiConfigured()) {
    emptyResult.details.errors.push('ETSY_API_KEY is not configured.');
    emptyResult.errorsCount = 1;
    emptyResult.durationMs = Date.now() - startMs;
    return emptyResult;
  }

  const admin = createAdminClient();
  const headers = buildEtsyHeaders();
  const fallbackAdminId = options.actorUserId || (await resolveFallbackAdminUserId());

  // Quick table readiness check
  const { error: probeErr } = await admin
    .from('etsy_keyword_watchlist')
    .select('id')
    .limit(1);

  if (probeErr && isMissingTableError(probeErr.code, probeErr.message)) {
    emptyResult.tablesReady = false;
    emptyResult.details.errors.push(
      'Otomasyon tabloları henüz oluşturulmamış (0021_keyword_watchlist_and_daily_intel.sql).'
    );
    emptyResult.durationMs = Date.now() - startMs;
    return emptyResult;
  }

  const result: AutomationBatchResult = {
    ...emptyResult,
    ok: true,
    tablesReady: true,
  };

  // =========================================================================
  // PHASE 1: Re-query previously discovered qualifying listings (100/request)
  // =========================================================================
  try {
    let trackedQuery = admin
      .from('etsy_tracked_listings')
      .select('listing_id, shop_id, shop_name, source_keyword, views, num_favorers, stale_days, first_seen_date')
      .eq('is_active', true)
      .order('last_checked_date', { ascending: true, nullsFirst: true })
      .order('num_favorers', { ascending: false })
      .limit(maxListingBatches * 100);

    if (!force) {
      trackedQuery = trackedQuery.or(`last_checked_date.is.null,last_checked_date.lt.${todayUtc}`);
    }

    const { data: dueListings } = await trackedQuery;
    const dueList = dueListings || [];

    for (let i = 0; i < dueList.length; i += 100) {
      if (Date.now() - startMs > timeBudgetMs * 0.45) break;
      const chunk = dueList.slice(i, i + 100);
      const chunkIds = chunk.map((r) => Number(r.listing_id)).filter((id) => id > 0);
      if (chunkIds.length === 0) continue;

      const prevById = new Map(chunk.map((r) => [Number(r.listing_id), r]));

      try {
        const fetched = await fetchListingBatchWithFallback(chunkIds, headers);
        const fetchedMap = new Map(fetched.map((l) => [l.listing_id, l]));

        const trackedUpserts: Array<Record<string, unknown>> = [];
        const activeRefreshed: EtsySearchListing[] = [];

        for (const id of chunkIds) {
          const prev = prevById.get(id);
          const live = fetchedMap.get(id);
          if (!live) {
            // Listing deleted or deactivated on Etsy -> pause tracking
            trackedUpserts.push({
              listing_id: id,
              state: 'removed',
              is_active: false,
              last_checked_date: todayUtc,
              last_checked_at: nowIso,
              updated_at: nowIso,
            });
            continue;
          }

          const prevViews = Number(prev?.views || 0);
          const prevFavs = Number(prev?.num_favorers || 0);
          const dViews = live.views - prevViews;
          const dFavs = live.num_favorers - prevFavs;
          const prevStale = Number(prev?.stale_days || 0);
          const nextStale = dViews <= 0 && dFavs <= 0 ? prevStale + 1 : 0;
          const stillActive = (!live.state || live.state === 'active') && nextStale < 21;

          activeRefreshed.push(live);
          trackedUpserts.push({
            listing_id: live.listing_id,
            shop_id: live.shop_id ?? prev?.shop_id ?? null,
            shop_name: live.shop_name ?? prev?.shop_name ?? null,
            source_keyword: prev?.source_keyword ?? null,
            title: live.title.slice(0, 500),
            price: live.price,
            currency_code: live.currency_code || 'USD',
            views: live.views,
            num_favorers: live.num_favorers,
            quantity: live.quantity,
            state: live.state || 'active',
            last_delta_views: dViews,
            last_delta_favs: dFavs,
            stale_days: nextStale,
            is_active: stillActive,
            first_seen_date: prev?.first_seen_date || todayUtc,
            last_checked_date: todayUtc,
            last_checked_at: nowIso,
            updated_at: nowIso,
          });
        }

        if (activeRefreshed.length > 0) {
          await writeListingSnapshotsWithDeltas(activeRefreshed, todayUtc, fallbackAdminId);
          if (fallbackAdminId) {
            await upsertListingsIntoPool(fallbackAdminId, activeRefreshed);
          }
          const shopsFromBatch = extractShopsFromListings(activeRefreshed);
          for (const s of shopsFromBatch.slice(0, 20)) {
            if (fallbackAdminId) void upsertShopIntoPool(fallbackAdminId, s);
          }
          result.listingsRefreshed += activeRefreshed.length;
        }

        if (trackedUpserts.length > 0) {
          await admin
            .from('etsy_tracked_listings')
            .upsert(trackedUpserts, { onConflict: 'listing_id' });
          void pushToCpanelIngest('tracked_listings', trackedUpserts);
        }

        await sleep(120);
      } catch (err) {
        result.errorsCount += 1;
        result.details.errors.push(
          `Batch refresh error: ${err instanceof Error ? err.message : 'Unknown error'}`
        );
      }
    }
  } catch (err) {
    result.errorsCount += 1;
    result.details.errors.push(
      `Phase 1 error: ${err instanceof Error ? err.message : 'Unknown error'}`
    );
  }

  // =========================================================================
  // PHASE 2: Process due keywords from watchlist (up to 100 listings each)
  // =========================================================================
  try {
    let kwQuery = admin
      .from('etsy_keyword_watchlist')
      .select('*')
      .eq('status', 'active')
      .order('last_analyzed_date', { ascending: true, nullsFirst: true })
      .order('priority', { ascending: false })
      .limit(maxKeywords);

    if (!force) {
      kwQuery = kwQuery.or(`last_analyzed_date.is.null,last_analyzed_date.lt.${todayUtc}`);
    }

    const { data: dueKeywords } = await kwQuery;

    for (const kw of (dueKeywords || []) as KeywordWatchlistItem[]) {
      if (Date.now() - startMs > timeBudgetMs * 0.8) break;

      const keywordText = normalizeKeywordText(kw.keyword);
      const normKey = kw.normalized_keyword;
      const limit = Math.min(100, Math.max(10, Number(kw.max_results || 100)));
      const minViews = Math.max(0, Number(kw.min_views ?? 20));
      const minFavs = Math.max(0, Number(kw.min_favorers ?? 2));
      const minShopSales = Math.max(0, Number(kw.min_shop_sales ?? 5));

      try {
        const searchParams = new URLSearchParams({
          keywords: keywordText,
          limit: String(limit),
          sort_on: 'score',
          sort_order: 'desc',
        });

        const searchRes = await fetch(
          `https://openapi.etsy.com/v3/application/listings/active?${searchParams.toString()}`,
          { headers, cache: 'no-store' }
        );

        if (!searchRes.ok) {
          throw new Error(`Etsy keyword search failed (${searchRes.status})`);
        }

        const activeJson = (await searchRes.json()) as {
          count?: number;
          results?: RawEtsyListing[];
        };

        const rawList = activeJson.results || [];
        const ids = rawList
          .map((r) => r.listing_id)
          .filter((id): id is number => typeof id === 'number' && id > 0)
          .slice(0, 100);

        let enriched: EtsySearchListing[] = rawList.map((r) => normalizeListing(r));
        if (ids.length > 0) {
          try {
            const batchEnriched = await fetchListingBatchWithFallback(ids, headers);
            if (batchEnriched.length > 0) {
              const byId = new Map(batchEnriched.map((item) => [item.listing_id, item]));
              const ordered = ids
                .map((id) => byId.get(id))
                .filter((x): x is EtsySearchListing => Boolean(x));
              enriched = ordered.length > 0 ? ordered : batchEnriched;
            }
          } catch {
            // Keep base search listings if batch fails
          }
        }

        // Filter out empty / zero-signal listings before adding to daily tracking
        const qualifying = enriched.filter((l) => isQualifyingListing(l, minViews, minFavs));
        const skippedCount = enriched.length - qualifying.length;
        result.skippedLowSignal += skippedCount;
        result.newQualifiedListings += qualifying.length;

        const summary = computeAnalysisSummary(enriched);
        const medianPrice = computeMedianPrice(enriched);
        const taxonomyDist = computeTaxonomyDistribution(enriched);
        const digitalRatio =
          enriched.length > 0
            ? Math.round((summary.digital_count / enriched.length) * 10000) / 100
            : 0;

        // Compute day-over-day keyword deltas
        const { data: prevKwSnap } = await admin
          .from('etsy_keyword_daily_snapshots')
          .select('etsy_total_count, avg_views, avg_favorers')
          .eq('normalized_keyword', normKey)
          .lt('snapshot_date', todayUtc)
          .order('snapshot_date', { ascending: false })
          .limit(1)
          .maybeSingle();

        const etsyTotalCount = Number(activeJson.count || enriched.length);
        const kwSnapshotRow = {
          watchlist_id: kw.id,
          keyword: keywordText,
          normalized_keyword: normKey,
          snapshot_date: todayUtc,
          etsy_total_count: etsyTotalCount,
          fetched_count: enriched.length,
          qualified_count: qualifying.length,
          skipped_low_signal: skippedCount,
          avg_price: summary.avg_price,
          median_price: medianPrice,
          total_views: summary.total_views,
          total_favorites: summary.total_favs,
          avg_views: summary.avg_views,
          avg_favorers: summary.avg_favs,
          digital_ratio: digitalRatio,
          delta_total_count: prevKwSnap
            ? etsyTotalCount - Number(prevKwSnap.etsy_total_count || 0)
            : 0,
          delta_avg_views: prevKwSnap
            ? summary.avg_views - Number(prevKwSnap.avg_views || 0)
            : 0,
          delta_avg_favorers: prevKwSnap
            ? summary.avg_favs - Number(prevKwSnap.avg_favorers || 0)
            : 0,
          related_tags_json: summary.top_tags,
          taxonomy_distribution_json: taxonomyDist,
          top_shops_json: summary.top_shops,
        };

        await admin
          .from('etsy_keyword_daily_snapshots')
          .upsert(kwSnapshotRow, { onConflict: 'normalized_keyword,snapshot_date' });
        void pushToCpanelIngest('keyword_snapshot', kwSnapshotRow);

        // Store ALL returned listings + central analysis pool (for user/admin history)
        const poolOwnerId = kw.created_by || fallbackAdminId;
        if (poolOwnerId) {
          await saveAnalysisToPool({
            userId: poolOwnerId,
            analysisType: 'keyword',
            query: keywordText,
            filters: {
              automated: true,
              limit,
              min_views: minViews,
              min_favorers: minFavs,
            },
            totalCount: etsyTotalCount,
            listings: enriched,
            summary,
            rawPayload: {
              automated_watchlist_id: kw.id,
              qualified_count: qualifying.length,
              skipped_low_signal: skippedCount,
            },
            source: 'etsy_api',
          });
        }

        // Write daily snapshots & promote ONLY qualifying listings into tracked queue
        if (qualifying.length > 0) {
          await writeListingSnapshotsWithDeltas(qualifying, todayUtc, poolOwnerId);

          const qualIds = qualifying.map((l) => l.listing_id);
          const { data: existingTracked } = await admin
            .from('etsy_tracked_listings')
            .select('listing_id, views, num_favorers, first_seen_date')
            .in('listing_id', qualIds);

          const exTrackedMap = new Map(
            (existingTracked || []).map((r) => [Number(r.listing_id), r])
          );

          const trackedRows = qualifying.map((l) => {
            const ex = exTrackedMap.get(l.listing_id);
            return {
              listing_id: l.listing_id,
              shop_id: l.shop_id ?? null,
              shop_name: l.shop_name ?? null,
              source_keyword: keywordText,
              title: l.title.slice(0, 500),
              price: l.price,
              currency_code: l.currency_code || 'USD',
              views: l.views,
              num_favorers: l.num_favorers,
              quantity: l.quantity,
              state: l.state || 'active',
              last_delta_views: ex ? l.views - Number(ex.views || 0) : 0,
              last_delta_favs: ex ? l.num_favorers - Number(ex.num_favorers || 0) : 0,
              stale_days: 0,
              is_active: true,
              first_seen_date: ex?.first_seen_date || todayUtc,
              last_checked_date: todayUtc,
              last_checked_at: nowIso,
              updated_at: nowIso,
            };
          });

          await admin
            .from('etsy_tracked_listings')
            .upsert(trackedRows, { onConflict: 'listing_id' });
          void pushToCpanelIngest('tracked_listings', trackedRows);
        }

        // Promote qualifying shops from qualifying listings for shop catalog expansion
        const discoveredShops = extractShopsFromListings(qualifying);
        const qualShops = discoveredShops.filter(
          (s) =>
            Number(s.transaction_sold_count || 0) >= minShopSales ||
            Number(s.listing_active_count || 0) >= 5
        );

        let shopsPromoted = 0;
        if (qualShops.length > 0) {
          for (const s of qualShops) {
            if (poolOwnerId) void upsertShopIntoPool(poolOwnerId, s);
          }
          const shopIds = qualShops.map((s) => s.shop_id);
          const { data: exShops } = await admin
            .from('etsy_tracked_shops')
            .select('shop_id, first_seen_date, last_synced_date, last_synced_at')
            .in('shop_id', shopIds);
          const exShopMap = new Map(
            (exShops || []).map((r) => [Number(r.shop_id), r])
          );

          const shopUpserts = qualShops.map((s) => {
            const ex = exShopMap.get(s.shop_id);
            return {
              shop_id: s.shop_id,
              shop_name: s.shop_name,
              source_keyword: keywordText,
              transaction_sold_count: Number(s.transaction_sold_count || 0),
              listing_active_count: Number(s.listing_active_count || 0),
              review_count: Number(s.review_count || 0),
              review_average: Number(s.review_average || 0),
              num_favorers: Number(s.num_favorers || 0),
              is_active: true,
              first_seen_date: ex?.first_seen_date || todayUtc,
              last_synced_date: ex?.last_synced_date ?? null,
              last_synced_at: ex?.last_synced_at ?? null,
              updated_at: nowIso,
            };
          });

          await admin
            .from('etsy_tracked_shops')
            .upsert(shopUpserts, { onConflict: 'shop_id' });
          void pushToCpanelIngest('tracked_shops', shopUpserts);
          shopsPromoted = shopUpserts.length;
        }

        await admin
          .from('etsy_keyword_watchlist')
          .update({
            last_analyzed_date: todayUtc,
            last_analyzed_at: nowIso,
            last_total_count: etsyTotalCount,
            last_fetched_count: enriched.length,
            last_qualified_count: qualifying.length,
            last_avg_price: summary.avg_price,
            run_count: Number(kw.run_count || 0) + 1,
            last_error: null,
            updated_at: nowIso,
          })
          .eq('id', kw.id);

        result.keywordsProcessed += 1;
        result.details.keywords.push({
          keyword: keywordText,
          totalCount: etsyTotalCount,
          fetched: enriched.length,
          qualified: qualifying.length,
          skipped: skippedCount,
          shopsPromoted,
        });

        await sleep(140);
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Keyword error';
        result.errorsCount += 1;
        result.details.errors.push(`${keywordText}: ${msg}`);
        result.details.keywords.push({
          keyword: keywordText,
          totalCount: 0,
          fetched: 0,
          qualified: 0,
          skipped: 0,
          shopsPromoted: 0,
          error: msg,
        });
        await admin
          .from('etsy_keyword_watchlist')
          .update({ last_error: msg.slice(0, 400), updated_at: nowIso })
          .eq('id', kw.id);
      }
    }
  } catch (err) {
    result.errorsCount += 1;
    result.details.errors.push(
      `Phase 2 error: ${err instanceof Error ? err.message : 'Unknown error'}`
    );
  }

  // =========================================================================
  // PHASE 3: Expand qualifying tracked shops (pull shop stats + other listings)
  // =========================================================================
  if (maxShops > 0 && Date.now() - startMs < timeBudgetMs * 0.92) {
    try {
      let shopQuery = admin
        .from('etsy_tracked_shops')
        .select('*')
        .eq('is_active', true)
        .order('last_synced_date', { ascending: true, nullsFirst: true })
        .order('transaction_sold_count', { ascending: false })
        .limit(maxShops);

      if (!force) {
        shopQuery = shopQuery.or(`last_synced_date.is.null,last_synced_date.lt.${todayUtc}`);
      }

      const { data: dueShops } = await shopQuery;

      for (const trackedShop of dueShops || []) {
        if (Date.now() - startMs > timeBudgetMs) break;
        const shopId = Number(trackedShop.shop_id);
        if (!shopId) continue;

        try {
          const [shopRes, shopListingsRes, shopReviewsRes] = await Promise.all([
            fetch(`https://openapi.etsy.com/v3/application/shops/${shopId}`, {
              headers,
              cache: 'no-store',
            }),
            fetch(
              `https://openapi.etsy.com/v3/application/shops/${shopId}/listings/active?limit=100&includes=Images,Videos`,
              { headers, cache: 'no-store' }
            ),
            fetch(
              `https://openapi.etsy.com/v3/application/shops/${shopId}/reviews?limit=100`,
              { headers, cache: 'no-store' }
            ),
          ]);

          if (!shopRes.ok) {
            if (shopRes.status === 404) {
              await admin
                .from('etsy_tracked_shops')
                .update({ is_active: false, last_synced_date: todayUtc, updated_at: nowIso })
                .eq('shop_id', shopId);
              continue;
            }
            throw new Error(`Shop lookup ${shopRes.status}`);
          }

          const rawShop = (await shopRes.json()) as RawEtsyShop;
          const normShop = normalizeShop(rawShop);

          let shopListings: EtsySearchListing[] = [];
          if (shopListingsRes.ok) {
            const lJson = (await shopListingsRes.json()) as { results?: RawEtsyListing[] };
            shopListings = (lJson.results || []).map((r) => normalizeListing(r, normShop));
          }

          if (shopReviewsRes.ok) {
            const rJson = (await shopReviewsRes.json()) as { results?: Array<Record<string, unknown>> };
            const rawReviews = Array.isArray(rJson.results) ? rJson.results : [];
            if (rawReviews.length > 0) {
              void pushToCpanelIngest(
                'reviews',
                rawReviews.map((rev) => ({ ...rev, shop_id: shopId }))
              );
            }
          }

          // Filter shop's other listings with baseline quality threshold (min 20 views or 2 favs)
          const qualShopListings = shopListings.filter((l) => isQualifyingListing(l, 20, 2));
          const skippedShopListings = shopListings.length - qualShopListings.length;
          result.skippedLowSignal += skippedShopListings;

          if (fallbackAdminId) {
            await upsertShopIntoPool(fallbackAdminId, normShop);
            if (shopListings.length > 0) {
              await upsertListingsIntoPool(fallbackAdminId, shopListings);
            }
          }

          if (qualShopListings.length > 0) {
            await writeListingSnapshotsWithDeltas(qualShopListings, todayUtc, fallbackAdminId);

            const qIds = qualShopListings.map((l) => l.listing_id);
            const { data: exTracked } = await admin
              .from('etsy_tracked_listings')
              .select('listing_id, views, num_favorers, first_seen_date')
              .in('listing_id', qIds);
            const exMap = new Map((exTracked || []).map((r) => [Number(r.listing_id), r]));

            const trackedBatch = qualShopListings.map((l) => {
              const ex = exMap.get(l.listing_id);
              return {
                listing_id: l.listing_id,
                shop_id: shopId,
                shop_name: normShop.shop_name,
                source_keyword: trackedShop.source_keyword || `shop:${normShop.shop_name}`,
                title: l.title.slice(0, 500),
                price: l.price,
                currency_code: l.currency_code || 'USD',
                views: l.views,
                num_favorers: l.num_favorers,
                quantity: l.quantity,
                state: l.state || 'active',
                last_delta_views: ex ? l.views - Number(ex.views || 0) : 0,
                last_delta_favs: ex ? l.num_favorers - Number(ex.num_favorers || 0) : 0,
                stale_days: 0,
                is_active: true,
                first_seen_date: ex?.first_seen_date || todayUtc,
                last_checked_date: todayUtc,
                last_checked_at: nowIso,
                updated_at: nowIso,
              };
            });

            await admin
              .from('etsy_tracked_listings')
              .upsert(trackedBatch, { onConflict: 'listing_id' });
            void pushToCpanelIngest('tracked_listings', trackedBatch);
          }

          // Compute shop daily deltas
          const { data: prevCompSnap } = await admin
            .from('etsy_competitor_daily_snapshots')
            .select('transaction_sold_count, review_count, listing_active_count')
            .eq('shop_id', shopId)
            .lt('snapshot_date', todayUtc)
            .order('snapshot_date', { ascending: false })
            .limit(1)
            .maybeSingle();

          const deltaSales = prevCompSnap
            ? normShop.transaction_sold_count - Number(prevCompSnap.transaction_sold_count || 0)
            : 0;
          const deltaReviews = prevCompSnap
            ? normShop.review_count - Number(prevCompSnap.review_count || 0)
            : 0;
          const deltaListings = prevCompSnap
            ? normShop.listing_active_count - Number(prevCompSnap.listing_active_count || 0)
            : 0;

          const compSnapRow = {
            shop_id: shopId,
            shop_name: normShop.shop_name,
            snapshot_date: todayUtc,
            transaction_sold_count: normShop.transaction_sold_count,
            listing_active_count: normShop.listing_active_count,
            review_count: normShop.review_count,
            review_average: normShop.review_average,
            num_favorers: Number(normShop.num_favorers || 0),
            delta_sales: deltaSales,
            delta_reviews: deltaReviews,
            delta_listings: deltaListings,
            qualified_listings_synced: qualShopListings.length,
          };

          await admin
            .from('etsy_competitor_daily_snapshots')
            .upsert(compSnapRow, { onConflict: 'shop_id,snapshot_date' });
          void pushToCpanelIngest('competitor_snapshot', compSnapRow);

          const shopUpdate = {
            shop_id: shopId,
            shop_name: normShop.shop_name,
            source_keyword: trackedShop.source_keyword,
            transaction_sold_count: normShop.transaction_sold_count,
            listing_active_count: normShop.listing_active_count,
            review_count: normShop.review_count,
            review_average: normShop.review_average,
            num_favorers: Number(normShop.num_favorers || 0),
            last_delta_sales: deltaSales,
            last_delta_reviews: deltaReviews,
            is_active: true,
            first_seen_date: trackedShop.first_seen_date || todayUtc,
            last_synced_date: todayUtc,
            last_synced_at: nowIso,
            updated_at: nowIso,
          };

          await admin
            .from('etsy_tracked_shops')
            .upsert(shopUpdate, { onConflict: 'shop_id' });
          void pushToCpanelIngest('tracked_shops', [shopUpdate]);

          result.shopsExpanded += 1;
          result.details.shops.push({
            shopId,
            shopName: normShop.shop_name,
            activeListings: shopListings.length,
            qualifiedSynced: qualShopListings.length,
            deltaSales,
          });

          await sleep(140);
        } catch (err) {
          const msg = err instanceof Error ? err.message : 'Shop sync error';
          result.errorsCount += 1;
          result.details.errors.push(`Shop ${shopId}: ${msg}`);
          result.details.shops.push({
            shopId,
            shopName: String(trackedShop.shop_name || shopId),
            activeListings: 0,
            qualifiedSynced: 0,
            deltaSales: 0,
            error: msg,
          });
        }
      }
    } catch (err) {
      result.errorsCount += 1;
      result.details.errors.push(
        `Phase 3 error: ${err instanceof Error ? err.message : 'Unknown error'}`
      );
    }
  }

  // Compute remaining queue counts for today
  const [pendKw, pendSh, pendLi] = await Promise.all([
    admin
      .from('etsy_keyword_watchlist')
      .select('id', { count: 'exact', head: true })
      .eq('status', 'active')
      .or(`last_analyzed_date.is.null,last_analyzed_date.lt.${todayUtc}`),
    admin
      .from('etsy_tracked_shops')
      .select('shop_id', { count: 'exact', head: true })
      .eq('is_active', true)
      .or(`last_synced_date.is.null,last_synced_date.lt.${todayUtc}`),
    admin
      .from('etsy_tracked_listings')
      .select('listing_id', { count: 'exact', head: true })
      .eq('is_active', true)
      .or(`last_checked_date.is.null,last_checked_date.lt.${todayUtc}`),
  ]);

  result.pendingKeywordsToday = pendKw.count || 0;
  result.pendingShopsToday = pendSh.count || 0;
  result.pendingListingsToday = pendLi.count || 0;
  result.durationMs = Date.now() - startMs;

  // Record audit log
  await admin.from('etsy_automation_runs').insert({
    trigger_type: triggerType,
    keywords_processed: result.keywordsProcessed,
    shops_expanded: result.shopsExpanded,
    listings_refreshed: result.listingsRefreshed,
    new_qualified_listings: result.newQualifiedListings,
    skipped_low_signal: result.skippedLowSignal,
    errors_count: result.errorsCount,
    details_json: result.details,
    duration_ms: result.durationMs,
  });

  return result;
}
