import fs from 'node:fs/promises';
import path from 'node:path';
import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { checkRateLimit } from '@/lib/security/validation';
import { createZipBuffer, type ZipEntryInput } from '@/lib/zip/mini-zip.server';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

async function collectExtensionFiles(
  baseDir: string,
  currentDir: string
): Promise<ZipEntryInput[]> {
  const entries = await fs.readdir(currentDir, { withFileTypes: true });
  const results: ZipEntryInput[] = [];

  for (const entry of entries) {
    if (entry.name.startsWith('.')) continue;
    const resolved = path.resolve(currentDir, entry.name);
    if (!resolved.startsWith(baseDir + path.sep)) continue;

    if (entry.isDirectory()) {
      const nested = await collectExtensionFiles(baseDir, resolved);
      results.push(...nested);
    } else if (entry.isFile()) {
      const rel = path.relative(baseDir, resolved).replace(/\\/g, '/');
      if (rel === 'config.json') continue;
      const content = await fs.readFile(resolved);
      results.push({ name: `podsypro-extension/${rel}`, content });
    }
  }

  return results;
}

export async function GET(request: NextRequest) {
  const supabase = await createClient();
  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();

  if (error || !user) {
    return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
  }

  const rate = checkRateLimit(`ext:download:${user.id}`, 12, 60_000);
  if (!rate.allowed) {
    return NextResponse.json(
      { error: 'Too many requests' },
      { status: 429, headers: { 'Retry-After': String(rate.retryAfterSeconds) } }
    );
  }

  const admin = createAdminClient();
  const { data: profile } = await admin
    .from('profiles')
    .select('role, account_status')
    .eq('id', user.id)
    .maybeSingle();

  const isSuspended = profile?.account_status === 'suspended';
  const isUnpaid =
    profile?.role !== 'admin' &&
    (profile?.role === 'free' || profile?.account_status === 'pending_payment');

  if (isSuspended || isUnpaid) {
    return NextResponse.json({ error: 'Active membership required' }, { status: 403 });
  }

  const extDir = path.resolve(process.cwd(), 'chrome-extension');
  let files: ZipEntryInput[];
  try {
    files = await collectExtensionFiles(extDir, extDir);
  } catch {
    return NextResponse.json(
      { error: 'Extension bundle unavailable' },
      { status: 500 }
    );
  }

  const forwardedHost = request.headers.get('x-forwarded-host')?.split(',')[0]?.trim();
  const forwardedProto = request.headers.get('x-forwarded-proto')?.split(',')[0]?.trim();
  const rawHost = forwardedHost || request.headers.get('host')?.trim();
  const cleanHostname = (rawHost || '').split(':')[0].toLowerCase();
  const isPodsyProdHost =
    cleanHostname === 'podsy.pro' || cleanHostname.endsWith('.podsy.pro');
  const appOrigin = isPodsyProdHost
    ? 'https://podsy.pro'
    : rawHost && !rawHost.startsWith('0.0.0.0')
      ? `${forwardedProto || (rawHost.startsWith('localhost') || rawHost.startsWith('127.0.0.1') ? 'http' : 'https')}://${rawHost}`
      : request.nextUrl.origin;
  const originPattern = `${appOrigin}/*`;

  files = files.map((f) => {
    if (f.name !== 'podsypro-extension/manifest.json') return f;
    try {
      const parsed = JSON.parse(Buffer.isBuffer(f.content) ? f.content.toString('utf8') : f.content) as {
        host_permissions?: string[];
        content_scripts?: Array<{ matches?: string[]; js?: string[] }>;
      };
      const hosts = new Set(parsed.host_permissions || []);
      hosts.add(originPattern);
      parsed.host_permissions = Array.from(hosts);
      if (Array.isArray(parsed.content_scripts)) {
        const isolatedScript = parsed.content_scripts.find(
          (entry) => Array.isArray(entry.js) && entry.js.includes('content.js')
        );
        if (isolatedScript) {
          const matches = new Set(isolatedScript.matches || []);
          matches.add(originPattern);
          isolatedScript.matches = Array.from(matches);
        }
      }
      return { name: f.name, content: JSON.stringify(parsed, null, 2) };
    } catch {
      return f;
    }
  });

  files.push({
    name: 'podsypro-extension/config.json',
    content: JSON.stringify(
      {
        apiBaseUrl: appOrigin,
        version: '3.0.2',
        generatedAt: new Date().toISOString(),
      },
      null,
      2
    ),
  });

  const zipBuffer = createZipBuffer(files);

  return new NextResponse(new Uint8Array(zipBuffer), {
    status: 200,
    headers: {
      'Content-Type': 'application/zip',
      'Content-Disposition': 'attachment; filename="podsypro-chrome-extension-v3.zip"',
      'Cache-Control': 'no-store',
    },
  });
}
