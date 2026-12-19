# Podsy Pro Digital Art Academy

Production monorepo-style single **Next.js (App Router) + Supabase + Vercel** platform powering the entire `podsy.pro` ecosystem with cross-subdomain SSO (`.podsy.pro`) and **EN / TR / ID** multi-language support.

## Subdomains Routed by `src/middleware.ts`
- `podsy.pro` — Marketing site (`/` EN, `/tr` TR, `/id` ID), Pricing + Manual Payment Confirmation, Login/Register, Account, Legal pages
- `academy.podsy.pro` — LMS with Level 1 (20 lessons), self-hosted video proxy (`/api/video/[lessonId]`), progress tracking & protected PDF resources
- `tools.podsy.pro` — Dynamic SSO launcher backed by `tools_registry` for existing GitHub tools
- `community.podsy.pro` — Student community forum (posts, categories, pinning)
- `templates.podsy.pro` — Template library with role-checked signed downloads
- `partners.podsy.pro` — Referral link, conversion counter & curated affiliate links
- `admin.podsy.pro` — Payment approval queue (atomic RPC), user/role management, lesson video CRUD, tools registry, site settings
- `api.podsy.pro` — API & webhook endpoints (`/api/webhooks/[provider]` ready for 2Checkout, Payoneer, Stripe, PayPal)

## Setup Order
1. **Supabase SQL Editor** — Run in order:
   1. `supabase/migrations/0001_core_schema.sql`
   2. `supabase/migrations/0002_rls_policies.sql`
   3. `supabase/migrations/0003_functions_rpc.sql`
   4. `supabase/migrations/0004_storage_buckets.sql`
   5. `supabase/seed_initial.sql`
2. **Supabase Auth → URL Configuration**:
   - Site URL: `https://podsy.pro`
   - Redirect URLs: `https://podsy.pro/**`, `https://*.podsy.pro/**`
3. **Vercel Environment Variables** (from `.env.example`):
   - `NEXT_PUBLIC_ROOT_DOMAIN=podsy.pro`
   - `COOKIE_DOMAIN=.podsy.pro`
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - `SUPABASE_SERVICE_ROLE_KEY`
   - `NEXT_PUBLIC_VIDEO_BASE_URL` (optional, also editable in `admin.podsy.pro/settings`)
4. **Namecheap DNS**:
   - `A` `@` → `76.76.21.21`
   - `CNAME` `www`, `academy`, `tools`, `community`, `templates`, `partners`, `admin`, `api` → `cname.vercel-dns.com`
5. **Initial Admin**: Register with `serkan@podsy.pro` — the database trigger automatically assigns `role = 'admin'`.
