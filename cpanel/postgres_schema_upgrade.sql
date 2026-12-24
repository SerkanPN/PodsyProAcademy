-- =====================================================================
-- Podsy Pro — PostgreSQL 10.23 Schema Upgrade Script
-- Target DB : podsypro_v03
-- Target Sch: podsypro_v03serkan
--
-- Safe & idempotent: preserves ALL existing rows, repairs double-encoded
-- JSON in transactions.variations, widens numeric(10,2) money columns
-- for high-value currencies (e.g. IDR), adds missing Etsy Open API v3
-- columns, relaxes outdated CHECK constraints, and creates missing
-- archive/snapshot/moderation tables (including user_designs).
--
-- Compatible with PostgreSQL 10.23 (no built-in gen_random_uuid() required;
-- UUIDs are generated server-side by cpanel/etsy_ingest.php or app code).
-- =====================================================================

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.schemata WHERE schema_name = 'podsypro_v03serkan'
  ) THEN
    EXECUTE 'CREATE SCHEMA podsypro_v03serkan';
  END IF;
END;
$$;
SET search_path TO podsypro_v03serkan, public;

-- Ensure trigger function exists (only create if missing; avoids ownership error)
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_proc p
    JOIN pg_namespace n ON n.oid = p.pronamespace
    WHERE n.nspname = 'podsypro_v03serkan'
      AND p.proname = 'set_updated_at'
  ) THEN
    EXECUTE $fn$
      CREATE FUNCTION podsypro_v03serkan.set_updated_at()
      RETURNS trigger
      LANGUAGE plpgsql
      AS $body$
      BEGIN
        NEW.updated_at = now();
        RETURN NEW;
      END;
      $body$;
    $fn$;
  END IF;
END;
$$;

-- =====================================================================
-- 1. REPAIR EXISTING DATA & WIDEN MONEY COLUMNS
-- =====================================================================

-- Fix double-encoded JSON strings in transactions.variations
-- e.g. '"[{\"property_id\":513,...}]"' -> '[{"property_id":513,...}]'
DO $$
DECLARE
  r RECORD;
  parsed JSONB;
BEGIN
  FOR r IN
    SELECT id, variations
    FROM podsypro_v03serkan.transactions
    WHERE variations IS NOT NULL
      AND jsonb_typeof(variations) = 'string'
  LOOP
    BEGIN
      parsed := (r.variations #>> '{}')::jsonb;
      UPDATE podsypro_v03serkan.transactions
      SET variations = parsed
      WHERE id = r.id;
    EXCEPTION WHEN OTHERS THEN
      -- Skip malformed JSON rows without aborting upgrade
      NULL;
    END;
  END LOOP;
END;
$$;

-- Widen numeric(10,2) money columns -> numeric(14,2) to prevent IDR overflow
ALTER TABLE podsypro_v03serkan.receipts
  ALTER COLUMN grandtotal_amount TYPE numeric(14,2);

ALTER TABLE podsypro_v03serkan.transactions
  ALTER COLUMN price_amount TYPE numeric(14,2);

ALTER TABLE podsypro_v03serkan.ledger_entries
  ALTER COLUMN amount TYPE numeric(14,2),
  ALTER COLUMN balance TYPE numeric(14,2);

ALTER TABLE podsypro_v03serkan.listings
  ALTER COLUMN price_amount TYPE numeric(14,2);

ALTER TABLE podsypro_v03serkan.ads_snapshots
  ALTER COLUMN spend TYPE numeric(14,2),
  ALTER COLUMN revenue_from_ads TYPE numeric(14,2);

ALTER TABLE podsypro_v03serkan.subscription_requests
  ALTER COLUMN amount TYPE numeric(14,2);

ALTER TABLE podsypro_v03serkan.tag_snapshots
  ALTER COLUMN avg_price TYPE numeric(14,2);

ALTER TABLE podsypro_v03serkan.trend_snapshots
  ALTER COLUMN avg_price TYPE numeric(14,2);

-- =====================================================================
-- 2. RELAX OUTDATED CHECK CONSTRAINTS
-- =====================================================================

ALTER TABLE podsypro_v03serkan.shops
  DROP CONSTRAINT IF EXISTS shops_etsy_connection_status_check;
ALTER TABLE podsypro_v03serkan.shops
  ADD CONSTRAINT shops_etsy_connection_status_check
  CHECK (etsy_connection_status = ANY (ARRAY['CONNECTED'::text, 'NEEDS_REAUTH'::text, 'DISCONNECTED'::text]));

ALTER TABLE podsypro_v03serkan.pod_providers
  DROP CONSTRAINT IF EXISTS pod_providers_provider_check;
ALTER TABLE podsypro_v03serkan.pod_providers
  ADD CONSTRAINT pod_providers_provider_check
  CHECK (provider = ANY (ARRAY['printify'::text, 'printful'::text, 'gooten'::text, 'gelato'::text, 'custom'::text]));

ALTER TABLE podsypro_v03serkan.listings
  DROP CONSTRAINT IF EXISTS listings_state_check;
ALTER TABLE podsypro_v03serkan.listings
  ADD CONSTRAINT listings_state_check
  CHECK (state = ANY (ARRAY['active'::text, 'inactive'::text, 'draft'::text, 'expired'::text, 'sold_out'::text, 'edit'::text, 'removed'::text, 'vacation'::text, 'unavailable'::text]));

-- =====================================================================
-- 3. ADD MISSING FULL ETSY API v3 COLUMNS TO EXISTING TABLES
-- =====================================================================

-- 3a. shops (full public & OAuth shop profile + raw_json)
ALTER TABLE podsypro_v03serkan.shops
  ADD COLUMN IF NOT EXISTS title text,
  ADD COLUMN IF NOT EXISTS url text,
  ADD COLUMN IF NOT EXISTS icon_url text,
  ADD COLUMN IF NOT EXISTS currency_code text DEFAULT 'USD'::text,
  ADD COLUMN IF NOT EXISTS num_favorers integer DEFAULT 0,
  ADD COLUMN IF NOT EXISTS digital_listing_count integer DEFAULT 0,
  ADD COLUMN IF NOT EXISTS city text,
  ADD COLUMN IF NOT EXISTS country_iso text,
  ADD COLUMN IF NOT EXISTS languages jsonb DEFAULT '[]'::jsonb,
  ADD COLUMN IF NOT EXISTS announcement text,
  ADD COLUMN IF NOT EXISTS sale_message text,
  ADD COLUMN IF NOT EXISTS digital_sale_message text,
  ADD COLUMN IF NOT EXISTS policy_welcome text,
  ADD COLUMN IF NOT EXISTS policy_payment text,
  ADD COLUMN IF NOT EXISTS policy_shipping text,
  ADD COLUMN IF NOT EXISTS policy_refunds text,
  ADD COLUMN IF NOT EXISTS policy_additional text,
  ADD COLUMN IF NOT EXISTS policy_privacy text,
  ADD COLUMN IF NOT EXISTS is_vacation boolean DEFAULT false,
  ADD COLUMN IF NOT EXISTS vacation_message text,
  ADD COLUMN IF NOT EXISTS accepts_custom_requests boolean DEFAULT false,
  ADD COLUMN IF NOT EXISTS is_shop_us_based boolean DEFAULT false,
  ADD COLUMN IF NOT EXISTS token_expires_at timestamp with time zone,
  ADD COLUMN IF NOT EXISTS supabase_user_id text,
  ADD COLUMN IF NOT EXISTS etsy_connection_id text,
  ADD COLUMN IF NOT EXISTS seen_count integer NOT NULL DEFAULT 1,
  ADD COLUMN IF NOT EXISTS last_seen_at timestamp with time zone DEFAULT now(),
  ADD COLUMN IF NOT EXISTS raw_json jsonb DEFAULT '{}'::jsonb;

CREATE INDEX IF NOT EXISTS idx_shops_etsy_conn_id
  ON podsypro_v03serkan.shops (etsy_connection_id);
CREATE INDEX IF NOT EXISTS idx_shops_last_seen
  ON podsypro_v03serkan.shops (last_seen_at DESC);

-- 3b. listings (full Etsy listing fields + engagement + raw_json)
ALTER TABLE podsypro_v03serkan.listings
  ADD COLUMN IF NOT EXISTS etsy_shop_id bigint,
  ADD COLUMN IF NOT EXISTS shop_name text,
  ADD COLUMN IF NOT EXISTS views integer DEFAULT 0,
  ADD COLUMN IF NOT EXISTS quantity integer DEFAULT 0,
  ADD COLUMN IF NOT EXISTS listing_type text DEFAULT 'physical'::text,
  ADD COLUMN IF NOT EXISTS is_digital boolean DEFAULT false,
  ADD COLUMN IF NOT EXISTS who_made text,
  ADD COLUMN IF NOT EXISTS when_made text,
  ADD COLUMN IF NOT EXISTS is_customizable boolean DEFAULT false,
  ADD COLUMN IF NOT EXISTS is_personalizable boolean DEFAULT false,
  ADD COLUMN IF NOT EXISTS has_variations boolean DEFAULT false,
  ADD COLUMN IF NOT EXISTS should_auto_renew boolean DEFAULT false,
  ADD COLUMN IF NOT EXISTS is_supply boolean DEFAULT false,
  ADD COLUMN IF NOT EXISTS processing_min integer,
  ADD COLUMN IF NOT EXISTS processing_max integer,
  ADD COLUMN IF NOT EXISTS featured_rank integer,
  ADD COLUMN IF NOT EXISTS language text,
  ADD COLUMN IF NOT EXISTS url text,
  ADD COLUMN IF NOT EXISTS image_url text,
  ADD COLUMN IF NOT EXISTS images_json jsonb DEFAULT '[]'::jsonb,
  ADD COLUMN IF NOT EXISTS videos_json jsonb DEFAULT '[]'::jsonb,
  ADD COLUMN IF NOT EXISTS properties_json jsonb DEFAULT '[]'::jsonb,
  ADD COLUMN IF NOT EXISTS variation_images_json jsonb DEFAULT '[]'::jsonb,
  ADD COLUMN IF NOT EXISTS translations_json jsonb DEFAULT '[]'::jsonb,
  ADD COLUMN IF NOT EXISTS creation_timestamp timestamp with time zone,
  ADD COLUMN IF NOT EXISTS last_modified_timestamp timestamp with time zone,
  ADD COLUMN IF NOT EXISTS ending_timestamp timestamp with time zone,
  ADD COLUMN IF NOT EXISTS seen_count integer NOT NULL DEFAULT 1,
  ADD COLUMN IF NOT EXISTS last_seen_at timestamp with time zone DEFAULT now(),
  ADD COLUMN IF NOT EXISTS raw_json jsonb DEFAULT '{}'::jsonb;

CREATE INDEX IF NOT EXISTS idx_listings_etsy_shop_id
  ON podsypro_v03serkan.listings (etsy_shop_id);
CREATE INDEX IF NOT EXISTS idx_listings_views
  ON podsypro_v03serkan.listings (views DESC);
CREATE INDEX IF NOT EXISTS idx_listings_favorers
  ON podsypro_v03serkan.listings (num_favorers DESC);
CREATE INDEX IF NOT EXISTS idx_listings_last_seen
  ON podsypro_v03serkan.listings (last_seen_at DESC);

-- 3c. listing_inventory
ALTER TABLE podsypro_v03serkan.listing_inventory
  ADD COLUMN IF NOT EXISTS etsy_listing_id bigint,
  ADD COLUMN IF NOT EXISTS files_count integer DEFAULT 0,
  ADD COLUMN IF NOT EXISTS files_json jsonb DEFAULT '[]'::jsonb,
  ADD COLUMN IF NOT EXISTS raw_json jsonb DEFAULT '{}'::jsonb;

CREATE UNIQUE INDEX IF NOT EXISTS uniq_listing_inventory_listing_product
  ON podsypro_v03serkan.listing_inventory (listing_id, COALESCE(etsy_product_id, 0));

-- 3d. receipts (ALL Etsy ShopReceipt fields: buyer info, address, messages, gift, refunds, shipments, raw JSON)
ALTER TABLE podsypro_v03serkan.receipts
  ADD COLUMN IF NOT EXISTS etsy_shop_id bigint,
  ADD COLUMN IF NOT EXISTS etsy_connection_id text,
  ADD COLUMN IF NOT EXISTS supabase_user_id text,
  ADD COLUMN IF NOT EXISTS receipt_type integer,
  ADD COLUMN IF NOT EXISTS seller_user_id bigint,
  ADD COLUMN IF NOT EXISTS seller_email text,
  ADD COLUMN IF NOT EXISTS buyer_user_id bigint,
  ADD COLUMN IF NOT EXISTS buyer_name text,
  ADD COLUMN IF NOT EXISTS buyer_email text,
  ADD COLUMN IF NOT EXISTS first_line text,
  ADD COLUMN IF NOT EXISTS second_line text,
  ADD COLUMN IF NOT EXISTS city text,
  ADD COLUMN IF NOT EXISTS state text,
  ADD COLUMN IF NOT EXISTS zip text,
  ADD COLUMN IF NOT EXISTS country_iso text,
  ADD COLUMN IF NOT EXISTS formatted_address text,
  ADD COLUMN IF NOT EXISTS payment_method text,
  ADD COLUMN IF NOT EXISTS payment_email text,
  ADD COLUMN IF NOT EXISTS message_from_seller text,
  ADD COLUMN IF NOT EXISTS message_from_buyer text,
  ADD COLUMN IF NOT EXISTS message_from_payment text,
  ADD COLUMN IF NOT EXISTS is_gift boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS gift_message text,
  ADD COLUMN IF NOT EXISTS gift_sender text,
  ADD COLUMN IF NOT EXISTS gift_wrap_price numeric(14,2) NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS subtotal_amount numeric(14,2) NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS total_price_amount numeric(14,2) NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS total_shipping_cost numeric(14,2) NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS total_tax_cost numeric(14,2) NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS total_vat_cost numeric(14,2) NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS discount_amount numeric(14,2) NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS shipments_json jsonb NOT NULL DEFAULT '[]'::jsonb,
  ADD COLUMN IF NOT EXISTS refunds_json jsonb NOT NULL DEFAULT '[]'::jsonb,
  ADD COLUMN IF NOT EXISTS transactions_json jsonb NOT NULL DEFAULT '[]'::jsonb,
  ADD COLUMN IF NOT EXISTS receipt_updated_at timestamp with time zone,
  ADD COLUMN IF NOT EXISTS raw_receipt_json jsonb NOT NULL DEFAULT '{}'::jsonb;

CREATE INDEX IF NOT EXISTS idx_receipts_etsy_shop_date
  ON podsypro_v03serkan.receipts (etsy_shop_id, create_timestamp DESC);
CREATE INDEX IF NOT EXISTS idx_receipts_buyer_email
  ON podsypro_v03serkan.receipts (buyer_email);
CREATE INDEX IF NOT EXISTS idx_receipts_buyer_user
  ON podsypro_v03serkan.receipts (buyer_user_id);

-- 3e. transactions (full variations, personalization, product_data, SKU, coupons, raw JSON)
ALTER TABLE podsypro_v03serkan.transactions
  ADD COLUMN IF NOT EXISTS etsy_shop_id bigint,
  ADD COLUMN IF NOT EXISTS etsy_connection_id text,
  ADD COLUMN IF NOT EXISTS etsy_receipt_id bigint,
  ADD COLUMN IF NOT EXISTS etsy_listing_id bigint,
  ADD COLUMN IF NOT EXISTS product_id bigint,
  ADD COLUMN IF NOT EXISTS buyer_user_id bigint,
  ADD COLUMN IF NOT EXISTS seller_user_id bigint,
  ADD COLUMN IF NOT EXISTS title text,
  ADD COLUMN IF NOT EXISTS description text,
  ADD COLUMN IF NOT EXISTS transaction_type text,
  ADD COLUMN IF NOT EXISTS shipping_cost_amount numeric(14,2) NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS currency text DEFAULT 'USD'::text,
  ADD COLUMN IF NOT EXISTS is_digital boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS file_data text,
  ADD COLUMN IF NOT EXISTS product_data_json jsonb NOT NULL DEFAULT '[]'::jsonb,
  ADD COLUMN IF NOT EXISTS shipping_method text,
  ADD COLUMN IF NOT EXISTS shipping_upgrade text,
  ADD COLUMN IF NOT EXISTS expected_ship_date timestamp with time zone,
  ADD COLUMN IF NOT EXISTS buyer_coupon numeric(14,2) NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS shop_coupon numeric(14,2) NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS paid_at timestamp with time zone,
  ADD COLUMN IF NOT EXISTS shipped_at timestamp with time zone,
  ADD COLUMN IF NOT EXISTS tx_created_at timestamp with time zone,
  ADD COLUMN IF NOT EXISTS raw_json jsonb NOT NULL DEFAULT '{}'::jsonb,
  ADD COLUMN IF NOT EXISTS synced_at timestamp with time zone DEFAULT now();

CREATE INDEX IF NOT EXISTS idx_transactions_etsy_shop_date
  ON podsypro_v03serkan.transactions (etsy_shop_id, tx_created_at DESC);
CREATE INDEX IF NOT EXISTS idx_transactions_etsy_receipt
  ON podsypro_v03serkan.transactions (etsy_receipt_id);
CREATE INDEX IF NOT EXISTS idx_transactions_etsy_listing
  ON podsypro_v03serkan.transactions (etsy_listing_id);

-- 3f. reviews (full review payload + buyer_user_id + photo + language + raw_json)
-- Allow etsy_review_id to be nullable when Etsy v3 returns transaction_id/review_key instead
ALTER TABLE podsypro_v03serkan.reviews
  ALTER COLUMN etsy_review_id DROP NOT NULL;

ALTER TABLE podsypro_v03serkan.reviews
  ADD COLUMN IF NOT EXISTS review_key text,
  ADD COLUMN IF NOT EXISTS etsy_shop_id bigint,
  ADD COLUMN IF NOT EXISTS etsy_listing_id bigint,
  ADD COLUMN IF NOT EXISTS transaction_id bigint,
  ADD COLUMN IF NOT EXISTS buyer_user_id bigint,
  ADD COLUMN IF NOT EXISTS language text,
  ADD COLUMN IF NOT EXISTS image_url_fullxfull text,
  ADD COLUMN IF NOT EXISTS review_updated_at timestamp with time zone,
  ADD COLUMN IF NOT EXISTS raw_json jsonb NOT NULL DEFAULT '{}'::jsonb,
  ADD COLUMN IF NOT EXISTS synced_at timestamp with time zone DEFAULT now();

CREATE UNIQUE INDEX IF NOT EXISTS uniq_reviews_review_key
  ON podsypro_v03serkan.reviews (review_key)
  WHERE review_key IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_reviews_etsy_shop_rating
  ON podsypro_v03serkan.reviews (etsy_shop_id, rating, create_timestamp DESC);

-- 3g. ledger_entries (dedup key entry_id + full payment adjustments + raw_json)
ALTER TABLE podsypro_v03serkan.ledger_entries
  ADD COLUMN IF NOT EXISTS etsy_shop_id bigint,
  ADD COLUMN IF NOT EXISTS etsy_connection_id text,
  ADD COLUMN IF NOT EXISTS entry_id bigint,
  ADD COLUMN IF NOT EXISTS ledger_id bigint,
  ADD COLUMN IF NOT EXISTS sequence_number bigint,
  ADD COLUMN IF NOT EXISTS ledger_type text,
  ADD COLUMN IF NOT EXISTS reference_type text,
  ADD COLUMN IF NOT EXISTS reference_id text,
  ADD COLUMN IF NOT EXISTS payment_adjustments_json jsonb NOT NULL DEFAULT '[]'::jsonb,
  ADD COLUMN IF NOT EXISTS raw_json jsonb NOT NULL DEFAULT '{}'::jsonb,
  ADD COLUMN IF NOT EXISTS synced_at timestamp with time zone DEFAULT now();

CREATE UNIQUE INDEX IF NOT EXISTS uniq_ledger_shop_entry
  ON podsypro_v03serkan.ledger_entries (etsy_shop_id, entry_id)
  WHERE etsy_shop_id IS NOT NULL AND entry_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_ledger_etsy_shop_date
  ON podsypro_v03serkan.ledger_entries (etsy_shop_id, create_timestamp DESC);

-- 3h. taxonomy_cache
ALTER TABLE podsypro_v03serkan.taxonomy_cache
  ADD COLUMN IF NOT EXISTS taxonomy_type text DEFAULT 'seller'::text,
  ADD COLUMN IF NOT EXISTS payload_json jsonb DEFAULT '{}'::jsonb;

-- =====================================================================
-- 4. CREATE MISSING TABLES REQUIRED BY PODSY PRO
-- =====================================================================

-- 4a. Central Analysis Pool (all user keyword/trend/competitor/market/shop/listing/AI analyses)
CREATE TABLE IF NOT EXISTS podsypro_v03serkan.etsy_analyses (
  id uuid PRIMARY KEY,
  supabase_analysis_id text UNIQUE,
  user_id text NOT NULL,
  analysis_type text NOT NULL,
  query_text text NOT NULL,
  normalized_query text NOT NULL,
  total_count integer NOT NULL DEFAULT 0,
  results_count integer NOT NULL DEFAULT 0,
  source text NOT NULL DEFAULT 'etsy_api'::text,
  filters_json jsonb NOT NULL DEFAULT '{}'::jsonb,
  summary_json jsonb NOT NULL DEFAULT '{}'::jsonb,
  shop_json jsonb,
  results_json jsonb NOT NULL DEFAULT '[]'::jsonb,
  raw_payload jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamp with time zone NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_etsy_analyses_user_date
  ON podsypro_v03serkan.etsy_analyses (user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_etsy_analyses_type_date
  ON podsypro_v03serkan.etsy_analyses (analysis_type, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_etsy_analyses_norm_query
  ON podsypro_v03serkan.etsy_analyses (normalized_query);

-- 4b. Daily Connected Shop Snapshots (counts, deltas, policies, profiles, raw JSON)
CREATE TABLE IF NOT EXISTS podsypro_v03serkan.etsy_shop_daily_snapshots (
  id uuid PRIMARY KEY,
  etsy_connection_id text NOT NULL,
  etsy_shop_id bigint NOT NULL,
  user_id text NOT NULL,
  snapshot_date date NOT NULL,
  currency_code text NOT NULL DEFAULT 'USD'::text,
  transaction_sold_count integer NOT NULL DEFAULT 0,
  listing_active_count integer NOT NULL DEFAULT 0,
  digital_listing_count integer NOT NULL DEFAULT 0,
  inactive_listing_count integer NOT NULL DEFAULT 0,
  draft_listing_count integer NOT NULL DEFAULT 0,
  sold_out_listing_count integer NOT NULL DEFAULT 0,
  expired_listing_count integer NOT NULL DEFAULT 0,
  num_favorers integer NOT NULL DEFAULT 0,
  review_count integer NOT NULL DEFAULT 0,
  review_average numeric(4,2) NOT NULL DEFAULT 0,
  receipts_count_window integer NOT NULL DEFAULT 0,
  gross_revenue_usd numeric(14,2) NOT NULL DEFAULT 0,
  shipping_revenue_usd numeric(14,2) NOT NULL DEFAULT 0,
  discount_total_usd numeric(14,2) NOT NULL DEFAULT 0,
  tax_total_usd numeric(14,2) NOT NULL DEFAULT 0,
  ledger_entry_count integer NOT NULL DEFAULT 0,
  ledger_net_amount numeric(14,2) NOT NULL DEFAULT 0,
  ledger_fees_amount numeric(14,2) NOT NULL DEFAULT 0,
  delta_sales integer NOT NULL DEFAULT 0,
  delta_reviews integer NOT NULL DEFAULT 0,
  delta_favorers integer NOT NULL DEFAULT 0,
  delta_active_listings integer NOT NULL DEFAULT 0,
  delta_revenue_usd numeric(14,2) NOT NULL DEFAULT 0,
  sections_json jsonb NOT NULL DEFAULT '[]'::jsonb,
  policies_json jsonb NOT NULL DEFAULT '{}'::jsonb,
  shipping_profiles_json jsonb NOT NULL DEFAULT '[]'::jsonb,
  return_policies_json jsonb NOT NULL DEFAULT '[]'::jsonb,
  production_partners_json jsonb NOT NULL DEFAULT '[]'::jsonb,
  readiness_profiles_json jsonb NOT NULL DEFAULT '[]'::jsonb,
  holiday_prefs_json jsonb NOT NULL DEFAULT '[]'::jsonb,
  ledger_summary_json jsonb NOT NULL DEFAULT '{}'::jsonb,
  reviews_summary_json jsonb NOT NULL DEFAULT '{}'::jsonb,
  endpoint_status_json jsonb NOT NULL DEFAULT '{}'::jsonb,
  raw_shop_json jsonb NOT NULL DEFAULT '{}'::jsonb,
  raw_shipping_profiles_json jsonb NOT NULL DEFAULT '[]'::jsonb,
  raw_return_policies_json jsonb NOT NULL DEFAULT '[]'::jsonb,
  raw_production_partners_json jsonb NOT NULL DEFAULT '[]'::jsonb,
  raw_readiness_profiles_json jsonb NOT NULL DEFAULT '[]'::jsonb,
  payload_json jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  updated_at timestamp with time zone NOT NULL DEFAULT now(),
  CONSTRAINT uniq_shop_daily_conn_date UNIQUE (etsy_connection_id, snapshot_date)
);

CREATE INDEX IF NOT EXISTS idx_shop_daily_etsy_shop_date
  ON podsypro_v03serkan.etsy_shop_daily_snapshots (etsy_shop_id, snapshot_date DESC);

-- 4c. Daily Listing Snapshots (views, favorers, price, stock, deltas, full raw JSON)
CREATE TABLE IF NOT EXISTS podsypro_v03serkan.etsy_listing_daily_snapshots (
  id uuid PRIMARY KEY,
  listing_id bigint NOT NULL,
  shop_id bigint,
  user_id text,
  snapshot_date date NOT NULL,
  state text NOT NULL DEFAULT 'active'::text,
  price numeric(14,2) NOT NULL DEFAULT 0,
  currency_code text NOT NULL DEFAULT 'USD'::text,
  views integer NOT NULL DEFAULT 0,
  num_favorers integer NOT NULL DEFAULT 0,
  quantity integer NOT NULL DEFAULT 0,
  is_digital boolean NOT NULL DEFAULT false,
  has_variations boolean NOT NULL DEFAULT false,
  has_video boolean NOT NULL DEFAULT false,
  delta_views integer NOT NULL DEFAULT 0,
  delta_favs integer NOT NULL DEFAULT 0,
  delta_quantity integer NOT NULL DEFAULT 0,
  inventory_summary_json jsonb NOT NULL DEFAULT '{}'::jsonb,
  files_count integer NOT NULL DEFAULT 0,
  raw_listing_json jsonb NOT NULL DEFAULT '{}'::jsonb,
  raw_inventory_json jsonb NOT NULL DEFAULT '{}'::jsonb,
  raw_files_json jsonb NOT NULL DEFAULT '[]'::jsonb,
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  CONSTRAINT uniq_listing_daily_date UNIQUE (listing_id, snapshot_date)
);

CREATE INDEX IF NOT EXISTS idx_listing_daily_shop_date
  ON podsypro_v03serkan.etsy_listing_daily_snapshots (shop_id, snapshot_date DESC);

-- 4d. Full Etsy Payments Ledger
CREATE TABLE IF NOT EXISTS podsypro_v03serkan.etsy_payments (
  id uuid PRIMARY KEY,
  etsy_connection_id text NOT NULL,
  etsy_shop_id bigint NOT NULL,
  user_id text,
  payment_id bigint NOT NULL,
  receipt_id bigint,
  buyer_user_id bigint,
  status text,
  currency text NOT NULL DEFAULT 'USD'::text,
  amount_gross numeric(14,2) NOT NULL DEFAULT 0,
  amount_fees numeric(14,2) NOT NULL DEFAULT 0,
  amount_net numeric(14,2) NOT NULL DEFAULT 0,
  adjusted_gross numeric(14,2) NOT NULL DEFAULT 0,
  adjusted_fees numeric(14,2) NOT NULL DEFAULT 0,
  adjusted_net numeric(14,2) NOT NULL DEFAULT 0,
  payment_adjustments_json jsonb NOT NULL DEFAULT '[]'::jsonb,
  payment_created_at timestamp with time zone,
  raw_json jsonb NOT NULL DEFAULT '{}'::jsonb,
  synced_at timestamp with time zone NOT NULL DEFAULT now(),
  CONSTRAINT uniq_etsy_payments_conn_payment UNIQUE (etsy_connection_id, payment_id)
);

CREATE INDEX IF NOT EXISTS idx_etsy_payments_shop_date
  ON podsypro_v03serkan.etsy_payments (etsy_shop_id, payment_created_at DESC);

-- 4e. PodsyPro AI Generations Archive
CREATE TABLE IF NOT EXISTS podsypro_v03serkan.etsy_ai_generations (
  id uuid PRIMARY KEY,
  user_id text NOT NULL,
  studio_type text NOT NULL,
  prompt text NOT NULL,
  result_json jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamp with time zone NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_etsy_ai_gen_user_date
  ON podsypro_v03serkan.etsy_ai_generations (user_id, created_at DESC);

-- 4f. Persistent User Designs Archive (artwork, mockups, SEO descriptions, revisions, admin moderation)
CREATE TABLE IF NOT EXISTS podsypro_v03serkan.user_designs (
  id text PRIMARY KEY,
  user_id text NOT NULL,
  title text NOT NULL DEFAULT ''::text,
  niche text,
  tool_slug text,
  source text NOT NULL DEFAULT 'studio'::text
    CHECK (source = ANY (ARRAY['studio'::text, 'mockup'::text, 'ai'::text, 'publish'::text, 'manual'::text])),
  status text NOT NULL DEFAULT 'draft'::text
    CHECK (status = ANY (ARRAY['draft'::text, 'published'::text, 'flagged'::text, 'archived'::text])),
  listing_type text NOT NULL DEFAULT 'download'::text
    CHECK (listing_type = ANY (ARRAY['download'::text, 'physical'::text])),
  description text NOT NULL DEFAULT ''::text,
  tags_json jsonb NOT NULL DEFAULT '[]'::jsonb,
  price_usd numeric(14,2) NOT NULL DEFAULT 0,
  quantity integer NOT NULL DEFAULT 999,
  design_image_url text,
  mockup_image_url text,
  design_state_json jsonb NOT NULL DEFAULT '{}'::jsonb,
  ai_prompt text,
  ai_result_json jsonb NOT NULL DEFAULT '{}'::jsonb,
  etsy_listing_id bigint,
  etsy_listing_url text,
  admin_note text,
  revision_count integer NOT NULL DEFAULT 1,
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  updated_at timestamp with time zone NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_user_designs_user_updated
  ON podsypro_v03serkan.user_designs (user_id, updated_at DESC);
CREATE INDEX IF NOT EXISTS idx_user_designs_status_created
  ON podsypro_v03serkan.user_designs (status, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_user_designs_etsy_listing
  ON podsypro_v03serkan.user_designs (etsy_listing_id);

-- 4g. Automated Keyword Watchlist & Daily Snapshots / Tracked Pools
CREATE TABLE IF NOT EXISTS podsypro_v03serkan.etsy_keyword_watchlist (
  id text PRIMARY KEY,
  keyword text NOT NULL,
  normalized_keyword text NOT NULL UNIQUE,
  category text,
  source_batch text,
  status text NOT NULL DEFAULT 'active'::text
    CHECK (status = ANY (ARRAY['active'::text, 'paused'::text])),
  priority integer NOT NULL DEFAULT 10,
  min_views integer NOT NULL DEFAULT 20,
  min_favorers integer NOT NULL DEFAULT 2,
  min_shop_sales integer NOT NULL DEFAULT 5,
  max_results integer NOT NULL DEFAULT 100,
  last_analyzed_date date,
  last_analyzed_at timestamp with time zone,
  last_total_count integer NOT NULL DEFAULT 0,
  last_fetched_count integer NOT NULL DEFAULT 0,
  last_qualified_count integer NOT NULL DEFAULT 0,
  last_avg_price numeric(14,2) NOT NULL DEFAULT 0,
  run_count integer NOT NULL DEFAULT 0,
  last_error text,
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  updated_at timestamp with time zone NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS podsypro_v03serkan.etsy_keyword_daily_snapshots (
  id uuid PRIMARY KEY,
  keyword text NOT NULL,
  normalized_keyword text NOT NULL,
  snapshot_date date NOT NULL,
  etsy_total_count integer NOT NULL DEFAULT 0,
  fetched_count integer NOT NULL DEFAULT 0,
  qualified_count integer NOT NULL DEFAULT 0,
  skipped_low_signal integer NOT NULL DEFAULT 0,
  avg_price numeric(14,2) NOT NULL DEFAULT 0,
  median_price numeric(14,2) NOT NULL DEFAULT 0,
  total_views bigint NOT NULL DEFAULT 0,
  total_favorites bigint NOT NULL DEFAULT 0,
  avg_views integer NOT NULL DEFAULT 0,
  avg_favorers integer NOT NULL DEFAULT 0,
  digital_ratio numeric(5,2) NOT NULL DEFAULT 0,
  delta_total_count integer NOT NULL DEFAULT 0,
  delta_avg_views integer NOT NULL DEFAULT 0,
  delta_avg_favorers integer NOT NULL DEFAULT 0,
  related_tags_json jsonb NOT NULL DEFAULT '[]'::jsonb,
  taxonomy_distribution_json jsonb NOT NULL DEFAULT '[]'::jsonb,
  top_shops_json jsonb NOT NULL DEFAULT '[]'::jsonb,
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  CONSTRAINT uniq_kw_daily_norm_date UNIQUE (normalized_keyword, snapshot_date)
);

CREATE TABLE IF NOT EXISTS podsypro_v03serkan.etsy_tracked_listings (
  listing_id bigint PRIMARY KEY,
  shop_id bigint,
  shop_name text,
  source_keyword text,
  title text NOT NULL DEFAULT ''::text,
  price numeric(14,2) NOT NULL DEFAULT 0,
  currency_code text NOT NULL DEFAULT 'USD'::text,
  views integer NOT NULL DEFAULT 0,
  num_favorers integer NOT NULL DEFAULT 0,
  quantity integer NOT NULL DEFAULT 0,
  state text NOT NULL DEFAULT 'active'::text,
  last_delta_views integer NOT NULL DEFAULT 0,
  last_delta_favs integer NOT NULL DEFAULT 0,
  stale_days integer NOT NULL DEFAULT 0,
  is_active boolean NOT NULL DEFAULT true,
  first_seen_date date NOT NULL DEFAULT CURRENT_DATE,
  last_checked_date date,
  last_checked_at timestamp with time zone,
  updated_at timestamp with time zone NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS podsypro_v03serkan.etsy_tracked_shops (
  shop_id bigint PRIMARY KEY,
  shop_name text NOT NULL,
  source_keyword text,
  transaction_sold_count integer NOT NULL DEFAULT 0,
  listing_active_count integer NOT NULL DEFAULT 0,
  review_count integer NOT NULL DEFAULT 0,
  review_average numeric(4,2) NOT NULL DEFAULT 0,
  num_favorers integer NOT NULL DEFAULT 0,
  last_delta_sales integer NOT NULL DEFAULT 0,
  last_delta_reviews integer NOT NULL DEFAULT 0,
  is_active boolean NOT NULL DEFAULT true,
  first_seen_date date NOT NULL DEFAULT CURRENT_DATE,
  last_synced_date date,
  last_synced_at timestamp with time zone,
  updated_at timestamp with time zone NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS podsypro_v03serkan.etsy_competitor_daily_snapshots (
  id uuid PRIMARY KEY,
  shop_id bigint NOT NULL,
  shop_name text NOT NULL,
  snapshot_date date NOT NULL,
  transaction_sold_count integer NOT NULL DEFAULT 0,
  listing_active_count integer NOT NULL DEFAULT 0,
  review_count integer NOT NULL DEFAULT 0,
  review_average numeric(4,2) NOT NULL DEFAULT 0,
  num_favorers integer NOT NULL DEFAULT 0,
  delta_sales integer NOT NULL DEFAULT 0,
  delta_reviews integer NOT NULL DEFAULT 0,
  delta_listings integer NOT NULL DEFAULT 0,
  qualified_listings_synced integer NOT NULL DEFAULT 0,
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  CONSTRAINT uniq_comp_daily_shop_date UNIQUE (shop_id, snapshot_date)
);

CREATE UNIQUE INDEX IF NOT EXISTS uniq_tag_snapshots_tag_date
  ON podsypro_v03serkan.tag_snapshots (tag, snapshot_date);

-- =====================================================================
-- 5. UPDATED_AT TRIGGERS FOR NEW TABLES
-- =====================================================================

DROP TRIGGER IF EXISTS trg_shop_daily_updated_at ON podsypro_v03serkan.etsy_shop_daily_snapshots;
CREATE TRIGGER trg_shop_daily_updated_at
  BEFORE UPDATE ON podsypro_v03serkan.etsy_shop_daily_snapshots
  FOR EACH ROW EXECUTE PROCEDURE podsypro_v03serkan.set_updated_at();

DROP TRIGGER IF EXISTS trg_user_designs_updated_at ON podsypro_v03serkan.user_designs;
CREATE TRIGGER trg_user_designs_updated_at
  BEFORE UPDATE ON podsypro_v03serkan.user_designs
  FOR EACH ROW EXECUTE PROCEDURE podsypro_v03serkan.set_updated_at();

-- =====================================================================
-- 6. SAFE CONDITIONAL GRANTS (matches existing dump ACL roles if present)
-- =====================================================================

DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'podsypro') THEN
    GRANT ALL ON ALL TABLES IN SCHEMA podsypro_v03serkan TO podsypro;
    GRANT ALL ON ALL SEQUENCES IN SCHEMA podsypro_v03serkan TO podsypro;
  END IF;
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'podsypro_v03') THEN
    GRANT ALL ON ALL TABLES IN SCHEMA podsypro_v03serkan TO podsypro_v03;
    GRANT ALL ON ALL SEQUENCES IN SCHEMA podsypro_v03serkan TO podsypro_v03;
  END IF;
END;
$$;
