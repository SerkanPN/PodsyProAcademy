-- 0002_rls_policies.sql
-- Helper functions & Row Level Security policies for Podsy Pro Digital Art Academy

create or replace function public.current_user_role()
returns public.user_role
language sql
stable
security definer
set search_path = public
as $$
  select role from public.profiles where id = auth.uid();
$$;

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select coalesce((select role = 'admin' from public.profiles where id = auth.uid()), false);
$$;

-- Enable RLS on all tables
alter table public.profiles enable row level security;
alter table public.plans enable row level security;
alter table public.payment_requests enable row level security;
alter table public.subscriptions enable row level security;
alter table public.courses enable row level security;
alter table public.lessons enable row level security;
alter table public.lesson_progress enable row level security;
alter table public.tools_registry enable row level security;
alter table public.community_posts enable row level security;
alter table public.community_comments enable row level security;
alter table public.templates_catalog enable row level security;
alter table public.affiliate_links enable row level security;
alter table public.referral_events enable row level security;
alter table public.webhook_events enable row level security;
alter table public.site_settings enable row level security;

-- PROFILES
drop policy if exists "profiles_select_own_or_admin" on public.profiles;
create policy "profiles_select_own_or_admin" on public.profiles
  for select using (id = auth.uid() or public.is_admin());

drop policy if exists "profiles_update_own_safe" on public.profiles;
create policy "profiles_update_own_safe" on public.profiles
  for update using (id = auth.uid() or public.is_admin())
  with check (
    public.is_admin()
    or (
      id = auth.uid()
      and role = (select role from public.profiles where id = auth.uid())
    )
  );

-- PLANS (publicly readable active plans; admin full access)
drop policy if exists "plans_select_active" on public.plans;
create policy "plans_select_active" on public.plans
  for select using (is_active = true or public.is_admin());

drop policy if exists "plans_admin_all" on public.plans;
create policy "plans_admin_all" on public.plans
  for all using (public.is_admin()) with check (public.is_admin());

-- PAYMENT REQUESTS
drop policy if exists "payment_requests_select_own_or_admin" on public.payment_requests;
create policy "payment_requests_select_own_or_admin" on public.payment_requests
  for select using (user_id = auth.uid() or public.is_admin());

drop policy if exists "payment_requests_insert_own" on public.payment_requests;
create policy "payment_requests_insert_own" on public.payment_requests
  for insert with check (
    user_id = auth.uid()
    and status = 'pending'
    and provider = 'manual'
  );

drop policy if exists "payment_requests_admin_update" on public.payment_requests;
create policy "payment_requests_admin_update" on public.payment_requests
  for update using (public.is_admin()) with check (public.is_admin());

drop policy if exists "payment_requests_admin_delete" on public.payment_requests;
create policy "payment_requests_admin_delete" on public.payment_requests
  for delete using (public.is_admin());

-- SUBSCRIPTIONS
drop policy if exists "subscriptions_select_own_or_admin" on public.subscriptions;
create policy "subscriptions_select_own_or_admin" on public.subscriptions
  for select using (user_id = auth.uid() or public.is_admin());

drop policy if exists "subscriptions_admin_all" on public.subscriptions;
create policy "subscriptions_admin_all" on public.subscriptions
  for all using (public.is_admin()) with check (public.is_admin());

-- COURSES (published courses visible for catalog; admin all)
drop policy if exists "courses_select_published" on public.courses;
create policy "courses_select_published" on public.courses
  for select using (is_published = true or public.is_admin());

drop policy if exists "courses_admin_all" on public.courses;
create policy "courses_admin_all" on public.courses
  for all using (public.is_admin()) with check (public.is_admin());

-- LESSONS (metadata visible for published lessons; video/PDF protected by API)
drop policy if exists "lessons_select_published" on public.lessons;
create policy "lessons_select_published" on public.lessons
  for select using (is_published = true or public.is_admin());

drop policy if exists "lessons_admin_all" on public.lessons;
create policy "lessons_admin_all" on public.lessons
  for all using (public.is_admin()) with check (public.is_admin());

-- LESSON PROGRESS
drop policy if exists "lesson_progress_own" on public.lesson_progress;
create policy "lesson_progress_own" on public.lesson_progress
  for all using (user_id = auth.uid() or public.is_admin())
  with check (user_id = auth.uid() or public.is_admin());

-- TOOLS REGISTRY
drop policy if exists "tools_select_active" on public.tools_registry;
create policy "tools_select_active" on public.tools_registry
  for select using (is_active = true or public.is_admin());

drop policy if exists "tools_admin_all" on public.tools_registry;
create policy "tools_admin_all" on public.tools_registry
  for all using (public.is_admin()) with check (public.is_admin());

-- COMMUNITY POSTS (level_1, level_2, admin)
drop policy if exists "community_posts_select" on public.community_posts;
create policy "community_posts_select" on public.community_posts
  for select using (
    public.current_user_role() in ('level_1', 'level_2', 'admin')
  );

drop policy if exists "community_posts_insert" on public.community_posts;
create policy "community_posts_insert" on public.community_posts
  for insert with check (
    author_id = auth.uid()
    and public.current_user_role() in ('level_1', 'level_2', 'admin')
  );

drop policy if exists "community_posts_update_own_or_admin" on public.community_posts;
create policy "community_posts_update_own_or_admin" on public.community_posts
  for update using (author_id = auth.uid() or public.is_admin())
  with check (author_id = auth.uid() or public.is_admin());

drop policy if exists "community_posts_delete_own_or_admin" on public.community_posts;
create policy "community_posts_delete_own_or_admin" on public.community_posts
  for delete using (author_id = auth.uid() or public.is_admin());

-- COMMUNITY COMMENTS
drop policy if exists "community_comments_select" on public.community_comments;
create policy "community_comments_select" on public.community_comments
  for select using (
    public.current_user_role() in ('level_1', 'level_2', 'admin')
  );

drop policy if exists "community_comments_insert" on public.community_comments;
create policy "community_comments_insert" on public.community_comments
  for insert with check (
    author_id = auth.uid()
    and public.current_user_role() in ('level_1', 'level_2', 'admin')
  );

drop policy if exists "community_comments_delete_own_or_admin" on public.community_comments;
create policy "community_comments_delete_own_or_admin" on public.community_comments
  for delete using (author_id = auth.uid() or public.is_admin());

-- TEMPLATES CATALOG
drop policy if exists "templates_select_published" on public.templates_catalog;
create policy "templates_select_published" on public.templates_catalog
  for select using (is_published = true or public.is_admin());

drop policy if exists "templates_admin_all" on public.templates_catalog;
create policy "templates_admin_all" on public.templates_catalog
  for all using (public.is_admin()) with check (public.is_admin());

-- AFFILIATE LINKS (logged in users can view active; admin manages)
drop policy if exists "affiliate_links_select_auth" on public.affiliate_links;
create policy "affiliate_links_select_auth" on public.affiliate_links
  for select using ((is_active = true and auth.uid() is not null) or public.is_admin());

drop policy if exists "affiliate_links_admin_all" on public.affiliate_links;
create policy "affiliate_links_admin_all" on public.affiliate_links
  for all using (public.is_admin()) with check (public.is_admin());

-- REFERRAL EVENTS
drop policy if exists "referral_events_select_own_or_admin" on public.referral_events;
create policy "referral_events_select_own_or_admin" on public.referral_events
  for select using (referrer_id = auth.uid() or public.is_admin());

drop policy if exists "referral_events_admin_all" on public.referral_events;
create policy "referral_events_admin_all" on public.referral_events
  for all using (public.is_admin()) with check (public.is_admin());

-- WEBHOOK EVENTS (admin / service role only)
drop policy if exists "webhook_events_admin_all" on public.webhook_events;
create policy "webhook_events_admin_all" on public.webhook_events
  for all using (public.is_admin()) with check (public.is_admin());

-- SITE SETTINGS (public read for non-secret settings; admin write)
drop policy if exists "site_settings_select_all" on public.site_settings;
create policy "site_settings_select_all" on public.site_settings
  for select using (true);

drop policy if exists "site_settings_admin_all" on public.site_settings;
create policy "site_settings_admin_all" on public.site_settings
  for all using (public.is_admin()) with check (public.is_admin());
