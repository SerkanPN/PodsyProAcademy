-- ============================================================================
-- Migration 0015: Store Sales / Revenue Metrics & Privacy-Masked Leaderboard
-- ============================================================================

ALTER TABLE public.user_stores
  ADD COLUMN IF NOT EXISTS total_sales INTEGER NOT NULL DEFAULT 0 CHECK (total_sales >= 0),
  ADD COLUMN IF NOT EXISTS total_revenue_usd NUMERIC(14,2) NOT NULL DEFAULT 0 CHECK (total_revenue_usd >= 0),
  ADD COLUMN IF NOT EXISTS active_listings INTEGER NOT NULL DEFAULT 0 CHECK (active_listings >= 0),
  ADD COLUMN IF NOT EXISTS show_on_leaderboard BOOLEAN NOT NULL DEFAULT TRUE;

CREATE INDEX IF NOT EXISTS idx_user_stores_leaderboard_rev
  ON public.user_stores (show_on_leaderboard, total_revenue_usd DESC, total_sales DESC);
