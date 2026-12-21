-- 0011_affiliate_payout_system.sql
-- Adds affiliate payout details on profiles, commission tracking columns on referral_events,
-- default affiliate commission rate in site_settings, and automatic commission calculation
-- inside approve_payment_request().

-- 1. Referrer payout info & optional custom commission rate on profiles
alter table public.profiles add column if not exists payout_method text
  check (
    payout_method is null
    or payout_method in ('usdt_trc20', 'usdt_bep20', 'gopay', 'shopeepay', 'bank', 'payoneer', 'other')
  );
alter table public.profiles add column if not exists payout_address text;
alter table public.profiles add column if not exists payout_account_name text;
alter table public.profiles add column if not exists affiliate_rate_percent numeric(5,2);

-- 2. Commission currency, rate, order amount, payout timestamp & notes on referral_events
alter table public.referral_events add column if not exists currency text not null default 'USD';
alter table public.referral_events add column if not exists order_amount numeric(12,2) not null default 0;
alter table public.referral_events add column if not exists commission_rate numeric(5,2) not null default 0;
alter table public.referral_events add column if not exists paid_at timestamptz;
alter table public.referral_events add column if not exists payout_note text;

create index if not exists idx_referral_events_status on public.referral_events(status);
create index if not exists idx_referral_events_created on public.referral_events(created_at desc);

-- 3. Default global affiliate commission percentage (editable in Admin -> Affiliate)
insert into public.site_settings (key, value)
values ('affiliate_settings', jsonb_build_object('default_commission_percent', 10))
on conflict (key) do nothing;

-- 4. Column-level security: never let non-admins tamper with affiliate_rate_percent
revoke update (affiliate_rate_percent) on public.profiles from authenticated, anon;

-- 5. Update approve_payment_request RPC to automatically calculate affiliate commission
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
  v_referrer public.profiles%rowtype;
  v_expires timestamptz := null;
  v_new_role public.user_role;
  v_is_service boolean := (current_setting('role', true) = 'service_role');
  v_default_rate numeric(5,2) := 10;
  v_rate numeric(5,2) := 0;
  v_commission numeric(12,2) := 0;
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
    select coalesce((value->>'default_commission_percent')::numeric, 10)
    into v_default_rate
    from public.site_settings
    where key = 'affiliate_settings';

    select * into v_referrer from public.profiles where id = v_profile.referred_by;
    v_rate := greatest(0, least(100, coalesce(v_referrer.affiliate_rate_percent, v_default_rate, 10)));
    v_commission := round((coalesce(v_req.amount, 0) * v_rate) / 100.0, 2);

    insert into public.referral_events (
      referrer_id,
      referred_user_id,
      plan_id,
      payment_request_id,
      order_amount,
      currency,
      commission_rate,
      commission_amount,
      status
    )
    values (
      v_profile.referred_by,
      v_profile.id,
      v_plan.id,
      v_req.id,
      coalesce(v_req.amount, 0),
      coalesce(v_req.currency, 'USD'),
      v_rate,
      v_commission,
      'approved'
    );
  end if;

  return jsonb_build_object(
    'ok', true,
    'user_id', v_req.user_id,
    'new_role', v_new_role,
    'commission_amount', v_commission
  );
end;
$$;
