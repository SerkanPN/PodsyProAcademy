-- 0003_functions_rpc.sql
-- Triggers and atomic RPC functions for Podsy Pro Digital Art Academy

-- updated_at trigger helper
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

do $$
declare
  t text;
begin
  foreach t in array array[
    'profiles', 'plans', 'payment_requests', 'courses', 'lessons',
    'lesson_progress', 'tools_registry', 'community_posts',
    'templates_catalog', 'affiliate_links', 'site_settings'
  ] loop
    execute format('drop trigger if exists trg_%I_updated_at on public.%I', t, t);
    execute format(
      'create trigger trg_%I_updated_at before update on public.%I for each row execute function public.set_updated_at()',
      t, t
    );
  end loop;
end $$;

-- Auto-create profile when a user registers in auth.users
-- Automatically assigns 'admin' role to serkan@podsy.pro
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_ref_code text;
  v_referrer_id uuid;
  v_incoming_ref text;
  v_initial_role public.user_role := 'free';
  v_locale public.app_locale := 'en';
begin
  -- Generate unique 8-char referral code (zero pgcrypto schema dependency)
  loop
    v_ref_code := upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 8));
    exit when not exists (select 1 from public.profiles where referral_code = v_ref_code);
  end loop;

  -- Check incoming referral code metadata
  v_incoming_ref := nullif(trim(coalesce(new.raw_user_meta_data->>'referral_code', '')), '');
  if v_incoming_ref is not null then
    select id into v_referrer_id from public.profiles where upper(referral_code) = upper(v_incoming_ref) limit 1;
  end if;

  -- Preferred locale
  if (new.raw_user_meta_data->>'preferred_locale') in ('en', 'tr', 'id') then
    v_locale := (new.raw_user_meta_data->>'preferred_locale')::public.app_locale;
  end if;

  -- Initial admin bootstrap
  if lower(new.email) = 'serkan@podsy.pro' then
    v_initial_role := 'admin';
  end if;

  insert into public.profiles (id, email, full_name, role, preferred_locale, referral_code, referred_by)
  values (
    new.id,
    new.email,
    coalesce(new.raw_user_meta_data->>'full_name', ''),
    v_initial_role,
    v_locale,
    v_ref_code,
    v_referrer_id
  )
  on conflict (id) do nothing;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Atomic approval RPC (used by admin panel AND future webhooks via service_role)
create or replace function public.approve_payment_request(
  p_request_id uuid,
  p_admin_note text default null
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_req public.payment_requests%rowtype;
  v_plan public.plans%rowtype;
  v_profile public.profiles%rowtype;
  v_expires timestamptz := null;
  v_new_role public.user_role;
  v_is_service boolean := (current_setting('role', true) = 'service_role');
begin
  if not v_is_service and not public.is_admin() then
    raise exception 'Unauthorized: admin access required';
  end if;

  select * into v_req from public.payment_requests where id = p_request_id for update;
  if not found then
    raise exception 'Payment request not found';
  end if;

  if v_req.status <> 'pending' then
    return jsonb_build_object('ok', false, 'reason', 'already_processed', 'status', v_req.status);
  end if;

  select * into v_plan from public.plans where id = v_req.plan_id;
  select * into v_profile from public.profiles where id = v_req.user_id for update;

  -- Update payment request
  update public.payment_requests
  set status = 'approved',
      admin_note = coalesce(p_admin_note, admin_note),
      reviewed_by = case when v_is_service then null else auth.uid() end,
      reviewed_at = now()
  where id = p_request_id;

  -- Compute role (never downgrade admin or level_2 -> level_1)
  v_new_role := v_plan.grants_role;
  if v_profile.role = 'admin' then
    v_new_role := 'admin';
  elsif v_profile.role = 'level_2' and v_plan.grants_role in ('level_1', 'tools_only') then
    v_new_role := 'level_2';
  end if;

  update public.profiles
  set role = v_new_role
  where id = v_req.user_id;

  -- Compute expiration if plan has duration_days
  if v_plan.duration_days is not null and v_plan.duration_days > 0 then
    v_expires := now() + make_interval(days => v_plan.duration_days);
  end if;

  -- Create subscription record
  insert into public.subscriptions (user_id, plan_id, payment_request_id, provider, status, starts_at, expires_at)
  values (v_req.user_id, v_plan.id, v_req.id, v_req.provider, 'active', now(), v_expires);

  -- Record referral event if user was referred
  if v_profile.referred_by is not null then
    insert into public.referral_events (referrer_id, referred_user_id, plan_id, payment_request_id, commission_amount, status)
    values (v_profile.referred_by, v_profile.id, v_plan.id, v_req.id, 0, 'pending');
  end if;

  return jsonb_build_object('ok', true, 'user_id', v_req.user_id, 'new_role', v_new_role);
end;
$$;

-- Atomic reject RPC
create or replace function public.reject_payment_request(
  p_request_id uuid,
  p_admin_note text default null
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_req public.payment_requests%rowtype;
begin
  if not public.is_admin() then
    raise exception 'Unauthorized: admin access required';
  end if;

  select * into v_req from public.payment_requests where id = p_request_id for update;
  if not found then
    raise exception 'Payment request not found';
  end if;

  if v_req.status <> 'pending' then
    return jsonb_build_object('ok', false, 'reason', 'already_processed', 'status', v_req.status);
  end if;

  update public.payment_requests
  set status = 'rejected',
      admin_note = coalesce(p_admin_note, admin_note),
      reviewed_by = auth.uid(),
      reviewed_at = now()
  where id = p_request_id;

  return jsonb_build_object('ok', true, 'status', 'rejected');
end;
$$;

-- Community display helper (returns safe author name & role without exposing emails)
create or replace function public.get_community_posts_with_authors(p_category text default null)
returns table (
  id uuid,
  author_id uuid,
  author_name text,
  author_role public.user_role,
  category public.community_category,
  title text,
  body text,
  is_pinned boolean,
  comment_count bigint,
  created_at timestamptz
)
language sql
stable
security definer
set search_path = public
as $$
  select
    p.id,
    p.author_id,
    coalesce(nullif(pr.full_name, ''), split_part(pr.email, '@', 1)) as author_name,
    pr.role as author_role,
    p.category,
    p.title,
    p.body,
    p.is_pinned,
    (select count(*) from public.community_comments c where c.post_id = p.id) as comment_count,
    p.created_at
  from public.community_posts p
  join public.profiles pr on pr.id = p.author_id
  where public.current_user_role() in ('level_1', 'level_2', 'admin')
    and (p_category is null or p_category = 'all' or p.category::text = p_category)
  order by p.is_pinned desc, p.created_at desc;
$$;
