import { createClient } from '@/lib/supabase/server';
import { approvePaymentAction, rejectPaymentAction } from '@/app/admin/actions';
import { pickI18n, type PaymentRequest } from '@/lib/types';

export const dynamic = 'force-dynamic';

export default async function AdminPaymentsPage() {
  const supabase = await createClient();
  const { data: requests } = await supabase
    .from('payment_requests')
    .select('*, plans(slug, grants_role, name_i18n), profiles(email, full_name, role)')
    .order('created_at', { ascending: false });

  const list = (requests || []) as PaymentRequest[];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-slate-900 dark:text-white">
          Payment Requests & Approval Queue
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          Approving runs atomic PostgreSQL RPC <code className="font-mono">approve_payment_request()</code> — updates user role & creates subscription immediately.
        </p>
      </div>

      {list.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center text-sm text-slate-500 dark:border-slate-700 dark:bg-slate-900">
          No payment requests yet.
        </div>
      ) : (
        <div className="space-y-4">
          {list.map((req) => (
            <div
              key={req.id}
              className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900"
            >
              <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <span
                      className={`rounded px-2 py-0.5 font-bold uppercase ${
                        req.status === 'pending'
                          ? 'bg-amber-100 text-amber-800'
                          : req.status === 'approved'
                            ? 'bg-emerald-100 text-emerald-800'
                            : 'bg-rose-100 text-rose-800'
                      }`}
                    >
                      {req.status}
                    </span>
                    <span className="font-mono font-bold text-slate-900 dark:text-white">
                      {req.amount} {req.currency}
                    </span>
                    <span className="rounded bg-indigo-50 px-2 py-0.5 font-semibold text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300">
                      {pickI18n(req.plans?.name_i18n, 'en', req.plans?.slug || '')} →{' '}
                      {req.plans?.grants_role}
                    </span>
                    <span className="text-slate-400">
                      {new Date(req.created_at).toLocaleString()}
                    </span>
                  </div>
                  <p className="text-sm font-semibold text-slate-900 dark:text-white">
                    {req.profiles?.full_name || req.profiles?.email}{' '}
                    <span className="font-normal text-slate-500">({req.profiles?.email})</span>
                  </p>
                  <p className="text-xs text-slate-600 dark:text-slate-300">
                    Reference: {req.reference_note || '—'}
                  </p>
                  {req.receipt_path && (
                    <a
                      href={`/api/storage/signed-url?bucket=payment-receipts&path=${encodeURIComponent(
                        req.receipt_path
                      )}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-block text-xs font-semibold text-indigo-600 hover:underline"
                    >
                      View Uploaded Receipt ↗
                    </a>
                  )}
                </div>

                {req.status === 'pending' && (
                  <div className="flex flex-wrap items-center gap-2">
                    <form action={approvePaymentAction} className="flex items-center gap-2">
                      <input type="hidden" name="request_id" value={req.id} />
                      <input
                        type="text"
                        name="admin_note"
                        placeholder="Optional note"
                        className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-950"
                      />
                      <button
                        type="submit"
                        className="rounded-lg bg-emerald-600 px-4 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700"
                      >
                        Approve
                      </button>
                    </form>
                    <form action={rejectPaymentAction}>
                      <input type="hidden" name="request_id" value={req.id} />
                      <button
                        type="submit"
                        className="rounded-lg bg-rose-600 px-4 py-1.5 text-xs font-semibold text-white hover:bg-rose-700"
                      >
                        Reject
                      </button>
                    </form>
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
