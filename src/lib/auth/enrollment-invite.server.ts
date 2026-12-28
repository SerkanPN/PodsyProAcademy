import crypto from 'node:crypto';
import { createAdminClient } from '@/lib/supabase/admin';
import { getSubdomainUrl, isSupabaseConfigured } from '@/lib/config/domains';

export interface EnrollmentInvitePayload {
  /** Invited candidate email (always lowercase). */
  e: string;
  /** Optional candidate full name for form prefill. */
  n?: string;
  /** Optional candidate WhatsApp/phone for form prefill. */
  ph?: string;
  /** Allowed plan slug (e.g. 'level_1'). */
  p: string;
  /** Optional funnel_leads row ID for revocation checks. */
  l?: string;
  /** Issued-at Unix timestamp in seconds. */
  iat: number;
  /** Expiration Unix timestamp in seconds. */
  exp: number;
}

export interface VerifiedEnrollmentInvite {
  email: string;
  fullName: string;
  phone: string;
  planSlug: string;
  leadId: string | null;
  expiresAtIso: string;
}

export type VerifyInviteResult =
  | { ok: true; invite: VerifiedEnrollmentInvite }
  | { ok: false; reason: 'missing' | 'malformed' | 'invalid_signature' | 'expired' | 'revoked' };

const TOKEN_PREFIX = 'ppinv1';
const DEFAULT_TTL_DAYS = 7;
const MAX_TTL_DAYS = 30;

declare global {
  var __podsyEnrollmentInviteFallbackSecret: string | undefined;
}

function getInviteSigningSecret(): string {
  const configured =
    process.env.ENROLLMENT_INVITE_SECRET?.trim() ||
    process.env.SUPABASE_SERVICE_ROLE_KEY?.trim() ||
    process.env.EXTENSION_TOKEN_SECRET?.trim();

  if (configured && configured.length >= 16) {
    return configured;
  }

  // Never hardcode a fallback secret; generate a per-process ephemeral key for local/preview testing.
  if (!globalThis.__podsyEnrollmentInviteFallbackSecret) {
    globalThis.__podsyEnrollmentInviteFallbackSecret = crypto.randomBytes(32).toString('hex');
  }
  return globalThis.__podsyEnrollmentInviteFallbackSecret;
}

function base64UrlEncode(input: string | Buffer): string {
  return Buffer.from(input)
    .toString('base64')
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/g, '');
}

function base64UrlDecode(input: string): Buffer | null {
  if (!/^[A-Za-z0-9_-]+$/.test(input)) return null;
  const padLen = (4 - (input.length % 4)) % 4;
  const padded = input.replace(/-/g, '+').replace(/_/g, '/') + '='.repeat(padLen);
  try {
    return Buffer.from(padded, 'base64');
  } catch {
    return null;
  }
}

function signPayloadSegment(encodedPayload: string): string {
  const hmac = crypto
    .createHmac('sha256', getInviteSigningSecret())
    .update(`${TOKEN_PREFIX}.${encodedPayload}`)
    .digest();
  return base64UrlEncode(hmac);
}

export function createEnrollmentInviteToken(params: {
  email: string;
  fullName?: string;
  phone?: string;
  planSlug?: string;
  leadId?: string;
  expiresInDays?: number;
  expiresInMinutes?: number;
}): { token: string; expiresAtIso: string } {
  const normalizedEmail = params.email.trim().toLowerCase();
  const nowSec = Math.floor(Date.now() / 1000);
  let ttlSec: number;
  if (typeof params.expiresInMinutes === 'number' && Number.isFinite(params.expiresInMinutes)) {
    const mins = Math.min(MAX_TTL_DAYS * 24 * 60, Math.max(5, Math.round(params.expiresInMinutes)));
    ttlSec = mins * 60;
  } else {
    const ttlDays = Math.min(
      MAX_TTL_DAYS,
      Math.max(1, Math.round(params.expiresInDays ?? DEFAULT_TTL_DAYS))
    );
    ttlSec = ttlDays * 24 * 60 * 60;
  }
  const expSec = nowSec + ttlSec;

  const payload: EnrollmentInvitePayload = {
    e: normalizedEmail,
    p: (params.planSlug || 'level_1').trim() || 'level_1',
    iat: nowSec,
    exp: expSec,
  };

  const trimmedName = params.fullName?.trim();
  if (trimmedName) payload.n = trimmedName.slice(0, 100);

  const trimmedPhone = params.phone?.trim();
  if (trimmedPhone) payload.ph = trimmedPhone.slice(0, 40);

  const trimmedLead = params.leadId?.trim();
  if (trimmedLead) payload.l = trimmedLead.slice(0, 64);

  const encodedPayload = base64UrlEncode(JSON.stringify(payload));
  const signature = signPayloadSegment(encodedPayload);

  return {
    token: `${TOKEN_PREFIX}.${encodedPayload}.${signature}`,
    expiresAtIso: new Date(expSec * 1000).toISOString(),
  };
}

export function buildEnrollmentInviteUrl(params: {
  email: string;
  fullName?: string;
  phone?: string;
  planSlug?: string;
  locale?: 'id' | 'tr' | 'en';
  leadId?: string;
  expiresInDays?: number;
  expiresInMinutes?: number;
}): { inviteUrl: string; token: string; expiresAtIso: string } {
  const planSlug = (params.planSlug || 'level_1').trim() || 'level_1';
  const locale = params.locale || 'id';
  const { token, expiresAtIso } = createEnrollmentInviteToken({
    email: params.email,
    fullName: params.fullName,
    phone: params.phone,
    planSlug,
    leadId: params.leadId,
    expiresInDays: params.expiresInDays,
    expiresInMinutes: params.expiresInMinutes,
  });

  const localePrefix = locale === 'en' ? '' : `/${locale}`;
  const query = new URLSearchParams({
    plan: planSlug,
    invite: token,
  });
  const inviteUrl = getSubdomainUrl('root', `${localePrefix}/register?${query.toString()}`);

  return { inviteUrl, token, expiresAtIso };
}

export async function verifyEnrollmentInviteToken(
  rawToken: string | null | undefined
): Promise<VerifyInviteResult> {
  const token = (rawToken || '').trim();
  if (!token) {
    return { ok: false, reason: 'missing' };
  }

  const parts = token.split('.');
  if (parts.length !== 3 || parts[0] !== TOKEN_PREFIX) {
    return { ok: false, reason: 'malformed' };
  }

  const [, encodedPayload, providedSig] = parts;
  if (!encodedPayload || !providedSig) {
    return { ok: false, reason: 'malformed' };
  }

  const expectedSig = signPayloadSegment(encodedPayload);
  const providedBuf = base64UrlDecode(providedSig);
  const expectedBuf = base64UrlDecode(expectedSig);

  if (
    !providedBuf ||
    !expectedBuf ||
    providedBuf.length !== expectedBuf.length ||
    !crypto.timingSafeEqual(providedBuf, expectedBuf)
  ) {
    return { ok: false, reason: 'invalid_signature' };
  }

  const payloadBuf = base64UrlDecode(encodedPayload);
  if (!payloadBuf) {
    return { ok: false, reason: 'malformed' };
  }

  let parsed: EnrollmentInvitePayload;
  try {
    parsed = JSON.parse(payloadBuf.toString('utf8')) as EnrollmentInvitePayload;
  } catch {
    return { ok: false, reason: 'malformed' };
  }

  if (
    !parsed ||
    typeof parsed.e !== 'string' ||
    !parsed.e.includes('@') ||
    typeof parsed.exp !== 'number' ||
    !Number.isFinite(parsed.exp)
  ) {
    return { ok: false, reason: 'malformed' };
  }

  const nowSec = Math.floor(Date.now() / 1000);
  if (parsed.exp <= nowSec) {
    return { ok: false, reason: 'expired' };
  }

  // Optional revocation check against funnel_leads when a leadId is bound and Supabase is active
  if (parsed.l && isSupabaseConfigured() && process.env.SUPABASE_SERVICE_ROLE_KEY) {
    try {
      const admin = createAdminClient();
      const { data: leadRow } = await admin
        .from('funnel_leads')
        .select('status')
        .eq('id', parsed.l)
        .maybeSingle();

      if (leadRow) {
        if (leadRow.status === 'expired') {
          return { ok: false, reason: 'expired' };
        }
        if (leadRow.status === 'rejected' || leadRow.status === 'archived') {
          return { ok: false, reason: 'revoked' };
        }
      }
    } catch {
      // Fail open only if table is not migrated yet; cryptographic signature & expiry still enforced.
    }
  }

  return {
    ok: true,
    invite: {
      email: parsed.e.trim().toLowerCase(),
      fullName: typeof parsed.n === 'string' ? parsed.n.trim() : '',
      phone: typeof parsed.ph === 'string' ? parsed.ph.trim() : '',
      planSlug: typeof parsed.p === 'string' && parsed.p.trim() ? parsed.p.trim() : 'level_1',
      leadId: typeof parsed.l === 'string' && parsed.l.trim() ? parsed.l.trim() : null,
      expiresAtIso: new Date(parsed.exp * 1000).toISOString(),
    },
  };
}
