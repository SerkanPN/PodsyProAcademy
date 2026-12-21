import { createAdminClient } from '@/lib/supabase/admin';
import { requireRole } from '@/lib/auth/guards';
import type { Profile, UserStore, PaymentStatus } from '@/lib/types';
import { AdminUsersClient, type UserPaymentSummary } from '@/components/AdminUsersClient';

export const dynamic = 'force-dynamic';

export default async function AdminUsersPage() {
  const session = await requireRole(['admin']);
  const admin = createAdminClient();

  const [usersRes, storesRes, paymentsRes] = await Promise.all([
    admin.from('profiles').select('*').order('created_at', { ascending: false }),
    admin.from('user_stores').select('*').order('created_at', { ascending: false }),
    admin
      .from('payment_requests')
      .select('id, user_id, amount, currency, status, created_at')
      .order('created_at', { ascending: false }),
  ]);

  const storesByUser: Record<string, UserStore[]> = {};
  if (!storesRes.error && storesRes.data) {
    for (const st of storesRes.data as UserStore[]) {
      if (!storesByUser[st.user_id]) storesByUser[st.user_id] = [];
      storesByUser[st.user_id].push(st);
    }
  }

  const paymentsByUser: Record<string, UserPaymentSummary[]> = {};
  if (!paymentsRes.error && paymentsRes.data) {
    for (const p of paymentsRes.data as {
      id: string;
      user_id: string;
      amount: number;
      currency: string;
      status: PaymentStatus;
      created_at: string;
    }[]) {
      if (!paymentsByUser[p.user_id]) paymentsByUser[p.user_id] = [];
      paymentsByUser[p.user_id].push({
        id: p.id,
        amount: p.amount,
        currency: p.currency,
        status: p.status,
        created_at: p.created_at,
      });
    }
  }

  return (
    <AdminUsersClient
      initialUsers={(usersRes.data || []) as Profile[]}
      storesByUser={storesByUser}
      paymentsByUser={paymentsByUser}
      currentAdminId={session.userId}
    />
  );
}
