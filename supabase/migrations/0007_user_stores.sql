-- 0007_user_stores.sql
-- Stores connected by members in their personal /account dashboard.
-- Note: Stores marketplace metadata only (never raw API keys or OAuth tokens).

create table if not exists public.user_stores (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  platform text not null check (platform in ('etsy', 'shopify', 'amazon', 'shopee', 'tiktok_shop', 'other')),
  store_name text not null check (char_length(trim(store_name)) between 2 and 120),
  store_url text check (store_url is null or store_url ~* '^https://'),
  store_handle text check (store_handle is null or char_length(store_handle) <= 80),
  niche text check (niche is null or char_length(niche) <= 120),
  monthly_target_idr numeric(14,2) default 100000000 check (monthly_target_idr is null or monthly_target_idr >= 0),
  status text not null default 'pending_setup' check (status in ('pending_setup', 'active', 'paused', 'disconnected')),
  notes text check (notes is null or char_length(notes) <= 500),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_user_stores_user_created
  on public.user_stores (user_id, created_at desc);

create or replace function public.set_user_stores_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists trg_user_stores_updated_at on public.user_stores;
create trigger trg_user_stores_updated_at
  before update on public.user_stores
  for each row execute function public.set_user_stores_updated_at();

alter table public.user_stores enable row level security;

drop policy if exists user_stores_select_own on public.user_stores;
create policy user_stores_select_own
  on public.user_stores for select
  using (auth.uid() = user_id or public.is_admin());

drop policy if exists user_stores_insert_own on public.user_stores;
create policy user_stores_insert_own
  on public.user_stores for insert
  with check (auth.uid() = user_id);

drop policy if exists user_stores_update_own on public.user_stores;
create policy user_stores_update_own
  on public.user_stores for update
  using (auth.uid() = user_id or public.is_admin())
  with check (auth.uid() = user_id or public.is_admin());

drop policy if exists user_stores_delete_own on public.user_stores;
create policy user_stores_delete_own
  on public.user_stores for delete
  using (auth.uid() = user_id or public.is_admin());
