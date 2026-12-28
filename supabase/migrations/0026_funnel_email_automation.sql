-- 0026_funnel_email_automation.sql
-- Adds automated 2-hour reservation tracking, 24h/72h e-book follow-up state,
-- proof lock timestamps, and High-Class launch email tracking to public.funnel_leads.

alter table public.funnel_leads
  drop constraint if exists funnel_leads_status_check;

alter table public.funnel_leads
  add constraint funnel_leads_status_check
  check (
    status in (
      'new',
      'contacted',
      'approved',
      'proof_received',
      'enrolled',
      'expired',
      'quota_full',
      'rejected',
      'archived'
    )
  );

alter table public.funnel_leads
  add column if not exists decision_code text,
  add column if not exists reservation_expires_at timestamptz,
  add column if not exists payment_proof_submitted_at timestamptz,
  add column if not exists expired_notified_at timestamptz,
  add column if not exists followup_24h_sent_at timestamptz,
  add column if not exists followup_72h_sent_at timestamptz,
  add column if not exists followup_cancelled_at timestamptz,
  add column if not exists launch_email_sent_at timestamptz,
  add column if not exists last_email_template text,
  add column if not exists last_email_sent_at timestamptz;

create index if not exists idx_funnel_leads_active_reservations
  on public.funnel_leads (funnel_kind, status, reservation_expires_at)
  where funnel_kind = 'student_apply' and payment_proof_submitted_at is null;

create index if not exists idx_funnel_leads_ebook_followups
  on public.funnel_leads (funnel_kind, created_at)
  where funnel_kind = 'ebook' and followup_cancelled_at is null;
