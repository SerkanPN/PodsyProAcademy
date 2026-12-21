-- 0010_advanced_profile_and_payment_channels.sql
-- Adds extended profile fields (first/last name, country, city, business, website, timezone, bio, notification prefs)
-- and seeds structured payment_channels_v2 keys (USDT, GoPay, ShopeePay, bank/other) in site_settings.

alter table public.profiles
  add column if not exists first_name text,
  add column if not exists last_name text,
  add column if not exists country text,
  add column if not exists city text,
  add column if not exists business_name text,
  add column if not exists website_url text,
  add column if not exists timezone text default 'UTC',
  add column if not exists bio text,
  add column if not exists notify_email_updates boolean not null default true,
  add column if not exists notify_order_alerts boolean not null default true;

-- Backfill first_name / last_name from existing full_name where missing
update public.profiles
set
  first_name = coalesce(
    nullif(first_name, ''),
    split_part(trim(full_name), ' ', 1)
  ),
  last_name = coalesce(
    nullif(last_name, ''),
    nullif(trim(substring(trim(full_name) from position(' ' in trim(full_name)) + 1)), '')
  )
where full_name is not null
  and trim(full_name) <> ''
  and (first_name is null or first_name = '');

-- Ensure payment-receipts bucket exists and supports PNG/JPG/WEBP/PDF up to 8MB
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'payment-receipts',
  'payment-receipts',
  false,
  8388608,
  array['image/png', 'image/jpeg', 'image/webp', 'application/pdf']
)
on conflict (id) do update
set
  file_size_limit = 8388608,
  allowed_mime_types = array['image/png', 'image/jpeg', 'image/webp', 'application/pdf'];

-- Seed editable structured payment channel settings if not yet created
insert into public.site_settings (key, value)
values (
  'payment_channels_structured',
  jsonb_build_object(
    'usdt_network', 'TRC20 / BEP20',
    'usdt_address', '',
    'usdt_note', 'Send exact USDT amount and keep your transaction hash (TXID).',
    'gopay_number', '',
    'gopay_name', 'Digital Art House',
    'shopeepay_number', '',
    'shopeepay_name', 'Digital Art House',
    'bank_text', ''
  )
)
on conflict (key) do nothing;

-- Ensure public visitors on /register and /pricing can read structured payment addresses
drop policy if exists "site_settings_select_public_keys" on public.site_settings;
create policy "site_settings_select_public_keys" on public.site_settings
  for select using (
    key in (
      'manual_payment_instructions',
      'payment_channels',
      'payment_channels_structured',
      'founding_cohort'
    )
    or public.is_admin()
  );

