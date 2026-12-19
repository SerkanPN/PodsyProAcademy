import { getTranslations, setRequestLocale } from 'next-intl/server';
import { requireAuth } from '@/lib/auth/guards';
import { createClient } from '@/lib/supabase/server';
import { getSubdomainUrl } from '@/lib/config/domains';
import { pickI18n, type PaymentRequest } from '@/lib/types';

export const dynamic = 'force-dynamic';

export default async function AccountPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations('account');

  const prefix = locale === 'en' ? '' : `/${locale}`;
  const { profile } = await requireAuth(getSubdomainUrl('root', `${prefix}/account`));
  const supabase = await createClient();

  const { data: requests } = await supabase
    .from('payment_requests')
    .select('*, plans(slug, grants_role, name_i18n)')
    .eq('user_id', profile.id)
    .order('created_at', { ascending: false });

  const refLink = getSubdomainUrl('root', `/register?ref=${profile.referral_code}`);

  const statusColors: Record<string, string> = {
    pending: 'bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300',
    approved: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300',
    rejected: 'bg-rose-100 text-rose-800 dark:bg-rose-950/60 dark:text-rose-300',
    refunded: 'bg-slate-200 text-slate-700 dark:bg-slate-800 dark:text-slate-300',
  };

  return (
    <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6">
      <h1 className="text-3xl font-bold text-slate-900 dark:text-white">{t('title')}</h1>

      <div className="mt-6 grid gap-4 sm:grid-cols-2">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <p className="text-xs font-medium text-slate-500">{profile.email}</p>
          <p className="mt-1 text-lg font-bold text-slate-900 dark:text-white">
            {profile.full_name || profile.email}
          </p>
          <div className="mt-3 flex items-center gap-2 text-xs">
            <span className="text-slate-500">{t('role')}:</span>
            <span className="rounded-md bg-indigo-600 px-2 py-0.5 font-bold uppercase text-white">
              {profile.role}
            </span>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <p className="text-xs font-medium text-slate-500">{t('referralLink')}</p>
          <code className="mt-2 block break-all rounded-lg bg-slate-100 px-3 py-2 text-xs font-mono text-indigo-700 dark:bg-slate-950 dark:text-indigo-300">
            {refLink}
          </code>
        </div>
      </div>

      {/* Quick Access Links */}
      <div className="mt-6 flex flex-wrap gap-2">
        <a
          href={getSubdomainUrl('academy')}
          className="rounded-lg bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700"
        >
          Academy
        </a>
        <a
          href={getSubdomainUrl('tools')}
          className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
        >
          Tools Hub
        </a>
        <a
          href={getSubdomainUrl('community')}
          className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
        >
          Community
        </a>
        <a
          href={getSubdomainUrl('templates')}
          className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
        >
          Templates
        </a>
        <a
          href={getSubdomainUrl('partners')}
          className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
        >
          Partners
        </a>
      </div>

      {/* Payment Requests */}
      <div className="mt-10 rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
        <h2 className="text-lg font-bold text-slate-900 dark:text-white">
          {t('paymentsTitle')}
        </h2>

        {!requests || requests.length === 0 ? (
          <p className="mt-3 text-sm text-slate-500">{t('noPayments')}</p>
        ) : (
          <div className="mt-4 overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 text-slate-500 dark:border-slate-800">
                  <th className="py-2 pr-4">Plan</th>
                  <th className="py-2 pr-4">Amount</th>
                  <th className="py-2 pr-4">Reference</th>
                  <th className="py-2 pr-4">Status</th>
                  <th className="py-2">Date</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {(requests as PaymentRequest[]).map((req) => (
                  <tr key={req.id}>
                    <td className="py-3 pr-4 font-semibold">
                      {pickI18n(req.plans?.name_i18n, locale, req.plans?.slug || '')}
                    </td>
                    <td className="py-3 pr-4 font-mono">
                      {req.amount} {req.currency}
                    </td>
                    <td className="py-3 pr-4 text-slate-500">{req.reference_note || '—'}</td>
                    <td className="py-3 pr-4">
                      <span className={`rounded-md px-2 py-0.5 font-bold ${statusColors[req.status]}`}>
                        {t(`status.${req.status}`)}
                      </span>
                    </td>
                    <td className="py-3 text-slate-400">
                      {new Date(req.created_at).toLocaleDateString()}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
