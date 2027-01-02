-- =====================================================================
-- 0029_etsy_raw_sync_archive.sql
-- Complete Raw JSON Sync Archive & Deep Seller Data Columns (v3.1.0)
-- Ensures ZERO data loss: every Etsy JSON payload captured by the
-- extension (passive or active) or fetched via Etsy Open API v3 is
-- archived in full for background processing, audit, and export.
-- =====================================================================

-- 1. Raw JSON Sync Archive Table (stores full raw JSONB per capture)
CREATE TABLE IF NOT EXISTS public.etsy_raw_sync_payloads (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  etsy_connection_id UUID REFERENCES public.etsy_connections(id) ON DELETE SET NULL,
  etsy_shop_id BIGINT,
  shop_name TEXT,
  category TEXT NOT NULL,
  source_type TEXT NOT NULL DEFAULT 'extension'
    CHECK (source_type IN ('extension_passive', 'extension_active', 'etsy_open_api', 'extension')),
  endpoint_path TEXT,
  payload_hash TEXT,
  byte_size INTEGER NOT NULL DEFAULT 0,
  item_count INTEGER NOT NULL DEFAULT 0,
  raw_json JSONB NOT NULL DEFAULT '{}'::jsonb,
  captured_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_etsy_raw_sync_user_cat_date
  ON public.etsy_raw_sync_payloads (user_id, category, captured_at DESC);

CREATE INDEX IF NOT EXISTS idx_etsy_raw_sync_shop_date
  ON public.etsy_raw_sync_payloads (etsy_shop_id, captured_at DESC);

CREATE INDEX IF NOT EXISTS idx_etsy_raw_sync_hash
  ON public.etsy_raw_sync_payloads (user_id, payload_hash);

ALTER TABLE public.etsy_raw_sync_payloads ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS etsy_raw_sync_select_own_or_admin ON public.etsy_raw_sync_payloads;
CREATE POLICY etsy_raw_sync_select_own_or_admin ON public.etsy_raw_sync_payloads
  FOR SELECT USING (auth.uid() = user_id OR public.is_admin());

-- 2. Extend etsy_ads_snapshots with daily budget & per-listing ad performance JSONB
ALTER TABLE public.etsy_ads_snapshots
  ADD COLUMN IF NOT EXISTS daily_budget NUMERIC(12,2) NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS per_listing_json JSONB NOT NULL DEFAULT '[]'::jsonb;

-- 3. Extend etsy_shop_stats_snapshots with daily series & per-listing stats JSONB
ALTER TABLE public.etsy_shop_stats_snapshots
  ADD COLUMN IF NOT EXISTS daily_series_json JSONB NOT NULL DEFAULT '[]'::jsonb,
  ADD COLUMN IF NOT EXISTS per_listing_stats_json JSONB NOT NULL DEFAULT '[]'::jsonb;

-- 4. Extend etsy_listings_pool with full gallery images, videos & extra metadata JSONB
ALTER TABLE public.etsy_listings_pool
  ADD COLUMN IF NOT EXISTS all_images_json JSONB NOT NULL DEFAULT '[]'::jsonb,
  ADD COLUMN IF NOT EXISTS videos_json JSONB NOT NULL DEFAULT '[]'::jsonb,
  ADD COLUMN IF NOT EXISTS metadata_json JSONB NOT NULL DEFAULT '{}'::jsonb;
