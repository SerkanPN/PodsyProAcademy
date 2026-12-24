-- =====================================================================
-- Podsy Pro — PostgreSQL 10.23 Keyword Watchlist & Daily Tracking Upgrade
-- Target DB : podsypro_v03
-- Target Sch: podsypro_v03serkan
-- Safe & idempotent: adds automated keyword daily snapshot, tracked
-- listings, tracked shops, and competitor daily snapshot tables.
-- =====================================================================

SET search_path TO podsypro_v03serkan, public;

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

CREATE INDEX IF NOT EXISTS idx_kw_watchlist_status_date
  ON podsypro_v03serkan.etsy_keyword_watchlist (status, last_analyzed_date ASC);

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

CREATE INDEX IF NOT EXISTS idx_kw_daily_date
  ON podsypro_v03serkan.etsy_keyword_daily_snapshots (snapshot_date DESC, normalized_keyword);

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

-- Ensure tag_snapshots supports ON CONFLICT cleanly
CREATE UNIQUE INDEX IF NOT EXISTS uniq_tag_snapshots_tag_date
  ON podsypro_v03serkan.tag_snapshots (tag, snapshot_date);

CREATE INDEX IF NOT EXISTS idx_tracked_listings_due
  ON podsypro_v03serkan.etsy_tracked_listings (is_active, last_checked_date ASC, num_favorers DESC);

CREATE INDEX IF NOT EXISTS idx_tracked_shops_due
  ON podsypro_v03serkan.etsy_tracked_shops (is_active, last_synced_date ASC, transaction_sold_count DESC);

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
