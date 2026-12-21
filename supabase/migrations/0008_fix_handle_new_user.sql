-- 0008_fix_handle_new_user.sql
-- Fixes "Database error creating new user" in Supabase Auth by removing bare
-- gen_random_bytes() dependency (pgcrypto lives in extensions schema on Supabase).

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
  -- Generate unique 8-char referral code (works without pgcrypto schema lookup)
  loop
    v_ref_code := upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 8));
    exit when not exists (select 1 from public.profiles where referral_code = v_ref_code);
  end loop;

  -- Check incoming referral code metadata
  v_incoming_ref := nullif(trim(coalesce(new.raw_user_meta_data->>'referral_code', '')), '');
  if v_incoming_ref is not null then
    select id into v_referrer_id
    from public.profiles
    where upper(referral_code) = upper(v_incoming_ref)
    limit 1;
  end if;

  -- Preferred locale
  if (new.raw_user_meta_data->>'preferred_locale') in ('en', 'tr', 'id') then
    v_locale := (new.raw_user_meta_data->>'preferred_locale')::public.app_locale;
  end if;

  -- Initial admin bootstrap
  if lower(coalesce(new.email, '')) = 'serkan@podsy.pro' then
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
