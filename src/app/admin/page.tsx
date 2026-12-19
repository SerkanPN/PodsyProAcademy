import Link from 'next/link';
import { createClient } from '@/lib/supabase/server';

export const dynamic = 'force-dynamic';

export default async function AdminOverviewPage() {
  const supabase = await createClient();

  const [pendingRes, usersRes, lessonsRes, toolsRes] = await Promise.all([
    supabase
      .from('payment_requests')
      .select('id', { count: 'exact', head: true })
      .eq('status', 'pending'),
    supabase.from('profiles').select('id', { count: 'exact', head: true }),
    supabase.from('lessons').select('id', { count: 'exact', head: true }),
    supabase.from('tools_registry').select('id', { count: 'exact', head: true }),
  ]);

  const kpis = [
    { label: 'Pending Payments', value: pendingRes.count || 0, href: '/payments', accent: 'text-amber-600' },
    { label: 'Total Users', value: usersRes.count || 0, href: '/users', accent: 'text-indigo-600' },
    { label: 'Total Lessons', value: lessonsRes.count || 0, href: '/academy', accent: 'text-emerald-600' },
    { label: 'Registered Tools', value: toolsRes.count || 0, href: '/tools', accent: 'text-purple-600' },
  ];

  return (
    <div>
      <h1 className="text-2xl font-extrabold text-slate-900 dark:text-white">
        Admin Control Center
      </h1>
      <p className="mt-1 text-sm text-slate-500">
        Live metrics read directly from Supabase PostgreSQL.
      </p>

      <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {kpis.map((kpi) => (
          <Link
            key={kpi.label}
            href={kpi.href}
            className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm transition hover:border-indigo-400 dark:border-slate-800 dark:bg-slate-900"
          >
            <p className="text-xs font-medium text-slate-500">{kpi.label}</p>
            <p className={`mt-2 text-3xl font-extrabold ${kpi.accent}`}>{kpi.value}</p>
          </Link>
        ))}
      </div>
    </div>
  );
}
