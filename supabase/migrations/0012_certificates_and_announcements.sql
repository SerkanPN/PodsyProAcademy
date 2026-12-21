-- 0012_certificates_and_announcements.sql
-- Adds numbered participation certificates with public verification support
-- and global announcement banner seed in site_settings.

create table if not exists public.certificates (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  certificate_code text not null unique,
  recipient_name text not null,
  program_title text not null default 'Podsy Pro Digital Art Academy — Complete Program',
  status text not null default 'valid' check (status in ('valid', 'revoked')),
  issued_by uuid references public.profiles(id) on delete set null,
  issued_at timestamptz not null default now(),
  notes text,
  created_at timestamptz not null default now()
);

create index if not exists idx_certificates_user on public.certificates(user_id);
create index if not exists idx_certificates_code on public.certificates(upper(certificate_code));

alter table public.certificates enable row level security;

drop policy if exists "certificates_select_own_or_admin" on public.certificates;
create policy "certificates_select_own_or_admin" on public.certificates
  for select using (user_id = auth.uid() or public.is_admin());

drop policy if exists "certificates_admin_all" on public.certificates;
create policy "certificates_admin_all" on public.certificates
  for all using (public.is_admin()) with check (public.is_admin());

-- Global announcement banner setting
insert into public.site_settings (key, value)
values (
  'announcement_banner',
  jsonb_build_object(
    'enabled', false,
    'text_tr', '',
    'text_en', '',
    'text_id', '',
    'link_url', '',
    'tone', 'orange'
  )
)
on conflict (key) do nothing;
