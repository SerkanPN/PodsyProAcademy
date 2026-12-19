-- 0001_core_schema.sql
-- Podsy Pro Digital Art Academy — Core PostgreSQL Schema
-- Provider-agnostic payments, cross-subdomain SSO profiles, LMS, Tools Registry, Community, Templates, Partners

create extension if not exists "pgcrypto";

-- ========================
-- ENUMS
-- ========================
do $$ begin
  create type public.user_role as enum ('free', 'level_1', 'level_2', 'tools_only', 'admin');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.payment_provider as enum ('manual', '2checkout', 'payoneer', 'stripe', 'paypal');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.payment_status as enum ('pending', 'approved', 'rejected', 'refunded');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.subscription_status as enum ('active', 'expired', 'cancelled');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.app_locale as enum ('en', 'tr', 'id');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.billing_type as enum ('one_time', 'monthly', 'yearly');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.tool_embed_mode as enum ('external_sso', 'iframe');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.community_category as enum ('general', 'activation', 'qa', 'wins');
exception when duplicate_object then null; end $$;

-- ========================
-- 1. PROFILES
-- ========================
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null unique,
  full_name text not null default '',
  role public.user_role not null default 'free',
  preferred_locale public.app_locale not null default 'en',
  referral_code text not null unique,
  referred_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_profiles_role on public.profiles(role);
create index if not exists idx_profiles_referral_code on public.profiles(referral_code);

-- ========================
-- 2. PLANS
-- ========================
create table if not exists public.plans (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  grants_role public.user_role not null,
  name_i18n jsonb not null default '{}'::jsonb,
  description_i18n jsonb not null default '{}'::jsonb,
  features_i18n jsonb not null default '{"en":[],"tr":[],"id":[]}'::jsonb,
  price_usd numeric(10,2) not null default 0,
  price_try numeric(12,2) not null default 0,
  price_idr numeric(14,0) not null default 0,
  billing_type public.billing_type not null default 'one_time',
  duration_days integer,
  is_active boolean not null default true,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ========================
-- 3. PAYMENT REQUESTS
-- ========================
create table if not exists public.payment_requests (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  plan_id uuid not null references public.plans(id) on delete restrict,
  provider public.payment_provider not null default 'manual',
  amount numeric(14,2) not null,
  currency text not null default 'USD' check (currency in ('USD', 'TRY', 'IDR')),
  reference_note text not null default '',
  receipt_path text,
  status public.payment_status not null default 'pending',
  admin_note text,
  reviewed_by uuid references public.profiles(id) on delete set null,
  reviewed_at timestamptz,
  external_tx_id text unique,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_payment_requests_user on public.payment_requests(user_id);
create index if not exists idx_payment_requests_status on public.payment_requests(status);
create index if not exists idx_payment_requests_created on public.payment_requests(created_at desc);

-- ========================
-- 4. SUBSCRIPTIONS
-- ========================
create table if not exists public.subscriptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  plan_id uuid not null references public.plans(id) on delete restrict,
  payment_request_id uuid references public.payment_requests(id) on delete set null,
  provider public.payment_provider not null default 'manual',
  external_sub_id text,
  status public.subscription_status not null default 'active',
  starts_at timestamptz not null default now(),
  expires_at timestamptz,
  created_at timestamptz not null default now()
);

create index if not exists idx_subscriptions_user on public.subscriptions(user_id);
create index if not exists idx_subscriptions_status on public.subscriptions(status);

-- ========================
-- 5. COURSES (LMS)
-- ========================
create table if not exists public.courses (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  required_role public.user_role[] not null default array['level_1','level_2','admin']::public.user_role[],
  title_i18n jsonb not null default '{}'::jsonb,
  description_i18n jsonb not null default '{}'::jsonb,
  sort_order integer not null default 0,
  is_published boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ========================
-- 6. LESSONS (LMS)
-- ========================
create table if not exists public.lessons (
  id uuid primary key default gen_random_uuid(),
  course_id uuid not null references public.courses(id) on delete cascade,
  lesson_number integer not null default 1,
  slug text not null unique,
  title_i18n jsonb not null default '{}'::jsonb,
  summary_i18n jsonb not null default '{}'::jsonb,
  video_path text not null default '',
  duration_seconds integer,
  resource_pdf_path text,
  is_free_preview boolean not null default false,
  is_published boolean not null default false,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_lessons_course on public.lessons(course_id, sort_order);

-- ========================
-- 7. LESSON PROGRESS
-- ========================
create table if not exists public.lesson_progress (
  user_id uuid not null references public.profiles(id) on delete cascade,
  lesson_id uuid not null references public.lessons(id) on delete cascade,
  is_completed boolean not null default false,
  watched_seconds integer not null default 0,
  updated_at timestamptz not null default now(),
  primary key (user_id, lesson_id)
);

-- ========================
-- 8. TOOLS REGISTRY
-- ========================
create table if not exists public.tools_registry (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name_i18n jsonb not null default '{}'::jsonb,
  description_i18n jsonb not null default '{}'::jsonb,
  url text not null,
  github_repo text,
  required_role public.user_role[] not null default array['level_1','level_2','tools_only','admin']::public.user_role[],
  embed_mode public.tool_embed_mode not null default 'external_sso',
  icon text not null default 'wrench',
  is_active boolean not null default true,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ========================
-- 9. COMMUNITY POSTS
-- ========================
create table if not exists public.community_posts (
  id uuid primary key default gen_random_uuid(),
  author_id uuid not null references public.profiles(id) on delete cascade,
  category public.community_category not null default 'general',
  title text not null,
  body text not null,
  is_pinned boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_community_posts_created on public.community_posts(is_pinned desc, created_at desc);

-- ========================
-- 10. COMMUNITY COMMENTS
-- ========================
create table if not exists public.community_comments (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references public.community_posts(id) on delete cascade,
  author_id uuid not null references public.profiles(id) on delete cascade,
  body text not null,
  created_at timestamptz not null default now()
);

create index if not exists idx_community_comments_post on public.community_comments(post_id, created_at asc);

-- ========================
-- 11. TEMPLATES CATALOG
-- ========================
create table if not exists public.templates_catalog (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  title_i18n jsonb not null default '{}'::jsonb,
  description_i18n jsonb not null default '{}'::jsonb,
  preview_image_path text,
  storage_file_path text not null,
  required_role public.user_role[] not null default array['level_1','level_2','admin']::public.user_role[],
  category text not null default 'general',
  is_published boolean not null default false,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ========================
-- 12. AFFILIATE LINKS
-- ========================
create table if not exists public.affiliate_links (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  title text not null,
  description_i18n jsonb not null default '{}'::jsonb,
  target_url text not null,
  category text not null default 'partner',
  sort_order integer not null default 0,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ========================
-- 13. REFERRAL EVENTS
-- ========================
create table if not exists public.referral_events (
  id uuid primary key default gen_random_uuid(),
  referrer_id uuid not null references public.profiles(id) on delete cascade,
  referred_user_id uuid not null references public.profiles(id) on delete cascade,
  plan_id uuid references public.plans(id) on delete set null,
  payment_request_id uuid references public.payment_requests(id) on delete set null,
  commission_amount numeric(12,2) not null default 0,
  status text not null default 'pending' check (status in ('pending', 'approved', 'paid', 'cancelled')),
  created_at timestamptz not null default now()
);

create index if not exists idx_referral_events_referrer on public.referral_events(referrer_id);

-- ========================
-- 14. WEBHOOK EVENTS (Idempotency for 2Checkout / Payoneer / Stripe / PayPal)
-- ========================
create table if not exists public.webhook_events (
  id uuid primary key default gen_random_uuid(),
  provider public.payment_provider not null,
  event_id text not null,
  payload jsonb not null default '{}'::jsonb,
  processed boolean not null default false,
  error text,
  received_at timestamptz not null default now(),
  unique (provider, event_id)
);

-- ========================
-- 15. SITE SETTINGS
-- ========================
create table if not exists public.site_settings (
  key text primary key,
  value jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);
