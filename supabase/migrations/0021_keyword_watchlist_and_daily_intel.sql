-- =====================================================================
-- 0021_keyword_watchlist_and_daily_intel.sql
-- Automated Daily Keyword, Shop Expansion & Listing Delta Tracking:
-- 1. etsy_keyword_watchlist: Keywords uploaded via Excel/CSV or added manually
--    with per-keyword quality thresholds (min_views, min_favorers, min_shop_sales).
-- 2. etsy_keyword_daily_snapshots: Daily aggregate keyword stats, deltas,
--    related tags, taxonomy distribution, and top shops.
-- 3. etsy_tracked_listings: Qualifying listings promoted for daily batch
--    re-checks (low-signal/empty listings are excluded automatically).
-- 4. etsy_tracked_shops: Qualifying shops discovered via keywords/listings
--    whose full active catalog is synced & snapshotted daily.
-- 5. etsy_competitor_daily_snapshots: Daily shop KPIs & deltas.
-- 6. etsy_automation_runs: Audit log of cron & manual automation batches.
-- =====================================================================

-- 1. Keyword Watchlist
CREATE TABLE IF NOT EXISTS public.etsy_keyword_watchlist (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  keyword TEXT NOT NULL,
  normalized_keyword TEXT NOT NULL UNIQUE,
  category TEXT,
  source_batch TEXT,
  status TEXT NOT NULL DEFAULT 'active'
    CHECK (status IN ('active', 'paused')),
  priority INTEGER NOT NULL DEFAULT 10,
  min_views INTEGER NOT NULL DEFAULT 20,
  min_favorers INTEGER NOT NULL DEFAULT 2,
  min_shop_sales INTEGER NOT NULL DEFAULT 5,
  max_results INTEGER NOT NULL DEFAULT 100,
  last_analyzed_date DATE,
  last_analyzed_at TIMESTAMPTZ,
  last_total_count INTEGER NOT NULL DEFAULT 0,
  last_fetched_count INTEGER NOT NULL DEFAULT 0,
  last_qualified_count INTEGER NOT NULL DEFAULT 0,
  last_avg_price NUMERIC(12,2) NOT NULL DEFAULT 0,
  run_count INTEGER NOT NULL DEFAULT 0,
  last_error TEXT,
  created_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_kw_watchlist_status_date
  ON public.etsy_keyword_watchlist (status, last_analyzed_date ASC NULLS FIRST, priority DESC);

ALTER TABLE public.etsy_keyword_watchlist ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS etsy_kw_watchlist_admin_all ON public.etsy_keyword_watchlist;
CREATE POLICY etsy_kw_watchlist_admin_all ON public.etsy_keyword_watchlist
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

-- 2. Daily Keyword Snapshots
CREATE TABLE IF NOT EXISTS public.etsy_keyword_daily_snapshots (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  watchlist_id UUID REFERENCES public.etsy_keyword_watchlist(id) ON DELETE SET NULL,
  keyword TEXT NOT NULL,
  normalized_keyword TEXT NOT NULL,
  snapshot_date DATE NOT NULL,
  etsy_total_count INTEGER NOT NULL DEFAULT 0,
  fetched_count INTEGER NOT NULL DEFAULT 0,
  qualified_count INTEGER NOT NULL DEFAULT 0,
  skipped_low_signal INTEGER NOT NULL DEFAULT 0,
  avg_price NUMERIC(12,2) NOT NULL DEFAULT 0,
  median_price NUMERIC(12,2) NOT NULL DEFAULT 0,
  total_views BIGINT NOT NULL DEFAULT 0,
  total_favorites BIGINT NOT NULL DEFAULT 0,
  avg_views INTEGER NOT NULL DEFAULT 0,
  avg_favorers INTEGER NOT NULL DEFAULT 0,
  digital_ratio NUMERIC(5,2) NOT NULL DEFAULT 0,
  delta_total_count INTEGER NOT NULL DEFAULT 0,
  delta_avg_views INTEGER NOT NULL DEFAULT 0,
  delta_avg_favorers INTEGER NOT NULL DEFAULT 0,
  related_tags_json JSONB NOT NULL DEFAULT '[]'::jsonb,
  taxonomy_distribution_json JSONB NOT NULL DEFAULT '[]'::jsonb,
  top_shops_json JSONB NOT NULL DEFAULT '[]'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (normalized_keyword, snapshot_date)
);

CREATE INDEX IF NOT EXISTS idx_kw_daily_date
  ON public.etsy_keyword_daily_snapshots (snapshot_date DESC, normalized_keyword);

ALTER TABLE public.etsy_keyword_daily_snapshots ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS etsy_kw_daily_admin_all ON public.etsy_keyword_daily_snapshots;
CREATE POLICY etsy_kw_daily_admin_all ON public.etsy_keyword_daily_snapshots
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

-- 3. Qualifying Tracked Listings
CREATE TABLE IF NOT EXISTS public.etsy_tracked_listings (
  listing_id BIGINT PRIMARY KEY,
  shop_id BIGINT,
  shop_name TEXT,
  source_keyword TEXT,
  title TEXT NOT NULL DEFAULT '',
  price NUMERIC(12,2) NOT NULL DEFAULT 0,
  currency_code TEXT NOT NULL DEFAULT 'USD',
  views INTEGER NOT NULL DEFAULT 0,
  num_favorers INTEGER NOT NULL DEFAULT 0,
  quantity INTEGER NOT NULL DEFAULT 0,
  state TEXT NOT NULL DEFAULT 'active',
  last_delta_views INTEGER NOT NULL DEFAULT 0,
  last_delta_favs INTEGER NOT NULL DEFAULT 0,
  stale_days INTEGER NOT NULL DEFAULT 0,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  first_seen_date DATE NOT NULL DEFAULT CURRENT_DATE,
  last_checked_date DATE,
  last_checked_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_tracked_listings_due
  ON public.etsy_tracked_listings (is_active, last_checked_date ASC NULLS FIRST, num_favorers DESC);

CREATE INDEX IF NOT EXISTS idx_tracked_listings_shop
  ON public.etsy_tracked_listings (shop_id);

ALTER TABLE public.etsy_tracked_listings ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS etsy_tracked_listings_admin_all ON public.etsy_tracked_listings;
CREATE POLICY etsy_tracked_listings_admin_all ON public.etsy_tracked_listings
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

-- 4. Qualifying Tracked Shops (Competitor & Discovered Shops)
CREATE TABLE IF NOT EXISTS public.etsy_tracked_shops (
  shop_id BIGINT PRIMARY KEY,
  shop_name TEXT NOT NULL,
  source_keyword TEXT,
  transaction_sold_count INTEGER NOT NULL DEFAULT 0,
  listing_active_count INTEGER NOT NULL DEFAULT 0,
  review_count INTEGER NOT NULL DEFAULT 0,
  review_average NUMERIC(4,2) NOT NULL DEFAULT 0,
  num_favorers INTEGER NOT NULL DEFAULT 0,
  last_delta_sales INTEGER NOT NULL DEFAULT 0,
  last_delta_reviews INTEGER NOT NULL DEFAULT 0,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  first_seen_date DATE NOT NULL DEFAULT CURRENT_DATE,
  last_synced_date DATE,
  last_synced_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_tracked_shops_due
  ON public.etsy_tracked_shops (is_active, last_synced_date ASC NULLS FIRST, transaction_sold_count DESC);

ALTER TABLE public.etsy_tracked_shops ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS etsy_tracked_shops_admin_all ON public.etsy_tracked_shops;
CREATE POLICY etsy_tracked_shops_admin_all ON public.etsy_tracked_shops
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

-- 5. Daily Discovered / Competitor Shop Snapshots
CREATE TABLE IF NOT EXISTS public.etsy_competitor_daily_snapshots (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  shop_id BIGINT NOT NULL,
  shop_name TEXT NOT NULL,
  snapshot_date DATE NOT NULL,
  transaction_sold_count INTEGER NOT NULL DEFAULT 0,
  listing_active_count INTEGER NOT NULL DEFAULT 0,
  review_count INTEGER NOT NULL DEFAULT 0,
  review_average NUMERIC(4,2) NOT NULL DEFAULT 0,
  num_favorers INTEGER NOT NULL DEFAULT 0,
  delta_sales INTEGER NOT NULL DEFAULT 0,
  delta_reviews INTEGER NOT NULL DEFAULT 0,
  delta_listings INTEGER NOT NULL DEFAULT 0,
  qualified_listings_synced INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (shop_id, snapshot_date)
);

CREATE INDEX IF NOT EXISTS idx_comp_daily_shop_date
  ON public.etsy_competitor_daily_snapshots (shop_id, snapshot_date DESC);

ALTER TABLE public.etsy_competitor_daily_snapshots ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS etsy_comp_daily_admin_all ON public.etsy_competitor_daily_snapshots;
CREATE POLICY etsy_comp_daily_admin_all ON public.etsy_competitor_daily_snapshots
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

-- 6. Automation Run Audit Log
CREATE TABLE IF NOT EXISTS public.etsy_automation_runs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  trigger_type TEXT NOT NULL DEFAULT 'cron'
    CHECK (trigger_type IN ('cron', 'manual')),
  keywords_processed INTEGER NOT NULL DEFAULT 0,
  shops_expanded INTEGER NOT NULL DEFAULT 0,
  listings_refreshed INTEGER NOT NULL DEFAULT 0,
  new_qualified_listings INTEGER NOT NULL DEFAULT 0,
  skipped_low_signal INTEGER NOT NULL DEFAULT 0,
  errors_count INTEGER NOT NULL DEFAULT 0,
  details_json JSONB NOT NULL DEFAULT '{}'::jsonb,
  duration_ms INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_automation_runs_created
  ON public.etsy_automation_runs (created_at DESC);

ALTER TABLE public.etsy_automation_runs ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS etsy_automation_runs_admin_all ON public.etsy_automation_runs;
CREATE POLICY etsy_automation_runs_admin_all ON public.etsy_automation_runs
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());
