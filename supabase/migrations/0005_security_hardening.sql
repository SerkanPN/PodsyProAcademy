-- 0005_security_hardening.sql
-- Security hardening migration for Podsy Pro Digital Art Academy
-- Apply in Supabase SQL Editor after 0001-0004.

-- =========================================================
-- 1. PROFILES: Restrict user updates to safe columns only
--    Prevent users from modifying role, email, referral_code, or referred_by.
-- =========================================================
drop policy if exists "profiles_update_own_safe" on public.profiles;
create policy "profiles_update_own_safe" on public.profiles
  for update using (id = auth.uid() or public.is_admin())
  with check (
    public.is_admin()
    or (
      id = auth.uid()
      and role = (select role from public.profiles where id = auth.uid())
      and email = (select email from public.profiles where id = auth.uid())
      and referred_by is not distinct from (select referred_by from public.profiles where id = auth.uid())
      and referral_code = (select referral_code from public.profiles where id = auth.uid())
    )
  );

-- Column-level privilege hardening (admin actions use service_role via server client)
revoke update on public.profiles from anon, authenticated;
grant update (full_name, preferred_locale) on public.profiles to authenticated;

-- Defense-in-depth trigger blocking immutable column edits for non-admin JWT callers
create or replace function public.protect_profile_immutable_columns()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_jwt_role text := coalesce(current_setting('request.jwt.claim.role', true), '');
begin
  if v_jwt_role = 'authenticated' and not public.is_admin() then
    if new.id is distinct from old.id
      or new.email is distinct from old.email
      or new.role is distinct from old.role
      or new.referral_code is distinct from old.referral_code
      or new.referred_by is distinct from old.referred_by
    then
      raise exception 'Forbidden: cannot modify protected profile fields';
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists trg_protect_profile_immutable_columns on public.profiles;
create trigger trg_protect_profile_immutable_columns
  before update on public.profiles
  for each row execute function public.protect_profile_immutable_columns();

-- =========================================================
-- 2. LESSONS: Hide raw video_path from anon & authenticated clients
--    Only server-side API (/api/video/[lessonId]) reads video_path via service_role.
-- =========================================================
revoke select on public.lessons from anon, authenticated;
grant select (
  id,
  course_id,
  lesson_number,
  slug,
  title_i18n,
  summary_i18n,
  duration_seconds,
  resource_pdf_path,
  is_free_preview,
  is_published,
  sort_order,
  created_at,
  updated_at
) on public.lessons to anon, authenticated;

-- Optional private bucket for self-managed videos (issued via 120s signed URLs)
insert into storage.buckets (id, name, public)
values ('lesson-videos', 'lesson-videos', false)
on conflict (id) do nothing;

drop policy if exists "lesson_videos_admin_all" on storage.objects;
create policy "lesson_videos_admin_all" on storage.objects
  for all to authenticated
  using (bucket_id = 'lesson-videos' and public.is_admin())
  with check (bucket_id = 'lesson-videos' and public.is_admin());

-- =========================================================
-- 3. SITE SETTINGS: Restrict public reads to non-secret keys only
--    video_base_url is now server-side / admin only.
-- =========================================================
drop policy if exists "site_settings_select_all" on public.site_settings;
drop policy if exists "site_settings_select_public_keys" on public.site_settings;
create policy "site_settings_select_public_keys" on public.site_settings
  for select using (
    key in ('manual_payment_instructions', 'payment_channels', 'founding_cohort')
    or public.is_admin()
  );

-- =========================================================
-- 4. TOOLS REGISTRY: Require authentication & matching role to view tool URLs
--    Anonymous and unauthorized users can no longer list tool URLs via anon key.
-- =========================================================
drop policy if exists "tools_select_active" on public.tools_registry;
drop policy if exists "tools_select_active_authorized" on public.tools_registry;
create policy "tools_select_active_authorized" on public.tools_registry
  for select using (
    public.is_admin()
    or (
      is_active = true
      and auth.uid() is not null
      and public.current_user_role() = any(required_role)
    )
  );
