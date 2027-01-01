import crypto from 'node:crypto';
import type { NextRequest } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { isMissingTableError } from '@/lib/etsy/server';

const EPHEMERAL_FALLBACK_KEY = crypto.randomBytes(32).toString('hex');
const TOKEN_TTL_MS = 90 * 24 * 60 * 60 * 1000;

function getSigningSecret(): string {
  return (
    process.env.EXTENSION_TOKEN_SECRET?.trim() ||
    process.env.CPANEL_INGEST_SECRET?.trim() ||
    process.env.SUPABASE_SERVICE_ROLE_KEY?.trim() ||
    EPHEMERAL_FALLBACK_KEY
  );
}

function sha256Hex(value: string): string {
  return crypto.createHash('sha256').update(value).digest('hex');
}

function signPayload(encodedPayload: string): string {
  return crypto
    .createHmac('sha256', getSigningSecret())
    .update(encodedPayload)
    .digest('base64url');
}

export interface ExtensionAuthContext {
  userId: string;
  role: string;
  isAdmin: boolean;
  via: 'extension_token' | 'session';
}

interface ExtensionTokenClaims {
  uid: string;
  jti: string;
  iat: number;
  exp: number;
  v: 1;
}

export async function mintExtensionToken(
  userId: string,
  label = 'PodsyPro Chrome Extension'
): Promise<{
  token: string;
  prefix: string;
  expiresAt: string;
  persistedInDb: boolean;
}> {
  const now = Date.now();
  const exp = now + TOKEN_TTL_MS;
  const claims: ExtensionTokenClaims = {
    uid: userId,
    jti: crypto.randomUUID(),
    iat: now,
    exp,
    v: 1,
  };

  const encoded = Buffer.from(JSON.stringify(claims), 'utf8').toString('base64url');
  const sig = signPayload(encoded);
  const token = `psp_ext_${encoded}.${sig}`;
  const prefix = `${token.slice(0, 14)}...${token.slice(-4)}`;
  const expiresAt = new Date(exp).toISOString();

  let persistedInDb = false;
  try {
    const admin = createAdminClient();
    const { error } = await admin.from('etsy_extension_tokens').insert({
      user_id: userId,
      label: label.slice(0, 80),
      token_prefix: prefix,
      token_hash: sha256Hex(token),
      expires_at: expiresAt,
    });
    if (!error) {
      persistedInDb = true;
    } else if (!isMissingTableError(error.code, error.message)) {
      persistedInDb = false;
    }
  } catch {
    persistedInDb = false;
  }

  return { token, prefix, expiresAt, persistedInDb };
}

export async function verifyExtensionToken(
  rawToken: string
): Promise<ExtensionAuthContext | null> {
  const trimmed = rawToken.trim();
  if (!trimmed.startsWith('psp_ext_')) return null;

  const body = trimmed.slice('psp_ext_'.length);
  const dotIdx = body.indexOf('.');
  if (dotIdx <= 0) return null;

  const encoded = body.slice(0, dotIdx);
  const providedSig = body.slice(dotIdx + 1);
  if (!encoded || !providedSig) return null;

  const expectedSig = signPayload(encoded);
  const a = Buffer.from(providedSig, 'utf8');
  const b = Buffer.from(expectedSig, 'utf8');
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
    return null;
  }

  let claims: ExtensionTokenClaims;
  try {
    claims = JSON.parse(
      Buffer.from(encoded, 'base64url').toString('utf8')
    ) as ExtensionTokenClaims;
  } catch {
    return null;
  }

  if (
    !claims ||
    claims.v !== 1 ||
    typeof claims.uid !== 'string' ||
    !/^[0-9a-f-]{36}$/i.test(claims.uid) ||
    typeof claims.exp !== 'number' ||
    Date.now() > claims.exp
  ) {
    return null;
  }

  const admin = createAdminClient();
  const { data: profile } = await admin
    .from('profiles')
    .select('role, account_status')
    .eq('id', claims.uid)
    .maybeSingle();

  if (!profile) return null;
  const isSuspended = profile.account_status === 'suspended';
  const isUnpaid =
    profile.role !== 'admin' &&
    (profile.role === 'free' || profile.account_status === 'pending_payment');

  if (isSuspended || isUnpaid) return null;

  // Check revocation table when available
  const { data: tokenRow, error: tokErr } = await admin
    .from('etsy_extension_tokens')
    .select('id, revoked_at')
    .eq('token_hash', sha256Hex(trimmed))
    .maybeSingle();

  if (!tokErr) {
    if (tokenRow?.revoked_at) return null;
    if (tokenRow?.id) {
      void admin
        .from('etsy_extension_tokens')
        .update({ last_used_at: new Date().toISOString() })
        .eq('id', tokenRow.id);
    }
  } else if (!isMissingTableError(tokErr.code, tokErr.message)) {
    return null;
  }

  return {
    userId: claims.uid,
    role: String(profile.role || 'member'),
    isAdmin: profile.role === 'admin',
    via: 'extension_token',
  };
}

export async function authenticateExtensionRequest(
  request: NextRequest
): Promise<ExtensionAuthContext | null> {
  const authHeader = request.headers.get('authorization') || '';
  if (authHeader.toLowerCase().startsWith('bearer ')) {
    const bearer = authHeader.slice(7).trim();
    if (bearer.startsWith('psp_ext_')) {
      return verifyExtensionToken(bearer);
    }
  }

  // Fallback to active web session
  const supabase = await createClient();
  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();

  if (error || !user) return null;

  const admin = createAdminClient();
  const { data: profile } = await admin
    .from('profiles')
    .select('role, account_status')
    .eq('id', user.id)
    .maybeSingle();

  if (!profile) return null;
  const isSuspended = profile.account_status === 'suspended';
  const isUnpaid =
    profile.role !== 'admin' &&
    (profile.role === 'free' || profile.account_status === 'pending_payment');

  if (isSuspended || isUnpaid) return null;

  return {
    userId: user.id,
    role: String(profile.role || 'member'),
    isAdmin: profile.role === 'admin',
    via: 'session',
  };
}

export interface WorkspaceAuthUser {
  userId: string;
  role: string;
  isAdmin: boolean;
  accountStatus: string;
  createdAt?: string;
  authMode: 'bearer' | 'cookie';
}

export async function resolveWorkspaceUser(
  request: NextRequest | Request,
  options?: { requirePaid?: boolean }
): Promise<WorkspaceAuthUser | null> {
  const authHeader = request.headers.get('authorization') || '';
  if (authHeader.toLowerCase().startsWith('bearer ')) {
    const bearer = authHeader.slice(7).trim();
    if (bearer.startsWith('psp_ext_')) {
      const extAuth = await verifyExtensionToken(bearer);
      if (!extAuth) return null;
      return {
        userId: extAuth.userId,
        role: extAuth.role,
        isAdmin: extAuth.isAdmin,
        accountStatus: 'active',
        authMode: 'bearer',
      };
    }
  }

  const supabase = await createClient();
  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();

  if (error || !user) return null;

  const admin = createAdminClient();
  const { data: profile } = await admin
    .from('profiles')
    .select('role, account_status')
    .eq('id', user.id)
    .maybeSingle();

  const role = String(profile?.role || 'member');
  const accountStatus = String(profile?.account_status || 'active');
  const isAdmin = role === 'admin';

  if (accountStatus === 'suspended') return null;

  if (options?.requirePaid) {
    const isUnpaid = !isAdmin && (role === 'free' || accountStatus === 'pending_payment');
    if (isUnpaid) return null;
  }

  return {
    userId: user.id,
    role,
    isAdmin,
    accountStatus,
    createdAt: user.created_at,
    authMode: 'cookie',
  };
}

export function buildExtensionCorsHeaders(request: NextRequest): Record<string, string> {
  const origin = (request.headers.get('origin') || '').trim();
  const headers: Record<string, string> = {
    'Access-Control-Allow-Methods': 'GET, POST, PATCH, PUT, DELETE, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization',
    Vary: 'Origin',
  };

  if (
    /^chrome-extension:\/\/[a-z]{32}$/i.test(origin) ||
    origin === request.nextUrl.origin
  ) {
    headers['Access-Control-Allow-Origin'] = origin;
  }

  return headers;
}
