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

export {
  AFFILIATE_PAYOUT_HOLD_DAYS,
  AFFILIATE_TERMS_VERSION,
  getNextAffiliatePayoutWindow,
  type PayoutWindowInfo,
} from '@/lib/affiliate/payout-window';
