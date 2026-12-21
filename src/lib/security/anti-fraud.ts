import crypto from 'crypto';

const DISPOSABLE_EMAIL_DOMAINS = new Set([
  '10minutemail.com',
  '10minutemail.net',
  'guerrillamail.com',
  'guerrillamail.net',
  'guerrillamail.org',
  'mailinator.com',
  'maildrop.cc',
  'temp-mail.org',
  'tempmail.com',
  'tempmail.net',
  'throwawaymail.com',
  'yopmail.com',
  'yopmail.fr',
  'trashmail.com',
  'sharklasers.com',
  'getnada.com',
  'dispostable.com',
  'fakeinbox.com',
  'mintemail.com',
  'mohmal.com',
]);

export function isDisposableEmail(email: string): boolean {
  const parts = email.trim().toLowerCase().split('@');
  if (parts.length !== 2) return true;
  const domain = parts[1];
  return DISPOSABLE_EMAIL_DOMAINS.has(domain);
}

/**
 * Canonicalizes email addresses (strips +aliases and Gmail dots) to detect
 * duplicate accounts or self-referral abuse.
 */
export function normalizeEmailIdentity(email: string): string {
  const clean = email.trim().toLowerCase();
  const [localRaw = '', domain = ''] = clean.split('@');
  const withoutTag = localRaw.split('+')[0] || localRaw;
  if (domain === 'gmail.com' || domain === 'googlemail.com') {
    return `${withoutTag.replace(/\./g, '')}@gmail.com`;
  }
  return `${withoutTag}@${domain}`;
}

export function normalizePhoneDigits(phone: string | null | undefined): string {
  return String(phone || '').replace(/\D/g, '');
}

/**
 * Produces a stable SHA-256 fingerprint of a payment transaction reference/TXID
 * so the same receipt note cannot be replayed across multiple student accounts.
 */
export function computeReferenceHash(rawReference: string): string {
  const normalized = rawReference
    .trim()
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .replace(/[^a-z0-9]/g, '');
  return crypto.createHash('sha256').update(normalized).digest('hex');
}

export const AFFILIATE_PAYOUT_HOLD_DAYS = 60;
export const AFFILIATE_TERMS_VERSION = '2026-02';

/**
 * Computes the earliest batch payout window date (1st–5th of the month)
 * after the mandatory 60-day holding period.
 */
export function getNextAffiliatePayoutWindow(createdAtIso: string): {
  eligibleAt: Date;
  isEligibleNow: boolean;
  daysRemaining: number;
  windowLabelTr: string;
  windowLabelEn: string;
  windowLabelId: string;
} {
  const created = new Date(createdAtIso);
  const eligibleAt = new Date(created.getTime() + AFFILIATE_PAYOUT_HOLD_DAYS * 24 * 60 * 60 * 1000);
  const now = new Date();
  const diffMs = eligibleAt.getTime() - now.getTime();
  const daysRemaining = Math.max(0, Math.ceil(diffMs / (24 * 60 * 60 * 1000)));
  const isEligibleNow = diffMs <= 0;

  // Next 1st–5th batch window on or after eligibleAt
  const batchMonth =
    eligibleAt.getDate() <= 5
      ? new Date(eligibleAt.getFullYear(), eligibleAt.getMonth(), 1)
      : new Date(eligibleAt.getFullYear(), eligibleAt.getMonth() + 1, 1);

  const trMonth = batchMonth.toLocaleDateString('tr-TR', { month: 'long', year: 'numeric' });
  const enMonth = batchMonth.toLocaleDateString('en-GB', { month: 'long', year: 'numeric' });
  const idMonth = batchMonth.toLocaleDateString('id-ID', { month: 'long', year: 'numeric' });

  return {
    eligibleAt,
    isEligibleNow,
    daysRemaining,
    windowLabelTr: `1–5 ${trMonth}`,
    windowLabelEn: `1–5 ${enMonth}`,
    windowLabelId: `1–5 ${idMonth}`,
  };
}
