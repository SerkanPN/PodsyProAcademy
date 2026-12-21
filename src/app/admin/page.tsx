import Link from 'next/link';
import { createAdminClient } from '@/lib/supabase/admin';
import { requireRole } from '@/lib/auth/guards';
import { getFoundingSeatStats } from '@/lib/seats';
import { ConversionFunnelWrapper } from '@/components/ConversionFunnelWrapper';

export const dynamic = 'force-dynamic';

export default async function AdminOverviewPage() {
  await requireRole(['admin']);
  const admin = createAdminClient();

  const [
    pendingRes,
    approvedRes,
    rejectedRes,
    usersRes,
    paidMembersRes,
    lessonsRes,
    toolsRes,
    seatStats,
  ] = await Promise.all([
    admin
      .from('payment_requests')
      .select('id', { count: 'exact', head: true })
      .eq('status', 'pending'),
    admin
      .from('payment_requests')
      .select('id', { count: 'exact', head: true })
      .eq('status', 'approved'),
    admin
      .from('payment_requests')
      .select('id', { count: 'exact', head: true })
      .eq('status', 'rejected'),
    admin.from('profiles').select('id', { count: 'exact', head: true }),
    admin
      .from('profiles')
      .select('id', { count: 'exact', head: true })
      .in('role', ['level_1', 'level_2', 'level_3']),
    admin.from('lessons').select('id', { count: 'exact', head: true }),
    admin.from('tools_registry').select('id', { count: 'exact', head: true }),
    getFoundingSeatStats(),
  ]);

  const pendingPayments = pendingRes.count || 0;
  const approvedPayments = approvedRes.count || 0;
  const rejectedPayments = rejectedRes.count || 0;
  const totalUsers = usersRes.count || 0;
  const paidMembers = paidMembersRes.count || 0;

  const kpis = [
    { label: 'Pending Payments', value: pendingPayments, href: '/payments', accent: 'text-amber-600' },
    { label: 'Total Users', value: totalUsers, href: '/users', accent: 'text-indigo-600' },
    { label: 'Total Lessons', value: lessonsRes.count || 0, href: '/academy', accent: 'text-emerald-600' },
    { label: 'Registered Tools', value: toolsRes.count || 0, href: '/tools', accent: 'text-purple-600' },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-slate-900 dark:text-white">
          Admin Control Center
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          Live metrics and conversion funnel read directly from Supabase PostgreSQL.
        </p>
      </div>

      <ConversionFunnelWrapper
        metrics={{
          seatsTotal: seatStats.total,
          seatsFilled: seatStats.filled,
          seatsRemaining: seatStats.remaining,
          totalUsers,
          totalRequests: pendingPayments + approvedPayments + rejectedPayments,
          pendingPayments,
          approvedPayments,
          rejectedPayments,
          paidMembers,
        }}
      >
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {kpis.map((kpi) => (
            <Link
              key={kpi.label}
              href={kpi.href}
              className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm transition hover:border-[#F1641E] dark:border-slate-800 dark:bg-slate-900"
            >
              <p className="text-xs font-medium text-slate-500">{kpi.label}</p>
              <p className={`mt-2 font-mono text-3xl font-extrabold tabular-nums ${kpi.accent}`}>
                {kpi.value}
              </p>
            </Link>
          ))}
        </div>
      </ConversionFunnelWrapper>
    </div>
  );
}
