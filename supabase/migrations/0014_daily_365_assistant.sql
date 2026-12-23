-- ============================================================================
-- Migration 0014: 365-Day Guided Store Assistant Progress
-- ============================================================================

CREATE TABLE IF NOT EXISTS public.daily_assistant_progress (
  user_id UUID PRIMARY KEY REFERENCES public.profiles(id) ON DELETE CASCADE,
  started_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  current_focus_day INTEGER NOT NULL DEFAULT 1 CHECK (current_focus_day >= 1 AND current_focus_day <= 365),
  completed_days INTEGER[] NOT NULL DEFAULT '{}'::INTEGER[],
  checklist_state JSONB NOT NULL DEFAULT '{}'::JSONB,
  day_notes JSONB NOT NULL DEFAULT '{}'::JSONB,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_daily_assistant_updated_at
  ON public.daily_assistant_progress(updated_at DESC);

ALTER TABLE public.daily_assistant_progress ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can view own 365 assistant progress" ON public.daily_assistant_progress;
CREATE POLICY "Users can view own 365 assistant progress"
  ON public.daily_assistant_progress
  FOR SELECT
  USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can insert own 365 assistant progress" ON public.daily_assistant_progress;
CREATE POLICY "Users can insert own 365 assistant progress"
  ON public.daily_assistant_progress
  FOR INSERT
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can update own 365 assistant progress" ON public.daily_assistant_progress;
CREATE POLICY "Users can update own 365 assistant progress"
  ON public.daily_assistant_progress
  FOR UPDATE
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);
