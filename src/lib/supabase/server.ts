import { createServerClient } from '@supabase/ssr';
import { cookies } from 'next/headers';
import { getCookieDomain, isSupabaseConfigured } from '@/lib/config/domains';

export async function createClient() {
  if (!isSupabaseConfigured()) {
    throw new Error('Supabase environment variables are not configured');
  }

  const cookieStore = await cookies();
  const cookieDomain = getCookieDomain();

  return createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return cookieStore.getAll();
        },
        setAll(
          cookiesToSet: {
            name: string;
            value: string;
            options?: Record<string, unknown>;
          }[]
        ) {
          try {
            cookiesToSet.forEach(({ name, value, options }) =>
              cookieStore.set(name, value, {
                ...options,
                ...(cookieDomain
                  ? {
                      domain: cookieDomain,
                      path: '/',
                      sameSite: 'lax',
                      secure: true,
                    }
                  : {}),
              })
            );
          } catch {
            // Called from a Server Component where mutating cookies is not allowed.
            // Middleware refreshes the session cookie on every request.
          }
        },
      },
    }
  );
}
