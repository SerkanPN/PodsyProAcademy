-- 0025_funnel_leads.sql
-- Stores 2027 Indonesian E-Book Lead Capture (form.podsy.pro),
-- Student Level Founding Batch Applications (join.podsy.pro),
-- and High-Class Multi-Marketplace Waitlist entries (waitlist.podsy.pro).

create table if not exists public.funnel_leads (
  id uuid primary key default gen_random_uuid(),
  funnel_kind text not null check (funnel_kind in ('ebook', 'student_apply', 'highclass_waitlist')),
  status text not null default 'new' check (status in ('new', 'contacted', 'approved', 'rejected', 'archived')),
  full_name text not null,
  first_name text,
  last_name text,
  email text not null,
  whatsapp text not null,
  city text,
  profession text,
  priority_code text,
  experience_level text,
  device_type text,
  daily_commitment text,
  motivation text,
  seller_profile text,
  marketplaces text[] default '{}',
  biggest_challenge text,
  source_host text,
  utm_source text,
  utm_medium text,
  utm_campaign text,
  admin_note text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_funnel_leads_kind_created
  on public.funnel_leads (funnel_kind, created_at desc);

create index if not exists idx_funnel_leads_email
  on public.funnel_leads (lower(email));

create index if not exists idx_funnel_leads_status
  on public.funnel_leads (status);

alter table public.funnel_leads enable row level security;

-- Only admins may read or update funnel leads via RLS; public inserts happen through validated server API using service role.
drop policy if exists "Admins can view funnel leads" on public.funnel_leads;
create policy "Admins can view funnel leads"
  on public.funnel_leads
  for select
  using (
    exists (
      select 1 from public.profiles p
      where p.id = auth.uid() and p.role = 'admin'
    )
  );

drop policy if exists "Admins can manage funnel leads" on public.funnel_leads;
create policy "Admins can manage funnel leads"
  on public.funnel_leads
  for all
  using (
    exists (
      select 1 from public.profiles p
      where p.id = auth.uid() and p.role = 'admin'
    )
  )
  with check (
    exists (
      select 1 from public.profiles p
      where p.id = auth.uid() and p.role = 'admin'
    )
  );
