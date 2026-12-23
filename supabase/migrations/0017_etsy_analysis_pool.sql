-- =====================================================================
-- 0017_etsy_analysis_pool.sql
-- Central Pooled Analysis Storage for Podsy Pro:
-- 1. etsy_analysis_pool: Every search, listing, shop, and AI analysis
--    saved with complete results & metadata. Users see ONLY their own
--    rows; Admins can inspect ALL pooled analyses across the platform.
-- 2. etsy_listings_pool: Deduplicated catalog of all Etsy listings
--    collected across all user searches (admin-only direct access).
-- 3. etsy_shops_pool: Deduplicated catalog of all Etsy shops collected
--    across all user searches (admin-only direct access).
-- =====================================================================

-- 1. Full Analysis Event Pool
CREATE TABLE IF NOT EXISTS public.etsy_analysis_pool (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  analysis_type TEXT NOT NULL
    CHECK (analysis_type IN ('keyword', 'trend', 'competitor', 'market', 'listing', 'shop', 'ai')),
  query TEXT NOT NULL,
  normalized_query TEXT NOT NULL,
  filters_json JSONB NOT NULL DEFAULT '{}'::jsonb,
  total_count INTEGER NOT NULL DEFAULT 0,
  results_count INTEGER NOT NULL DEFAULT 0,
  summary_json JSONB NOT NULL DEFAULT '{}'::jsonb,
  shop_json JSONB,
  results_json JSONB NOT NULL DEFAULT '[]'::jsonb,
  raw_payload JSONB NOT NULL DEFAULT '{}'::jsonb,
  source TEXT NOT NULL DEFAULT 'etsy_api'
    CHECK (source IN ('etsy_api', 'cache', 'ai')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_etsy_analysis_pool_user_date
  ON public.etsy_analysis_pool (user_id, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_etsy_analysis_pool_type_date
  ON public.etsy_analysis_pool (analysis_type, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_etsy_analysis_pool_norm_query
  ON public.etsy_analysis_pool (normalized_query);

CREATE INDEX IF NOT EXISTS idx_etsy_analysis_pool_created
  ON public.etsy_analysis_pool (created_at DESC);

ALTER TABLE public.etsy_analysis_pool ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS etsy_analysis_pool_select_own_or_admin ON public.etsy_analysis_pool;
CREATE POLICY etsy_analysis_pool_select_own_or_admin ON public.etsy_analysis_pool
  FOR SELECT USING (auth.uid() = user_id OR public.is_admin());

DROP POLICY IF EXISTS etsy_analysis_pool_delete_own_or_admin ON public.etsy_analysis_pool;
CREATE POLICY etsy_analysis_pool_delete_own_or_admin ON public.etsy_analysis_pool
  FOR DELETE USING (auth.uid() = user_id OR public.is_admin());

-- Writes are performed exclusively via trusted server-side admin client.

-- 2. Living Listings Intelligence Pool (Deduplicated by Etsy listing_id)
CREATE TABLE IF NOT EXISTS public.etsy_listings_pool (
  listing_id BIGINT PRIMARY KEY,
  shop_id BIGINT,
  shop_name TEXT,
  title TEXT NOT NULL,
  description TEXT,
  price NUMERIC(12,2) NOT NULL DEFAULT 0,
  currency_code TEXT NOT NULL DEFAULT 'USD',
  views INTEGER NOT NULL DEFAULT 0,
  num_favorers INTEGER NOT NULL DEFAULT 0,
  quantity INTEGER NOT NULL DEFAULT 0,
  listing_type TEXT NOT NULL DEFAULT 'physical',
  is_digital BOOLEAN NOT NULL DEFAULT FALSE,
  tags JSONB NOT NULL DEFAULT '[]'::jsonb,
  materials JSONB NOT NULL DEFAULT '[]'::jsonb,
  image_url TEXT,
  images_json JSONB NOT NULL DEFAULT '[]'::jsonb,
  url TEXT,
  taxonomy_id BIGINT,
  creation_timestamp TIMESTAMPTZ,
  last_modified_timestamp TIMESTAMPTZ,
  raw_data JSONB NOT NULL DEFAULT '{}'::jsonb,
  seen_count INTEGER NOT NULL DEFAULT 1,
  first_seen_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  last_seen_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  last_fetched_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL
);

CREATE INDEX IF NOT EXISTS idx_etsy_listings_pool_last_seen
  ON public.etsy_listings_pool (last_seen_at DESC);

CREATE INDEX IF NOT EXISTS idx_etsy_listings_pool_views
  ON public.etsy_listings_pool (views DESC);

CREATE INDEX IF NOT EXISTS idx_etsy_listings_pool_favs
  ON public.etsy_listings_pool (num_favorers DESC);

CREATE INDEX IF NOT EXISTS idx_etsy_listings_pool_shop
  ON public.etsy_listings_pool (shop_id);

CREATE INDEX IF NOT EXISTS idx_etsy_listings_pool_digital
  ON public.etsy_listings_pool (is_digital);

ALTER TABLE public.etsy_listings_pool ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS etsy_listings_pool_admin_all ON public.etsy_listings_pool;
CREATE POLICY etsy_listings_pool_admin_all ON public.etsy_listings_pool
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

-- 3. Living Shops Intelligence Pool (Deduplicated by Etsy shop_id)
CREATE TABLE IF NOT EXISTS public.etsy_shops_pool (
  shop_id BIGINT PRIMARY KEY,
  shop_name TEXT NOT NULL,
  title TEXT,
  url TEXT,
  icon_url TEXT,
  currency_code TEXT NOT NULL DEFAULT 'USD',
  transaction_sold_count INTEGER NOT NULL DEFAULT 0,
  listing_active_count INTEGER NOT NULL DEFAULT 0,
  review_count INTEGER NOT NULL DEFAULT 0,
  review_average NUMERIC(4,2) NOT NULL DEFAULT 0,
  raw_data JSONB NOT NULL DEFAULT '{}'::jsonb,
  seen_count INTEGER NOT NULL DEFAULT 1,
  first_seen_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  last_seen_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  last_fetched_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL
);

CREATE INDEX IF NOT EXISTS idx_etsy_shops_pool_sales
  ON public.etsy_shops_pool (transaction_sold_count DESC);

CREATE INDEX IF NOT EXISTS idx_etsy_shops_pool_last_seen
  ON public.etsy_shops_pool (last_seen_at DESC);

ALTER TABLE public.etsy_shops_pool ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS etsy_shops_pool_admin_all ON public.etsy_shops_pool;
CREATE POLICY etsy_shops_pool_admin_all ON public.etsy_shops_pool
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());
