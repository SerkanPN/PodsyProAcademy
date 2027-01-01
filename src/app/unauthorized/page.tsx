import { getSubdomainUrl } from '@/lib/config/domains';
import { Lock } from 'lucide-react';

export default function UnauthorizedPage() {
  return (
    <div className="flex min-h-screen items-center justify-center px-4">
      <div className="max-w-md rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-amber-100 text-amber-600 dark:bg-amber-950/60 dark:text-amber-300">
          <Lock className="h-6 w-6" />
        </div>
        <h1 className="text-xl font-bold text-slate-900 dark:text-white">
          Upgrade Required
        </h1>
        <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
          Your current account role does not have access to this module yet.
        </p>
        <div className="mt-6 flex justify-center gap-3">
          <a
            href={getSubdomainUrl('root', '/pricing')}
            className="rounded-lg bg-indigo-600 px-5 py-2 text-xs font-semibold text-white hover:bg-indigo-700"
          >
            View Plans
          </a>
          <a
            href={getSubdomainUrl('root', '/account')}
            className="rounded-lg border border-slate-300 px-5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
          >
            My Account
          </a>
        </div>
      </div>
    </div>
  );
}
