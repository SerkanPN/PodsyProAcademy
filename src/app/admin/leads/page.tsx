import { requireRole } from '@/lib/auth/guards';
import { getSubdomainUrl, isSupabaseConfigured } from '@/lib/config/domains';
import { createAdminClient } from '@/lib/supabase/admin';
import type { FunnelLeadRow } from '@/lib/funnel/types';
import { AdminFunnelLeadsClient } from '@/components/admin/AdminFunnelLeadsClient';

export const dynamic = 'force-dynamic';

export default async function AdminLeadsPage() {
  await requireRole(['admin'], getSubdomainUrl('admin', '/leads'));

  let leads: FunnelLeadRow[] = [];
  let migrationRequired = false;

  if (isSupabaseConfigured() && process.env.SUPABASE_SERVICE_ROLE_KEY) {
    try {
      const admin = createAdminClient();
      const { data, error } = await admin
        .from('funnel_leads')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(300);

      if (error) {
        migrationRequired = /funnel_leads/i.test(error.message);
      } else {
        leads = (data || []) as FunnelLeadRow[];
      }
    } catch {
      migrationRequired = false;
    }
  }

  return (
    <AdminFunnelLeadsClient
      initialLeads={leads}
      migrationRequired={migrationRequired}
    />
  );
}
