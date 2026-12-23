import { NextResponse } from 'next/server';
import { z } from 'zod';
import {
  getCookieDomain,
  isProductionRootHost,
  isSupabaseConfigured,
} from '@/lib/config/domains';
import { LOCALE_COOKIE_NAME } from '@/lib/i18n/locale';
import { createClient } from '@/lib/supabase/server';

const bodySchema = z.object({
  locale: z.enum(['en', 'tr', 'id']),
});

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body' }, { status: 400 });
  }

  const parsed = bodySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: 'Unsupported locale' }, { status: 400 });
  }

  const { locale } = parsed.data;

  // Persist to signed-in user profile when Supabase is configured
  if (isSupabaseConfigured()) {
    try {
      const supabase = await createClient();
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (user) {
        await supabase
          .from('profiles')
          .update({ preferred_locale: locale, updated_at: new Date().toISOString() })
          .eq('id', user.id);
      }
    } catch {
      // Cookie still persists the user's choice even if DB update fails
    }
  }

  const response = NextResponse.json({ ok: true, locale });
  const requestHost = request.headers.get('host');
  const onProdRoot = isProductionRootHost(requestHost);
  const cookieDomain = onProdRoot ? getCookieDomain() : undefined;

  response.cookies.set(LOCALE_COOKIE_NAME, locale, {
    path: '/',
    maxAge: 60 * 60 * 24 * 365,
    sameSite: 'lax',
    secure: onProdRoot,
    ...(cookieDomain ? { domain: cookieDomain } : {}),
  });

  return response;
}
