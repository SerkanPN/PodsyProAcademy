import { createClient } from '@/lib/supabase/server';
import { requireRole } from '@/lib/auth/guards';
import type { Profile } from '@/lib/types';
import { AdminUsersClient } from '@/components/AdminUsersClient';

export const dynamic = 'force-dynamic';

export default async function AdminUsersPage() {
  const session = await requireRole(['admin']);
  const supabase = await createClient();
  const { data: users } = await supabase
    .from('profiles')
    .select('*')
    .order('created_at', { ascending: false });

  return (
    <AdminUsersClient
      initialUsers={(users || []) as Profile[]}
      currentAdminId={session.userId}
    />
  );
}
