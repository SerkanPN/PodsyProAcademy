import Link from 'next/link';
import { createAdminClient } from '@/lib/supabase/admin';
import { requireRole } from '@/lib/auth/guards';
import { getFoundingSeatStats } from '@/lib/seats';
import { pickI18n, type PaymentRequest } from '@/lib/types';
import { LANDING_PRESETS } from '@/lib/settings/landing';
import { getActiveLandingPreset } from '@/lib/settings/landing.server';
import { getAdminPoolOverviewStats } from '@/lib/etsy/pool.server';
import { ConversionFunnelWrapper } from '@/components/ConversionFunnelWrapper';
import { AnimatedCounter } from '@/components/AnimatedCounter';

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
    storesRes,
    latestPendingRes,
    seatStats,
    activeLandingPreset,
    poolStats,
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
    admin.from('user_stores').select('id', { count: 'exact', head: true }),
    admin
      .from('payment_requests')
      .select('*, plans(slug, grants_role, name_i18n)')
      .eq('status', 'pending')
      .order('created_at', { ascending: false })
      .limit(5),
    getFoundingSeatStats(),
    getActiveLandingPreset(),
    getAdminPoolOverviewStats(),
  ]);

  const pendingPayments = pendingRes.count || 0;
  const approvedPayments = approvedRes.count || 0;
  const rejectedPayments = rejectedRes.count || 0;
  const totalUsers = usersRes.count || 0;
  const paidMembers = paidMembersRes.count || 0;
  const totalStores = storesRes.error ? 0 : storesRes.count || 0;
  const rawLatestPending = (latestPendingRes.data || []) as PaymentRequest[];

  const latestUserIds = Array.from(new Set(rawLatestPending.map((r) => r.user_id).filter(Boolean)));
  const latestProfilesById: Record<string, PaymentRequest['profiles']> = {};
  if (latestUserIds.length > 0) {
    const { data: profileRows } = await admin
      .from('profiles')
      .select('*')
      .in('id', latestUserIds);
    for (const p of profileRows || []) {
      latestProfilesById[p.id] = p as NonNullable<PaymentRequest['profiles']>;
    }
  }

  const latestPending: PaymentRequest[] = rawLatestPending.map((row) => ({
    ...row,
    profiles: latestProfilesById[row.user_id] || null,
  }));

  const kpis = [
    { label: 'Bekleyen Ödemeler', value: pendingPayments, href: '/payments', accent: 'text-amber-600' },
    { label: 'Onaylanan Ödemeler', value: approvedPayments, href: '/payments', accent: 'text-emerald-600' },
    { label: 'Reddedilen Ödemeler', value: rejectedPayments, href: '/payments', accent: 'text-rose-600' },
    { label: 'Toplam Öğrenci', value: totalUsers, href: '/users', accent: 'text-indigo-600' },
    { label: 'Aktif Ücretli Üyeler', value: paidMembers, href: '/users', accent: 'text-[#F1641E]' },
    { label: 'Bağlı Mağaza', value: totalStores, href: '/users', accent: 'text-sky-600' },
    { label: 'Toplam Ders', value: lessonsRes.count || 0, href: '/academy', accent: 'text-emerald-600' },
    { label: 'Kayıtlı Araç', value: toolsRes.count || 0, href: '/tools', accent: 'text-purple-600' },
    { label: 'Analiz Havuzu', value: poolStats.totalAnalyses, href: '/analyses', accent: 'text-[#F1641E]' },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900 dark:text-white">
            Yönetici Kontrol Merkezi
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Ödemeler, dekont kanıtları, öğrenciler, dersler, araçlar ve sistem ayarlarının canlı özeti.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link
            href="/payments"
            className="rounded-xl bg-[#F1641E] px-4 py-2 text-xs font-semibold text-white transition hover:bg-[#D95314]"
          >
            Bekleyen Ödemeleri İncele ({pendingPayments})
          </Link>
          <Link
            href="/settings#landing-preset"
            className="rounded-xl border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-700 transition hover:border-[#F1641E] hover:text-[#F1641E] dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
          >
            Ana Sayfa Modu: {LANDING_PRESETS.find((p) => p.key === activeLandingPreset)?.titleTr}
          </Link>
          <Link
            href="/users"
            className="rounded-xl border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-700 transition hover:border-[#F1641E] hover:text-[#F1641E] dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
          >
            Öğrencileri Yönet
          </Link>
        </div>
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
              className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:border-[#F1641E] dark:border-slate-800 dark:bg-slate-900"
            >
              <p className="text-xs font-medium text-slate-500">{kpi.label}</p>
              <p className={`mt-2 font-mono text-3xl font-extrabold tabular-nums ${kpi.accent}`}>
                <AnimatedCounter value={kpi.value} locale="tr-TR" />
              </p>
            </Link>
          ))}
        </div>
      </ConversionFunnelWrapper>

      {/* Son Bekleyen Ödeme Talepleri */}
      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-center justify-between gap-4 border-b border-slate-100 pb-4 dark:border-slate-800">
          <div>
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">
              Son Bekleyen Ödeme Talepleri
            </h2>
            <p className="mt-0.5 text-xs text-slate-500">
              Onay bekleyen en güncel 5 öğrenci ödemesi.
            </p>
          </div>
          <Link
            href="/payments"
            className="text-xs font-semibold text-[#F1641E] hover:underline"
          >
            Tümünü Gör →
          </Link>
        </div>

        {latestPending.length === 0 ? (
          <div className="mt-4 rounded-xl border border-dashed border-slate-300 p-8 text-center text-xs text-slate-500 dark:border-slate-700">
            Şu anda onay bekleyen ödeme talebi bulunmuyor.
          </div>
        ) : (
          <div className="mt-4 overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-slate-200 text-slate-500 dark:border-slate-800">
                <tr>
                  <th className="py-2.5 pr-4 font-medium">Öğrenci</th>
                  <th className="py-2.5 pr-4 font-medium">Paket</th>
                  <th className="py-2.5 pr-4 font-medium">Tutar</th>
                  <th className="py-2.5 pr-4 font-medium">Referans</th>
                  <th className="py-2.5 pr-4 font-medium">Tarih</th>
                  <th className="py-2.5 text-right font-medium">İşlem</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {latestPending.map((req) => (
                  <tr key={req.id}>
                    <td className="py-3 pr-4">
                      <p className="font-semibold text-slate-900 dark:text-white">
                        {req.profiles?.full_name || '—'}
                      </p>
                      <p className="text-[11px] text-slate-500">{req.profiles?.email}</p>
                    </td>
                    <td className="py-3 pr-4 font-medium text-slate-700 dark:text-slate-300">
                      {pickI18n(req.plans?.name_i18n, 'tr', req.plans?.slug || '—')}
                    </td>
                    <td className="py-3 pr-4 font-mono font-bold text-slate-900 dark:text-white">
                      {req.amount} {req.currency}
                    </td>
                    <td className="max-w-[200px] truncate py-3 pr-4 text-slate-600 dark:text-slate-300">
                      {req.reference_note || '—'}
                    </td>
                    <td className="py-3 pr-4 font-mono text-[11px] text-slate-500">
                      {new Date(req.created_at).toLocaleString('tr-TR')}
                    </td>
                    <td className="py-3 text-right">
                      <Link
                        href="/payments"
                        className="rounded-lg bg-amber-100 px-3 py-1 text-[11px] font-semibold text-amber-800 hover:bg-amber-200 dark:bg-amber-500/20 dark:text-amber-300"
                      >
                        İncele
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
