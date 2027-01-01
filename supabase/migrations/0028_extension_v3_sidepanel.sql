-- =====================================================================
-- 0028_extension_v3_sidepanel.sql
-- Podsy Pro v3.0.0: Etsy Side Panel Cockpit & Seller Assistant
--   1. Allow extension-backed shop connections in etsy_connections
--   2. etsy_shop_stats_snapshots  : Traffic / views / visits / conversion
--   3. etsy_messages_cache        : Non-PII buyer thread context cache
--   4. etsy_message_assist_logs   : AI message assistant usage & telemetry
--   5. Expand etsy_extension_actions CHECK constraint for v3 action types
-- =====================================================================

-- 1. Extend etsy_connections for Extension-sourced seller sessions (no OAuth token required)
ALTER TABLE public.etsy_connections
  ADD COLUMN IF NOT EXISTS connection_source TEXT NOT NULL DEFAULT 'oauth',
  ADD COLUMN IF NOT EXISTS last_extension_sync_at TIMESTAMPTZ;

ALTER TABLE public.etsy_connections
  DROP CONSTRAINT IF EXISTS etsy_connections_connection_source_check;

ALTER TABLE public.etsy_connections
  ADD CONSTRAINT etsy_connections_connection_source_check
  CHECK (connection_source IN ('oauth', 'extension', 'hybrid'));

ALTER TABLE public.etsy_connections
  ALTER COLUMN etsy_user_id DROP NOT NULL;

CREATE INDEX IF NOT EXISTS idx_etsy_connections_user_source
  ON public.etsy_connections (user_id, connection_source, updated_at DESC);

-- 2. Shop Traffic & Stats Snapshots (captured passively or via controlled sync)
CREATE TABLE IF NOT EXISTS public.etsy_shop_stats_snapshots (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  etsy_connection_id UUID REFERENCES public.etsy_connections(id) ON DELETE SET NULL,
  etsy_shop_id BIGINT NOT NULL,
  shop_name TEXT NOT NULL DEFAULT 'My Shop',
  snapshot_date DATE NOT NULL DEFAULT CURRENT_DATE,
  period_key TEXT NOT NULL DEFAULT 'last_30_days',
  views INTEGER NOT NULL DEFAULT 0,
  visits INTEGER NOT NULL DEFAULT 0,
  orders INTEGER NOT NULL DEFAULT 0,
  revenue NUMERIC(14,2) NOT NULL DEFAULT 0,
  conversion_rate NUMERIC(6,2) NOT NULL DEFAULT 0,
  currency TEXT NOT NULL DEFAULT 'USD',
  traffic_sources_json JSONB NOT NULL DEFAULT '{}'::jsonb,
  top_search_terms_json JSONB NOT NULL DEFAULT '[]'::jsonb,
  raw_json JSONB NOT NULL DEFAULT '{}'::jsonb,
  captured_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (user_id, etsy_shop_id, snapshot_date, period_key)
);

CREATE INDEX IF NOT EXISTS idx_etsy_shop_stats_user_date
  ON public.etsy_shop_stats_snapshots (user_id, snapshot_date DESC);

CREATE INDEX IF NOT EXISTS idx_etsy_shop_stats_shop_date
  ON public.etsy_shop_stats_snapshots (etsy_shop_id, snapshot_date DESC);

ALTER TABLE public.etsy_shop_stats_snapshots ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS etsy_shop_stats_select_own_or_admin ON public.etsy_shop_stats_snapshots;
CREATE POLICY etsy_shop_stats_select_own_or_admin ON public.etsy_shop_stats_snapshots
  FOR SELECT USING (auth.uid() = user_id OR public.is_admin());

-- 3. Etsy Buyer Messages Context Cache (thread metadata & latest snippet)
CREATE TABLE IF NOT EXISTS public.etsy_messages_cache (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  etsy_connection_id UUID REFERENCES public.etsy_connections(id) ON DELETE SET NULL,
  etsy_shop_id BIGINT,
  conversation_id TEXT NOT NULL,
  buyer_name TEXT,
  buyer_username TEXT,
  linked_receipt_id BIGINT,
  linked_listing_id BIGINT,
  last_message_snippet TEXT,
  last_message_from TEXT NOT NULL DEFAULT 'buyer'
    CHECK (last_message_from IN ('buyer', 'seller', 'unknown')),
  unread_count INTEGER NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'open'
    CHECK (status IN ('open', 'replied', 'archived', 'spam')),
  last_message_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  raw_json JSONB NOT NULL DEFAULT '{}'::jsonb,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (user_id, conversation_id)
);

CREATE INDEX IF NOT EXISTS idx_etsy_messages_cache_user_date
  ON public.etsy_messages_cache (user_id, last_message_at DESC);

ALTER TABLE public.etsy_messages_cache ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS etsy_messages_cache_select_own_or_admin ON public.etsy_messages_cache;
CREATE POLICY etsy_messages_cache_select_own_or_admin ON public.etsy_messages_cache
  FOR SELECT USING (auth.uid() = user_id OR public.is_admin());

-- 4. AI Message Assist Logs (usage, intent classification, tone analytics)
CREATE TABLE IF NOT EXISTS public.etsy_message_assist_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  conversation_id TEXT,
  mode TEXT NOT NULL CHECK (mode IN ('analyze_and_suggest', 'translate_draft')),
  seller_locale TEXT NOT NULL DEFAULT 'tr' CHECK (seller_locale IN ('en', 'tr', 'id')),
  detected_intent TEXT,
  urgency TEXT,
  tone TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_etsy_message_assist_user_date
  ON public.etsy_message_assist_logs (user_id, created_at DESC);

ALTER TABLE public.etsy_message_assist_logs ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS etsy_message_assist_logs_select_own_or_admin ON public.etsy_message_assist_logs;
CREATE POLICY etsy_message_assist_logs_select_own_or_admin ON public.etsy_message_assist_logs
  FOR SELECT USING (auth.uid() = user_id OR public.is_admin());

-- 5. Expand etsy_extension_actions allowed action types for v3.0.0 passive/active sync
ALTER TABLE public.etsy_extension_actions
  DROP CONSTRAINT IF EXISTS etsy_extension_actions_action_type_check;

ALTER TABLE public.etsy_extension_actions
  ADD CONSTRAINT etsy_extension_actions_action_type_check
  CHECK (action_type IN (
    'SALES_SCRAPE',
    'ADS_SCRAPE',
    'LISTING_SCRAPE',
    'SHOP_SCRAPE',
    'SEARCH_SCRAPE',
    'PASSIVE_CAPTURE',
    'ACTIVE_SHOP_SYNC',
    'MESSAGE_ASSIST',
    'LISTING_FORM_FILL',
    'WATCHLIST_ADD',
    'LISTING_EDIT',
    'LISTING_DELETE',
    'LISTING_CREATE',
    'TRACKING_ENTRY',
    'OTHER'
  ));
