import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import { getLoginUrl, isSupabaseConfigured } from '@/lib/config/domains';
import type { Profile, UserRole } from '@/lib/types';

export async function getSessionProfile(): Promise<{
  userId: string;
  email: string;
  profile: Profile;
} | null> {
  if (!isSupabaseConfigured()) return null;

  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) return null;

    const { data: profile } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', user.id)
      .single<Profile>();

    if (!profile) return null;

    return { userId: user.id, email: user.email || profile.email, profile };
  } catch {
    return null;
  }
}

export async function requireAuth(returnUrl?: string) {
  const session = await getSessionProfile();
  if (!session) {
    redirect(getLoginUrl(returnUrl));
  }
  return session;
}

export async function requireRole(allowed: UserRole[], returnUrl?: string) {
  const session = await requireAuth(returnUrl);
  if (!allowed.includes(session.profile.role)) {
    redirect('/unauthorized');
  }
  return session;
}

export function hasRoleAccess(userRole: UserRole, allowed: UserRole[]): boolean {
  if (userRole === 'admin') return true;
  return allowed.includes(userRole);
}
