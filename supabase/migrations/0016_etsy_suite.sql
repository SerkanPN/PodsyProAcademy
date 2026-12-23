-- =====================================================================
-- 0016_etsy_suite.sql
-- Native PodsyPro Etsy & POD Suite: OAuth Shop Connections, Synced Receipts,
-- Saved Favorites (Tags/Listings/Shops), POD Providers, and AI Studio History.
-- =====================================================================

-- 1. Connected Etsy Shops (OAuth PKCE tokens protected server-side)
CREATE TABLE IF NOT EXISTS public.etsy_connections (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  user_store_id UUID REFERENCES public.user_stores(id) ON DELETE SET NULL,
  etsy_user_id TEXT NOT NULL,
  etsy_shop_id BIGINT NOT NULL,
  shop_name TEXT NOT NULL,
  shop_url TEXT,
  icon_url TEXT,
  currency_code TEXT NOT NULL DEFAULT 'USD',
  transaction_sold_count INTEGER NOT NULL DEFAULT 0,
  review_count INTEGER NOT NULL DEFAULT 0,
  review_average NUMERIC(4,2) NOT NULL DEFAULT 0,
  listing_active_count INTEGER NOT NULL DEFAULT 0,
  total_synced_revenue_usd NUMERIC(14,2) NOT NULL DEFAULT 0,
  etsy_connection_status TEXT NOT NULL DEFAULT 'CONNECTED'
    CHECK (etsy_connection_status IN ('CONNECTED', 'NEEDS_REAUTH', 'DISCONNECTED')),
  access_token TEXT,
  refresh_token TEXT,
  token_expires_at TIMESTAMPTZ,
  shop_created_at TIMESTAMPTZ,
  last_synced_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (user_id, etsy_shop_id)
);

ALTER TABLE public.etsy_connections ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS etsy_connections_select_own ON public.etsy_connections;
CREATE POLICY etsy_connections_select_own ON public.etsy_connections
  FOR SELECT USING (auth.uid() = user_id);

-- Never expose raw OAuth tokens directly to browser clients
REVOKE SELECT (access_token, refresh_token) ON public.etsy_connections FROM anon, authenticated;

-- 2. Synced Etsy Receipts / Orders
CREATE TABLE IF NOT EXISTS public.etsy_receipts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  etsy_connection_id UUID NOT NULL REFERENCES public.etsy_connections(id) ON DELETE CASCADE,
  etsy_receipt_id BIGINT NOT NULL,
  status TEXT NOT NULL DEFAULT 'PAID',
  grandtotal_amount NUMERIC(12,2) NOT NULL DEFAULT 0,
  currency TEXT NOT NULL DEFAULT 'USD',
  is_paid BOOLEAN NOT NULL DEFAULT TRUE,
  is_shipped BOOLEAN NOT NULL DEFAULT FALSE,
  buyer_country_iso TEXT,
  items_count INTEGER NOT NULL DEFAULT 1,
  items_json JSONB NOT NULL DEFAULT '[]'::jsonb,
  receipt_created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  last_synced_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (etsy_connection_id, etsy_receipt_id)
);

CREATE INDEX IF NOT EXISTS idx_etsy_receipts_user_date
  ON public.etsy_receipts (user_id, receipt_created_at DESC);

ALTER TABLE public.etsy_receipts ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS etsy_receipts_select_own ON public.etsy_receipts;
CREATE POLICY etsy_receipts_select_own ON public.etsy_receipts
  FOR SELECT USING (auth.uid() = user_id);

-- 3. Saved Favorites (Keywords/Tags, Listings, Shops)
CREATE TABLE IF NOT EXISTS public.etsy_favorites (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  item_type TEXT NOT NULL CHECK (item_type IN ('keyword', 'listing', 'shop')),
  item_key TEXT NOT NULL,
  title TEXT NOT NULL,
  metadata_json JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (user_id, item_type, item_key)
);

CREATE INDEX IF NOT EXISTS idx_etsy_favorites_user_type
  ON public.etsy_favorites (user_id, item_type, created_at DESC);

ALTER TABLE public.etsy_favorites ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS etsy_favorites_own_all ON public.etsy_favorites;
CREATE POLICY etsy_favorites_own_all ON public.etsy_favorites
  FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

-- 4. POD Providers (Printify, Printful, Gelato)
CREATE TABLE IF NOT EXISTS public.etsy_pod_providers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  provider TEXT NOT NULL CHECK (provider IN ('printify', 'printful', 'gelato', 'custom')),
  api_key TEXT NOT NULL,
  api_key_masked TEXT NOT NULL,
  shop_label TEXT,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  connected_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (user_id, provider)
);

ALTER TABLE public.etsy_pod_providers ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS etsy_pod_providers_select_own ON public.etsy_pod_providers;
CREATE POLICY etsy_pod_providers_select_own ON public.etsy_pod_providers
  FOR SELECT USING (auth.uid() = user_id);

REVOKE SELECT (api_key) ON public.etsy_pod_providers FROM anon, authenticated;

-- 5. AI Studio & Analysis History
CREATE TABLE IF NOT EXISTS public.etsy_ai_generations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  studio_type TEXT NOT NULL CHECK (studio_type IN ('keyword', 'listing', 'shop', 'idea', 'clone', 'report')),
  prompt TEXT NOT NULL,
  result_json JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_etsy_ai_user_date
  ON public.etsy_ai_generations (user_id, created_at DESC);

ALTER TABLE public.etsy_ai_generations ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS etsy_ai_generations_own_all ON public.etsy_ai_generations;
CREATE POLICY etsy_ai_generations_own_all ON public.etsy_ai_generations
  FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
