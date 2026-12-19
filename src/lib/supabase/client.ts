import { createBrowserClient } from '@supabase/ssr';
import { isSupabaseConfigured } from '@/lib/config/domains';

const rootDomain = process.env.NEXT_PUBLIC_ROOT_DOMAIN || 'podsy.pro';

export function createClient() {
  if (!isSupabaseConfigured()) {
    throw new Error('Authentication service is not configured in this environment.');
  }

  const isProdHost =
    typeof window !== 'undefined' &&
    (window.location.hostname === rootDomain ||
      window.location.hostname.endsWith(`.${rootDomain}`));

  return createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    isProdHost
      ? {
          cookieOptions: {
            domain: `.${rootDomain}`,
            path: '/',
            sameSite: 'lax',
            secure: true,
          },
        }
      : undefined
  );
}
