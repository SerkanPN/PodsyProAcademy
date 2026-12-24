-- =====================================================================
-- 0022_chrome_extension_bridge.sql
-- Podsy Pro Chrome Extension Bridge Tables:
--   1. etsy_extension_tokens  : Scoped, revocable SHA-256 hashed tokens
--   2. etsy_extension_actions : Audit & scrape log from Chrome Extension
--   3. etsy_ads_snapshots     : Daily Etsy Ads spend/ROAS captures
-- =====================================================================

CREATE TABLE IF NOT EXISTS public.etsy_extension_tokens (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  label TEXT NOT NULL DEFAULT 'Chrome Extension',
  token_prefix TEXT NOT NULL,
  token_hash TEXT NOT NULL UNIQUE,
  last_used_at TIMESTAMPTZ,
  expires_at TIMESTAMPTZ NOT NULL,
  revoked_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_etsy_extension_tokens_user
  ON public.etsy_extension_tokens (user_id, created_at DESC);

ALTER TABLE public.etsy_extension_tokens ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS etsy_extension_tokens_select_own_or_admin ON public.etsy_extension_tokens;
CREATE POLICY etsy_extension_tokens_select_own_or_admin ON public.etsy_extension_tokens
  FOR SELECT USING (auth.uid() = user_id OR public.is_admin());

DROP POLICY IF EXISTS etsy_extension_tokens_delete_own_or_admin ON public.etsy_extension_tokens;
CREATE POLICY etsy_extension_tokens_delete_own_or_admin ON public.etsy_extension_tokens
  FOR DELETE USING (auth.uid() = user_id OR public.is_admin());

-- =====================================================================

CREATE TABLE IF NOT EXISTS public.etsy_extension_actions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  shop_name TEXT,
  etsy_shop_id BIGINT,
  etsy_listing_id BIGINT,
  action_type TEXT NOT NULL
    CHECK (action_type IN (
      'SALES_SCRAPE',
      'ADS_SCRAPE',
      'LISTING_SCRAPE',
      'SHOP_SCRAPE',
      'SEARCH_SCRAPE',
      'WATCHLIST_ADD',
      'LISTING_EDIT',
      'LISTING_DELETE',
      'LISTING_CREATE',
      'TRACKING_ENTRY',
      'OTHER'
    )),
  payload JSONB NOT NULL DEFAULT '{}'::jsonb,
  status TEXT NOT NULL DEFAULT 'PROCESSED'
    CHECK (status IN ('RECEIVED', 'PROCESSED', 'FAILED')),
  error_message TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_etsy_extension_actions_user_date
  ON public.etsy_extension_actions (user_id, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_etsy_extension_actions_type
  ON public.etsy_extension_actions (action_type, created_at DESC);

ALTER TABLE public.etsy_extension_actions ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS etsy_extension_actions_select_own_or_admin ON public.etsy_extension_actions;
CREATE POLICY etsy_extension_actions_select_own_or_admin ON public.etsy_extension_actions
  FOR SELECT USING (auth.uid() = user_id OR public.is_admin());

-- =====================================================================

CREATE TABLE IF NOT EXISTS public.etsy_ads_snapshots (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  shop_name TEXT NOT NULL DEFAULT 'My Shop',
  snapshot_date DATE NOT NULL DEFAULT CURRENT_DATE,
  spend NUMERIC(12,2) NOT NULL DEFAULT 0,
  clicks INTEGER NOT NULL DEFAULT 0,
  views INTEGER NOT NULL DEFAULT 0,
  orders_from_ads INTEGER NOT NULL DEFAULT 0,
  revenue_from_ads NUMERIC(12,2) NOT NULL DEFAULT 0,
  roas NUMERIC(8,2) NOT NULL DEFAULT 0,
  currency TEXT NOT NULL DEFAULT 'USD',
  source TEXT NOT NULL DEFAULT 'extension_scrape',
  raw_json JSONB NOT NULL DEFAULT '{}'::jsonb,
  captured_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (user_id, shop_name, snapshot_date)
);

CREATE INDEX IF NOT EXISTS idx_etsy_ads_snapshots_user_date
  ON public.etsy_ads_snapshots (user_id, snapshot_date DESC);

ALTER TABLE public.etsy_ads_snapshots ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS etsy_ads_snapshots_select_own_or_admin ON public.etsy_ads_snapshots;
CREATE POLICY etsy_ads_snapshots_select_own_or_admin ON public.etsy_ads_snapshots
  FOR SELECT USING (auth.uid() = user_id OR public.is_admin());
