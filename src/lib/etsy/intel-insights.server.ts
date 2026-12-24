import { createAdminClient } from '@/lib/supabase/admin';
import { queryCpanelAnalytics } from '@/lib/etsy/cpanel-sync.server';
import { isMissingTableError } from '@/lib/etsy/server';
import {
  computeKeywordOpportunityScore,
  type OpportunityScoreResult,
} from '@/lib/etsy/opportunity';

export interface WinnerListingInsight {
  listing_id: number;
  shop_id: number | null;
  shop_name: string | null;
  source_keyword: string | null;
  title: string;
  price: number;
  currency_code: string;
  views: number;
  num_favorers: number;
  last_delta_views: number;
  last_delta_favs: number;
  listing_age_days: number | null;
  is_young_winner: boolean;
  is_digital: boolean;
  velocity_score: number;
  image_url: string | null;
  url: string;
  tags: string[];
  last_checked_date: string | null;
}

export interface SpikingShopInsight {
  shop_id: number;
  shop_name: string;
  source_keyword: string | null;
  transaction_sold_count: number;
  listing_active_count: number;
  review_count: number;
  review_average: number;
  last_delta_sales: number;
  last_delta_reviews: number;
  icon_url: string | null;
  url: string;
  last_synced_date: string | null;
}

export interface OpportunityKeywordInsight {
  watchlist_id: string | null;
  keyword: string;
  normalized_keyword: string;
  category: string | null;
  snapshot_date: string | null;
  etsy_total_count: number;
  fetched_count: number;
  qualified_count: number;
  avg_price: number;
  median_price: number;
  avg_views: number;
  avg_favorers: number;
  digital_ratio: number;
  delta_total_count: number;
  delta_avg_views: number;
  delta_avg_favorers: number;
  opportunity: OpportunityScoreResult;
}

export interface MinedTagInsight {
  tag: string;
  normalized_tag: string;
  occurrences: number;
  avg_price: number;
  avg_views: number;
  avg_favorers: number;
  digital_share_pct: number;
  discovery_score: number;
  sample_listing_id: number | null;
  sample_title: string | null;
}

export interface WarehouseVariationRow {
  property_name: string;
  value_name: string;
  orders_count: number;
  units_sold: number;
  revenue: number;
}

export interface WarehouseRepeatBuyerRow {
  buyer_key: string;
  buyer_name: string | null;
  buyer_email: string | null;
  country_iso: string | null;
  order_count: number;
  total_spent: number;
  currency: string;
  last_order_at: string | null;
}

export interface WarehouseCountryProfitRow {
  country_iso: string;
  orders_count: number;
  gross_revenue: number;
  shipping_total: number;
  tax_total: number;
  discount_total: number;
  fees_total: number;
  net_total: number;
}

export interface SeoHealthIssueRow {
  listing_id: number;
  shop_name: string | null;
  title: string;
  price: number;
  currency_code: string;
  views: number;
  num_favorers: number;
  quantity: number;
  tag_count: number;
  video_count: number;
  title_len: number;
  desc_len: number;
  issues: string[];
  url: string | null;
  image_url: string | null;
}

export interface AdminIntelInsightsPayload {
  ok: boolean;
  warehouseSource: 'cpanel_postgres' | 'supabase';
  warehouseCounts: Record<string, number>;
  risingListings: WinnerListingInsight[];
  youngWinners: WinnerListingInsight[];
  spikingShops: SpikingShopInsight[];
  opportunityKeywords: OpportunityKeywordInsight[];
  minedTags: MinedTagInsight[];
  variations: WarehouseVariationRow[];
  repeatBuyers: WarehouseRepeatBuyerRow[];
  buyerSummary: {
    total_orders: number;
    unique_buyers: number;
    repeat_buyers: number;
  };
  countryProfit: WarehouseCountryProfitRow[];
  seoSummary: {
    total_listings: number;
    missing_video: number;
    low_tags: number;
    short_title: number;
    short_desc: number;
    low_stock: number;
  };
  seoIssues: SeoHealthIssueRow[];
}

export interface MemberRadarPayload {
  ok: boolean;
  risingListings: WinnerListingInsight[];
  youngWinners: WinnerListingInsight[];
  spikingShops: SpikingShopInsight[];
  opportunityKeywords: OpportunityKeywordInsight[];
  minedTags: MinedTagInsight[];
}

interface CpanelAnalyticsRaw {
  warehouse_counts?: Record<string, number>;
  variations?: Array<Record<string, unknown>>;
  repeat_buyers?: Array<Record<string, unknown>>;
  buyer_summary?: {
    total_orders?: number;
    unique_buyers?: number;
    repeat_buyers?: number;
  };
  country_profit?: Array<Record<string, unknown>>;
  seo_summary?: {
    total_listings?: number;
    missing_video?: number;
    low_tags?: number;
    short_title?: number;
    short_desc?: number;
    low_stock?: number;
  };
  seo_issues?: Array<Record<string, unknown>>;
}

function safeDaysSince(iso?: string | null): number | null {
  if (!iso) return null;
  const ts = Date.parse(iso);
  if (!Number.isFinite(ts) || ts <= 0) return null;
  const days = Math.floor((Date.now() - ts) / 86_400_000);
  return days >= 0 ? days : null;
}

function buildSeoIssuesList(item: {
  video_count: number;
  tag_count: number;
  title_len: number;
  desc_len: number;
  quantity: number;
}): string[] {
  const issues: string[] = [];
  if (item.video_count <= 0) issues.push('Video yok');
  if (item.tag_count < 13) issues.push(`${item.tag_count}/13 Etiket`);
  if (item.title_len < 60) issues.push('Kısa Başlık');
  if (item.desc_len < 250) issues.push('Kısa Açıklama');
  if (item.quantity <= 3) issues.push('Düşük Stok');
  return issues;
}

async function computeSharedRadarSlices() {
  const admin = createAdminClient();

  const [
    trackedListingsRes,
    poolListingsRes,
    trackedShopsRes,
    poolShopsRes,
    kwSnapRes,
    watchlistRes,
  ] = await Promise.all([
    admin
      .from('etsy_tracked_listings')
      .select(
        'listing_id, shop_id, shop_name, source_keyword, title, price, currency_code, views, num_favorers, quantity, state, last_delta_views, last_delta_favs, last_checked_date'
      )
      .eq('is_active', true)
      .order('last_delta_views', { ascending: false })
      .order('last_delta_favs', { ascending: false })
      .order('num_favorers', { ascending: false })
      .limit(120),
    admin
      .from('etsy_listings_pool')
      .select(
        'listing_id, shop_id, shop_name, title, description, price, currency_code, views, num_favorers, quantity, is_digital, tags, image_url, url, creation_timestamp, raw_data, last_seen_at'
      )
      .order('num_favorers', { ascending: false })
      .order('views', { ascending: false })
      .limit(250),
    admin
      .from('etsy_tracked_shops')
      .select(
        'shop_id, shop_name, source_keyword, transaction_sold_count, listing_active_count, review_count, review_average, last_delta_sales, last_delta_reviews, last_synced_date'
      )
      .eq('is_active', true)
      .order('last_delta_sales', { ascending: false })
      .order('transaction_sold_count', { ascending: false })
      .limit(60),
    admin
      .from('etsy_shops_pool')
      .select('shop_id, shop_name, icon_url, url, transaction_sold_count, listing_active_count, review_count, review_average')
      .order('transaction_sold_count', { ascending: false })
      .limit(120),
    admin
      .from('etsy_keyword_daily_snapshots')
      .select('*')
      .order('snapshot_date', { ascending: false })
      .limit(300),
    admin
      .from('etsy_keyword_watchlist')
      .select('id, keyword, normalized_keyword, category, status, last_total_count, last_fetched_count, last_qualified_count, last_avg_price, last_analyzed_date')
      .limit(600),
  ]);

  const poolListings =
    poolListingsRes.error && isMissingTableError(poolListingsRes.error.code, poolListingsRes.error.message)
      ? []
      : poolListingsRes.data || [];

  const poolById = new Map<number, (typeof poolListings)[number]>();
  for (const row of poolListings) {
    poolById.set(Number(row.listing_id), row);
  }

  // 1. Winners & Velocity Radar
  const trackedListings =
    trackedListingsRes.error && isMissingTableError(trackedListingsRes.error.code, trackedListingsRes.error.message)
      ? []
      : trackedListingsRes.data || [];

  const winnerMap = new Map<number, WinnerListingInsight>();
  for (const tl of trackedListings) {
    const lid = Number(tl.listing_id);
    if (!lid) continue;
    const pool = poolById.get(lid);
    const ageDays = safeDaysSince(pool?.creation_timestamp || null);
    const views = Number(tl.views || 0);
    const favs = Number(tl.num_favorers || 0);
    const dViews = Number(tl.last_delta_views || 0);
    const dFavs = Number(tl.last_delta_favs || 0);
    const favsPerDay = ageDays && ageDays > 0 ? favs / ageDays : 0;
    const velocity = Math.round(
      dViews * 0.4 + dFavs * 8 + favsPerDay * 15 + Math.min(40, favs * 0.05)
    );
    const rawTags = Array.isArray(pool?.tags) ? (pool.tags as string[]) : [];

    winnerMap.set(lid, {
      listing_id: lid,
      shop_id: tl.shop_id ? Number(tl.shop_id) : pool?.shop_id ? Number(pool.shop_id) : null,
      shop_name: tl.shop_name || pool?.shop_name || null,
      source_keyword: tl.source_keyword || null,
      title: String(tl.title || pool?.title || ''),
      price: Number(tl.price || pool?.price || 0),
      currency_code: String(tl.currency_code || pool?.currency_code || 'USD'),
      views,
      num_favorers: favs,
      last_delta_views: dViews,
      last_delta_favs: dFavs,
      listing_age_days: ageDays,
      is_young_winner: ageDays !== null && ageDays <= 90 && (favs >= 5 || views >= 50),
      is_digital: Boolean(pool?.is_digital),
      velocity_score: Math.max(0, velocity),
      image_url: pool?.image_url ? String(pool.image_url) : null,
      url: pool?.url ? String(pool.url) : `https://www.etsy.com/listing/${lid}`,
      tags: rawTags.slice(0, 13),
      last_checked_date: tl.last_checked_date || null,
    });
  }

  // Enrich with top high-velocity young pool listings not yet in tracked
  for (const p of poolListings) {
    const lid = Number(p.listing_id);
    if (!lid || winnerMap.has(lid)) continue;
    const ageDays = safeDaysSince(p.creation_timestamp);
    const views = Number(p.views || 0);
    const favs = Number(p.num_favorers || 0);
    if (views < 20 && favs < 2) continue;
    const favsPerDay = ageDays && ageDays > 0 ? favs / ageDays : favs * 0.1;
    const velocity = Math.round(favsPerDay * 20 + Math.min(50, favs * 0.08));
    winnerMap.set(lid, {
      listing_id: lid,
      shop_id: p.shop_id ? Number(p.shop_id) : null,
      shop_name: p.shop_name || null,
      source_keyword: null,
      title: String(p.title || ''),
      price: Number(p.price || 0),
      currency_code: String(p.currency_code || 'USD'),
      views,
      num_favorers: favs,
      last_delta_views: 0,
      last_delta_favs: 0,
      listing_age_days: ageDays,
      is_young_winner: ageDays !== null && ageDays <= 90 && (favs >= 5 || views >= 50),
      is_digital: Boolean(p.is_digital),
      velocity_score: Math.max(0, velocity),
      image_url: p.image_url ? String(p.image_url) : null,
      url: p.url ? String(p.url) : `https://www.etsy.com/listing/${lid}`,
      tags: Array.isArray(p.tags) ? (p.tags as string[]).slice(0, 13) : [],
      last_checked_date: null,
    });
  }

  const allWinners = Array.from(winnerMap.values()).sort(
    (a, b) =>
      b.last_delta_views * 2 +
      b.last_delta_favs * 20 +
      b.velocity_score -
      (a.last_delta_views * 2 + a.last_delta_favs * 20 + a.velocity_score)
  );

  const risingListings = allWinners.slice(0, 30);
  const youngWinners = allWinners
    .filter((w) => w.is_young_winner)
    .sort((a, b) => {
      const aRate = (a.num_favorers + 1) / Math.max(1, a.listing_age_days || 30);
      const bRate = (b.num_favorers + 1) / Math.max(1, b.listing_age_days || 30);
      return bRate - aRate;
    })
    .slice(0, 20);

  // 2. Spiking Competitor Shops
  const poolShopMap = new Map<number, { icon_url: string | null; url: string | null }>();
  for (const ps of poolShopsRes.data || []) {
    poolShopMap.set(Number(ps.shop_id), {
      icon_url: ps.icon_url ? String(ps.icon_url) : null,
      url: ps.url ? String(ps.url) : null,
    });
  }

  const trackedShops =
    trackedShopsRes.error && isMissingTableError(trackedShopsRes.error.code, trackedShopsRes.error.message)
      ? []
      : trackedShopsRes.data || [];

  const spikingShops: SpikingShopInsight[] = (
    trackedShops.length > 0 ? trackedShops : poolShopsRes.data || []
  )
    .slice(0, 25)
    .map((sh) => {
      const sid = Number(sh.shop_id);
      const meta = poolShopMap.get(sid);
      const name = String(sh.shop_name || `shop_${sid}`);
      return {
        shop_id: sid,
        shop_name: name,
        source_keyword: 'source_keyword' in sh ? (sh.source_keyword as string | null) : null,
        transaction_sold_count: Number(sh.transaction_sold_count || 0),
        listing_active_count: Number(sh.listing_active_count || 0),
        review_count: Number(sh.review_count || 0),
        review_average: Number(sh.review_average || 0),
        last_delta_sales: 'last_delta_sales' in sh ? Number(sh.last_delta_sales || 0) : 0,
        last_delta_reviews: 'last_delta_reviews' in sh ? Number(sh.last_delta_reviews || 0) : 0,
        icon_url: meta?.icon_url || ('icon_url' in sh ? (sh.icon_url as string | null) : null),
        url: meta?.url || `https://www.etsy.com/shop/${encodeURIComponent(name)}`,
        last_synced_date: 'last_synced_date' in sh ? (sh.last_synced_date as string | null) : null,
      };
    });

  // 3. Opportunity Matrix (latest snapshot per keyword merged with watchlist)
  const watchlistRows =
    watchlistRes.error && isMissingTableError(watchlistRes.error.code, watchlistRes.error.message)
      ? []
      : watchlistRes.data || [];
  const watchlistNormSet = new Set<string>();
  const watchlistByNorm = new Map<string, (typeof watchlistRows)[number]>();
  for (const w of watchlistRows) {
    const norm = String(w.normalized_keyword || '').trim().toLowerCase();
    if (norm) {
      watchlistNormSet.add(norm);
      watchlistByNorm.set(norm, w);
    }
  }

  const latestSnapByNorm = new Map<string, Record<string, unknown>>();
  for (const s of kwSnapRes.data || []) {
    const norm = String(s.normalized_keyword || '').trim().toLowerCase();
    if (norm && !latestSnapByNorm.has(norm)) {
      latestSnapByNorm.set(norm, s as Record<string, unknown>);
    }
  }

  const opportunityKeywords: OpportunityKeywordInsight[] = [];
  for (const [norm, s] of latestSnapByNorm.entries()) {
    const w = watchlistByNorm.get(norm);
    const totalCount = Number(s.etsy_total_count || 0);
    const avgViews = Number(s.avg_views || 0);
    const avgFavs = Number(s.avg_favorers || 0);
    const deltaViews = Number(s.delta_avg_views || 0);
    const deltaFavs = Number(s.delta_avg_favorers || 0);
    const deltaTotal = Number(s.delta_total_count || 0);
    const fetchedCount = Number(s.fetched_count || 0);
    const qualifiedCount = Number(s.qualified_count || 0);

    opportunityKeywords.push({
      watchlist_id: w ? String(w.id) : null,
      keyword: String(s.keyword || norm),
      normalized_keyword: norm,
      category: w?.category ? String(w.category) : null,
      snapshot_date: s.snapshot_date ? String(s.snapshot_date) : null,
      etsy_total_count: totalCount,
      fetched_count: fetchedCount,
      qualified_count: qualifiedCount,
      avg_price: Number(s.avg_price || 0),
      median_price: Number(s.median_price || 0),
      avg_views: avgViews,
      avg_favorers: avgFavs,
      digital_ratio: Number(s.digital_ratio || 0),
      delta_total_count: deltaTotal,
      delta_avg_views: deltaViews,
      delta_avg_favorers: deltaFavs,
      opportunity: computeKeywordOpportunityScore({
        etsyTotalCount: totalCount,
        avgViews,
        avgFavorers: avgFavs,
        deltaAvgViews: deltaViews,
        deltaAvgFavorers: deltaFavs,
        deltaTotalCount: deltaTotal,
        fetchedCount,
        qualifiedCount,
      }),
    });
  }

  opportunityKeywords.sort((a, b) => b.opportunity.score - a.opportunity.score);

  // 4. Auto-Tag Discovery / Long-Tail Mining from high-performing pool listings & related_tags_json
  interface TagAgg {
    display: string;
    occurrences: number;
    sumPrice: number;
    priceCount: number;
    sumViews: number;
    sumFavs: number;
    digitalCount: number;
    sampleListingId: number | null;
    sampleTitle: string | null;
  }

  const tagMap = new Map<string, TagAgg>();
  for (const p of poolListings) {
    const views = Number(p.views || 0);
    const favs = Number(p.num_favorers || 0);
    if (views < 15 && favs < 2) continue;
    const tags = Array.isArray(p.tags) ? (p.tags as unknown[]) : [];
    const seenInListing = new Set<string>();
    for (const rawT of tags) {
      const display = String(rawT || '').trim().replace(/\s+/g, ' ');
      const norm = display.toLowerCase();
      if (norm.length < 3 || norm.length > 80 || seenInListing.has(norm)) continue;
      if (watchlistNormSet.has(norm)) continue;
      seenInListing.add(norm);

      const cur = tagMap.get(norm) || {
        display,
        occurrences: 0,
        sumPrice: 0,
        priceCount: 0,
        sumViews: 0,
        sumFavs: 0,
        digitalCount: 0,
        sampleListingId: Number(p.listing_id) || null,
        sampleTitle: p.title ? String(p.title) : null,
      };
      cur.occurrences += 1;
      const price = Number(p.price || 0);
      if (price > 0) {
        cur.sumPrice += price;
        cur.priceCount += 1;
      }
      cur.sumViews += views;
      cur.sumFavs += favs;
      if (p.is_digital) cur.digitalCount += 1;
      tagMap.set(norm, cur);
    }
  }

  for (const s of Array.from(latestSnapByNorm.values()).slice(0, 50)) {
    const rel = Array.isArray(s.related_tags_json) ? (s.related_tags_json as Array<Record<string, unknown>>) : [];
    for (const entry of rel) {
      const display = String(entry?.tag || '').trim().replace(/\s+/g, ' ');
      const norm = display.toLowerCase();
      if (norm.length < 3 || watchlistNormSet.has(norm)) continue;
      const cur = tagMap.get(norm) || {
        display,
        occurrences: 0,
        sumPrice: 0,
        priceCount: 0,
        sumViews: 0,
        sumFavs: 0,
        digitalCount: 0,
        sampleListingId: null,
        sampleTitle: null,
      };
      cur.occurrences += Math.max(1, Number(entry?.count || 1));
      tagMap.set(norm, cur);
    }
  }

  const minedTags: MinedTagInsight[] = Array.from(tagMap.entries())
    .filter(([, agg]) => agg.occurrences >= 2)
    .map(([norm, agg]) => {
      const avgPrice = agg.priceCount > 0 ? Math.round((agg.sumPrice / agg.priceCount) * 100) / 100 : 0;
      const avgViews = Math.round(agg.sumViews / agg.occurrences);
      const avgFavs = Math.round(agg.sumFavs / agg.occurrences);
      const digitalShare = Math.round((agg.digitalCount / agg.occurrences) * 100);
      const wordCount = norm.split(' ').length;
      const longTailBonus = wordCount >= 2 ? (wordCount >= 3 ? 14 : 8) : 0;
      const discoveryScore = Math.min(
        99,
        Math.round(
          Math.min(35, agg.occurrences * 4) +
            Math.min(30, Math.log10(avgFavs + 1) * 14) +
            Math.min(20, Math.log10(avgViews + 1) * 7) +
            longTailBonus
        )
      );
      return {
        tag: agg.display,
        normalized_tag: norm,
        occurrences: agg.occurrences,
        avg_price: avgPrice,
        avg_views: avgViews,
        avg_favorers: avgFavs,
        digital_share_pct: digitalShare,
        discovery_score: discoveryScore,
        sample_listing_id: agg.sampleListingId,
        sample_title: agg.sampleTitle,
      };
    })
    .sort((a, b) => b.discovery_score - a.discovery_score || b.occurrences - a.occurrences)
    .slice(0, 40);

  return {
    poolListings,
    risingListings,
    youngWinners,
    spikingShops,
    opportunityKeywords,
    minedTags,
  };
}

export async function loadMemberRadarInsights(): Promise<MemberRadarPayload> {
  try {
    const shared = await computeSharedRadarSlices();
    return {
      ok: true,
      risingListings: shared.risingListings.slice(0, 18),
      youngWinners: shared.youngWinners.slice(0, 12),
      spikingShops: shared.spikingShops.slice(0, 12),
      opportunityKeywords: shared.opportunityKeywords.slice(0, 20),
      minedTags: shared.minedTags.slice(0, 20),
    };
  } catch {
    return {
      ok: false,
      risingListings: [],
      youngWinners: [],
      spikingShops: [],
      opportunityKeywords: [],
      minedTags: [],
    };
  }
}

export async function loadAdminIntelInsights(): Promise<AdminIntelInsightsPayload> {
  const [shared, cpanelData] = await Promise.all([
    computeSharedRadarSlices(),
    queryCpanelAnalytics<CpanelAnalyticsRaw>('full'),
  ]);

  const admin = createAdminClient();
  const usingCpanel = Boolean(cpanelData);

  // If cPanel returned deep warehouse rows, map them; otherwise compute from Supabase fallback
  let variations: WarehouseVariationRow[] = [];
  let repeatBuyers: WarehouseRepeatBuyerRow[] = [];
  let buyerSummary = { total_orders: 0, unique_buyers: 0, repeat_buyers: 0 };
  let countryProfit: WarehouseCountryProfitRow[] = [];
  let seoSummary = {
    total_listings: 0,
    missing_video: 0,
    low_tags: 0,
    short_title: 0,
    short_desc: 0,
    low_stock: 0,
  };
  let seoIssues: SeoHealthIssueRow[] = [];

  if (cpanelData) {
    variations = (cpanelData.variations || []).map((v) => ({
      property_name: String(v.property_name || 'Varyasyon'),
      value_name: String(v.value_name || 'Standart'),
      orders_count: Number(v.orders_count || 0),
      units_sold: Number(v.units_sold || 0),
      revenue: Number(v.revenue || 0),
    }));

    repeatBuyers = (cpanelData.repeat_buyers || []).map((b) => ({
      buyer_key: String(b.buyer_key || ''),
      buyer_name: b.buyer_name ? String(b.buyer_name) : null,
      buyer_email: b.buyer_email ? String(b.buyer_email) : null,
      country_iso: b.country_iso ? String(b.country_iso) : null,
      order_count: Number(b.order_count || 0),
      total_spent: Number(b.total_spent || 0),
      currency: String(b.currency || 'USD'),
      last_order_at: b.last_order_at ? String(b.last_order_at) : null,
    }));

    if (cpanelData.buyer_summary) {
      buyerSummary = {
        total_orders: Number(cpanelData.buyer_summary.total_orders || 0),
        unique_buyers: Number(cpanelData.buyer_summary.unique_buyers || 0),
        repeat_buyers: Number(cpanelData.buyer_summary.repeat_buyers || 0),
      };
    }

    countryProfit = (cpanelData.country_profit || []).map((c) => ({
      country_iso: String(c.country_iso || 'UNKNOWN'),
      orders_count: Number(c.orders_count || 0),
      gross_revenue: Number(c.gross_revenue || 0),
      shipping_total: Number(c.shipping_total || 0),
      tax_total: Number(c.tax_total || 0),
      discount_total: Number(c.discount_total || 0),
      fees_total: Number(c.fees_total || 0),
      net_total: Number(c.net_total || 0),
    }));

    if (cpanelData.seo_summary) {
      seoSummary = {
        total_listings: Number(cpanelData.seo_summary.total_listings || 0),
        missing_video: Number(cpanelData.seo_summary.missing_video || 0),
        low_tags: Number(cpanelData.seo_summary.low_tags || 0),
        short_title: Number(cpanelData.seo_summary.short_title || 0),
        short_desc: Number(cpanelData.seo_summary.short_desc || 0),
        low_stock: Number(cpanelData.seo_summary.low_stock || 0),
      };
    }

    seoIssues = (cpanelData.seo_issues || []).map((item) => {
      const mapped = {
        listing_id: Number(item.listing_id || 0),
        shop_name: item.shop_name ? String(item.shop_name) : null,
        title: String(item.title || ''),
        price: Number(item.price || 0),
        currency_code: String(item.currency_code || 'USD'),
        views: Number(item.views || 0),
        num_favorers: Number(item.num_favorers || 0),
        quantity: Number(item.quantity || 0),
        tag_count: Number(item.tag_count || 0),
        video_count: Number(item.video_count || 0),
        title_len: Number(item.title_len || 0),
        desc_len: Number(item.desc_len || 0),
        url: item.url ? String(item.url) : null,
        image_url: item.image_url ? String(item.image_url) : null,
      };
      return {
        ...mapped,
        issues: buildSeoIssuesList(mapped),
      };
    });
  }

  // Fallback / supplement from Supabase when cPanel data is unavailable or empty
  if (!usingCpanel || (countryProfit.length === 0 && variations.length === 0)) {
    const [txRes, receiptsRes, paymentsRes] = await Promise.all([
      admin
        .from('etsy_shop_transactions')
        .select('quantity, price_amount, variations_json')
        .limit(500),
      admin
        .from('etsy_receipts')
        .select(
          'etsy_receipt_id, buyer_user_id, buyer_name, buyer_email, buyer_country_iso, currency, grandtotal_amount, subtotal_amount, total_shipping_cost, total_tax_cost, total_vat_cost, discount_amount, receipt_created_at'
        )
        .limit(500),
      admin
        .from('etsy_shop_payments')
        .select('receipt_id, amount_fees, amount_net, adjusted_fees, adjusted_net')
        .limit(500),
    ]);

    if (variations.length === 0 && !txRes.error && txRes.data) {
      const varMap = new Map<string, WarehouseVariationRow>();
      for (const tx of txRes.data) {
        const qty = Math.max(1, Number(tx.quantity || 1));
        const rev = Number(tx.price_amount || 0) * qty;
        const arr = Array.isArray(tx.variations_json)
          ? (tx.variations_json as Array<Record<string, unknown>>)
          : [];
        for (const v of arr) {
          const prop = String(v?.formatted_name || v?.property_name || 'Varyasyon').trim();
          const val = String(v?.formatted_value || v?.value || 'Standart').trim();
          const key = `${prop}::${val}`;
          const cur = varMap.get(key) || {
            property_name: prop,
            value_name: val,
            orders_count: 0,
            units_sold: 0,
            revenue: 0,
          };
          cur.orders_count += 1;
          cur.units_sold += qty;
          cur.revenue = Math.round((cur.revenue + rev) * 100) / 100;
          varMap.set(key, cur);
        }
      }
      variations = Array.from(varMap.values())
        .sort((a, b) => b.units_sold - a.units_sold || b.revenue - a.revenue)
        .slice(0, 20);
    }

    if (!receiptsRes.error && receiptsRes.data) {
      const payByReceipt = new Map<number, { fees: number; net: number }>();
      for (const p of paymentsRes.data || []) {
        const rid = Number(p.receipt_id || 0);
        if (!rid) continue;
        const fees = Number(p.adjusted_fees ?? p.amount_fees ?? 0);
        const net = Number(p.adjusted_net ?? p.amount_net ?? 0);
        const ex = payByReceipt.get(rid) || { fees: 0, net: 0 };
        payByReceipt.set(rid, { fees: ex.fees + fees, net: ex.net + net });
      }

      const buyerMap = new Map<string, WarehouseRepeatBuyerRow>();
      const countryMap = new Map<string, WarehouseCountryProfitRow>();

      for (const r of receiptsRes.data) {
        const rid = Number(r.etsy_receipt_id || 0);
        const pay = payByReceipt.get(rid);
        const country = String(r.buyer_country_iso || 'UNKNOWN').trim().toUpperCase() || 'UNKNOWN';
        const gross = Number(r.grandtotal_amount || 0);
        const ship = Number(r.total_shipping_cost || 0);
        const tax = Number(r.total_tax_cost || 0) + Number(r.total_vat_cost || 0);
        const disc = Number(r.discount_amount || 0);
        const fees = pay ? pay.fees : 0;
        const net = pay && pay.net > 0 ? pay.net : Number(r.subtotal_amount || gross - tax - ship);

        const cRow = countryMap.get(country) || {
          country_iso: country,
          orders_count: 0,
          gross_revenue: 0,
          shipping_total: 0,
          tax_total: 0,
          discount_total: 0,
          fees_total: 0,
          net_total: 0,
        };
        cRow.orders_count += 1;
        cRow.gross_revenue = Math.round((cRow.gross_revenue + gross) * 100) / 100;
        cRow.shipping_total = Math.round((cRow.shipping_total + ship) * 100) / 100;
        cRow.tax_total = Math.round((cRow.tax_total + tax) * 100) / 100;
        cRow.discount_total = Math.round((cRow.discount_total + disc) * 100) / 100;
        cRow.fees_total = Math.round((cRow.fees_total + fees) * 100) / 100;
        cRow.net_total = Math.round((cRow.net_total + net) * 100) / 100;
        countryMap.set(country, cRow);

        const bKey =
          (r.buyer_user_id ? String(r.buyer_user_id) : '') ||
          (r.buyer_email ? String(r.buyer_email).trim().toLowerCase() : '') ||
          (r.buyer_name ? String(r.buyer_name).trim() : '');
        if (bKey) {
          const bRow = buyerMap.get(bKey) || {
            buyer_key: bKey,
            buyer_name: r.buyer_name ? String(r.buyer_name) : null,
            buyer_email: r.buyer_email ? String(r.buyer_email) : null,
            country_iso: country,
            order_count: 0,
            total_spent: 0,
            currency: String(r.currency || 'USD'),
            last_order_at: r.receipt_created_at ? String(r.receipt_created_at) : null,
          };
          bRow.order_count += 1;
          bRow.total_spent = Math.round((bRow.total_spent + gross) * 100) / 100;
          if (!bRow.buyer_name && r.buyer_name) bRow.buyer_name = String(r.buyer_name);
          if (!bRow.buyer_email && r.buyer_email) bRow.buyer_email = String(r.buyer_email);
          buyerMap.set(bKey, bRow);
        }
      }

      if (countryProfit.length === 0) {
        countryProfit = Array.from(countryMap.values())
          .sort((a, b) => b.gross_revenue - a.gross_revenue)
          .slice(0, 20);
      }
      if (repeatBuyers.length === 0) {
        const allBuyers = Array.from(buyerMap.values());
        repeatBuyers = allBuyers
          .filter((b) => b.order_count >= 2)
          .sort((a, b) => b.total_spent - a.total_spent)
          .slice(0, 20);
        buyerSummary = {
          total_orders: receiptsRes.data.length,
          unique_buyers: allBuyers.length,
          repeat_buyers: allBuyers.filter((b) => b.order_count >= 2).length,
        };
      }
    }
  }

  // Fallback SEO Health Audit from Supabase etsy_listings_pool when cPanel seoIssues is empty
  if (seoIssues.length === 0 && shared.poolListings.length > 0) {
    let missingVideo = 0;
    let lowTags = 0;
    let shortTitle = 0;
    let shortDesc = 0;
    let lowStock = 0;
    const audited: SeoHealthIssueRow[] = [];

    for (const p of shared.poolListings) {
      const rawObj =
        p.raw_data && typeof p.raw_data === 'object'
          ? (p.raw_data as Record<string, unknown>)
          : {};
      const videos = Array.isArray(rawObj.videos) ? rawObj.videos : [];
      const tags = Array.isArray(p.tags) ? p.tags : [];
      const titleStr = String(p.title || '');
      const descStr = String(p.description || rawObj.description || '');
      const qty = Number(p.quantity || 0);

      const videoCount = videos.length;
      const tagCount = tags.length;
      const titleLen = titleStr.length;
      const descLen = descStr.length;

      if (videoCount === 0) missingVideo += 1;
      if (tagCount < 13) lowTags += 1;
      if (titleLen < 60) shortTitle += 1;
      if (descLen < 250) shortDesc += 1;
      if (qty <= 3) lowStock += 1;

      const issues = buildSeoIssuesList({
        video_count: videoCount,
        tag_count: tagCount,
        title_len: titleLen,
        desc_len: descLen,
        quantity: qty,
      });

      if (issues.length > 0) {
        audited.push({
          listing_id: Number(p.listing_id),
          shop_name: p.shop_name ? String(p.shop_name) : null,
          title: titleStr,
          price: Number(p.price || 0),
          currency_code: String(p.currency_code || 'USD'),
          views: Number(p.views || 0),
          num_favorers: Number(p.num_favorers || 0),
          quantity: qty,
          tag_count: tagCount,
          video_count: videoCount,
          title_len: titleLen,
          desc_len: descLen,
          issues,
          url: p.url ? String(p.url) : null,
          image_url: p.image_url ? String(p.image_url) : null,
        });
      }
    }

    seoSummary = {
      total_listings: shared.poolListings.length,
      missing_video: missingVideo,
      low_tags: lowTags,
      short_title: shortTitle,
      short_desc: shortDesc,
      low_stock: lowStock,
    };
    seoIssues = audited.slice(0, 35);
  }

  return {
    ok: true,
    warehouseSource: usingCpanel ? 'cpanel_postgres' : 'supabase',
    warehouseCounts: (cpanelData?.warehouse_counts as Record<string, number>) || {},
    risingListings: shared.risingListings,
    youngWinners: shared.youngWinners,
    spikingShops: shared.spikingShops,
    opportunityKeywords: shared.opportunityKeywords,
    minedTags: shared.minedTags,
    variations,
    repeatBuyers,
    buyerSummary,
    countryProfit,
    seoSummary,
    seoIssues,
  };
}
