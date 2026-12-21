import { createAdminClient } from '@/lib/supabase/admin';
import { requireRole } from '@/lib/auth/guards';
import type { PaymentRequest } from '@/lib/types';
import { AdminPaymentsClient } from '@/components/AdminPaymentsClient';

export const dynamic = 'force-dynamic';

export default async function AdminPaymentsPage() {
  await requireRole(['admin']);
  const admin = createAdminClient();

  const { data: requests, error } = await admin
    .from('payment_requests')
    .select('*, plans(slug, grants_role, name_i18n), profiles(*)')
    .order('created_at', { ascending: false });

  if (error) {
    return (
      <div className="rounded-2xl border border-rose-200 bg-rose-50 p-6 text-sm text-rose-800 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-200">
        Ödeme kayıtları yüklenirken bir hata oluştu: {error.message}
      </div>
    );
  }

  return <AdminPaymentsClient initialRequests={(requests || []) as PaymentRequest[]} />;
}
