-- =====================================================================
-- 0020_user_designs_archive.sql
-- Persistent archive for every user-generated design, artwork, mockup,
-- title, tags, description, AI prompt/output, tool state, and linked
-- Etsy listing ID/URL so members can find and update designs months
-- later across devices, and admins can inspect all designs for safety.
-- =====================================================================

CREATE TABLE IF NOT EXISTS public.user_designs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  title TEXT NOT NULL DEFAULT '',
  niche TEXT,
  tool_slug TEXT,
  source TEXT NOT NULL DEFAULT 'studio'
    CHECK (source IN ('studio', 'mockup', 'ai', 'publish', 'manual')),
  status TEXT NOT NULL DEFAULT 'draft'
    CHECK (status IN ('draft', 'published', 'flagged', 'archived')),
  listing_type TEXT NOT NULL DEFAULT 'download'
    CHECK (listing_type IN ('download', 'physical')),
  description TEXT NOT NULL DEFAULT '',
  tags JSONB NOT NULL DEFAULT '[]'::jsonb,
  price_usd NUMERIC(12,2) NOT NULL DEFAULT 0,
  quantity INTEGER NOT NULL DEFAULT 999,
  design_image_url TEXT,
  mockup_image_url TEXT,
  design_state_json JSONB NOT NULL DEFAULT '{}'::jsonb,
  ai_prompt TEXT,
  ai_result_json JSONB NOT NULL DEFAULT '{}'::jsonb,
  etsy_listing_id BIGINT,
  etsy_listing_url TEXT,
  admin_note TEXT,
  revision_count INTEGER NOT NULL DEFAULT 1,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_user_designs_user_updated
  ON public.user_designs (user_id, updated_at DESC);

CREATE INDEX IF NOT EXISTS idx_user_designs_status_created
  ON public.user_designs (status, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_user_designs_tool_slug
  ON public.user_designs (tool_slug);

CREATE INDEX IF NOT EXISTS idx_user_designs_etsy_listing
  ON public.user_designs (etsy_listing_id);

-- Automatic updated_at maintenance
CREATE OR REPLACE FUNCTION public.touch_user_designs_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at := NOW();
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_user_designs_updated_at ON public.user_designs;
CREATE TRIGGER trg_user_designs_updated_at
  BEFORE UPDATE ON public.user_designs
  FOR EACH ROW
  EXECUTE FUNCTION public.touch_user_designs_updated_at();

-- Strict Row-Level Security:
-- Members can only read/create/update/delete their own designs.
-- Admins can read/moderate all users' designs for safety.
ALTER TABLE public.user_designs ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS user_designs_select_own_or_admin ON public.user_designs;
CREATE POLICY user_designs_select_own_or_admin ON public.user_designs
  FOR SELECT USING (auth.uid() = user_id OR public.is_admin());

DROP POLICY IF EXISTS user_designs_insert_own_or_admin ON public.user_designs;
CREATE POLICY user_designs_insert_own_or_admin ON public.user_designs
  FOR INSERT WITH CHECK (auth.uid() = user_id OR public.is_admin());

DROP POLICY IF EXISTS user_designs_update_own_or_admin ON public.user_designs;
CREATE POLICY user_designs_update_own_or_admin ON public.user_designs
  FOR UPDATE
  USING (auth.uid() = user_id OR public.is_admin())
  WITH CHECK (auth.uid() = user_id OR public.is_admin());

DROP POLICY IF EXISTS user_designs_delete_own_or_admin ON public.user_designs;
CREATE POLICY user_designs_delete_own_or_admin ON public.user_designs
  FOR DELETE USING (auth.uid() = user_id OR public.is_admin());
