import { createAdminClient } from '@/lib/supabase/admin';
import { requireRole } from '@/lib/auth/guards';
import { AdminPlansClient } from '@/components/AdminPlansClient';
import type { Plan } from '@/lib/types';

export const dynamic = 'force-dynamic';

export default async function AdminPlansPage() {
  await requireRole(['admin']);
  const admin = createAdminClient();
  const { data: plans } = await admin
    .from('plans')
    .select('*')
    .order('sort_order', { ascending: true });

  return <AdminPlansClient initialPlans={(plans || []) as Plan[]} />;
}
