-- 0009_paid_only_and_member_control.sql
-- Enforces paid-only student enrollment, stores mandatory legal consent audit fields,
-- and adds full admin-editable member fields (phone, status, admin_notes).

alter table public.profiles add column if not exists phone text not null default '';
alter table public.profiles add column if not exists account_status text not null default 'pending_payment'
  check (account_status in ('pending_payment', 'active', 'suspended'));
alter table public.profiles add column if not exists admin_notes text;
alter table public.profiles add column if not exists terms_accepted_at timestamptz;
alter table public.profiles add column if not exists privacy_accepted_at timestamptz;
alter table public.profiles add column if not exists distance_sales_accepted_at timestamptz;
alter table public.profiles add column if not exists rules_accepted_at timestamptz;
alter table public.profiles add column if not exists consent_version text;
alter table public.profiles add column if not exists consent_ip text;

-- Existing admins & paid students become active immediately
update public.profiles
set account_status = 'active'
where role in ('admin', 'level_1', 'level_2', 'level_3')
  and account_status = 'pending_payment';

-- Update handle_new_user so admins are active and all other signups wait for payment approval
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
  v_initial_status text := 'pending_payment';
  v_locale public.app_locale := 'en';
  v_phone text := '';
begin
  loop
    v_ref_code := upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 8));
    exit when not exists (select 1 from public.profiles where referral_code = v_ref_code);
  end loop;

  v_incoming_ref := nullif(trim(coalesce(new.raw_user_meta_data->>'referral_code', '')), '');
  if v_incoming_ref is not null then
    select id into v_referrer_id
    from public.profiles
    where upper(referral_code) = upper(v_incoming_ref)
    limit 1;
  end if;

  if (new.raw_user_meta_data->>'preferred_locale') in ('en', 'tr', 'id') then
    v_locale := (new.raw_user_meta_data->>'preferred_locale')::public.app_locale;
  end if;

  v_phone := left(trim(coalesce(new.raw_user_meta_data->>'phone', '')), 40);

  if lower(coalesce(new.email, '')) = 'serkan@podsy.pro' then
    v_initial_role := 'admin';
    v_initial_status := 'active';
  end if;

  insert into public.profiles (
    id, email, full_name, phone, role, account_status,
    preferred_locale, referral_code, referred_by
  )
  values (
    new.id,
    new.email,
    coalesce(new.raw_user_meta_data->>'full_name', ''),
    v_phone,
    v_initial_role,
    v_initial_status,
    v_locale,
    v_ref_code,
    v_referrer_id
  )
  on conflict (id) do nothing;

  return new;
end;
$$;

-- Update approve_payment_request RPC to activate account_status and preserve higher tiers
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

  update public.payment_requests
  set status = 'approved',
      admin_note = coalesce(p_admin_note, admin_note),
      reviewed_by = case when v_is_service then null else auth.uid() end,
      reviewed_at = now()
  where id = p_request_id;

  v_new_role := v_plan.grants_role;
  if v_profile.role = 'admin' then
    v_new_role := 'admin';
  elsif v_profile.role = 'level_3' then
    v_new_role := 'level_3';
  elsif v_profile.role = 'level_2' and v_plan.grants_role in ('level_1', 'tools_only') then
    v_new_role := 'level_2';
  end if;

  update public.profiles
  set role = v_new_role,
      account_status = 'active',
      updated_at = now()
  where id = v_req.user_id;

  if v_plan.duration_days is not null and v_plan.duration_days > 0 then
    v_expires := now() + make_interval(days => v_plan.duration_days);
  end if;

  insert into public.subscriptions (user_id, plan_id, payment_request_id, provider, status, starts_at, expires_at)
  values (v_req.user_id, v_plan.id, v_req.id, v_req.provider, 'active', now(), v_expires);

  if v_profile.referred_by is not null then
    insert into public.referral_events (referrer_id, referred_user_id, plan_id, payment_request_id, commission_amount, status)
    values (v_profile.referred_by, v_profile.id, v_plan.id, v_req.id, 0, 'pending');
  end if;

  return jsonb_build_object('ok', true, 'user_id', v_req.user_id, 'new_role', v_new_role);
end;
$$;
