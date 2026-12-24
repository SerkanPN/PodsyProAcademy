-- =====================================================================
-- 0019_etsy_full_raw_orders_and_admin_intel.sql
-- Complete, unfiltered Etsy Open API v3 persistence for connected OAuth
-- shops. Strict RLS: shop owners see ONLY their own rows; admins can
-- inspect all connected shop orders, customers, variations, reviews,
-- ledger entries, payments, and complete raw JSON payloads.
-- =====================================================================

-- 1. Expand etsy_receipts with ALL ShopReceipt fields returned by Etsy API v3
ALTER TABLE public.etsy_receipts
  ADD COLUMN IF NOT EXISTS etsy_shop_id BIGINT,
  ADD COLUMN IF NOT EXISTS receipt_type INTEGER,
  ADD COLUMN IF NOT EXISTS seller_user_id BIGINT,
  ADD COLUMN IF NOT EXISTS seller_email TEXT,
  ADD COLUMN IF NOT EXISTS buyer_user_id BIGINT,
  ADD COLUMN IF NOT EXISTS buyer_email TEXT,
  ADD COLUMN IF NOT EXISTS buyer_name TEXT,
  ADD COLUMN IF NOT EXISTS first_line TEXT,
  ADD COLUMN IF NOT EXISTS second_line TEXT,
  ADD COLUMN IF NOT EXISTS city TEXT,
  ADD COLUMN IF NOT EXISTS state TEXT,
  ADD COLUMN IF NOT EXISTS zip TEXT,
  ADD COLUMN IF NOT EXISTS formatted_address TEXT,
  ADD COLUMN IF NOT EXISTS payment_method TEXT,
  ADD COLUMN IF NOT EXISTS payment_email TEXT,
  ADD COLUMN IF NOT EXISTS message_from_seller TEXT,
  ADD COLUMN IF NOT EXISTS message_from_buyer TEXT,
  ADD COLUMN IF NOT EXISTS message_from_payment TEXT,
  ADD COLUMN IF NOT EXISTS is_gift BOOLEAN NOT NULL DEFAULT FALSE,
  ADD COLUMN IF NOT EXISTS gift_message TEXT,
  ADD COLUMN IF NOT EXISTS gift_sender TEXT,
  ADD COLUMN IF NOT EXISTS gift_wrap_price NUMERIC(12,2) NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS subtotal_amount NUMERIC(12,2) NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS total_price_amount NUMERIC(12,2) NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS total_shipping_cost NUMERIC(12,2) NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS total_tax_cost NUMERIC(12,2) NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS total_vat_cost NUMERIC(12,2) NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS discount_amount NUMERIC(12,2) NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS shipments_json JSONB NOT NULL DEFAULT '[]'::jsonb,
  ADD COLUMN IF NOT EXISTS refunds_json JSONB NOT NULL DEFAULT '[]'::jsonb,
  ADD COLUMN IF NOT EXISTS transactions_json JSONB NOT NULL DEFAULT '[]'::jsonb,
  ADD COLUMN IF NOT EXISTS receipt_updated_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS raw_receipt_json JSONB NOT NULL DEFAULT '{}'::jsonb;

CREATE INDEX IF NOT EXISTS idx_etsy_receipts_shop_date
  ON public.etsy_receipts (etsy_shop_id, receipt_created_at DESC);

CREATE INDEX IF NOT EXISTS idx_etsy_receipts_buyer_email
  ON public.etsy_receipts (buyer_email);

CREATE INDEX IF NOT EXISTS idx_etsy_receipts_buyer_user
  ON public.etsy_receipts (buyer_user_id);

-- Allow admin read on etsy_receipts while keeping strict owner isolation for members
DROP POLICY IF EXISTS etsy_receipts_select_own ON public.etsy_receipts;
DROP POLICY IF EXISTS etsy_receipts_select_own_or_admin ON public.etsy_receipts;
CREATE POLICY etsy_receipts_select_own_or_admin ON public.etsy_receipts
  FOR SELECT USING (auth.uid() = user_id OR public.is_admin());

-- Allow admin read on etsy_connections metadata (OAuth tokens remain REVOKEd!)
DROP POLICY IF EXISTS etsy_connections_select_own ON public.etsy_connections;
DROP POLICY IF EXISTS etsy_connections_select_own_or_admin ON public.etsy_connections;
CREATE POLICY etsy_connections_select_own_or_admin ON public.etsy_connections
  FOR SELECT USING (auth.uid() = user_id OR public.is_admin());

-- 2. Full Shop Receipt Transactions (exact size/color variations, SKUs, personalization, coupons)
CREATE TABLE IF NOT EXISTS public.etsy_shop_transactions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  etsy_connection_id UUID NOT NULL REFERENCES public.etsy_connections(id) ON DELETE CASCADE,
  etsy_shop_id BIGINT NOT NULL,
  transaction_id BIGINT NOT NULL,
  receipt_id BIGINT,
  listing_id BIGINT,
  product_id BIGINT,
  buyer_user_id BIGINT,
  seller_user_id BIGINT,
  title TEXT,
  description TEXT,
  transaction_type TEXT,
  sku TEXT,
  quantity INTEGER NOT NULL DEFAULT 1,
  price_amount NUMERIC(12,2) NOT NULL DEFAULT 0,
  shipping_cost_amount NUMERIC(12,2) NOT NULL DEFAULT 0,
  currency TEXT NOT NULL DEFAULT 'USD',
  is_digital BOOLEAN NOT NULL DEFAULT FALSE,
  file_data TEXT,
  variations_json JSONB NOT NULL DEFAULT '[]'::jsonb,
  product_data_json JSONB NOT NULL DEFAULT '[]'::jsonb,
  shipping_method TEXT,
  shipping_upgrade TEXT,
  expected_ship_date TIMESTAMPTZ,
  buyer_coupon NUMERIC(12,2) NOT NULL DEFAULT 0,
  shop_coupon NUMERIC(12,2) NOT NULL DEFAULT 0,
  paid_at TIMESTAMPTZ,
  shipped_at TIMESTAMPTZ,
  tx_created_at TIMESTAMPTZ,
  raw_json JSONB NOT NULL DEFAULT '{}'::jsonb,
  synced_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (etsy_connection_id, transaction_id)
);

CREATE INDEX IF NOT EXISTS idx_etsy_tx_shop_date
  ON public.etsy_shop_transactions (etsy_shop_id, tx_created_at DESC);

CREATE INDEX IF NOT EXISTS idx_etsy_tx_receipt
  ON public.etsy_shop_transactions (receipt_id);

CREATE INDEX IF NOT EXISTS idx_etsy_tx_listing
  ON public.etsy_shop_transactions (listing_id);

ALTER TABLE public.etsy_shop_transactions ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS etsy_shop_tx_select_own_or_admin ON public.etsy_shop_transactions;
CREATE POLICY etsy_shop_tx_select_own_or_admin ON public.etsy_shop_transactions
  FOR SELECT USING (auth.uid() = user_id OR public.is_admin());

-- 3. Full Shop Reviews (every field including buyer_user_id, image, language, raw_json)
CREATE TABLE IF NOT EXISTS public.etsy_shop_reviews (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  etsy_connection_id UUID NOT NULL REFERENCES public.etsy_connections(id) ON DELETE CASCADE,
  etsy_shop_id BIGINT NOT NULL,
  review_key TEXT NOT NULL,
  listing_id BIGINT,
  transaction_id BIGINT,
  buyer_user_id BIGINT,
  rating SMALLINT NOT NULL,
  review_text TEXT,
  language TEXT,
  image_url_fullxfull TEXT,
  review_created_at TIMESTAMPTZ,
  review_updated_at TIMESTAMPTZ,
  raw_json JSONB NOT NULL DEFAULT '{}'::jsonb,
  synced_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (etsy_connection_id, review_key)
);

CREATE INDEX IF NOT EXISTS idx_etsy_reviews_shop_rating
  ON public.etsy_shop_reviews (etsy_shop_id, rating, review_created_at DESC);

ALTER TABLE public.etsy_shop_reviews ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS etsy_shop_reviews_select_own_or_admin ON public.etsy_shop_reviews;
CREATE POLICY etsy_shop_reviews_select_own_or_admin ON public.etsy_shop_reviews
  FOR SELECT USING (auth.uid() = user_id OR public.is_admin());

-- 4. Full Payment Account Ledger Entries
CREATE TABLE IF NOT EXISTS public.etsy_shop_ledger_entries (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  etsy_connection_id UUID NOT NULL REFERENCES public.etsy_connections(id) ON DELETE CASCADE,
  etsy_shop_id BIGINT NOT NULL,
  entry_id BIGINT NOT NULL,
  ledger_id BIGINT,
  sequence_number BIGINT,
  ledger_type TEXT,
  reference_type TEXT,
  reference_id TEXT,
  description TEXT,
  amount NUMERIC(14,2) NOT NULL DEFAULT 0,
  balance NUMERIC(14,2) NOT NULL DEFAULT 0,
  currency TEXT NOT NULL DEFAULT 'USD',
  payment_adjustments_json JSONB NOT NULL DEFAULT '[]'::jsonb,
  entry_created_at TIMESTAMPTZ,
  raw_json JSONB NOT NULL DEFAULT '{}'::jsonb,
  synced_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (etsy_connection_id, entry_id)
);

CREATE INDEX IF NOT EXISTS idx_etsy_ledger_shop_date
  ON public.etsy_shop_ledger_entries (etsy_shop_id, entry_created_at DESC);

ALTER TABLE public.etsy_shop_ledger_entries ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS etsy_shop_ledger_select_own_or_admin ON public.etsy_shop_ledger_entries;
CREATE POLICY etsy_shop_ledger_select_own_or_admin ON public.etsy_shop_ledger_entries
  FOR SELECT USING (auth.uid() = user_id OR public.is_admin());

-- 5. Full Etsy Payments records (gross/fees/net/adjustments/refunds/addresses IDs)
CREATE TABLE IF NOT EXISTS public.etsy_shop_payments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  etsy_connection_id UUID NOT NULL REFERENCES public.etsy_connections(id) ON DELETE CASCADE,
  etsy_shop_id BIGINT NOT NULL,
  payment_id BIGINT NOT NULL,
  receipt_id BIGINT,
  buyer_user_id BIGINT,
  status TEXT,
  currency TEXT NOT NULL DEFAULT 'USD',
  amount_gross NUMERIC(14,2) NOT NULL DEFAULT 0,
  amount_fees NUMERIC(14,2) NOT NULL DEFAULT 0,
  amount_net NUMERIC(14,2) NOT NULL DEFAULT 0,
  adjusted_gross NUMERIC(14,2) NOT NULL DEFAULT 0,
  adjusted_fees NUMERIC(14,2) NOT NULL DEFAULT 0,
  adjusted_net NUMERIC(14,2) NOT NULL DEFAULT 0,
  payment_adjustments_json JSONB NOT NULL DEFAULT '[]'::jsonb,
  payment_created_at TIMESTAMPTZ,
  raw_json JSONB NOT NULL DEFAULT '{}'::jsonb,
  synced_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (etsy_connection_id, payment_id)
);

CREATE INDEX IF NOT EXISTS idx_etsy_payments_shop_date
  ON public.etsy_shop_payments (etsy_shop_id, payment_created_at DESC);

ALTER TABLE public.etsy_shop_payments ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS etsy_shop_payments_select_own_or_admin ON public.etsy_shop_payments;
CREATE POLICY etsy_shop_payments_select_own_or_admin ON public.etsy_shop_payments
  FOR SELECT USING (auth.uid() = user_id OR public.is_admin());

-- 6. Preserve complete raw JSON responses on daily snapshots (zero field loss)
ALTER TABLE public.etsy_shop_daily_snapshots
  ADD COLUMN IF NOT EXISTS raw_shop_json JSONB NOT NULL DEFAULT '{}'::jsonb,
  ADD COLUMN IF NOT EXISTS raw_shipping_profiles_json JSONB NOT NULL DEFAULT '[]'::jsonb,
  ADD COLUMN IF NOT EXISTS raw_return_policies_json JSONB NOT NULL DEFAULT '[]'::jsonb,
  ADD COLUMN IF NOT EXISTS raw_production_partners_json JSONB NOT NULL DEFAULT '[]'::jsonb,
  ADD COLUMN IF NOT EXISTS raw_readiness_profiles_json JSONB NOT NULL DEFAULT '[]'::jsonb;

ALTER TABLE public.etsy_listing_daily_snapshots
  ADD COLUMN IF NOT EXISTS raw_listing_json JSONB NOT NULL DEFAULT '{}'::jsonb,
  ADD COLUMN IF NOT EXISTS raw_inventory_json JSONB NOT NULL DEFAULT '{}'::jsonb,
  ADD COLUMN IF NOT EXISTS raw_files_json JSONB NOT NULL DEFAULT '[]'::jsonb;
