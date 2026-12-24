-- =====================================================================
-- 0018_etsy_daily_snapshots_and_full_intel.sql
-- Longitudinal Daily Tracking & Full Etsy Open API v3 Intelligence:
-- 1. etsy_shop_daily_snapshots: One row per (etsy_connection_id, date)
--    capturing shop KPIs, listing state counts, policies, sections,
--    shipping/return/readiness profiles, production partners, holiday
--    preferences, non-PII receipts/ledger summaries, and daily deltas.
-- 2. etsy_listing_daily_snapshots: One row per (listing_id, date)
--    tracking views, favorers, price, quantity, state, and daily deltas.
-- 3. etsy_taxonomy_cache: Cached seller/buyer taxonomy trees & props.
-- =====================================================================

-- 1. Daily Connected Shop Snapshots (NO buyer PII stored)
CREATE TABLE IF NOT EXISTS public.etsy_shop_daily_snapshots (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  etsy_connection_id UUID NOT NULL REFERENCES public.etsy_connections(id) ON DELETE CASCADE,
  etsy_shop_id BIGINT NOT NULL,
  snapshot_date DATE NOT NULL,
  currency_code TEXT NOT NULL DEFAULT 'USD',
  transaction_sold_count INTEGER NOT NULL DEFAULT 0,
  listing_active_count INTEGER NOT NULL DEFAULT 0,
  digital_listing_count INTEGER NOT NULL DEFAULT 0,
  inactive_listing_count INTEGER NOT NULL DEFAULT 0,
  draft_listing_count INTEGER NOT NULL DEFAULT 0,
  sold_out_listing_count INTEGER NOT NULL DEFAULT 0,
  expired_listing_count INTEGER NOT NULL DEFAULT 0,
  num_favorers INTEGER NOT NULL DEFAULT 0,
  review_count INTEGER NOT NULL DEFAULT 0,
  review_average NUMERIC(4,2) NOT NULL DEFAULT 0,
  receipts_count_window INTEGER NOT NULL DEFAULT 0,
  gross_revenue_usd NUMERIC(14,2) NOT NULL DEFAULT 0,
  shipping_revenue_usd NUMERIC(14,2) NOT NULL DEFAULT 0,
  discount_total_usd NUMERIC(14,2) NOT NULL DEFAULT 0,
  tax_total_usd NUMERIC(14,2) NOT NULL DEFAULT 0,
  ledger_entry_count INTEGER NOT NULL DEFAULT 0,
  ledger_net_amount NUMERIC(14,2) NOT NULL DEFAULT 0,
  ledger_fees_amount NUMERIC(14,2) NOT NULL DEFAULT 0,
  delta_sales INTEGER NOT NULL DEFAULT 0,
  delta_reviews INTEGER NOT NULL DEFAULT 0,
  delta_favorers INTEGER NOT NULL DEFAULT 0,
  delta_active_listings INTEGER NOT NULL DEFAULT 0,
  delta_revenue_usd NUMERIC(14,2) NOT NULL DEFAULT 0,
  sections_json JSONB NOT NULL DEFAULT '[]'::jsonb,
  policies_json JSONB NOT NULL DEFAULT '{}'::jsonb,
  shipping_profiles_json JSONB NOT NULL DEFAULT '[]'::jsonb,
  return_policies_json JSONB NOT NULL DEFAULT '[]'::jsonb,
  production_partners_json JSONB NOT NULL DEFAULT '[]'::jsonb,
  readiness_profiles_json JSONB NOT NULL DEFAULT '[]'::jsonb,
  holiday_prefs_json JSONB NOT NULL DEFAULT '[]'::jsonb,
  ledger_summary_json JSONB NOT NULL DEFAULT '{}'::jsonb,
  reviews_summary_json JSONB NOT NULL DEFAULT '{}'::jsonb,
  endpoint_status_json JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (etsy_connection_id, snapshot_date)
);

CREATE INDEX IF NOT EXISTS idx_etsy_shop_snapshots_conn_date
  ON public.etsy_shop_daily_snapshots (etsy_connection_id, snapshot_date DESC);

CREATE INDEX IF NOT EXISTS idx_etsy_shop_snapshots_shop_date
  ON public.etsy_shop_daily_snapshots (etsy_shop_id, snapshot_date DESC);

CREATE INDEX IF NOT EXISTS idx_etsy_shop_snapshots_user_date
  ON public.etsy_shop_daily_snapshots (user_id, snapshot_date DESC);

ALTER TABLE public.etsy_shop_daily_snapshots ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS etsy_shop_snapshots_select_own_or_admin ON public.etsy_shop_daily_snapshots;
CREATE POLICY etsy_shop_snapshots_select_own_or_admin ON public.etsy_shop_daily_snapshots
  FOR SELECT USING (auth.uid() = user_id OR public.is_admin());

-- Writes performed strictly by trusted server-side admin client.

-- 2. Daily Listing Snapshots (views/favorites/price/stock trends)
CREATE TABLE IF NOT EXISTS public.etsy_listing_daily_snapshots (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  listing_id BIGINT NOT NULL,
  shop_id BIGINT,
  user_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  snapshot_date DATE NOT NULL,
  state TEXT NOT NULL DEFAULT 'active',
  price NUMERIC(12,2) NOT NULL DEFAULT 0,
  currency_code TEXT NOT NULL DEFAULT 'USD',
  views INTEGER NOT NULL DEFAULT 0,
  num_favorers INTEGER NOT NULL DEFAULT 0,
  quantity INTEGER NOT NULL DEFAULT 0,
  is_digital BOOLEAN NOT NULL DEFAULT FALSE,
  has_variations BOOLEAN NOT NULL DEFAULT FALSE,
  has_video BOOLEAN NOT NULL DEFAULT FALSE,
  delta_views INTEGER NOT NULL DEFAULT 0,
  delta_favs INTEGER NOT NULL DEFAULT 0,
  delta_quantity INTEGER NOT NULL DEFAULT 0,
  inventory_summary_json JSONB NOT NULL DEFAULT '{}'::jsonb,
  files_count INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (listing_id, snapshot_date)
);

CREATE INDEX IF NOT EXISTS idx_etsy_listing_snapshots_shop_date
  ON public.etsy_listing_daily_snapshots (shop_id, snapshot_date DESC);

CREATE INDEX IF NOT EXISTS idx_etsy_listing_snapshots_date
  ON public.etsy_listing_daily_snapshots (snapshot_date DESC);

CREATE INDEX IF NOT EXISTS idx_etsy_listing_snapshots_user_date
  ON public.etsy_listing_daily_snapshots (user_id, snapshot_date DESC);

ALTER TABLE public.etsy_listing_daily_snapshots ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS etsy_listing_snapshots_select_own_or_admin ON public.etsy_listing_daily_snapshots;
CREATE POLICY etsy_listing_snapshots_select_own_or_admin ON public.etsy_listing_daily_snapshots
  FOR SELECT USING (auth.uid() = user_id OR public.is_admin());

-- 3. Seller / Buyer Taxonomy & Properties Cache
CREATE TABLE IF NOT EXISTS public.etsy_taxonomy_cache (
  cache_key TEXT PRIMARY KEY,
  taxonomy_type TEXT NOT NULL CHECK (taxonomy_type IN ('seller', 'buyer', 'shipping_carriers')),
  taxonomy_id BIGINT,
  payload_json JSONB NOT NULL DEFAULT '{}'::jsonb,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE public.etsy_taxonomy_cache ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS etsy_taxonomy_cache_read_auth ON public.etsy_taxonomy_cache;
CREATE POLICY etsy_taxonomy_cache_read_auth ON public.etsy_taxonomy_cache
  FOR SELECT USING (auth.role() = 'authenticated' OR public.is_admin());
